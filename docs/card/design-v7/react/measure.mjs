// Measures the prototype (index.html) under a synthetic finger, as design-v6/interaction/measure.mjs
// did for the approved prototype: frame timing, step regularity, value lag, tremble, interruption,
// and now the release (the large dial going back into the header). Chromium with CDP touch and 4x CPU throttle; WebKit
// with a mouse pointer (Playwright's WebKit has no touch-move input).
// Usage (from the repo root): node docs/card/design-v7/react/measure.mjs > docs/card/design-v7/react/measurements.json
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
const here = import.meta.dirname;
const require = createRequire(join(here, "../../../../frontend/package.json"));
const { chromium, webkit } = require("playwright-core");

const server = createServer(async (req, res) => {
  try { res.writeHead(200, { "content-type": "text/html" }); res.end(await readFile(join(here, "index.html"))); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const cache = join(homedir(), "Library/Caches/ms-playwright");
const cdir = existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1) : undefined;
const exe = cdir ? join(cache, cdir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing") : "";
const G = 32; // px of travel per 0.5 °C on the heat grip
const NOW = new Date("2026-12-08T10:40:00Z"); // a Tuesday morning

const stats = (a) => { const s = [...a].sort((x, y) => x - y); const p = (q) => +s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(2); return { n: s.length, p50: p(0.5), p95: p(0.95), max: +s.at(-1).toFixed(2), over20ms: s.filter((x) => x > 20).length }; };

async function open(engine, opts = {}) {
  const browser = engine === "chromium" ? await chromium.launch({ executablePath: existsSync(exe) ? exe : undefined }) : await webkit.launch();
  const ctx = await browser.newContext({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 2, timezoneId: "Europe/London", hasTouch: engine === "chromium", isMobile: engine === "chromium", reducedMotion: opts.reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const requests = [];
  page.on("request", (r) => r.url() !== url && requests.push(r.url()));
  await page.clock.install({ time: NOW });
  await page.goto(url);
  await page.waitForFunction(() => window.__ready && window.__card.rm && window.__card.em, null, { timeout: 10000 });
  // frame recorder: rAF deltas, plus the hub's state each frame
  await page.evaluate(() => {
    window.__f = []; let last = performance.now();
    const loop = (t) => { const r = window.__card.rg; window.__f.push({ dt: t - last, mode: r.mode, q: r.h?.q ?? null, y: r.h?.y ?? null, hs: r.hs.x, lean: r.h ? getComputedStyle(window.__card.sr.querySelector(".hubv b")).transform : "", z: (() => { const e = window.__card.sr.querySelector(".zr"); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; })() }); last = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  // room above the card for a slide up of several steps
  await page.evaluate(() => { document.body.style.paddingTop = "320px"; scrollTo(0, 0); });
  await wait(100);
  const b = await page.evaluate(() => { const r = window.__card.sr.querySelector(".dial").getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width }; });
  let finger;
  if (engine === "chromium") {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    finger = { down: (x, y) => send("touchStart", x, y), move: (x, y) => send("touchMove", x, y), up: () => send("touchEnd") };
  } else {
    finger = { down: async (x, y) => { await page.mouse.move(x, y); await page.mouse.down(); }, move: (x, y) => page.mouse.move(x, y), up: () => page.mouse.up() };
  }
  const frames = async (fn) => { await page.evaluate(() => (window.__f.length = 0)); await fn(); return page.evaluate(() => window.__f.slice()); };
  return { browser, page, b, finger, frames, requests };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const out = { when: new Date().toISOString(), note: "Chromium: CDP touch, CPU throttled 4x. WebKit: mouse pointer, no throttle (Playwright WebKit has no CPU throttle or touch moves).", engines: {} };
for (const engine of ["chromium", "webkit"]) {
  const R = (out.engines[engine] = {});
  const { browser, page, b, finger, frames, requests } = await open(engine);

  // 1. hold the hub, slow slide up 1 px per event (~60 Hz), then a fast flick down, then release
  //    (160 px: five steps at 32 px each; v6 slid 80 px at 16 px)
  let stepAt = [];
  const f1 = await frames(async () => {
    await finger.down(b.cx, b.cy);
    await wait(420);
    let y = b.cy, prevQ = null;
    for (let i = 0; i < 160; i++) {
      y -= 1; await finger.move(b.cx, y); await wait(16);
      const q = await page.evaluate(() => window.__card.rg.h?.q);
      if (prevQ !== null && q !== prevQ) stepAt.push({ px: +(b.cy - y).toFixed(1), q });
      prevQ = q;
    }
    // flick down 96 px: the release leaves a change of +1.0 (v6 flicked 160 px past its 80 px slide)
    for (let i = 0; i < 8; i++) { y += 12; await finger.move(b.cx, y); await wait(16); }
    await wait(150);
    await finger.up();
    await wait(900);
  });
  const heatFrames = f1.filter((f) => f.mode === "heat").map((f) => f.dt).slice(1);
  R.hubDrag = { frames: stats(heatFrames), steps: stepAt, pxBetweenSteps: stepAt.slice(1).map((s, i) => +(s.px - stepAt[i].px).toFixed(1)) };
  // value lag: frames in which the finger has crossed the hysteresis point but the shown step hasn't moved
  // (the recorder's rAF can run after a pointermove the card's own frame hasn't seen yet, so a
  // single late frame is ordering, not lag; maxRun is the longest stale stretch, in frames)
  let late = 0, judged = 0, run = 0, maxRun = 0, hq = null, v0 = null, y0 = null;
  for (const f of f1) {
    if (f.mode !== "heat" || f.y === null) continue;
    if (hq === null) { hq = f.q; v0 = f.q; y0 = f.y; continue; }
    const raw = v0 + ((y0 - f.y) / G) * 0.5;
    const cand = Math.min(32, Math.max(9, Math.round(raw * 2) / 2));
    const should = cand !== hq && Math.abs(raw - hq) > 0.35 ? cand : hq;
    judged++;
    if (f.q !== should) { late++; run++; maxRun = Math.max(maxRun, run); } else run = 0;
    hq = f.q;
  }
  R.hubDrag.framesShowingStaleStep = { late, judged, maxRun };
  // the release: from the finger lifting until the large dial is gone (it flies back to the header dial)
  const up = f1.findIndex((f, i) => i > 0 && f1[i - 1].mode === "heat" && f.mode === "idle");
  const back = f1.slice(up).filter((f) => f.z);
  const dist = back.map((f) => Math.hypot(f.z.x - b.cx, f.z.y - b.cy));
  R.release = !back.length ? { note: "no large dial: it grows for touch only" } : {
    frames: stats(back.map((f) => f.dt).slice(1)),
    ms: Math.round(back.reduce((a, f) => a + f.dt, 0)),
    startPx: +(dist[0] ?? 0).toFixed(1), endPx: +(dist.at(-1) ?? 0).toFixed(1),
    endScale: back.length ? +(back.at(-1).z.w / back[0].z.w).toFixed(3) : null,
    maxStepAwayPx: +Math.max(0, ...dist.slice(1).map((d, i) => d - dist[i])).toFixed(1), // spring overshoot
    notice: await page.evaluate(() => window.__card.sr.querySelector(".notice")?.innerText ?? null),
  };
  R.hubDrag.committed = await page.evaluate(() => ({ dirty: window.__card.dirty(), undo: window.__card.undoStack.length }));
  await page.evaluate(() => window.__card.undo());

  // 2. trembling resting finger: ±3 px for 1.5 s after arming
  await finger.down(b.cx, b.cy); await wait(420);
  const qs = new Set();
  for (let i = 0; i < 90; i++) { await finger.move(b.cx + ((i * 5) % 7) - 3, b.cy + ((i * 3) % 7) - 3); await wait(16); qs.add(await page.evaluate(() => window.__card.rg.h?.q)); }
  await finger.up(); await wait(100);
  R.tremble = { distinctValues: [...qs], changeMade: await page.evaluate(() => window.__card.dirty()) };

  // 3. interruption: change, release, and grab again while the large dial is still going back
  await finger.down(b.cx, b.cy); await wait(420);
  for (let i = 1; i <= 20; i++) { await finger.move(b.cx, b.cy - i * 3); await wait(16); }
  await finger.up();
  await wait(90); // v6 waited 1.7 s for its linger; v7 has none, so the regrab lands mid-return
  const f3 = await frames(async () => { await wait(60); await finger.down(b.cx, b.cy); await wait(500); await finger.up(); await wait(300); });
  const hsJumps = f3.slice(1).map((f, i) => Math.abs(f.hs - f3[i].hs));
  R.interrupt = { maxHubOpacityChangePerFrame: +Math.max(...hsJumps).toFixed(3), undoEntriesAfterRegrab: await page.evaluate(() => window.__card.undoStack.length) };

  // 4. rim scrub for comparison (the existing grip)
  const rr = b.w * 0.38;
  const f4 = await frames(async () => {
    const at = (h, k = 1.6) => [b.cx + rr * k * Math.sin((h / 24) * 2 * Math.PI), b.cy - rr * k * Math.cos((h / 24) * 2 * Math.PI)];
    await finger.down(...at(10.67, 1)); await wait(420);
    for (let h = 10.67; h < 20; h += 0.1) { await finger.move(...at(h)); await wait(16); }
    await finger.up(); await wait(500);
  });
  R.rimScrub = { frames: stats(f4.filter((f) => f.mode === "scrub").map((f) => f.dt).slice(1)), returnFrames: stats(f4.filter((f) => f.mode === "idle").map((f) => f.dt).slice(1)) };
  R.externalRequests = requests;
  await browser.close();
}
// 5. reduced motion: no pop or lean, value still steps
{
  const { browser, page, b, finger } = await open("chromium", { reduced: true });
  await finger.down(b.cx, b.cy); await wait(420);
  for (let i = 1; i <= 60; i++) { await finger.move(b.cx, b.cy - i); await wait(16); }
  const st = await page.evaluate(() => ({ q: window.__card.rg.h.q, t: window.__card.sr.querySelector(".hubv b").style.transform }));
  await finger.up();
  out.reducedMotion = st;
  await browser.close();
}
server.close();
console.log(JSON.stringify(out, null, 1));
