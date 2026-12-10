// <setpoint-timeline>: prototype of direct manipulation of schedule setpoints.
// One day, vertical time axis (64 px/h, scrolls), temperature on the horizontal axis
// (a step curve rotated 90 degrees). Each setpoint is a 44 px "bubble" on the curve:
//   - slide sideways            -> temperature, immediately (touch-action: pan-y keeps vertical scroll native)
//   - press and hold (350 ms)   -> bubble lifts; then slide sideways = temperature, up/down = time (axis locked)
//   - hold on the time chip     -> time only
//   - mouse: drag at once (3 px), axis by dominance; Escape cancels
// Temperature uses relative gain (18 px per 0.5 C when slow, up to 2.5x faster when flicked), time is 1:1
// with the track (16 px per 15 min) with edge auto-scroll. Drag far off-axis to cancel.
// Every finished gesture is ONE edit op and ONE undo entry. Nothing is sent anywhere.
// Vanilla JS + shadow DOM to mirror the Lit card; no dependencies.

export const CFG = {
  pxPerHour: 64, stepT: 900, stepC: 0.5, tMin: 9, tMax: 32,
  holdMs: 350, holdSlop: 8, directSlop: 6, mouseSlop: 3, axisLock: 10,
  pxPerStepTouch: 18, pxPerStepMouse: 12, hysteresis: 0.2,
  gainLo: 0.25, gainHi: 1.2, gainMax: 2.5, // px/ms velocity band for acceleration
  cancelTemp: 72, cancelTime: 96, edgeZone: 56, edgeMaxSpeed: 0.7, gutter: 64,
  keyMergeMs: 1200,
};

const DAY = 86400;
const fmtT = (s) => `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
const fmtC = (t) => (Number.isInteger(t) ? `${t}°` : `${t.toFixed(1)}°`);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const color = (t) => { const r = clamp((t - 17) / 6, 0, 1); return `hsl(${(215 - r * 205).toFixed(0)} ${(62 + r * 18).toFixed(0)}% ${(70 - r * 6).toFixed(0)}%)`; };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const log = (ev) => { (window.__events ??= []).push({ ...ev, at: Math.round(performance.now()) }); };

/** HA frontend convention: fire `haptic` on window; HA's companion apps (iOS + Android) turn it into a native
 *  haptic via the external bus. In a plain browser, fall back to navigator.vibrate (Android Chrome only). */
function haptic(kind) {
  log({ type: "haptic", kind });
  window.dispatchEvent(new CustomEvent("haptic", { detail: kind, bubbles: true, composed: true }));
  const inApp = !!(window.externalApp || window.webkit?.messageHandlers?.externalBus);
  if (!inApp && navigator.vibrate) { try { navigator.vibrate(kind === "selection" ? 6 : kind === "heavy" ? 20 : 12); } catch {} }
}

const STYLE = `
:host { display: block; --fg: var(--primary-text-color, #1c1c1e); --muted: var(--secondary-text-color, #6b6b70);
  --bg: var(--card-background-color, #fff); --line: var(--divider-color, rgba(0,0,0,.08)); --accent: var(--primary-color, #03a9f4);
  font: 15px/1.3 system-ui, -apple-system, Roboto, sans-serif; color: var(--fg); }
@media (prefers-color-scheme: dark) { :host { --fg: var(--primary-text-color, #e8e8ea); --muted: var(--secondary-text-color, #9a9aa0);
  --bg: var(--card-background-color, #1c1c1e); --line: var(--divider-color, rgba(255,255,255,.1)); } }
* { box-sizing: border-box; }
.wrap { position: relative; }
.scroller { height: min(60dvh, 560px); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y;
  border-radius: 14px; background: color-mix(in srgb, var(--fg) 3%, var(--bg)); -webkit-user-select: none; user-select: none; }
.track { position: relative; margin: 8px 0; }
.hour { position: absolute; left: 0; width: 100%; border-top: 1px solid var(--line); font-size: 11px; color: var(--muted); text-align: right; padding-right: 8px !important;
  padding: 2px 0 0 8px; font-variant-numeric: tabular-nums; pointer-events: none; }
.bar { position: absolute; left: var(--g); border-radius: 0 10px 10px 0; background: var(--c);
  transition: width 140ms cubic-bezier(.2,.8,.2,1), background-color 140ms; pointer-events: none; }
.bar.carry { opacity: .55; }
.sp { position: absolute; left: 0; right: 0; height: 0; }
.chip { position: absolute; left: 4px; top: -22px; height: 44px; min-width: 56px; padding: 0 6px; display: flex; align-items: center;
  font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--fg); border-radius: 10px; touch-action: pan-y; cursor: ns-resize; }
.chip::before { content: ""; position: absolute; left: 0; right: -100vw; top: 21px; border-top: 2px solid color-mix(in srgb, var(--fg) 25%, transparent); pointer-events: none; }
.chip span { position: relative; background: color-mix(in srgb, var(--fg) 3%, var(--bg)); padding: 0 4px; border-radius: 6px; }
.bubble { position: absolute; top: -22px; width: 44px; height: 44px; margin-left: -22px; border-radius: 22px; touch-action: pan-y;
  display: grid; place-items: center; cursor: ew-resize; -webkit-touch-callout: none; z-index: 1;
  transition: left 140ms cubic-bezier(.2,.8,.2,1), transform 200ms cubic-bezier(.34,1.56,.64,1); }
.bubble > *, .chip > * { pointer-events: none; }
.bubble .dot { width: 40px; height: 32px; border-radius: 16px; background: var(--bg); border: 2px solid var(--c);
  display: grid; place-items: center; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; box-shadow: 0 1px 3px rgba(0,0,0,.2);
  transition: box-shadow 200ms, transform 120ms; }
.bubble.lifted { transform: scale(1.22); z-index: 3; }
.bubble.lifted .dot, .bubble.active .dot { box-shadow: 0 6px 18px rgba(0,0,0,.28); }
.bubble.active { z-index: 3; }
.bubble.tick .dot { transform: scale(1.08); transition: none; }
.bubble.cancel .dot { opacity: .45; border-style: dashed; }
.bubble.pending .dot { animation: hold var(--hold) linear forwards; }
@keyframes hold { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 50%, transparent); } to { box-shadow: 0 0 0 8px color-mix(in srgb, var(--accent) 0%, transparent); } }
.bubble:focus-within .dot, .chip:focus-within span { outline: 3px solid var(--accent); outline-offset: 2px; }
.ghost { position: absolute; top: -18px; width: 36px; height: 36px; margin-left: -18px; border-radius: 18px; border: 2px dashed var(--muted); opacity: 0; pointer-events: none; transition: opacity 120ms; }
.ghost.on { opacity: .6; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0; padding: 0; margin: -1px; pointer-events: none; }
input.sr { opacity: 0; }
.pill { position: absolute; left: 0; top: 0; z-index: 10; pointer-events: none; padding: 8px 14px; border-radius: 16px; background: var(--fg); color: var(--bg);
  font-variant-numeric: tabular-nums; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,.3); opacity: 0; transform-origin: 50% 100%;
  transform: translate(var(--x), var(--y)) scale(.6); transition: opacity 120ms, transform 160ms cubic-bezier(.34,1.56,.64,1); white-space: nowrap; }
.pill.on { opacity: 1; transform: translate(var(--x), var(--y)) scale(1); }
.pill b { display: block; font-size: 28px; line-height: 1.1; }
.pill small { font-size: 12px; opacity: .75; }
.pill.cancel { background: #8e8e93; }
.toast { position: absolute; left: 50%; bottom: 12px; transform: translate(-50%, 20px); opacity: 0; display: flex; gap: 12px; align-items: center;
  padding: 6px 6px 6px 14px; border-radius: 22px; background: var(--fg); color: var(--bg); transition: opacity 160ms, transform 200ms cubic-bezier(.34,1.56,.64,1); font-size: 14px; white-space: nowrap; z-index: 9; }
.toast.on { opacity: 1; transform: translate(-50%, 0); }
.toast button { min-height: 36px; min-width: 64px; border-radius: 18px; border: 0; background: var(--accent); color: #fff; font: inherit; font-weight: 600; }
@media (prefers-reduced-motion: reduce) { .bar, .bubble, .bubble .dot, .pill, .toast { transition: none !important; } .bubble.pending .dot { animation: none; } .bubble.lifted { transform: none; } }
`;

export class SetpointTimeline extends HTMLElement {
  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    this.day = []; this.carry = 17; this.ops = []; this.undo = []; this.redo = [];
    this.g = null; this.els = new Map();
  }

  set schedule({ setpoints, carry }) { this.day = setpoints.map((s) => ({ ...s })); this.carry = carry; this.render(); }
  get state() { return { setpoints: this.day.map((s) => ({ ...s })), ops: [...this.ops], undo: this.undo.length }; }

  connectedCallback() {
    this.root.innerHTML = `<style>${STYLE}</style><div class="wrap"><div class="scroller" part="scroller"><div class="track"></div></div>
      <div class="pill" aria-hidden="true"></div><div class="toast" role="status" aria-live="polite"></div></div>`;
    this.scroller = this.root.querySelector(".scroller");
    this.track = this.root.querySelector(".track");
    this.pill = this.root.querySelector(".pill");
    this.toastEl = this.root.querySelector(".toast");
    this.track.style.height = `${24 * CFG.pxPerHour}px`;
    // Once a drag owns the finger, stop the browser from scrolling (needed after a long-press with pan-y).
    this.scroller.addEventListener("touchmove", (e) => { if (this.g && this.g.state !== "pending" && e.cancelable) e.preventDefault(); }, { passive: false });
    this.addEventListener("contextmenu", (e) => { if (this.g) e.preventDefault(); });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.g && this.g.state !== "pending") { e.preventDefault(); this.end(true); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !this.g) { e.preventDefault(); e.shiftKey ? this.doRedo() : this.doUndo(); }
    });
    new ResizeObserver(() => this.layout()).observe(this.scroller);
    this.render();
    this.scroller.scrollTop = 6 * CFG.pxPerHour - 24;
  }

  // ---------- geometry ----------
  domain() {
    if (this.g?.domain) return this.g.domain; // frozen while dragging: the scale never moves under the finger
    const ts = [this.carry, ...this.day.map((s) => s.temp)];
    let lo = Math.min(...ts) - 2, hi = Math.max(...ts) + 2;
    if (hi - lo < 8) { const m = (hi + lo) / 2; lo = m - 4; hi = m + 4; }
    return [lo, hi];
  }
  xOf(t) {
    const [lo, hi] = this.domain();
    const w = this.scroller.clientWidth - CFG.gutter - 30;
    return CFG.gutter + clamp((t - lo) / (hi - lo), 0, 1) * w;
  }
  yOf(s) { return (s / 3600) * CFG.pxPerHour; }
  sorted() { return [...this.day].sort((a, b) => a.time - b.time); }
  bounds(key) {
    const s = this.sorted(); const i = s.findIndex((p) => p.key === key);
    return [i > 0 ? s[i - 1].time + CFG.stepT : 0, i < s.length - 1 ? s[i + 1].time - CFG.stepT : DAY - CFG.stepT];
  }

  // ---------- DOM ----------
  render() {
    if (!this.track) return;
    this.track.querySelectorAll(".sp,.bar").forEach((n) => n.remove());
    this.els.clear();
    if (!this.track.querySelector(".hour")) {
      for (let h = 0; h < 24; h++) this.track.insertAdjacentHTML("beforeend", `<div class="hour" style="top:${h * CFG.pxPerHour}px" aria-hidden="true">${String(h).padStart(2, "0")}</div>`);
    }
    const carryBar = document.createElement("div"); carryBar.className = "bar carry"; carryBar.style.setProperty("--g", `${CFG.gutter}px`);
    this.track.append(carryBar); this.carryBar = carryBar;
    for (const sp of this.day) {
      const bar = document.createElement("div"); bar.className = "bar"; bar.style.setProperty("--g", `${CFG.gutter}px`);
      const row = document.createElement("div"); row.className = "sp";
      row.innerHTML = `<div class="chip"><span></span><input class="sr" type="range" min="0" max="${DAY - CFG.stepT}" step="${CFG.stepT}"></div>
        <div class="ghost"></div>
        <div class="bubble"><div class="dot"></div><input class="sr" type="range" min="${CFG.tMin}" max="${CFG.tMax}" step="${CFG.stepC}"></div>`;
      this.track.append(bar, row);
      const e = { bar, row, chip: row.querySelector(".chip"), bubble: row.querySelector(".bubble"), ghost: row.querySelector(".ghost"),
        tIn: row.querySelector(".bubble input"), hIn: row.querySelector(".chip input") };
      this.els.set(sp.key, e);
      e.bubble.addEventListener("pointerdown", (ev) => this.down(ev, sp.key, null));
      e.chip.addEventListener("pointerdown", (ev) => this.down(ev, sp.key, "time"));
      for (const el of [e.bubble, e.chip]) {
        el.addEventListener("pointermove", (ev) => this.move(ev));
        el.addEventListener("pointerup", (ev) => this.up(ev));
        el.addEventListener("pointercancel", (ev) => this.up(ev, true));
        el.addEventListener("lostpointercapture", (ev) => { if (ev.target === ev.currentTarget) this.up(ev, true); });
        el.addEventListener("click", (ev) => { if (this.suppressClick) { ev.preventDefault(); this.suppressClick = false; } });
      }
      // Keyboard / screen reader: native range inputs (VoiceOver + TalkBack adjust them reliably).
      e.tIn.addEventListener("input", () => this.keyEdit(sp.key, "temp", +e.tIn.value));
      e.hIn.addEventListener("input", () => this.keyEdit(sp.key, "time", +e.hIn.value));
    }
    this.layout();
  }

  layout() {
    if (!this.scroller) return;
    const s = this.sorted();
    const first = s[0]?.time ?? DAY;
    Object.assign(this.carryBar.style, { top: "0px", height: `${this.yOf(first)}px`, width: `${this.xOf(this.carry) - CFG.gutter}px` }); this.carryBar.style.setProperty("--c", color(this.carry));
    s.forEach((sp, i) => {
      const e = this.els.get(sp.key); if (!e) return;
      const end = i < s.length - 1 ? s[i + 1].time : DAY;
      const live = this.g?.key === sp.key && this.g.cancel ? { temp: this.g.temp0, time: this.g.time0 } : sp;
      e.bar.style.top = `${this.yOf(sp.time)}px`; e.bar.style.height = `${this.yOf(end - sp.time)}px`;
      e.bar.style.width = `${this.xOf(live.temp) - CFG.gutter}px`; e.bar.style.setProperty("--c", color(live.temp));
      e.row.style.top = `${this.yOf(sp.time)}px`;
      e.bubble.style.left = `${this.xOf(live.temp)}px`; e.bubble.style.setProperty("--c", color(live.temp));
      e.bubble.querySelector(".dot").textContent = fmtC(live.temp);
      e.chip.querySelector("span").textContent = fmtT(sp.time);
      const [lo, hi] = this.bounds(sp.key);
      e.tIn.value = sp.temp; e.tIn.setAttribute("aria-label", `Temperature from ${fmtT(sp.time)}`); e.tIn.setAttribute("aria-valuetext", `${fmtC(sp.temp).replace("°", "")} degrees`);
      e.hIn.min = lo; e.hIn.max = hi; e.hIn.value = sp.time; e.hIn.setAttribute("aria-label", `Start time of the ${fmtC(sp.temp)} setpoint`); e.hIn.setAttribute("aria-valuetext", fmtT(sp.time));
    });
  }

  // ---------- gesture state machine ----------
  // idle -> pending -> (temp | armed) ; armed -> (temp | time) ; temp/time -> commit | cancel
  down(ev, key, force) {
    if (this.g || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    const sp = this.day.find((s) => s.key === key);
    const e = this.els.get(key);
    const isMouse = ev.pointerType === "mouse";
    this.g = { key, force, id: ev.pointerId, mouse: isMouse, state: "pending", x0: ev.clientX, y0: ev.clientY,
      lastX: ev.clientX, lastT: ev.timeStamp, v: 0, acc: 0, step: 0, temp0: sp.temp, time0: sp.time, el: ev.currentTarget, e,
      scroll0: this.scroller.scrollTop, domain: this.domain(), cancel: false };
    if (isMouse) { ev.preventDefault(); ev.currentTarget.setPointerCapture(ev.pointerId); return; }
    e.bubble.style.setProperty("--hold", `${CFG.holdMs}ms`);
    if (!force) e.bubble.classList.add("pending");
    this.g.timer = setTimeout(() => this.arm(), CFG.holdMs);
    log({ type: "down", key, pointer: ev.pointerType });
  }

  arm() {
    const g = this.g; if (!g || g.state !== "pending") return;
    g.state = g.force ? "time-armed" : "armed";
    g.x0 = g.lastX; g.y0 = g.lastY ?? g.y0; g.scroll0 = this.scroller.scrollTop;
    try { g.el.setPointerCapture(g.id); } catch {}
    g.e.bubble.classList.remove("pending");
    g.e.bubble.classList.add("lifted"); g.e.ghost.style.left = g.e.bubble.style.left; g.e.ghost.classList.add("on");
    haptic("light");
    this.showPill(g.lastX, g.lastY ?? g.y0, g.force ? "time" : "both");
    log({ type: "arm", key: g.key });
  }

  start(axis, ev) {
    const g = this.g; clearTimeout(g.timer);
    // Keep the origin at touch-down (or at the arm point): the slop/axis-lock distance counts, so there is
    // no dead travel and a time drag stays exactly 1:1 under the finger.
    g.state = axis; g.acc = ev.clientX - g.x0; g.lastX = ev.clientX; g.lastT = ev.timeStamp;
    try { g.el.setPointerCapture(g.id); } catch {}
    g.e.bubble.classList.remove("pending"); g.e.bubble.classList.add("active");
    g.e.ghost.style.left = `${this.xOf(g.temp0)}px`; g.e.ghost.classList.add("on");
    this.showPill(ev.clientX, ev.clientY, axis);
    if (axis === "time") this.autoScroll();
    log({ type: "start", axis, key: g.key });
  }

  move(ev) {
    const g = this.g; if (!g || ev.pointerId !== g.id) return;
    const dx = ev.clientX - g.x0, dy = ev.clientY - g.y0, dist = Math.hypot(dx, dy);
    g.lastY = ev.clientY; g.curX = ev.clientX; g.curY = ev.clientY;
    switch (g.state) {
      case "pending":
        if (g.mouse) { if (dist > CFG.mouseSlop) this.start(g.force ?? (Math.abs(dx) >= Math.abs(dy) ? "temp" : "time"), ev); }
        else if (!g.force && Math.abs(dx) > CFG.directSlop && Math.abs(dx) > 1.5 * Math.abs(dy)) this.start("temp", ev);
        else if (dist > CFG.holdSlop) this.abandon(); // it's a scroll: let the browser have it
        else { g.lastX = ev.clientX; }
        return;
      case "armed": if (dist > CFG.axisLock) this.start(Math.abs(dx) > Math.abs(dy) ? "temp" : "time", ev); return;
      case "time-armed": if (dist > CFG.axisLock) this.start("time", ev); return;
      case "temp": return this.moveTemp(ev);
      case "time": return this.moveTime(ev.clientX, ev.clientY);
    }
  }

  moveTemp(ev) {
    const g = this.g;
    const ddx = ev.clientX - g.lastX, dt = Math.max(1, ev.timeStamp - g.lastT);
    g.v = g.v * 0.6 + (Math.abs(ddx) / dt) * 0.4; g.lastX = ev.clientX; g.lastT = ev.timeStamp;
    const k = clamp((g.v - CFG.gainLo) / (CFG.gainHi - CFG.gainLo), 0, 1);
    g.acc += ddx * (1 + (CFG.gainMax - 1) * k * k); // ease-in: slow movement stays exactly 1x
    const px = g.mouse ? CFG.pxPerStepMouse : CFG.pxPerStepTouch;
    const p = g.acc / px;
    let step = g.step;
    if (Math.abs(p - step) > 0.5 + CFG.hysteresis) step = Math.round(p);
    const lo = (CFG.tMin - g.temp0) / CFG.stepC, hi = (CFG.tMax - g.temp0) / CFG.stepC;
    if (step < lo || step > hi) { step = clamp(step, lo, hi); g.acc = step * px; if (!g.atLimit) { haptic("heavy"); g.atLimit = true; } } else g.atLimit = false;
    const cancel = Math.abs(ev.clientY - g.y0) > CFG.cancelTemp;
    this.setCancel(cancel);
    if (step !== g.step) {
      g.step = step;
      this.sp().temp = g.temp0 + step * CFG.stepC;
      if (!cancel) { haptic("selection"); this.tick(); }
    }
    this.layout(); this.showPill(ev.clientX, ev.clientY, "temp");
  }

  moveTime(cx, cy) {
    const g = this.g;
    const dy = cy - g.y0 + (this.scroller.scrollTop - g.scroll0);
    const p = (dy / CFG.pxPerHour) * 3600 / CFG.stepT; // in 15-min steps, 1:1 with the track
    let step = g.step;
    if (Math.abs(p - step) > 0.5 + CFG.hysteresis) step = Math.round(p);
    const [lo, hi] = this.bounds(g.key);
    const t = clamp(g.time0 + step * CFG.stepT, lo, hi);
    if (t !== g.time0 + step * CFG.stepT && !g.atLimit) { haptic("heavy"); g.atLimit = true; } else if (t === g.time0 + step * CFG.stepT) g.atLimit = false;
    step = (t - g.time0) / CFG.stepT;
    const cancel = Math.abs(cx - g.x0) > CFG.cancelTime;
    this.setCancel(cancel);
    if (step !== g.step) { g.step = step; this.sp().time = t; if (!cancel) { haptic("selection"); this.tick(); } }
    this.layout(); this.showPill(cx, cy, "time");
  }

  autoScroll() {
    const g = this.g; if (!g || g.state !== "time") return;
    const r = this.scroller.getBoundingClientRect();
    const y = g.curY ?? g.y0;
    const over = y < r.top + CFG.edgeZone ? -(r.top + CFG.edgeZone - y) : y > r.bottom - CFG.edgeZone ? y - (r.bottom - CFG.edgeZone) : 0;
    const now = performance.now(); const dt = g.lastFrame ? now - g.lastFrame : 16; g.lastFrame = now;
    if (over) {
      this.scroller.scrollTop += Math.sign(over) * CFG.edgeMaxSpeed * Math.min(1, Math.abs(over) / CFG.edgeZone) ** 2 * dt;
      this.moveTime(g.curX ?? g.x0, y);
    }
    g.raf = requestAnimationFrame(() => this.autoScroll());
  }

  up(ev, cancelled = false) {
    const g = this.g; if (!g || ev.pointerId !== g.id) return;
    if (g.state === "pending" || g.state === "armed" || g.state === "time-armed") {
      // Tap or hold-without-move: nothing changes. (In the card a tap opens the setpoint sheet.)
      this.cleanup(); if (ev.type === "pointerup") log({ type: "tap", key: g.key, held: g.state !== "pending" }); return;
    }
    this.end(cancelled || g.cancel);
  }

  abandon() { log({ type: "abandon", key: this.g.key }); this.cleanup(); }

  end(cancel) {
    const g = this.g; const sp = this.sp();
    const changed = sp.temp !== g.temp0 || sp.time !== g.time0;
    if (cancel || !changed) { sp.temp = g.temp0; sp.time = g.time0; if (cancel && changed) haptic("warning"); log({ type: cancel ? "cancel" : "noop", key: g.key }); }
    this.suppressClick = true;
    this.cleanup();
    if (!cancel && changed) {
      const op = g.state === "temp" ? { op: "set_temp", day: "1", key: g.key, temp: sp.temp } : { op: "move", day: "1", key: g.key, time: sp.time };
      this.commit(op, { key: g.key, temp: g.temp0, time: g.time0 });
      haptic("success");
    }
    this.layout();
  }

  cleanup() {
    const g = this.g; if (!g) return;
    clearTimeout(g.timer); cancelAnimationFrame(g.raf);
    try { g.el.releasePointerCapture(g.id); } catch {}
    g.e.bubble.classList.remove("pending", "lifted", "active", "cancel"); g.e.ghost.classList.remove("on");
    this.pill.classList.remove("on", "cancel");
    this.g = null; this.layout();
  }

  // ---------- feedback ----------
  sp() { return this.day.find((s) => s.key === this.g.key); }
  tick() { if (reduced()) return; const b = this.g.e.bubble; b.classList.add("tick"); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.remove("tick"))); }
  setCancel(on) {
    const g = this.g; if (g.cancel === on) return;
    g.cancel = on; g.e.bubble.classList.toggle("cancel", on); this.pill.classList.toggle("cancel", on);
    if (on) haptic("medium");
  }
  showPill(cx, cy, axis) {
    const g = this.g; const sp = this.sp(); const wr = this.root.querySelector(".wrap").getBoundingClientRect();
    if (g.cancel) this.pill.innerHTML = `<b>${axis === "time" ? fmtT(g.time0) : fmtC(g.temp0)}</b><small>release to cancel</small>`;
    else if (axis === "time") this.pill.innerHTML = `<b>${fmtT(sp.time)}</b><small>${fmtC(sp.temp)} · was ${fmtT(g.time0)}</small>`;
    else if (axis === "temp") this.pill.innerHTML = `<b>${fmtC(sp.temp)}</b><small>from ${fmtT(sp.time)} · was ${fmtC(g.temp0)}</small>`;
    else this.pill.innerHTML = `<b>${fmtC(sp.temp)}</b><small>⟷ temperature · ↕ time</small>`;
    const pw = this.pill.offsetWidth, ph = this.pill.offsetHeight;
    let x, y;
    if (g.mouse) { x = cx - wr.left + 18; y = cy - wr.top - ph - 18; }
    else { x = cx - wr.left - pw / 2; y = cy - wr.top - ph - 72; } // 72 px above the contact point: clear of a thumb
    if (y < -wr.top + 8) { y = cy - wr.top - ph / 2; x = cx - wr.left - pw - 64; if (x < 8) x = cx - wr.left + 64; } // no room above: go sideways
    x = clamp(x, 4, wr.width - pw - 4);
    this.pill.style.setProperty("--x", `${x}px`); this.pill.style.setProperty("--y", `${y}px`);
    this.pill.classList.add("on");
  }

  // ---------- keyboard / SR ----------
  keyEdit(key, kind, v) {
    const sp = this.day.find((s) => s.key === key);
    const before = { key, temp: sp.temp, time: sp.time };
    if (kind === "temp") sp.temp = v; else sp.time = clamp(v, ...this.bounds(key));
    const op = kind === "temp" ? { op: "set_temp", day: "1", key, temp: sp.temp } : { op: "move", day: "1", key, time: sp.time };
    // Successive arrow presses on the same control within 1.2 s become one undo entry.
    const last = this.undo.at(-1);
    if (last && last.op.key === key && last.op.op === op.op && performance.now() - last.at < CFG.keyMergeMs) {
      last.op = op; last.at = performance.now(); this.ops[this.ops.length - 1] = op; this.toast(last); this.layout(); return;
    }
    this.commit(op, before);
    this.layout();
  }

  commit(op, before) {
    const entry = { op, before, at: performance.now() };
    this.ops.push(op); this.undo.push(entry); this.redo = [];
    log({ type: "op", op });
    this.toast(entry);
    this.dispatchEvent(new CustomEvent("ops-changed", { detail: this.ops }));
  }
  doUndo() {
    const u = this.undo.pop(); if (!u) return;
    const sp = this.day.find((s) => s.key === u.before.key); sp.temp = u.before.temp; sp.time = u.before.time;
    this.ops.pop(); this.redo.push(u); this.layout(); log({ type: "undo" });
    this.toastEl.innerHTML = `<span>Undone</span>`; this.toastEl.classList.add("on"); clearTimeout(this.tt); this.tt = setTimeout(() => this.toastEl.classList.remove("on"), 2000);
    this.dispatchEvent(new CustomEvent("ops-changed", { detail: this.ops }));
  }
  doRedo() {
    const r = this.redo.pop(); if (!r) return;
    const sp = this.day.find((s) => s.key === r.op.key); if (r.op.op === "set_temp") sp.temp = r.op.temp; else sp.time = r.op.time;
    this.ops.push(r.op); this.undo.push(r); this.layout(); this.dispatchEvent(new CustomEvent("ops-changed", { detail: this.ops }));
  }
  toast(entry) {
    const { op, before } = entry;
    const text = op.op === "set_temp" ? `${fmtT(before.time)} · ${fmtC(before.temp)} → ${fmtC(op.temp)}` : `${fmtC(before.temp)} · ${fmtT(before.time)} → ${fmtT(op.time)}`;
    this.toastEl.innerHTML = `<span>${text}</span><button type="button">Undo</button>`;
    this.toastEl.querySelector("button").onclick = () => this.doUndo();
    this.toastEl.classList.add("on"); clearTimeout(this.tt); this.tt = setTimeout(() => this.toastEl.classList.remove("on"), 5000);
  }
}
customElements.define("setpoint-timeline", SetpointTimeline);
