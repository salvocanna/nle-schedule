// Feel measurements for the combined prototype.
//   node measure/feel.mjs chromium   (real touch events via CDP, CPU throttled 4x)
//   node measure/feel.mjs webkit     (synthetic pointer events; no throttling API)
// Needs the static server: python3 -m http.server 8731 --bind 127.0.0.1 (from combined/).
// Writes results/<browser>.json and prints a summary.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, webkit } = require("../../../../../frontend/node_modules/playwright-core");

const which = process.argv[2] ?? "chromium";
const THROTTLE = which === "chromium" ? Number(process.env.THROTTLE ?? 4) : 1;
// PAGE=http://127.0.0.1:8732/docs/card/design-v4/combined/measure/real.html measures the built production card instead.
const PAGE = process.env.PAGE ?? "http://127.0.0.1:8731/index.html?w=1000&now=1:07:10&theme=light&controls=0";
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;

const browser = which === "chromium"
  ? await chromium.launch({ executablePath: CHROME, headless: true, args: ["--disable-gpu-vsync=false"] })
  : await webkit.launch({ headless: true });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: which === "chromium",
  reducedMotion: process.env.REDUCED ? "reduce" : "no-preference",
});
const page = await ctx.newPage();
await page.goto(PAGE);
await page.waitForFunction(() => window.card);
await page.waitForTimeout(300);
let cdp = null;
if (which === "chromium") {
  cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
}

// ---------- in-page recorder ----------
await page.evaluate(() => {
  const card = window.card;
  const sr = card.shadowRoot;
  const R = (window.__rec = { frames: [], probe: [], loaf: [], finger: null, on: false });
  window.addEventListener("pointermove", (e) => (R.finger = { x: e.clientX, y: e.clientY, t: e.timeStamp }), { capture: true });
  window.addEventListener("pointerdown", (e) => (R.finger = { x: e.clientX, y: e.clientY, t: e.timeStamp }), { capture: true });
  const loop = (t) => { if (R.on) R.frames.push(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (R.on) R.loaf.push({ d: Math.round(e.duration), block: Math.round(e.blockingDuration), render: Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), style: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts: (e.scripts || []).map((s) => `${s.invoker}:${s.sourceFunctionName}:${Math.round(s.duration)}`) }); }).observe({ type: "long-animation-frame", buffered: false });
  } catch {}
  // main-thread cost of the card's own per-frame work (JS + forced style, if any)
  R.cost = [];
  const orig = card.frame.bind(card);
  card.frame = (dt, now) => { const t0 = performance.now(); const r = orig(dt, now); if (R.on) R.cost.push(performance.now() - t0); return r; };
  card.onFrame = (info) => {
    if (!R.on) return;
    let h = null;
    if (info.uid !== null && info.handle) {
      const v = card.vis.get(info.uid);
      if (v?.el) { const r = v.el.getBoundingClientRect(); h = { x: r.left + 22, y: r.top + 22 }; }
    }
    R.probe.push({ t: info.t, kind: info.kind, q: info.q, finger: R.finger && { ...R.finger }, h, scrollY: window.scrollY });
  };
  window.__stage = () => { const r = sr.querySelector(".stage").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; };
  window.__handles = () => [...card.vis.values()].filter((v) => !v.ghost && v.day === card.active).map((v) => {
    const r = v.el.getBoundingClientRect(); return { uid: v.uid, x: r.left + 22, y: r.top + 22, time: v.time.target, temp: v.temp.target };
  });
});
const rec = {
  start: () => page.evaluate(() => { const R = window.__rec; R.frames = []; R.probe = []; R.loaf = []; R.cost = []; R.on = true; }),
  stop: () => page.evaluate(() => { const R = window.__rec; R.on = false; return { frames: R.frames, probe: R.probe, loaf: R.loaf, cost: R.cost }; }),
};
const state = () => page.evaluate(() => ({ work: window.card.work[window.card.active].map((s) => [s.time, s.temp]), scrollY: window.scrollY, sel: window.card.selected, mode: window.card.mode, g: window.card.g.kind, active: window.card.active }));

// ---------- input ----------
let tid = 1;
async function touch(type, x, y) {
  if (cdp) {
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: tid }] });
  } else {
    // WebKit: synthetic pointer events on the element under the point (no browser scroll arbitration).
    await page.evaluate(([type, x, y]) => {
      const map = { touchStart: "pointerdown", touchMove: "pointermove", touchEnd: "pointerup" };
      const W = window;
      if (type === "touchStart") {
        let el = document.elementFromPoint(x, y);
        while (el?.shadowRoot) { const inner = el.shadowRoot.elementFromPoint(x, y); if (!inner || inner === el) break; el = inner; }
        W.__tgt = el;
      }
      const ev = new PointerEvent(map[type], { pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true, composed: true, cancelable: true, buttons: type === "touchEnd" ? 0 : 1 });
      W.__tgt?.dispatchEvent(ev);
      if (type === "touchEnd") W.__tgt?.dispatchEvent(new MouseEvent("click", { clientX: x, clientY: y, bubbles: true, composed: true }));
    }, [type, x, y]);
  }
}
const FRAME = 16;
async function path(points, dt = FRAME) {
  for (const [x, y] of points) { await touch("touchMove", x, y); await page.waitForTimeout(dt); }
}
async function tap(x, y, jitter = 0) {
  await touch("touchStart", x, y);
  await page.waitForTimeout(40);
  if (jitter) await touch("touchMove", x + jitter, y - jitter);
  await page.waitForTimeout(40);
  await touch("touchEnd", x + jitter, y);
  await page.waitForTimeout(30);
}
const settle = (ms = 900) => page.waitForTimeout(ms);
async function click(sel) {
  const box = await page.evaluate((sel) => { const r = window.card.shadowRoot.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  await tap(box.x, box.y);
  return box;
}

// ---------- analysis ----------
function frameStats(frames, cost) {
  const d = [];
  for (let i = 1; i < frames.length; i++) d.push(frames[i] - frames[i - 1]);
  if (!d.length) return null;
  const s = [...d].sort((a, b) => a - b);
  const pct = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const c = cost && cost.length ? [...cost].sort((a, b) => a - b) : null;
  const cs = c ? { renderMsP50: +c[Math.floor(c.length / 2)].toFixed(2), renderMsP95: +c[Math.floor(c.length * 0.95)].toFixed(2), renderMsMax: +c[c.length - 1].toFixed(2) } : {};
  return { ...cs, frames: d.length, p50: +pct(0.5).toFixed(1), p95: +pct(0.95).toFixed(1), max: +s[s.length - 1].toFixed(1), over20ms: d.filter((x) => x > 20).length, over34ms: d.filter((x) => x > 34).length };
}
function lagStats(probe, axis) {
  // offset between finger and handle, relative to the offset when the finger landed
  const rows = probe.filter((p) => p.h && p.finger);
  if (!rows.length) return null;
  const k = axis;
  const base = rows[0].h[k] - rows[0].finger[k];
  const lag = rows.filter((p) => p.kind === (k === "y" ? "temp" : "time")).map((p) => Math.abs(p.h[k] - p.finger[k] - base));
  const pre = rows.filter((p) => p.kind === "pending" || p.kind === "armed").map((p) => Math.abs(p.h[k] - p.finger[k] - base));
  // biggest frame-to-frame handle jump minus the finger's own move (a "jump" the finger didn't make)
  let jump = 0;
  for (let i = 1; i < rows.length; i++) {
    const dh = rows[i].h[k] - rows[i - 1].h[k], df = rows[i].finger[k] - rows[i - 1].finger[k];
    if (rows[i].kind === rows[i - 1].kind || rows[i - 1].kind === "pending" || rows[i - 1].kind === "armed") jump = Math.max(jump, Math.abs(dh - df));
  }
  const s = [...lag].sort((a, b) => a - b);
  return { frames: lag.length, medianPx: +(s[Math.floor(s.length / 2)] ?? 0).toFixed(2), maxPx: +(s[s.length - 1] ?? 0).toFixed(2), preLockMaxPx: +Math.max(0, ...pre).toFixed(2), maxUnfollowedJumpPx: +jump.toFixed(2) };
}
function stepStats(probe) {
  const qs = probe.filter((p) => p.q !== null).map((p) => p.q);
  const changes = [];
  for (let i = 1; i < qs.length; i++) if (qs[i] !== qs[i - 1]) changes.push(+(qs[i] - qs[i - 1]).toFixed(3));
  return { changes: changes.length, distinctSizes: [...new Set(changes)], first: qs[0], last: qs[qs.length - 1] };
}

const results = { browser: which, throttle: THROTTLE, ua: await page.evaluate(() => navigator.userAgent), scenarios: {} };
const S = results.scenarios;
async function scenario(name, fn) {
  try { S[name] = await fn(); } catch (e) { S[name] = { error: String(e.stack || e) }; }
  console.log(name, JSON.stringify(S[name]));
}

// Make sure the card is in view and the page can scroll.
await page.evaluate(() => window.scrollTo(0, 0));
const rowCenter = async (d) => page.evaluate((d) => { const r = window.card.shadowRoot.querySelectorAll(".row")[d].getBoundingClientRect(); return { x: r.left + r.width * 0.6, y: r.top + r.height / 2 }; }, d);

await scenario("open_day", async () => {
  const r = await rowCenter(1);
  await rec.start(); await tap(r.x, r.y); await settle(1000);
  const out = await rec.stop();
  return { ...frameStats(out.frames, out.cost), loaf: out.loaf.length, state: (await state()).mode };
});
await scenario("close_day", async () => {
  await rec.start(); await click(".back"); await settle(1000);
  const out = await rec.stop();
  return { ...frameStats(out.frames, out.cost), loaf: out.loaf.length, state: (await state()).mode };
});
await scenario("interrupt_open_then_back", async () => {
  const r = await rowCenter(2);
  await rec.start();
  await tap(r.x, r.y);
  await page.waitForTimeout(110);
  const p1 = await page.evaluate(() => ({ x: window.card.morph.x, v: window.card.morph.v }));
  await click(".back");
  const p2 = await page.evaluate(() => ({ x: window.card.morph.x, v: window.card.morph.v }));
  // sample morph progress each frame to check continuity
  const trace = await page.evaluate(() => new Promise((res) => { const xs = []; const f = () => { xs.push(window.card.morph.x); if (xs.length < 50) requestAnimationFrame(f); else res(xs); }; requestAnimationFrame(f); }));
  await settle(600);
  const out = await rec.stop();
  let maxStep = 0; for (let i = 1; i < trace.length; i++) maxStep = Math.max(maxStep, Math.abs(trace[i] - trace[i - 1]));
  return { ...frameStats(out.frames, out.cost), atInterrupt: p1, afterInterrupt: p2, maxProgressStepPerFrame: +maxStep.toFixed(3), final: (await state()).mode };
});
await scenario("interrupt_close_by_other_day", async () => {
  const r = await rowCenter(3);
  await tap(r.x, r.y); await settle(900);
  await rec.start();
  await click(".back");
  await page.waitForTimeout(120);
  const r5 = await rowCenter(5);
  const before = await page.evaluate(() => ({ p: window.card.morph.x }));
  await tap(r5.x, r5.y);
  const trace = await page.evaluate(() => new Promise((res) => { const xs = []; const f = () => { const C = window.card.chartRect(); xs.push(C.y0); if (xs.length < 60) requestAnimationFrame(f); else res(xs); }; requestAnimationFrame(f); }));
  await settle(400);
  const out = await rec.stop();
  let maxStep = 0; for (let i = 1; i < trace.length; i++) maxStep = Math.max(maxStep, Math.abs(trace[i] - trace[i - 1]));
  return { ...frameStats(out.frames, out.cost), loaf: out.loaf, progressAtInterrupt: +before.p.toFixed(3), chartTopMaxMovePerFramePx: +maxStep.toFixed(2), final: await state() };
});

// Day view of Tuesday for the gesture tests.
async function openTuesday() {
  const st = await state();
  if (st.mode === "day") { await click(".back"); await settle(900); }
  const r = await rowCenter(1); await tap(r.x, r.y); await settle(1000);
}
await openTuesday();
const H = async () => page.evaluate(() => window.__handles());
// the 17:00 21.5 point: alone, roomy on both axes
const pick = async (time) => (await H()).find((h) => h.time === time);

await scenario("tap_with_2px_jitter_selects_without_change", async () => {
  const h = await pick(61200);
  const before = await state();
  await tap(h.x + 3, h.y + 2, 2);
  await settle(300);
  const after = await state();
  return { selected: after.sel === h.uid, valuesUnchanged: JSON.stringify(before.work) === JSON.stringify(after.work) };
});

await scenario("slow_vertical_slide_temp", async () => {
  const h = await pick(61200); // selected now
  const g = await page.evaluate(() => Math.max(window.card.pxPerHalfDegree(), 16));
  await rec.start();
  await touch("touchStart", h.x, h.y);
  const pts = []; for (let i = 1; i <= 120; i++) pts.push([h.x, h.y + i]); // 1 px per frame, downwards: ~60 px/s
  await path(pts);
  await page.waitForTimeout(80);
  await touch("touchEnd", h.x, h.y + 120);
  await settle(700);
  const out = await rec.stop();
  const st = await state();
  return { pxPerStep: +g.toFixed(1), expectedSteps: Math.floor((120 - g * 0.7) / g) + 1, /* first step after 0.7 step of travel (hysteresis), then one per step */ steps: stepStats(out.probe), lag: lagStats(out.probe, "y"), fps: frameStats(out.frames, out.cost), loaf: out.loaf.length, committed: st.work.find((w) => w[0] === 61200) };
});

await scenario("trembling_finger_on_selected_point", async () => {
  const h = await pick(61200);
  const before = await state();
  await rec.start();
  await touch("touchStart", h.x, h.y);
  const pts = []; let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  for (let i = 0; i < 90; i++) pts.push([h.x + rnd() * 3, h.y + rnd() * 3]); // ±3 px for 1.5 s
  await path(pts);
  await touch("touchEnd", h.x, h.y);
  await settle(500);
  const out = await rec.stop();
  const after = await state();
  return { valuesUnchanged: JSON.stringify(before.work) === JSON.stringify(after.work), gestureKinds: [...new Set(out.probe.map((p) => p.kind))], maxHandleWobblePx: +Math.max(0, ...out.probe.filter((p) => p.h).map((p) => Math.hypot(p.h.x - h.x, p.h.y - h.y))).toFixed(2) };
});

await scenario("fast_flick_up_temp", async () => {
  const h = await pick(61200);
  await rec.start();
  await touch("touchStart", h.x, h.y);
  const pts = []; for (let i = 1; i <= 6; i++) pts.push([h.x, h.y - i * 25]);
  await path(pts);
  await touch("touchEnd", h.x, h.y - 150);
  await settle(800);
  const out = await rec.stop();
  return { steps: stepStats(out.probe), lag: lagStats(out.probe, "y"), fps: frameStats(out.frames, out.cost) };
});

await scenario("slow_horizontal_slide_time_unselected", async () => {
  await page.evaluate(() => window.card.select(null)); // zoom back out to the whole day
  await settle(600);
  const h = await pick(23400); // 06:30, not selected
  await rec.start();
  await touch("touchStart", h.x, h.y);
  const pts = []; for (let i = 1; i <= 100; i++) pts.push([h.x + i, h.y + (i % 3) - 1]);
  await path(pts);
  await page.waitForTimeout(60);
  await touch("touchEnd", h.x + 100, h.y);
  await settle(800);
  const out = await rec.stop();
  return { pxPerSlot: +(await page.evaluate(() => Math.max(window.card.pxPerSlot(), 11))).toFixed(1), steps: stepStats(out.probe), lag: lagStats(out.probe, "x"), fps: frameStats(out.frames, out.cost), committedTimes: (await state()).work.map((w) => w[0]) };
});

await scenario("vertical_scroll_starting_on_unselected_point", async () => {
  await click(".back"); await settle(200); await openTuesday();
  await page.evaluate(() => window.scrollTo(0, 0));
  const h = await pick(43200);
  const before = await state();
  await rec.start();
  await touch("touchStart", h.x, h.y);
  const pts = []; for (let i = 1; i <= 20; i++) pts.push([h.x, h.y - i * 9]);
  await path(pts);
  await touch("touchEnd", h.x, h.y - 180);
  await settle(700);
  const out = await rec.stop();
  const after = await state();
  return { pageScrolledPx: after.scrollY - before.scrollY, valuesUnchanged: JSON.stringify(before.work) === JSON.stringify(after.work), selectionUnchanged: before.sel === after.sel, gestureKinds: [...new Set(out.probe.map((p) => p.kind))], note: which === "webkit" ? "synthetic events cannot scroll; only value-safety is meaningful here" : undefined };
});

await scenario("vertical_scroll_starting_on_chart_background", async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  const st = await page.evaluate(() => window.__stage());
  const before = await state();
  const x = st.x + st.w * 0.08, y = st.y + 140;
  await touch("touchStart", x, y);
  const pts = []; for (let i = 1; i <= 20; i++) pts.push([x, y - i * 9]);
  await path(pts);
  await touch("touchEnd", x, y - 180);
  await settle(500);
  const after = await state();
  return { pageScrolledPx: after.scrollY - before.scrollY, valuesUnchanged: JSON.stringify(before.work) === JSON.stringify(after.work) };
});

await scenario("hold_then_slide_temp_unselected", async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  await page.evaluate(() => window.card.select(null));
  const h = await pick(81000); // 22:30
  const before = await state();
  await rec.start();
  await touch("touchStart", h.x, h.y);
  // a resting finger trembles while holding
  for (let i = 0; i < 24; i++) { await touch("touchMove", h.x + (i % 2 ? 1.5 : -1.5), h.y + (i % 3) - 1); await page.waitForTimeout(16); }
  const pts = []; for (let i = 1; i <= 60; i++) pts.push([h.x, h.y - i]);
  await path(pts);
  await touch("touchEnd", h.x, h.y - 60);
  await settle(700);
  const out = await rec.stop();
  const after = await state();
  return { pageScrolledPx: after.scrollY - before.scrollY, kinds: [...new Set(out.probe.map((p) => p.kind))], steps: stepStats(out.probe), lag: lagStats(out.probe, "y"), fps: frameStats(out.frames, out.cost) };
});

await scenario("grab_point_during_release_spring", async () => {
  const h = await pick(61200);
  await page.evaluate((u) => window.card.select(u), h.uid);
  await touch("touchStart", h.x, h.y);
  await path([[h.x, h.y - 20], [h.x, h.y - 40], [h.x, h.y - 60]]);
  await touch("touchEnd", h.x, h.y - 60);
  await page.waitForTimeout(40); // release spring in flight
  const mid = await page.evaluate((u) => { const v = window.card.vis.get(u); return { offY: v.offY.x, vy: v.offY.v }; }, h.uid);
  const hp = (await H()).find((x) => x.uid === h.uid);
  await rec.start();
  await touch("touchStart", hp.x, hp.y);
  const pts = []; for (let i = 1; i <= 30; i++) pts.push([hp.x, hp.y + i]);
  await path(pts);
  await touch("touchEnd", hp.x, hp.y + 30);
  await settle(700);
  const out = await rec.stop();
  return { springAtGrab: { offY: +mid.offY.toFixed(2), v: +mid.vy.toFixed(1) }, lag: lagStats(out.probe, "y"), fps: frameStats(out.frames, out.cost) };
});

await scenario("selection_zoom_interrupted_by_other_point", async () => {
  await page.evaluate(() => window.card.select(null));
  await settle(600);
  const hs = await H();
  const a = hs.find((h) => h.time === 48600), b = hs.find((h) => h.time === 54900);
  await rec.start();
  await tap(a.x, a.y);
  await page.waitForTimeout(70);
  const mid = await page.evaluate(() => ({ k: window.card.kx.x, kv: window.card.kx.v }));
  const b2 = (await H()).find((h) => h.uid === b.uid);
  await tap(b2.x, b2.y);
  // per-frame movement of every handle: continuity check
  const trace = await page.evaluate(() => new Promise((res) => { const fr = []; const f = () => { fr.push(window.__handles().map((h) => h.x)); if (fr.length < 40) requestAnimationFrame(f); else res(fr); }; requestAnimationFrame(f); }));
  await settle(500);
  const out = await rec.stop();
  let maxMove = 0; for (let i = 1; i < trace.length; i++) for (let j = 0; j < trace[i].length; j++) maxMove = Math.max(maxMove, Math.abs(trace[i][j] - trace[i - 1][j]));
  const st = await state();
  return { zoomAtInterrupt: { k: +mid.k.toFixed(3), v: +mid.kv.toFixed(2) }, selectedSecond: st.sel === b.uid, maxHandleMovePerFramePx: +maxMove.toFixed(2), fps: frameStats(out.frames, out.cost) };
});

await scenario("swipe_to_next_day", async () => {
  const st = await page.evaluate(() => window.__stage());
  await page.evaluate(() => window.card.select(null));
  const before = (await state()).active;
  // start on empty chart, as far from every point as possible
  const hs = await H();
  let best = null;
  for (let fx = 0.3; fx <= 0.8; fx += 0.05) for (let yy = 90; yy <= 240; yy += 10) {
    const x = st.x + st.w * fx, y = st.y + yy;
    const d = Math.min(...hs.map((h) => Math.hypot(h.x - x, h.y - y)));
    if (!best || d > best.d) best = { x, y, d };
  }
  const { x, y } = best;
  await rec.start();
  await touch("touchStart", x, y);
  const pts = []; for (let i = 1; i <= 12; i++) pts.push([x - i * 14, y + 1]);
  await path(pts);
  await touch("touchEnd", x - 168, y);
  await settle(900);
  const out = await rec.stop();
  return { from: before, to: (await state()).active, fps: frameStats(out.frames, out.cost) };
});

await scenario("sheet_open_interrupted_close", async () => {
  await rec.start();
  await page.evaluate(() => window.card.openSheet(true));
  await page.waitForTimeout(90);
  const openPart = await rec.stop();
  const mid = await page.evaluate(() => ({ x: window.card.sheetS.x, v: window.card.sheetS.v }));
  await rec.start();
  await page.evaluate(() => window.card.openSheet(false));
  const trace = await page.evaluate(() => new Promise((res) => { const xs = []; const f = () => { xs.push(window.card.sheetS.x); if (xs.length < 40) requestAnimationFrame(f); else res(xs); }; requestAnimationFrame(f); }));
  const out = await rec.stop();
  let maxStep = 0; for (let i = 1; i < trace.length; i++) maxStep = Math.max(maxStep, Math.abs(trace[i] - trace[i - 1]));
  return { openFps: frameStats(openPart.frames), loafOpen: openPart.loaf, loafClose: out.loaf, atInterrupt: { x: +mid.x.toFixed(3), v: +mid.v.toFixed(2) }, firstFrameAfter: +trace[0].toFixed(3), maxStepPerFrame: +maxStep.toFixed(3), fps: frameStats(out.frames, out.cost) };
});

await scenario("keyboard_only", async () => {
  await page.evaluate(() => { const c = window.card; c.select(null); });
  const before = await state();
  // Tab order: back, prev, next... then the day's points. Focus the first point directly, then use keys.
  await page.evaluate(() => { const c = window.card; const v = [...c.vis.values()].filter((v) => !v.ghost && v.day === c.active).sort((a, b) => a.time.target - b.time.target)[0]; v.el.focus(); });
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  const after = await state();
  const aria = await page.evaluate(() => { const el = window.card.shadowRoot.activeElement; return { role: el?.getAttribute("role"), text: el?.getAttribute("aria-valuetext") }; });
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
  await page.waitForTimeout(700);
  return { first: { before: before.work[0], after: after.work[0] }, aria, afterEscape: (await state()).mode };
});

await scenario("ops_are_valid", async () => page.evaluate(async () => {
  const c = window.card;
  const sh = c.shadowRoot.querySelector(".sheet .body");
  if (window.__calls) {
    // Production card: the ops go to the (mocked) preview service; local validation errors show as .err.
    c.openSheet(true);
    await new Promise((r) => setTimeout(r, 50));
    const ops = window.__calls.at(-1)?.service_data.changes ?? [];
    const err = sh.querySelector(".err")?.textContent ?? null;
    c.openSheet(false);
    return { ops: ops.length, kinds: [...new Set(ops.map((o) => o.op))], error: err, serviceCalls: window.__calls.length };
  }
  c.openSheet(true);
  const txt = sh.querySelector("pre")?.textContent ?? "";
  c.openSheet(false);
  const ops = JSON.parse(txt || "{\"ops\":[]}").ops;
  return { ops: ops.length, kinds: [...new Set(ops.map((o) => o.op))], error: sh.querySelector("p")?.textContent ?? null };
}));

writeFileSync(new URL(`../results/${process.env.OUT ?? ""}${which}${process.env.REDUCED ? "-reduced" : ""}.json`, import.meta.url), JSON.stringify(results, null, 1));
await browser.close();
