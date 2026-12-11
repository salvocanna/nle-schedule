// Frame timing for the ring with and without the comfort layer.
// Usage (from the repo's frontend/ folder, after `node build.mjs`):
//   node ../docs/card/design-v6/comfort/measure/bench.mjs [repoRoot] [label]
// repoRoot defaults to this repo; pass a checkout of the previous commit to measure the baseline.
// Chromium: real touch through CDP, 4x CPU throttle. WebKit: mouse drag (scrubs at once), no throttle.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { homedir } from "node:os";
// packages come from the frontend's node_modules (run this from frontend/)
const req = createRequire(join(process.cwd(), "package.json"));
const { build } = req("esbuild");
const { chromium, webkit } = req("playwright-core");

const repo = resolve(process.argv[2] ?? join(import.meta.dirname, "../../../../.."));
const label = process.argv[3] ?? "comfort";
const out = join(import.meta.dirname, "out", label);
await mkdir(out, { recursive: true });
await build({ entryPoints: [join(repo, "frontend/e2e/harness.ts")], bundle: true, format: "esm", outfile: join(out, "harness.js"), external: ["/custom_components/*"], logLevel: "warning", target: "es2022" });
const server = createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  const file = p.startsWith("/custom_components/") ? join(repo, p) : p === "/harness.js" ? join(out, "harness.js") : join(repo, "frontend/e2e/index.html");
  try { const b = await readFile(file); res.writeHead(200, { "content-type": extname(file) === ".js" ? "text/javascript" : "text/html" }); res.end(b); } catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const cache = join(homedir(), "Library/Caches/ms-playwright");
const dir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
const exe = join(cache, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const NOW = new Date("2026-12-08T10:40:00Z");

const stats = (d) => {
  const s = [...d].sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { frames: s.length, p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +s.at(-1).toFixed(1), over20ms: s.filter((x) => x > 20).length };
};
const RECORD = () => { window.__d = []; let t0 = performance.now(); const f = (t) => { window.__d.push(t - t0); t0 = t; if (window.__rec) requestAnimationFrame(f); }; window.__rec = true; requestAnimationFrame(f);
  window.__loaf = 0; try { new PerformanceObserver((l) => (window.__loaf += l.getEntries().length)).observe({ type: "long-animation-frame" }); } catch {} };
const STOP = () => { window.__rec = false; return { d: window.__d.slice(1), loaf: window.__loaf }; };

async function page(browserType, opts) {
  const b = await browserType.launch(browserType === chromium ? { executablePath: exe } : {});
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, timezoneId: "Europe/London", hasTouch: opts.touch, isMobile: browserType === chromium && opts.touch });
  const p = await ctx.newPage();
  await p.clock.install({ time: NOW });
  await p.clock.resume();
  await p.goto(base);
  await p.waitForFunction(() => window.__ready && document.querySelector("nle-schedule-card").rg);
  await p.waitForTimeout(1200);
  const box = await p.locator("nle-schedule-card").locator(".dial").boundingBox();
  const d = { cx: box.x + box.width / 2, cy: box.y + box.height / 2, r: box.width * 0.38 };
  const at = (h, rr = 1.6) => { const a = (h / 24) * 2 * Math.PI; return [d.cx + d.r * rr * Math.sin(a), d.cy - d.r * rr * Math.cos(a)]; };
  return { b, p, at };
}

const results = {};
// 1. Chromium, touch, 4x throttle: hold, then two slow laps round the ring (≈ 4 s), release.
{
  const { b, p, at } = await page(chromium, { touch: true });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const send = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  await p.evaluate(RECORD);
  await send("touchStart", ...at(10.67, 1));
  await p.waitForTimeout(450);
  for (let h = 10.67; h < 10.67 + 48; h += 0.2) { await send("touchMove", ...at(h)); await p.waitForTimeout(16); }
  await send("touchEnd");
  await p.waitForTimeout(800);
  const r = await p.evaluate(STOP);
  results.chromiumTouchScrub4x = { ...stats(r.d), longAnimationFrames: r.loaf };
  // the comfort model's cost per header refresh (history → curve → warm-ups → thread)
  results.comfortCalcMs4x = await p.evaluate(() => { const k = document.querySelector("nle-schedule-card"); if (!k.comfortCalc) return null; const t = performance.now(); for (let i = 0; i < 20; i++) k.comfortCalc(); return +((performance.now() - t) / 20).toFixed(2); });
  // the "warm by" tap: commit + header row change, frames for 600 ms
  if (await p.locator("nle-schedule-card .wbw.on").count()) {
    await p.evaluate(RECORD);
    await p.locator("nle-schedule-card .wb").tap();
    await p.waitForTimeout(600);
    const w = await p.evaluate(STOP);
    results.chromiumWarmByTap4x = { ...stats(w.d), longAnimationFrames: w.loaf };
  }
  await b.close();
}
// 2. WebKit, mouse drag (no throttle available).
{
  const { b, p, at } = await page(webkit, { touch: false });
  await p.evaluate(RECORD);
  await p.mouse.move(...at(10.67, 1));
  await p.mouse.down();
  for (let h = 10.67; h < 10.67 + 48; h += 0.2) { await p.mouse.move(...at(h)); await p.waitForTimeout(16); }
  await p.mouse.up();
  await p.waitForTimeout(800);
  const r = await p.evaluate(STOP);
  results.webkitMouseScrub = stats(r.d);
  await b.close();
}
server.close();
console.log(label, JSON.stringify(results, null, 1));
await writeFile(join(import.meta.dirname, `results-${label}.json`), JSON.stringify(results, null, 1) + "\n");
