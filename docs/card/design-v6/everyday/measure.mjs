// Frame timing for "Right now" (open, step, set, close, interrupted open) and for a ring scrub,
// on the prototype page, in Chromium (4x CPU throttle) and WebKit. Writes measurements.json.
// Run from the repo's frontend folder: node ../docs/card/design-v6/everyday/measure.mjs
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const { chromium, webkit } = createRequire(process.cwd() + "/package.json")("playwright-core");
const here = import.meta.dirname;
const html = readFileSync(join(here, "index.html"));
const server = createServer((req, res) => { res.writeHead(req.url === "/" ? 200 : 404, { "content-type": "text/html" }); res.end(req.url === "/" ? html : ""); }).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const cache = join(homedir(), "Library/Caches/ms-playwright");
const cdir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
const exe = join(cache, cdir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");

const stats = (d) => { const s = [...d].sort((a, b) => a - b); const p = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]; return { frames: s.length, p50: +p(0.5).toFixed(1), p95: +p(0.95).toFixed(1), max: +s.at(-1).toFixed(1), over20ms: s.filter((x) => x > 20).length }; };

async function run(name, type, throttle) {
  const browser = await type.launch(type === chromium && existsSync(exe) ? { executablePath: exe } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: type === chromium });
  const page = await ctx.newPage();
  const net = [];
  page.on("request", (r) => r.url() !== url && net.push(r.url()));
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("nle-schedule-card")?.rg);
  if (throttle) await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.waitForTimeout(500);
  const rec = () => page.evaluate(() => { window.__d = []; let t0 = performance.now(); const f = (t) => { window.__d.push(t - t0); t0 = t; if (!window.__stop) requestAnimationFrame(f); }; window.__stop = false; requestAnimationFrame(f); });
  const stop = () => page.evaluate(() => { window.__stop = true; return window.__d.slice(1); });
  const c = page.locator("nle-schedule-card");
  const out = {};
  // open, two steps, set, close by tapping elsewhere
  await rec();
  const t0 = Date.now();
  await c.locator(".dial").tap();
  await page.waitForFunction(() => document.querySelector("nle-schedule-card").rg.pn.x > 0.99);
  out.tapToOpenMs = Date.now() - t0;
  await c.locator(".rnow .rn-p").tap(); await c.locator(".rnow .rn-p").tap(); await c.locator(".rnow .rn-s").tap();
  await page.mouse.click(200, 800);
  await page.waitForTimeout(600);
  out.panel = stats(await stop());
  // interrupted: tap, then tap again 60 ms later, five times
  await rec();
  for (let i = 0; i < 5; i++) { await c.locator(".dial").tap(); await page.waitForTimeout(60); await c.locator(".dial").tap(); await page.waitForTimeout(250); }
  out.interrupted = stats(await stop());
  // a hold + slide scrub round the ring (regression check: the panel's code must not slow it)
  const b = await c.locator(".dial").boundingBox();
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * 0.55;
  const at = (h) => [cx + r * Math.sin((h / 24) * 2 * Math.PI), cy - r * Math.cos((h / 24) * 2 * Math.PI)];
  if (type === chromium) {
    const cdp = await ctx.newCDPSession(page);
    const send = (t, x, y) => cdp.send("Input.dispatchTouchEvent", { type: t, touchPoints: t === "touchEnd" ? [] : [{ x, y, id: 1 }] });
    const now = await page.evaluate(() => document.querySelector("nle-schedule-card").nowSec / 3600);
    await rec();
    await send("touchStart", ...at(now)); await page.waitForTimeout(420);
    for (let h = now; h < now + 8; h += 0.08) { await send("touchMove", ...at(h)); await page.waitForTimeout(16); }
    await send("touchEnd"); await page.waitForTimeout(600);
    out.scrub = stats(await stop());
  }
  out.networkRequests = net;
  await browser.close();
  return [name, out];
}
const res = Object.fromEntries([await run("chromium-4x-throttle", chromium, true), await run("chromium", chromium, false), await run("webkit", webkit, false)]);
server.close();
writeFileSync(join(here, "measurements.json"), JSON.stringify(res, null, 1) + "\n");
console.log(JSON.stringify(res, null, 1));
