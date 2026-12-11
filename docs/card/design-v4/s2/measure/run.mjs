// Feel measurements for the s2 prototype.
//   node measure/run.mjs [chromium|webkit|all]      (serve.mjs must be running on :4782)
// Chromium: real touch input through CDP (Input.dispatchTouchEvent), 4x CPU throttling,
// 390x844 @2x, isMobile. WebKit (Playwright's desktop WebKit): no CDP and no touch-move
// injection, so gestures are synthetic PointerEvents (pointerType "touch") dispatched
// one per animation frame inside the page; no CPU throttling is available there.
// Results: measure/results-<engine>.json (raw per-frame samples + summary).
import { chromium, webkit } from "../../../../../frontend/node_modules/playwright-core/index.mjs";
import { writeFileSync } from "node:fs";

const PAGE = "http://localhost:4782/index.html?now=0,10:00&theme=light";
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const out = new URL("./", import.meta.url).pathname;
const which = process.argv[2] || "all";
const THROTTLE = Number(process.env.THROTTLE || 4);

// ---------- in-page instrumentation ----------
const INIT = () => {
  const rec = { on: false, frames: [], loaf: [] };
  window.__rec = rec;
  const tick = (t) => {
    if (rec.on) rec.frames.push(t);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (rec.on) rec.loaf.push({ d: e.duration, block: e.blockingDuration });
    }).observe({ type: "long-animation-frame", buffered: false });
  } catch {}
  window.__frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  window.__card = () => window.__s2.card;
  // Synthetic touch path (used for WebKit): one pointer event per frame, measured the frame after.
  window.__synth = async (day, start, steps, opts = {}) => {
    const card = window.__s2.card;
    const layer = card.shadowRoot.querySelectorAll(".layer")[day];
    const id = 7;
    const mk = (type, x, y) => new PointerEvent(type, { pointerId: id, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
    const fr = () => new Promise((r) => requestAnimationFrame(() => r()));
    let x = start.x, y = start.y;
    layer.dispatchEvent(mk("pointerdown", x, y));
    const samples = [];
    if (opts.holdMs) {
      const t0 = performance.now();
      while (performance.now() - t0 < opts.holdMs) {
        await fr();
        if (opts.trembleHold) {
          const jx = (Math.random() - 0.5) * 2 * opts.trembleHold, jy = (Math.random() - 0.5) * 2 * opts.trembleHold;
          layer.dispatchEvent(mk("pointermove", start.x + jx, start.y + jy));
        }
      }
    }
    for (const s of steps) {
      x += s.dx || 0;
      y += s.dy || 0;
      if (s.abs) ({ x, y } = s.abs);
      layer.dispatchEvent(mk("pointermove", x, y));
      await fr();
      const st = card.debugState();
      const b = opts.key != null ? card.debugBubble(day, opts.key) : null;
      samples.push({ t: performance.now(), fx: x, fy: y, bx: b?.x, by: b?.y, temp: b?.temp, time: b?.time, phase: st.g, axis: st.axis, cur: st.cur });
    }
    layer.dispatchEvent(mk(opts.cancel ? "pointercancel" : "pointerup", x, y));
    return samples;
  };
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stats = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { n: s.length, mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +s[s.length - 1].toFixed(2) };
};
const frameStats = (frames, loaf) => {
  const d = frames.slice(1).map((t, i) => t - frames[i]);
  return { deltas: stats(d), over20ms: d.filter((x) => x > 20).length, over33ms: d.filter((x) => x > 33.4).length, droppedEst: d.reduce((a, x) => a + Math.max(0, Math.round(x / 16.67) - 1), 0), longAnimFrames: loaf.length, loafMax: loaf.length ? Math.max(...loaf.map((l) => l.d)) : 0 };
};

async function engine(name) {
  const isC = name === "chromium";
  const browser = isC ? await chromium.launch({ executablePath: CHROME, headless: true }) : await webkit.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: isC });
  const R = { engine: name, throttle: isC ? THROTTLE : 1, input: isC ? "CDP Input.dispatchTouchEvent (real touch pipeline)" : "synthetic PointerEvent(touch), one per frame", scenarios: {} };

  async function fresh() {
    const page = await ctx.newPage();
    await page.addInitScript(INIT);
    await page.goto(PAGE);
    await page.waitForFunction(() => window.__s2 && window.__s2.card.debugHead(0).y > 0);
    await sleep(800); // let load-time work (first paint, JIT) finish: nobody taps within 100 ms of load
    let cdp = null;
    if (isC) {
      cdp = await ctx.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
      await cdp.send("Performance.enable");
    }
    const touch = async (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
    const rec = async (on) => page.evaluate((on) => { if (on) { __rec.frames = []; __rec.loaf = []; } __rec.on = on; return on ? null : { frames: __rec.frames, loaf: __rec.loaf }; }, on);
    const layout = async () => {
      if (!cdp) return null;
      const m = (await cdp.send("Performance.getMetrics")).metrics;
      const g = (k) => m.find((x) => x.name === k)?.value;
      return { layouts: g("LayoutCount"), styles: g("RecalcStyleCount") };
    };
    const tapHead = async (i) => {
      const p = await page.evaluate((i) => __card().debugHead(i), i);
      if (isC) {
        await touch("touchStart", p.x, p.y);
        await sleep(60);
        await touch("touchEnd");
      } else await page.evaluate((i) => __card().shadowRoot.querySelectorAll(".head")[i].click(), i);
    };
    const openMon = async () => {
      await tapHead(0);
      await sleep(900);
    };
    const bubble = (key) => page.evaluate((k) => __card().debugBubble(0, k), key);
    return { page, cdp, touch, rec, layout, tapHead, openMon, bubble };
  }

  // Drive a path with real CDP touches (Chromium): measure the bubble after each move's frame.
  async function cdpPath(P, key, start, steps, { holdMs = 0, measure = true, paceMs = 16.7, trembleHold = 0 } = {}) {
    await P.touch("touchStart", start.x, start.y);
    if (holdMs && trembleHold) {
      const t0 = Date.now();
      while (Date.now() - t0 < holdMs) {
        await P.touch("touchMove", start.x + (Math.random() - 0.5) * 2 * trembleHold, start.y + (Math.random() - 0.5) * 2 * trembleHold);
        await sleep(16);
      }
    } else if (holdMs) await sleep(holdMs);
    let x = start.x, y = start.y;
    const samples = [];
    for (const s of steps) {
      x += s.dx || 0;
      y += s.dy || 0;
      const t0 = Date.now();
      await P.touch("touchMove", x, y);
      if (measure) {
        const r = await P.page.evaluate(async (k) => {
          await __frame();
          const st = __card().debugState();
          const b = __card().debugBubble(0, k);
          return { bx: b?.x, by: b?.y, temp: b?.temp, time: b?.time, phase: st.g, axis: st.axis, cur: st.cur, scrollY: window.scrollY };
        }, key);
        samples.push({ fx: x, fy: y, ...r });
      } else await sleep(Math.max(0, paceMs - (Date.now() - t0)));
    }
    await P.touch("touchEnd");
    return samples;
  }
  const path = async (P, key, start, steps, opts = {}) =>
    isC ? cdpPath(P, key, start, steps, opts) : P.page.evaluate(([k, s, st, o]) => __synth(0, s, st, { ...o, key: k }), [key, start, steps, { holdMs: opts.holdMs || 0, trembleHold: opts.trembleHold || 0 }]);

  // lag: |(finger − bubble) − (finger − bubble at activation)| on the dragged axis, px
  const lagOf = (samples, axis) => {
    const act = samples.findIndex((s) => s.phase === "drag");
    if (act < 0) return null;
    const off = axis === "x" ? samples[act].fx - samples[act].bx : samples[act].fy - samples[act].by;
    const lags = samples.slice(act).filter((s) => s.phase === "drag" && s.bx != null).map((s) => Math.abs((axis === "x" ? s.fx - s.bx : s.fy - s.by) - off));
    // jump at activation: bubble displacement between the frame before and the activation frame
    const prev = samples[act - 1];
    const jump = prev ? Math.hypot(samples[act].bx - prev.bx, samples[act].by - prev.by) : 0;
    return { lag: stats(lags), activationJumpPx: +jump.toFixed(2), activatedAfterSamples: act };
  };

  // ---- 1. open transition: frame timing + layout counts
  {
    const P = await fresh();
    const l0 = await P.layout();
    await P.rec(true);
    await P.tapHead(0);
    await sleep(900);
    const r = await P.rec(false);
    const l1 = await P.layout();
    R.scenarios.openDay = { ...frameStats(r.frames, r.loaf), layoutsDuring: l1 ? l1.layouts - l0.layouts : null, styleRecalcs: l1 ? l1.styles - l0.styles : null, frames: r.frames.length };
    await P.page.close();
  }
  // ---- 2. interrupted transitions: open → close after 120 ms; open Mon → open Tue after 150 ms
  for (const [label, a, b, wait] of [["interruptOpenClose", 0, 0, 120], ["interruptSwitchDay", 0, 1, 150]]) {
    const P = await fresh();
    await P.page.evaluate(() => {
      window.__rows = [];
      const f = () => { window.__rows.push({ t: performance.now(), rows: __card().debugRows() }); if (window.__rows.length < 90) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    await P.tapHead(a);
    await sleep(wait);
    const tInt = await P.page.evaluate(() => performance.now());
    await P.tapHead(b);
    await sleep(1100);
    const rows = await P.page.evaluate(() => window.__rows);
    // Sunday's header position: it moves with every open/close, so it shows any jump
    const ys = rows.map((r) => r.rows[6].top);
    const v = ys.slice(1).map((y, i) => (y - ys[i]) / ((rows[i + 1].t - rows[i].t) / 1000));
    const k = rows.findIndex((r) => r.t >= tInt);
    const around = v.slice(Math.max(0, k - 3), k + 4).map((x) => Math.round(x));
    const acc = v.slice(1).map((x, i) => Math.abs(x - v[i]));
    R.scenarios[label] = {
      interruptAtFrame: k,
      sundayHeaderVelocityAroundInterrupt_pxPerS: around,
      maxFrameToFrameVelocityChange_pxPerS: Math.round(Math.max(...acc)),
      maxStepPx: +Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i]))).toFixed(1),
      openValues: rows.filter((_, i) => i % 3 === 0).map((r) => r.rows.slice(0, 2).map((x) => +x.open.toFixed(3))),
      sundayY: ys.map((y) => +y.toFixed(1)),
    };
    await P.page.close();
  }
  // ---- 3. slow vertical slide on 12:00 (19 °C): hold, then 1 px/frame up 110 px, down 60 px
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("2");
    const steps = [...Array(110).fill({ dy: -1 }), ...Array(60).fill({ dy: 1 })];
    const s = await path(P, "2", { x: b.x, y: b.y }, steps, { holdMs: 320 });
    const st = await P.page.evaluate(() => __card().debugState());
    const curs = s.map((x) => x.cur).filter((x) => x != null);
    const changes = [];
    for (let i = 1; i < s.length; i++) if (s[i].cur !== s[i - 1].cur && s[i - 1].phase === "drag" && s[i].phase === "drag") changes.push({ at: i, from: s[i - 1].cur, to: s[i].cur, fy: s[i].fy });
    const ups = changes.filter((c) => c.to > c.from), downs = changes.filter((c) => c.to < c.from);
    const spacing = ups.slice(1).map((c, i) => Math.abs(c.fy - ups[i].fy));
    R.scenarios.slowTempSlide = {
      pxPerStep: st.pxPerStep,
      changes: changes.length,
      allSteps05: changes.every((c) => Math.abs(Math.abs(c.to - c.from) - 0.5) < 1e-9),
      upSteps: ups.length,
      downSteps: downs.length,
      fingerPxBetweenUpSteps: stats(spacing),
      reversalsWhileMovingOneWay: changes.filter((c, i) => i && (i < ups.length ? c.to < c.from : c.to > c.from)).length,
      valuesSeen: [...new Set(s.filter((x) => x.phase === "drag").map((x) => x.cur))],
      lag: lagOf(s, "y"),
      ops: st.ops,
    };
    await P.page.close();
  }
  // ---- 4. trembling finger: 5 runs; ±4 px jitter during the hold and for 2 s after it
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("2");
    const runs = [];
    for (let run = 0; run < 5; run++) {
      let seed = 7 + run;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 8;
      let jx = 0, jy = 0;
      const steps = Array.from({ length: 120 }, () => {
        const nx = rnd(), ny = rnd();
        const st = { dx: nx - jx, dy: ny - jy };
        jx = nx;
        jy = ny;
        return st;
      });
      const s = await path(P, "2", { x: b.x, y: b.y }, steps, { holdMs: 320, trembleHold: 4 });
      await sleep(300);
      runs.push({ displayed: [...new Set(s.map((x) => x.temp))], phases: [...new Set(s.map((x) => x.phase))] });
    }
    const st = await P.page.evaluate(() => __card().debugState());
    R.scenarios.tremble = { jitterPx: 4, runs: runs.length, framesPerRun: 120, runsWithAValueChange: runs.filter((r) => r.displayed.length > 1).length, opsAfter: st.ops.length, runsDetail: runs };
    await P.page.close();
  }
  // ---- 5. taps: quick tap with 2 px wobble must select, never drag or edit
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("1");
    let ok = 0;
    for (let i = 0; i < 10; i++) {
      await path(P, "1", { x: b.x, y: b.y }, [{ dx: 1, dy: 2 }, { dx: 1, dy: -1 }], { measure: false });
      await sleep(150);
      const st = await P.page.evaluate(() => __card().debugState());
      if (st.ops.length === 0) ok++;
    }
    const st = await P.page.evaluate(() => __card().debugState());
    R.scenarios.tap = { taps: 10, tapsWithoutEdit: ok, opsAfter: st.ops.length };
    await P.page.close();
  }
  // ---- 6. vertical scroll that starts on a bubble (no hold): page must scroll, value must not change
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("3");
    const y0 = await P.page.evaluate(() => scrollY);
    const s = await path(P, "3", { x: b.x, y: b.y }, Array(20).fill({ dy: -12 }), {});
    await sleep(300);
    const y1 = await P.page.evaluate(() => scrollY);
    const st = await P.page.evaluate(() => __card().debugState());
    R.scenarios.scrollFromBubble = { fingerTravelPx: 240, pageScrolledPx: y1 - y0, phases: [...new Set(s.map((x) => x.phase))], ops: st.ops.length, note: isC ? "real touch: browser scroll measured" : "synthetic events cannot scroll WebKit; checks the gesture is released (phase dead) and nothing is edited" };
    await P.page.close();
  }
  // ---- 7. fast horizontal flick on 17:00 (time) + settle; frame timing and layouts during it
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("3");
    const l0 = await P.layout();
    await P.rec(true);
    const s = await path(P, "3", { x: b.x, y: b.y }, Array(6).fill({ dx: 22 }), { measure: false });
    await sleep(800);
    const r = await P.rec(false);
    const l1 = await P.layout();
    const st = await P.page.evaluate(() => __card().debugState());
    R.scenarios.fastFlickTime = { ...frameStats(r.frames, r.loaf), layoutsDuring: l1 ? l1.layouts - l0.layouts : null, ops: st.ops };
    await P.page.close();
  }
  // ---- 8. slow horizontal drag (time) with zoom: per-frame finger-to-bubble lag + frame timing
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("2");
    await P.rec(true);
    const l0 = await P.layout();
    const s = await path(P, "2", { x: b.x, y: b.y }, [...Array(10).fill({ dx: 2 }), ...Array(80).fill({ dx: 1 }), ...Array(40).fill({ dx: -1.5 })], {});
    const l1 = await P.layout();
    const r = await P.rec(false);
    const st = await P.page.evaluate(() => __card().debugState());
    R.scenarios.slowTimeDrag = { lag: lagOf(s, "x"), ...frameStats(r.frames, r.loaf), layoutsDuring: l1 ? l1.layouts - l0.layouts : null, samples: s.length, ops: st.ops, timesSeen: [...new Set(s.map((x) => x.cur))].length };
    await P.page.close();
  }
  // ---- 9. temperature drag frame timing (paced, unmeasured so reads don't perturb frames)
  {
    const P = await fresh();
    await P.openMon();
    const b = await P.bubble("2");
    const l0 = await P.layout();
    await P.rec(true);
    await path(P, "2", { x: b.x, y: b.y }, [...Array(90).fill({ dy: -1.5 }), ...Array(90).fill({ dy: 1.5 })], { holdMs: 300, measure: false });
    await sleep(700);
    const r = await P.rec(false);
    const l1 = await P.layout();
    R.scenarios.tempDragTiming = { ...frameStats(r.frames, r.loaf), layoutsDuring: l1 ? l1.layouts - l0.layouts : null };
    await P.page.close();
  }

  // ---- 10. motion character: overshoot and settle time of an open, normal vs prefers-reduced-motion
  for (const rm of ["no-preference", "reduce"]) {
    const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: rm });
    const page = await c2.newPage();
    await page.addInitScript(INIT);
    await page.goto(PAGE);
    await page.waitForFunction(() => window.__s2 && window.__s2.card.debugHead(0).y > 0);
    await sleep(800);
    const r = await page.evaluate(async () => {
      const ys = [];
      const t0 = performance.now();
      __card().shadowRoot.querySelectorAll(".head")[0].click();
      while (performance.now() - t0 < 1200) {
        await __frame();
        ys.push({ t: performance.now() - t0, y: __card().debugRows()[6].top });
      }
      return ys;
    });
    const y0 = r[0].y, y1 = r[r.length - 1].y;
    const over = Math.max(...r.map((p) => p.y)) - y1;
    const settled = r.find((p, i) => r.slice(i).every((q) => Math.abs(q.y - y1) < 0.5));
    R.scenarios[`openMotion_${rm}`] = { travelPx: +(y1 - y0).toFixed(1), overshootPx: +over.toFixed(1), overshootPct: +((100 * over) / (y1 - y0)).toFixed(1), settleMs: Math.round(settled?.t ?? -1) };
    await c2.close();
  }
  await browser.close();
  writeFileSync(`${out}results-${name}.json`, JSON.stringify(R, null, 1));
  return R;
}

for (const e of which === "all" ? ["chromium", "webkit"] : [which]) {
  const R = await engine(e);
  const brief = Object.fromEntries(
    Object.entries(R.scenarios).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([kk]) => !["sundayY", "openValues", "valuesSeen", "ops"].includes(kk)))]),
  );
  console.log(e, JSON.stringify(brief, null, 1));
}
