// Feel measurements for the ring gestures, on the real built card (frontend/e2e harness).
// Usage (from the repo root, after `cd frontend && npx pnpm run check` has built the bundle and harness):
//   node docs/card/design-v5/motion/measure.mjs
// Writes measurements.json next to this file.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { createRequire } from "node:module";

const repo = resolve(import.meta.dirname, "../../../..");
const require = createRequire(join(repo, "frontend/package.json"));
const { chromium, webkit } = require("playwright-core");
const out = join(repo, "frontend/e2e/out");

const types = { ".js": "text/javascript", ".html": "text/html" };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  const file = path.startsWith("/custom_components/") ? join(repo, path) : join(out, path === "/" ? "index.html" : path);
  try { const body = await readFile(file); res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/index.html`;

const cache = join(homedir(), "Library/Caches/ms-playwright");
const dir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
const exe = join(cache, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");

// angular step between two dot positions (seconds, unwrapped or not), in degrees
const degStep = (a, b) => (Math.abs((((b - a) % 86400) + 86400 * 1.5) % 86400 - 43200) / 86400) * 360;
const stats = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +s.at(-1).toFixed(2) };
};

// In the page: a rAF recorder that logs, every frame, the frame delta and the angle between finger and dot.
const RECORDER = () => {
  const k = document.querySelector("nle-schedule-card");
  const DAY = 86400;
  const w = (window.__rec = { frames: [], on: false, loaf: [] });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (w.on) w.loaf.push(e.duration); }).observe({ type: "long-animation-frame", buffered: false }); } catch {}
  let last = 0;
  const f = (t) => {
    if (w.on) {
      const r = k.rg;
      let err = null;
      if (r && r.mode === "scrub" && r.fx !== null && r.locked) {
        const fs = (((Math.atan2(r.fx - r.cx, -(r.fy - r.cy)) / (2 * Math.PI)) % 1) + 1) % 1 * DAY;
        const ds = ((((r.a.x % DAY) + DAY) % DAY) - fs + DAY * 1.5) % DAY - DAY / 2;
        err = (Math.abs(ds) / DAY) * 360; // degrees
      }
      w.frames.push({ dt: last ? t - last : 0, err, q: r ? r.q : null, mode: r?.mode, a: r?.a.x });
    }
    last = t;
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
};

async function open(browser, { width = 360, touch = true, throttle = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch && browser.browserType().name() === "chromium" });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.waitForFunction(() => window.__ready && document.querySelector("nle-schedule-card").rg);
  await page.waitForTimeout(1200); // first-paint sweep done
  let cdp = null;
  if (browser.browserType().name() === "chromium") {
    cdp = await ctx.newCDPSession(page);
    if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  }
  await page.evaluate(RECORDER);
  const b = await page.locator("nle-schedule-card .dial").boundingBox();
  const d = { cx: b.x + b.width / 2, cy: b.y + b.height / 2, r: b.width * 0.38 };
  const at = (h, rr = 1) => { const a = (h / 24) * 2 * Math.PI; return [d.cx + d.r * rr * Math.sin(a), d.cy - d.r * rr * Math.cos(a)]; };
  const nowH = await page.evaluate(() => document.querySelector("nle-schedule-card").nowSec / 3600);
  const t = cdp && {
    down: (x, y) => cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }),
    move: (x, y) => cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 1 }] }),
    up: () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
  };
  const rec = async (on) => page.evaluate((v) => { window.__rec.on = v; if (v) { window.__rec.frames = []; window.__rec.loaf = []; } }, on);
  const take = () => page.evaluate(() => window.__rec);
  return { ctx, page, at, nowH, t, rec, take, d };
}
const frameStats = (r) => {
  const dts = r.frames.map((f) => f.dt).filter((x) => x > 0);
  return { frames: stats(dts), over20ms: dts.filter((x) => x > 20).length, over33ms: dts.filter((x) => x > 33.4).length, longAnimationFrames: r.loaf.length };
};

const results = {};
// ---------- Chromium, 4x CPU throttle, touch ----------
{
  const browser = await chromium.launch({ executablePath: existsSync(exe) ? exe : undefined });
  const R = (results.chromium_4x = {});

  // 1. Scrub: hold, then a slow circle outside the ring (a quarter-turn in 1.5 s), then a fast flick.
  {
    const s = await open(browser, { throttle: 4 });
    const h0 = s.nowH;
    await s.t.down(...s.at(h0));
    await s.page.waitForTimeout(420);
    await s.rec(true);
    for (let i = 0; i <= 90; i++) { await s.t.move(...s.at(h0 + (i / 90) * 6, 1.5)); await s.page.waitForTimeout(16); }
    const slow = await s.take();
    await s.rec(true);
    for (let i = 0; i <= 20; i++) { await s.t.move(...s.at(h0 + 6 + (i / 20) * 8, 1.5)); await s.page.waitForTimeout(8); }
    const fast = await s.take();
    await s.rec(true);
    await s.t.up();
    await s.page.waitForTimeout(900);
    const ret = await s.take();
    const errs = (r) => r.frames.map((f) => f.err).filter((x) => x !== null);
    const pxPerDeg = (2 * Math.PI * s.d.r) / 360;
    R.scrub_slow = { ...frameStats(slow), fingerToDotDeg: stats(errs(slow)), fingerToDotPxAtRing: stats(errs(slow).map((e) => e * pxPerDeg)), readoutSteps: new Set(slow.frames.map((f) => f.q)).size - 1 };
    R.scrub_fast = { ...frameStats(fast), fingerToDotDeg: stats(errs(fast)) };
    const back = ret.frames.filter((f) => f.a !== undefined).map((f) => f.a);
    const jumps = back.slice(1).map((a, i) => degStep(back[i], a));
    R.release_return = { ...frameStats(ret), settledFrames: back.findIndex((a) => degStep(a, s.nowH * 3600) < 0.01), maxDegPerFrame: +Math.max(...jumps).toFixed(2) };
    await s.ctx.close();
  }
  // 2. Interrupted return: release mid-scrub, press again 120 ms into the flight home.
  {
    const s = await open(browser, { throttle: 4 });
    const h0 = s.nowH;
    await s.t.down(...s.at(h0));
    await s.page.waitForTimeout(420);
    for (let i = 0; i <= 30; i++) { await s.t.move(...s.at(h0 + (i / 30) * 8, 1.5)); await s.page.waitForTimeout(16); }
    await s.rec(true);
    await s.t.up();
    await s.page.waitForTimeout(120);
    await s.t.down(...s.at(h0 + 4));
    await s.page.waitForTimeout(700);
    const r = await s.take();
    await s.t.up();
    const a = r.frames.map((f) => f.a);
    const jumps = a.slice(1).map((x, i) => degStep(a[i], x));
    R.interrupted_return = { ...frameStats(r), maxDegPerFrame: +Math.max(...jumps).toFixed(2), endedIn: r.frames.at(-1).mode };
    await s.ctx.close();
  }
  // 3. Trembling finger: noise of ±A px on every event while pending (must still arm), then
  //    after arming, resting on the ring and resting 1.9× further out (the readout must not change).
  R.tremble = {};
  for (const A of [1, 3]) {
    const s = await open(browser, { throttle: 4 });
    const j = () => Math.random() * 2 * A - A;
    const [x, y] = s.at(s.nowH + 0.12); // close to a 15-minute boundary on purpose
    await s.t.down(x, y);
    for (let i = 0; i < 20; i++) { await s.t.move(x + j(), y + j()); await s.page.waitForTimeout(16); }
    await s.page.waitForTimeout(100);
    const armed = (await s.page.evaluate(() => document.querySelector("nle-schedule-card").rg.mode)) === "scrub";
    await s.page.waitForTimeout(400); // let the readout settle on the resting finger
    await s.rec(true);
    for (let i = 0; i < 90; i++) { await s.t.move(x + j(), y + j()); await s.page.waitForTimeout(16); }
    const onRing = await s.take();
    const [x2, y2] = s.at(s.nowH + 0.12, 1.9);
    for (let i = 0; i <= 10; i++) { await s.t.move(x + ((x2 - x) * i) / 10, y + ((y2 - y) * i) / 10); await s.page.waitForTimeout(16); }
    await s.page.waitForTimeout(400);
    await s.rec(true);
    for (let i = 0; i < 90; i++) { await s.t.move(x2 + j(), y2 + j()); await s.page.waitForTimeout(16); }
    const out = await s.take();
    await s.t.up();
    const changes = (r) => r.frames.reduce((n, f, i, a) => n + (i && f.q !== a[i - 1].q ? 1 : 0), 0);
    R.tremble[`±${A}px`] = { armedDespiteTremble: armed, readoutChangesOnRing: changes(onRing), readoutChangesOutward: changes(out), events: 90 };
    await s.ctx.close();
  }
  // 4. Tap vs hold: press for N ms without moving; what happened?
  {
    const out = {};
    for (const ms of [60, 150, 250, 300, 340, 400, 600]) {
      const s = await open(browser, { throttle: 4 });
      await s.t.down(...s.at(s.nowH));
      await s.page.waitForTimeout(ms);
      const mode = await s.page.evaluate(() => document.querySelector("nle-schedule-card").rg.mode);
      await s.t.up();
      await s.page.waitForTimeout(250);
      const dayOpen = await s.page.evaluate(() => document.querySelector("nle-schedule-card").mode === "day");
      out[`${ms}ms`] = dayOpen ? "tap → today opened" : mode === "scrub" ? "hold → scrub, no tap" : `neither (${mode})`;
      await s.ctx.close();
    }
    R.tap_vs_hold = out;
  }
  // 5. Tap → today's chart (the existing grow-into-chart transition, started from the ring).
  {
    const s = await open(browser, { throttle: 4 });
    await s.rec(true);
    await s.t.down(...s.at(s.nowH));
    await s.page.waitForTimeout(40);
    await s.t.up();
    await s.page.waitForTimeout(900);
    R.tap_open_today = frameStats(await s.take());
    await s.ctx.close();
  }
  // 6. Vertical scroll beginning on the ring.
  {
    const s = await open(browser, { throttle: 4 });
    await s.page.setViewportSize({ width: 360, height: 420 });
    await s.t.down(s.d.cx, s.d.cy + 20);
    for (let i = 1; i <= 12; i++) { await s.t.move(s.d.cx, s.d.cy + 20 - i * 12); await s.page.waitForTimeout(16); }
    await s.t.up();
    await s.page.waitForTimeout(500);
    R.scroll_from_ring = await s.page.evaluate(() => ({ scrolledPx: scrollY, ringMode: document.querySelector("nle-schedule-card").rg.mode, dayOpened: document.querySelector("nle-schedule-card").mode === "day" }));
    await s.ctx.close();
  }
  await browser.close();
}
// ---------- WebKit (mouse: Playwright's WebKit has no touch-path API) ----------
{
  const browser = await webkit.launch();
  const R = (results.webkit_mouse = {});
  const s = await open(browser, { touch: false });
  const h0 = s.nowH;
  await s.page.mouse.move(...s.at(h0));
  await s.page.mouse.down();
  await s.page.mouse.move(...s.at(h0 + 0.3)); // past the slop: a mouse drag scrubs at once
  await s.page.waitForTimeout(300);
  await s.rec(true);
  for (let i = 0; i <= 90; i++) { await s.page.mouse.move(...s.at(h0 + 0.3 + (i / 90) * 6, 1.5)); await s.page.waitForTimeout(16); }
  const slow = await s.take();
  await s.rec(true);
  await s.page.mouse.up();
  await s.page.waitForTimeout(900);
  const ret = await s.take();
  const errs = slow.frames.map((f) => f.err).filter((x) => x !== null);
  R.scrub_slow = { ...frameStats(slow), fingerToDotDeg: stats(errs) };
  R.release_return = frameStats(ret);
  await s.ctx.close();
  await browser.close();
}
server.close();
await writeFile(join(import.meta.dirname, "measurements.json"), JSON.stringify(results, null, 2) + "\n");
console.log(JSON.stringify(results, null, 2));
