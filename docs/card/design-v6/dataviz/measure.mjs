// Frame timing and finger-to-dot lag for the ring-as-chart, in Chromium (4x CPU throttle, CDP touch)
// and WebKit (mouse drag; no CPU throttle there). Run from frontend/ after `npx pnpm run check`
// (which builds the bundle and e2e/out/harness.js):  node ../docs/card/design-v6/dataviz/measure.mjs
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { join, extname, resolve } from "node:path";
import { homedir } from "node:os";
import { createRequire } from "node:module";


const repo = resolve(import.meta.dirname, "../../../.."), out = join(repo, "frontend/e2e/out");
const { chromium, webkit } = createRequire(join(repo, "frontend/package.json"))("playwright-core");
const server = createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  const f = p.startsWith("/custom_components/") ? join(repo, p) : join(out, p === "/" ? "index.html" : p);
  try { const b = await readFile(f); res.writeHead(200, { "content-type": extname(f) === ".js" ? "text/javascript" : "text/html" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/index.html`;
const chromeExe = join(homedir(), "Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");

// In-page probe: rAF deltas, time spent in the card's frame, and the angle between finger and dot.
const PROBE = () => {
  const k = document.querySelector("nle-schedule-card");
  const f = k.frame.bind(k);
  const w = (window.__m = { d: [], cost: [], lag: [], last: 0, on: false });
  k.frame = (dt, now) => { const t0 = performance.now(); const r = f(dt, now); if (w.on) w.cost.push(performance.now() - t0); return r; };
  const tick = (t) => {
    if (w.on) {
      if (w.last) w.d.push(t - w.last);
      const r = k.rg;
      if (r && r.mode === "scrub" && r.locked && r.fx !== null) {
        const fa = Math.atan2(r.fx - r.cx, -(r.fy - r.cy)) / (2 * Math.PI) * 86400;
        const da = ((r.a.x % 86400) + 86400) % 86400;
        let e = Math.abs(fa - da) % 86400; if (e > 43200) e = 86400 - e;
        w.lag.push(e / 86400 * 2 * Math.PI * 38 * r.px); // as px along the ring
      }
    }
    w.last = t; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const stats = (a) => { const s = [...a].sort((x, y) => x - y), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0; return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / (a.length || 1)).toFixed(2), p95: +q(0.95).toFixed(2), max: +(s.at(-1) ?? 0).toFixed(2) }; };

async function run(kind) {
  const browser = kind === "chromium" ? await chromium.launch({ executablePath: chromeExe }) : await webkit.launch();
  const touch = kind === "chromium";
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, timezoneId: "Europe/London", hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date("2026-12-08T10:40:00Z") });
  await page.goto(base);
  await page.waitForFunction(() => document.querySelector("nle-schedule-card")?.rg?.hist.length > 10);
  await page.clock.resume?.();
  await page.evaluate(PROBE);
  if (kind === "chromium") { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
  const b = await page.locator("nle-schedule-card .dial").boundingBox();
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2, R = b.width * 0.38;
  const at = (h, k = 1.6) => { const a = (h / 24) * 2 * Math.PI; return [cx + R * k * Math.sin(a), cy - R * k * Math.cos(a)]; };
  let down, move, up;
  if (touch) {
    const cdp = await ctx.newCDPSession(page);
    const send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    down = (x, y) => send("touchStart", x, y); move = (x, y) => send("touchMove", x, y); up = () => send("touchEnd");
  } else {
    down = async (x, y) => { await page.mouse.move(x, y); await page.mouse.down(); }; move = (x, y) => page.mouse.move(x, y); up = () => page.mouse.up();
  }
  await down(...at(10.67, 1));
  await page.waitForTimeout(450);
  await page.evaluate(() => { window.__m.on = true; });
  // one slow lap backwards through the past (room line under the finger), then a fast half lap forwards
  for (let h = 10.67; h > -13.33; h -= 0.12) { await move(...at(h)); await page.waitForTimeout(8); }
  for (let h = -13.33; h < -1; h += 0.6) { await move(...at(h)); await page.waitForTimeout(8); }
  await up();
  await page.waitForTimeout(900); // the dot springs home
  const m = await page.evaluate(() => ({ d: window.__m.d, cost: window.__m.cost, lag: window.__m.lag }));
  await browser.close();
  return { browser: kind, throttle: kind === "chromium" ? "4x CPU" : "none", frameDelta: stats(m.d), over20ms: m.d.filter((x) => x > 20).length, frameCostMs: stats(m.cost), fingerToDotPx: stats(m.lag) };
}

const res = [await run("chromium"), await run("webkit")];
server.close();
console.log(JSON.stringify(res, null, 1));
await writeFile(join(import.meta.dirname, "measurements.json"), JSON.stringify(res, null, 1) + "\n");
