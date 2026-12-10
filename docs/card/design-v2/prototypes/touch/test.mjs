// Playwright checks for the touch prototype: real touch sequences via CDP Input.dispatchTouchEvent
// (they go through Chromium's gesture + scroll pipeline, so scroll-vs-drag is tested for real).
// Usage (from repo root): node docs/card/design-v2/prototypes/touch/test.mjs
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { homedir } from "node:os";
import assert from "node:assert/strict";

const here = import.meta.dirname;
const require = createRequire(resolve(here, "../../../../../frontend/package.json"));
const { chromium } = require("playwright-core");
const shots = join(here, "shots");
await mkdir(shots, { recursive: true });

const types = { ".js": "text/javascript", ".html": "text/html" };
const server = createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  try { const body = await readFile(join(here, p === "/" ? "index.html" : p)); res.writeHead(200, { "content-type": types[extname(p)] ?? "text/html" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const cache = join(homedir(), "Library/Caches/ms-playwright");
const dir = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
const browser = await chromium.launch({ executablePath: join(cache, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing") });

const results = [];
async function check(name, fn) {
  try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name, e.message.split("\n").slice(0, 4).join(" | ")]); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function phone(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...opts });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("setpoint-timeline")?.shadowRoot?.querySelector(".bubble"));
  await sleep(200);
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp };
}
const bubbleAt = (page, key) => page.evaluate(async (key) => {
  const tl = document.querySelector("setpoint-timeline");
  const sp = tl.day.find((s) => s.key === key), y = tl.yOf(sp.time);
  if (y < tl.scroller.scrollTop + 40 || y > tl.scroller.scrollTop + tl.scroller.clientHeight - 80) {
    tl.scroller.scrollTop = y - tl.scroller.clientHeight * 0.4; await new Promise((r) => setTimeout(r, 100));
  }
  const i = tl.sorted().findIndex((s) => s.key === key);
  const b = tl.shadowRoot.querySelectorAll(".sp")[tl.day.findIndex((s) => s.key === key)].querySelector(".bubble").getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, i };
}, key);
const chipAt = (page, key) => page.evaluate((key) => {
  const tl = document.querySelector("setpoint-timeline");
  const b = tl.shadowRoot.querySelectorAll(".sp")[tl.day.findIndex((s) => s.key === key)].querySelector(".chip").getBoundingClientRect();
  return { x: b.x + 20, y: b.y + b.height / 2 };
}, key);
const st = (page) => page.evaluate(() => {
  const tl = document.querySelector("setpoint-timeline");
  return { ...tl.state, scrollTop: tl.scroller.scrollTop, pageY: scrollY, events: window.__events ?? [] };
});
/** A touch path: start, optional hold, then `n` moves to (dx,dy) over `ms`. Returns before ending if keepDown. */
async function touch(cdp, { x, y, hold = 0, dx = 0, dy = 0, ms = 600, n = 30, keepDown = false, path }) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  if (hold) await sleep(hold);
  const pts = path ?? Array.from({ length: n }, (_, i) => [dx * (i + 1) / n, dy * (i + 1) / n]);
  let last = [x, y];
  for (const [ddx, ddy] of pts) {
    last = [x + ddx, y + ddy];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: last[0], y: last[1] }] });
    await sleep(ms / pts.length);
  }
  if (!keepDown) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(150);
  return last;
}
const endTouch = (cdp) => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

// 1. Slow horizontal slide on a bubble: +54 px -> +3 steps (18 px/step) = +1.5 C; no scroll
await check("slow sideways slide changes temperature in 0.5 C steps, 18 px per step", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "3"); const s0 = await st(page);
  await page.evaluate(() => (window.__events = []));
  await page.evaluate(() => (window.__events = []));
  await touch(cdp, { x: b.x, y: b.y, dx: -58, ms: 1500, n: 40 }); // 21.5 -> 20.0 (slow: 1x gain)
  const s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "3").temp, 20);
  assert.deepEqual(s.ops.at(-1), { op: "set_temp", day: "1", key: "3", temp: 20 });
  assert.equal(s.scrollTop, s0.scrollTop, "timeline must not scroll");
  const ticks = s.events.filter((e) => e.type === "haptic" && e.kind === "selection").length;
  assert.equal(ticks, 3, `one haptic tick per step, got ${ticks}`);
  await ctx.close();
});

// 2. Fast flick covers more steps for the same distance (acceleration), slow stays 1x
await check("acceleration: same 120 px fast gives more steps than slow", async () => {
  const r = [];
  for (const ms of [2400, 120]) {
    const { ctx, page, cdp } = await phone();
    const b = await bubbleAt(page, "1");
    await touch(cdp, { x: b.x, y: b.y, dx: 120, ms, n: ms > 1000 ? 48 : 8 });
    r.push((await st(page)).setpoints.find((p) => p.key === "1").temp - 18);
    await ctx.close();
  }
  assert.ok(Math.abs(r[0] - 3.5) <= 0.5, `slow 120 px should be ~7 steps (3.5 C), got ${r[0]}`);
  assert.ok(r[1] > r[0], `fast (${r[1]}) should exceed slow (${r[0]})`);
  results.push(["INFO", `120 px slow = +${r[0]} C, 120 px fast = +${r[1]} C`]);
});

// 3. Vertical swipe starting ON a bubble, without holding, scrolls the timeline (no edit)
await check("vertical swipe on a bubble scrolls; nothing changes", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "1"); const s0 = await st(page);
  await touch(cdp, { x: b.x, y: b.y, dy: -160, ms: 250, n: 12 });
  await sleep(400);
  const s = await st(page);
  assert.ok(s.scrollTop > s0.scrollTop + 60, `scrollTop ${s0.scrollTop} -> ${s.scrollTop}`);
  assert.equal(s.ops.length, 0);
  await ctx.close();
});

// 4. Long-press (450 ms) then slide down 48 px -> +45 min (16 px per 15 min); no scroll
await check("hold then slide down moves the time in 15-min steps, 1:1 with the track", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "1"); const s0 = await st(page);
  await page.evaluate(() => (window.__events = []));
  await touch(cdp, { x: b.x, y: b.y, hold: 450, dy: 50, ms: 700, n: 25 });
  const s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "1").time, 8.5 * 3600 + 45 * 60);
  assert.equal(s.scrollTop, s0.scrollTop, "no scroll during an armed drag");
  assert.ok(s.events.some((e) => e.type === "arm"), "armed by long-press");
  assert.deepEqual(s.ops.at(-1), { op: "move", day: "1", key: "1", time: 9.25 * 3600 });
  await ctx.close();
});

// 5. Hold, then sideways: temperature (axis lock: a little vertical wobble does nothing to time)
await check("hold then sideways with vertical wobble: temperature only (axis lock)", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "2");
  const path = Array.from({ length: 30 }, (_, i) => [(i + 1) * 2.4, Math.sin(i / 2) * 6]); // ±6 px wobble
  await touch(cdp, { x: b.x, y: b.y, hold: 450, path, ms: 1500 });
  const s = await st(page); const p = s.setpoints.find((q) => q.key === "2");
  assert.equal(p.time, 12 * 3600); assert.ok(p.temp > 19, `temp ${p.temp}`);
  assert.equal(s.ops.length, 1);
  await ctx.close();
});

// 6. Drag away to cancel: slide right then move 100 px down -> release -> no op, value restored
await check("drag far off-axis then release cancels", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "1");
  const path = [...Array.from({ length: 20 }, (_, i) => [(i + 1) * 3, 0]), ...Array.from({ length: 12 }, (_, i) => [60, (i + 1) * 9])];
  await touch(cdp, { x: b.x, y: b.y, path, ms: 1200, keepDown: true });
  await page.screenshot({ path: join(shots, "cancel-zone-360.png") });
  await endTouch(cdp); await sleep(200);
  const s = await st(page);
  assert.equal(s.ops.length, 0); assert.equal(s.setpoints.find((p) => p.key === "1").temp, 18);
  assert.ok(s.events.some((e) => e.type === "cancel"));
  await ctx.close();
});

// 7. Mid-drag screenshots (magnifier above the finger) + the hold state
await check("screenshots: mid-drag temp, mid-drag time, after commit (toast)", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "1");
  await touch(cdp, { x: b.x, y: b.y, dx: 75, ms: 1400, n: 40, keepDown: true });
  await page.screenshot({ path: join(shots, "drag-temp-360.png") });
  await endTouch(cdp); await sleep(250);
  await page.screenshot({ path: join(shots, "after-commit-toast-360.png") });
  const c = await chipAt(page, "2");
  await touch(cdp, { x: c.x, y: c.y, hold: 450, dy: -64, ms: 800, n: 20, keepDown: true });
  await page.screenshot({ path: join(shots, "drag-time-360.png") });
  await endTouch(cdp); await sleep(200);
  const s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "2").time, 11 * 3600, "chip hold + 64 px up = -1 h");
  await ctx.close();
});

// 8. Edge auto-scroll while moving a time
await check("time drag near the scroller edge auto-scrolls and keeps the finger mapping", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "2");
  const box = await page.evaluate(() => document.querySelector("setpoint-timeline").scroller.getBoundingClientRect().toJSON());
  const s0 = await st(page);
  const target = box.bottom - 12 - b.y;
  await touch(cdp, { x: b.x, y: b.y, hold: 450, dy: target, ms: 500, n: 15, keepDown: true });
  await sleep(700);
  await endTouch(cdp); await sleep(200);
  const s = await st(page);
  assert.ok(s.scrollTop > s0.scrollTop + 40, `auto-scrolled ${s0.scrollTop} -> ${s.scrollTop}`);
  const t = s.setpoints.find((p) => p.key === "2").time;
  assert.ok(t > 12 * 3600 + 3600 && t <= 17 * 3600 - 900, `time ${t / 3600}h within bounds`);
  results.push(["INFO", `auto-scroll: ${Math.round(s.scrollTop - s0.scrollTop)} px in 0.7 s; time 12:00 -> ${t / 3600} h`]);
  await ctx.close();
});

// 9. Clamping against the neighbour: cannot pass the next setpoint (stops 15 min before), one heavy haptic
await check("time cannot cross a neighbour; heavy haptic once at the limit", async () => {
  const { ctx, page, cdp } = await phone();
  const b = await bubbleAt(page, "0");
  await page.evaluate(() => (window.__events = []));
  await touch(cdp, { x: b.x, y: b.y, hold: 450, dy: 200, ms: 900, n: 30 });
  const s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "0").time, 8.25 * 3600);
  assert.equal(s.events.filter((e) => e.kind === "heavy").length, 1);
  await ctx.close();
});

// 10. Mouse: drag immediately (no hold), axis by dominance, Escape cancels
await check("mouse: immediate drag, 12 px/step; Escape cancels", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage(); await page.goto(url);
  await page.waitForFunction(() => document.querySelector("setpoint-timeline")?.shadowRoot?.querySelector(".bubble")); await sleep(200);
  const b = await bubbleAt(page, "3");
  await page.mouse.move(b.x, b.y); await page.mouse.down();
  await page.mouse.move(b.x + 40, b.y, { steps: 40 });
  await page.screenshot({ path: join(shots, "drag-temp-mouse-1280.png") });
  await page.mouse.up(); await sleep(100);
  let s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "3").temp, 23, "40 px - 3 px slop = 37 px -> 3 steps at 12 px");
  await page.mouse.move(b.x + 0, b.y); // bubble moved; re-measure
  const b2 = await bubbleAt(page, "3");
  await page.mouse.move(b2.x, b2.y); await page.mouse.down(); await page.mouse.move(b2.x, b2.y + 50, { steps: 20 });
  await page.keyboard.press("Escape"); await page.mouse.up(); await sleep(100);
  s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "3").time, 17 * 3600);
  assert.equal(s.ops.length, 1);
  await ctx.close();
});

// 11. Keyboard + undo: arrows on the bubble's range input; presses within 1.2 s merge into one undo entry
await check("keyboard: arrows step 0.5 C, merged into one undo entry; Ctrl+Z restores", async () => {
  const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
  const page = await ctx.newPage(); await page.goto(url);
  await page.waitForFunction(() => document.querySelector("setpoint-timeline")?.shadowRoot?.querySelector(".bubble")); await sleep(200);
  await page.evaluate(() => document.querySelector("setpoint-timeline").shadowRoot.querySelectorAll(".bubble input")[1].focus());
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await page.screenshot({ path: join(shots, "keyboard-focus-768.png") });
  let s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "1").temp, 19.5);
  assert.equal(s.undo, 1, "three presses, one undo entry");
  await page.evaluate(() => document.activeElement?.blur?.() ?? document.querySelector("setpoint-timeline").shadowRoot.activeElement?.blur());
  await page.keyboard.press("Control+z"); await sleep(50);
  s = await st(page);
  assert.equal(s.setpoints.find((p) => p.key === "1").temp, 18); assert.equal(s.ops.length, 0);
  await ctx.close();
});

// 12. Page still scrolls with a swipe that starts on the timeline background when the timeline is at its end
await check("dark mode + reduced motion tablet render; page scrolls from outside the timeline", async () => {
  const { ctx, page, cdp } = await phone({ viewport: { width: 768, height: 1024 }, colorScheme: "dark", reducedMotion: "reduce" });
  const b = await bubbleAt(page, "3");
  await touch(cdp, { x: b.x, y: b.y, hold: 450, dx: -50, ms: 900, n: 25, keepDown: true });
  await page.screenshot({ path: join(shots, "drag-temp-dark-768.png") });
  await endTouch(cdp); await sleep(150);
  const s0 = await st(page);
  await touch(cdp, { x: 380, y: 60, dy: -300, ms: 250, n: 12 }); await sleep(400);
  const s = await st(page);
  assert.ok(s.pageY > s0.pageY + 50, `page scrolled ${s0.pageY} -> ${s.pageY}`);
  await ctx.close();
});

// 13. Idle screenshots at 360 / 1280
await check("idle screenshots", async () => {
  const { ctx, page } = await phone(); await page.screenshot({ path: join(shots, "idle-360.png") }); await ctx.close();
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 860 } }); const p2 = await c2.newPage(); await p2.goto(url); await sleep(300);
  await p2.screenshot({ path: join(shots, "idle-1280.png") }); await c2.close();
});

await browser.close(); server.close();
for (const r of results) console.log(r.join("  "));
process.exit(results.some((r) => r[0] === "FAIL") ? 1 : 0);
