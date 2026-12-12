// The header's 24-hour ring as a control (loaded when idle, or on the first press). Two grips,
// chosen by where the hold starts: the hub (the number) is heat, the rim is time.
//   hold the hub + slide up/down → "heat to" for the period in effect now, in 0.5 °C steps of
//                HEAT_PX_PER_STEP each. Lifting the finger ends it: the large dial goes back into
//                the header, the header returns to what it showed, and the change becomes one
//                pending edit, announced under the header (Preview / Undo). Nothing is sent.
//                Read-only users: the hub is a rim (it scrubs). Keyboard: ↑/↓ on the dial change
//                the period at the dot; a visually hidden range does the same for "now".
//   tap        → "go to now", one level closer each time: week → today's chart → the setpoint
//                in effect now → (again) deselect. Read-only users: a hint about holding.
//   hold+slide → look through today: the dot follows the finger round the ring by angle; the
//                header shows that time's heat; release and the dot springs home.
//   mouse/pen  → drag scrubs at once (no page scroll to protect). Keyboard: Enter/Space = tap,
//                ←/→ 15 min (Shift: 1 h), Home/End, Escape or leaving returns to now.
//
// What stays hand-written, and why: motion's pan starts on movement, but here a press must wait
// to see whether it is a hold (then the finger is ours, and the page must stop scrolling: iOS
// needs touchmove cancelled after the hold) or a scroll that started on the ring (then it is the
// page's). The angle is unwrapped so the cursor can circle past midnight, and steps change only
// well past their half-way point, so a trembling finger never flickers a value.
import { DAY_SECONDS, DAY_SHORT, TIME_STEP, TEMP_MIN, TEMP_MAX, TEMP_STEP, formatTime } from "./model.ts";
import { SLOP, HOLD_MS, THRESH, HEAT_PX_PER_STEP as G, R, mod, fmtTd, daySegs, tempColor } from "./ui.ts";
import type { Ctl, RingState } from "./ctl.ts";
import * as hap from "./haptics.ts";
export const mountHaptics = hap.mountHaptics;

const DEAD = 13; // px around the centre where the angle is too unsteady to follow
// Precision follows distance, like a jog wheel: with the finger on the small ring the readout
// steps by 30 minutes; slide outward past FINE × its radius and it steps by 15. The readout reads
// a lightly smoothed cursor (CUT Hz); the dot itself follows the finger raw.
const FINE = 1.7, COARSE = 1.45, CUT = 2;
// The hub: a hold that starts within HUB × the ring's radius (never under 22 px, so the grip is
// at least 44 px across) takes the heat grip.
const HUB = 0.66, HUB_MIN = 22;

const dialEl = (c: Ctl) => c.el.dial as HTMLElement;

export function down(c: Ctl, e: PointerEvent) {
  const r = c.rg;
  if (r.mode === "scrub" || r.mode === "heat" || (e.pointerType === "mouse" && e.button !== 0)) return;
  if (r.mode === "key") end(c, false);
  const b = dialEl(c).getBoundingClientRect();
  const hub = Math.max(HUB_MIN, HUB * R * (b.width / 100));
  r.grip = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) < hub && c.canEdit ? "heat" : "time";
  Object.assign(r, { mode: "pending", id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, cx: b.left + b.width / 2, cy: b.top + b.height / 2, px: b.width / 100, suppress: false });
  clearTimeout(r.timer);
  r.timer = window.setTimeout(() => arm(c, r.lx, r.ly), HOLD_MS);
  if (!c.reduced) r.s.to(0.95); // pressed in
}

export function move(c: Ctl, e: PointerEvent) {
  const r = c.rg;
  if (e.pointerId !== r.id) return;
  if (r.mode === "pending") {
    r.lx = e.clientX; r.ly = e.clientY;
    if (Math.hypot(e.clientX - r.x0, e.clientY - r.y0) < SLOP) return;
    clearTimeout(r.timer);
    // Touch: movement before the hold is a scroll (or nothing); the page keeps it.
    if (r.type === "touch") { r.mode = "idle"; r.suppress = true; r.s.to(1); return; }
    arm(c, e.clientX, e.clientY);
  }
  if (r.mode === "scrub") follow(c, e.clientX, e.clientY, e.timeStamp);
  else if (r.mode === "heat" && r.h) { r.fx = e.clientX; r.fy = e.clientY; r.h.y = e.clientY; c.kick(); }
}

function arm(c: Ctl, x: number, y: number) {
  const r = c.rg;
  if (r.mode !== "pending") return;
  if (r.grip === "heat" && heatArm(c, y)) return;
  r.mode = "scrub";
  r.suppress = true;
  c.holds++; // keep frames coming while the finger rests
  try { dialEl(c).setPointerCapture(r.id); } catch { /* gone or synthetic */ }
  hap.thunk();
  r.s.to(c.reduced ? 1 : 1.07);
  r.on.to(1);
  zoomOpen(c, "time", x, y);
  r.last = null;
  r.samples = [];
  const from = r.a.x;
  r.cursor = from;
  r.ft = performance.now();
  follow(c, x, y, performance.now());
  r.fq = r.cursor;
  r.fine = !!r.zm || r.dist > FINE * R * r.px;
  const st = r.fine ? TIME_STEP : 2 * TIME_STEP;
  r.q = Math.round(r.cursor / st) * st;
  // The dot flies from where it is (now, or mid-way home) to the finger, keeping its speed.
  if (c.reduced) r.off.set(0);
  else r.off.set(from - r.cursor, r.a.v).to(0);
  show(c);
}

/** The finger's angle round the dial → cursor time (unwrapped so it can circle past midnight). */
function follow(c: Ctl, x: number, y: number, t: number) {
  const r = c.rg;
  r.fx = x; r.fy = y;
  const dx = x - r.cx, dy = y - r.cy;
  const dist = Math.hypot(dx, dy);
  if (dist < DEAD) { r.last = null; return; }
  const sec = mod(Math.atan2(dx, -dy) / (2 * Math.PI), 1) * DAY_SECONDS;
  r.cursor += mod(sec - (r.last ?? r.cursor) + DAY_SECONDS / 2, DAY_SECONDS) - DAY_SECONDS / 2;
  r.last = sec;
  r.samples.push({ t, a: r.cursor });
  if (r.samples.length > 6) r.samples.shift();
  r.dist = dist;
  c.kick();
}

export function up(c: Ctl, e: PointerEvent, cancelled: boolean) {
  const r = c.rg;
  if (e.pointerId !== r.id) return;
  clearTimeout(r.timer);
  if (r.mode === "pending") {
    r.mode = "idle";
    r.s.to(1);
    if (cancelled) r.suppress = true;
    return; // a tap: the click that follows does the work
  }
  if (r.mode === "scrub") end(c, true);
  else if (r.mode === "heat") heatEnd(c, !cancelled);
}

/** Everything the held ring changed goes back to how it was: the large dial, the readout, the highlight. */
function release(c: Ctl) {
  const r = c.rg;
  r.mode = "idle";
  r.fx = r.fy = null;
  r.s.to(1);
  r.on.to(0);
  r.hs.to(0);
  r.seg = -1;
  r.h = null;
  zoomClose(c);
  c.ring.bump();
}

/** Back to now: the dot springs home along the shortest way, keeping the finger's speed. */
function end(c: Ctl, fling: boolean) {
  const r = c.rg;
  if (r.mode === "scrub") c.holds = Math.max(0, c.holds - 1);
  const home = r.a.x + (mod(c.nowSec - r.a.x + DAY_SECONDS / 2, DAY_SECONDS) - DAY_SECONDS / 2);
  let v = 0;
  if (fling && r.samples.length > 1) {
    const s0 = r.samples[0], s1 = r.samples[r.samples.length - 1];
    if (s1.t - s0.t > 8 && performance.now() - s1.t < 80) v = ((s1.a - s0.a) / (s1.t - s0.t)) * 1000;
  }
  r.off.set(0);
  if (c.reduced) r.a.set(home);
  else r.a.to(home, Math.max(-40000, Math.min(40000, v)));
  release(c);
}

/** The setpoint in effect at `sec` today (or the one carried in from an earlier day) and its period. */
export function period(c: Ctl, sec: number) {
  const today = c.rg.today;
  let day = today, sp = [...c.work[today]].reverse().find((p) => p.time <= sec);
  for (let i = 1; i <= 7 && !sp; i++) { day = (today - i + 7) % 7; sp = c.work[day].at(-1); }
  if (!sp) return null;
  const segs = daySegs(c.work, today);
  const seg = Math.max(0, segs.findIndex((g) => g.from <= sec && sec < g.to));
  return { day, sp, carry: day !== today, from: segs[seg].from, to: segs[seg].to, seg };
}

/** Hold on the hub: take the heat grip (false if there is nothing it may change). */
function heatArm(c: Ctl, y: number) {
  const r = c.rg;
  if (!c.canEdit || c.sheet || c.g.kind !== "none") return false;
  const p = period(c, c.nowSec);
  if (!p) return false;
  clearTimeout(r.hintT);
  r.mode = "heat";
  r.suppress = true;
  c.holds++;
  try { dialEl(c).setPointerCapture(r.id); } catch { /* gone or synthetic */ }
  r.h = { day: p.day, uid: p.sp.uid, from: p.from, to: p.to, carry: p.carry, v0: p.sp.temp, q: p.sp.temp, y0: y, y, atLimit: false, seg: p.seg };
  r.fx = r.lx; r.fy = y;
  hap.thunk();
  r.s.to(c.reduced ? 1 : 1.07);
  r.on.to(1);
  r.hs.to(1);
  r.seg = p.seg;
  zoomOpen(c, "heat", r.lx, y);
  heatShow(c);
  return true;
}

/** Every frame of the heat grip: finger height → value, in 0.5 °C steps with hysteresis. */
function heatQuant(c: Ctl) {
  const r = c.rg, h = r.h!;
  const raw = h.v0 + ((h.y0 - h.y) / G) * TEMP_STEP;
  const cand = Math.min(TEMP_MAX, Math.max(TEMP_MIN, Math.round(raw / TEMP_STEP) * TEMP_STEP));
  if (cand !== h.q && Math.abs(raw - h.q) > TEMP_STEP * THRESH) {
    if (!c.reduced) r.hp.set(r.hp.x, 120 * Math.sign(cand - h.q)).to(0);
    h.q = cand;
    hap.tick();
    heatShow(c);
  }
  const over = raw > TEMP_MAX + TEMP_STEP * THRESH || raw < TEMP_MIN - TEMP_STEP * THRESH;
  if (over && !h.atLimit) hap.bump();
  h.atLimit = over;
}

/** How far (px) the hub value leans toward the next step: the finger's travel past the shown one. */
export function lean(h: NonNullable<RingState["h"]>) {
  const res = ((h.y0 - h.y) / G) * TEMP_STEP + h.v0 - h.q;
  return -7 * Math.tanh((res / TEMP_STEP) * 0.9);
}

const until = (to: number) => (to >= DAY_SECONDS ? "midnight" : formatTime(to));
const end24 = (to: number) => (to >= DAY_SECONDS ? "24:00" : formatTime(to));

function heatShow(c: Ctl) {
  const r = c.rg, h = r.h!;
  const ov = !!c.live.override || (c.live.target !== undefined && c.header().ov);
  const start = h.carry ? `from ${DAY_SHORT[h.day]} ${formatTime(c.work[h.day].find((s) => s.uid === h.uid)?.time ?? 0)}` : formatTime(h.from);
  r.hint = false;
  r.ro = {
    sat: `now ${start}–${end24(h.to)}`,
    temp: fmtTd(h.q),
    col: tempColor(h.q),
    span: h.q === h.v0 ? (ov ? "override on: applies later" : "slide up warmer, down cooler") : `was ${fmtTd(h.v0)}`,
  };
  c.ring.bump();
}

/** The finger lifts (keep) or the gesture is taken away (revert). */
function heatEnd(c: Ctl, keep: boolean) {
  const r = c.rg, h = r.h!;
  c.holds = Math.max(0, c.holds - 1);
  const changed = keep && h.q !== h.v0;
  release(c);
  if (!changed) return;
  hap.thunk();
  const { day, uid, q } = h;
  const text = `Heat to ${fmtTd(q)} now, until ${until(h.to)}`;
  c.commit((w) => { const sp = w[day].find((s) => s.uid === uid); if (sp) sp.temp = q; }, `${text}. Not sent; Preview to check.`);
  c.notice = { id: (c.notice?.id ?? 0) + 1, text };
  c.main.bump();
}

/** Keyboard and screen reader: set the heat of the period at `sec` today (one pending change). */
export function heatSet(c: Ctl, t: number, sec: number) {
  if (!c.canEdit) return;
  const p = period(c, sec);
  if (!p) return;
  const q = Math.min(TEMP_MAX, Math.max(TEMP_MIN, Math.round(t / TEMP_STEP) * TEMP_STEP));
  if (q === p.sp.temp) { hap.bump(); return; }
  hap.tick();
  c.commit((w) => { const sp = w[p.day].find((s) => s.uid === p.sp.uid); if (sp) sp.temp = q; }, `${formatTime(p.from)} to ${until(p.to)}: heat to ${fmtTd(q)}. Not sent.`);
  c.notice = { id: (c.notice?.id ?? 0) + 1, text: `Heat to ${fmtTd(q)} from ${formatTime(p.from)} until ${until(p.to)}` };
  c.main.bump();
  if (c.rg.mode === "key") show(c);
}

/** The held dial grows out of the header into a large dial (touch and pen; not keyboard or mouse).
 *  Time grip: placed so the finger sits on its rim where the dot is, so nothing jumps and the
 *  finger traces the large ring. Heat grip: placed clear of the finger (above it, else beside or
 *  below), so the number being changed is never under the thumb. */
function zoomOpen(c: Ctl, grip: "time" | "heat", fx: number, fy: number) {
  const r = c.rg;
  if (r.type === "mouse" || typeof HTMLElement.prototype.showPopover !== "function") return;
  const b = dialEl(c).getBoundingClientRect();
  const vw = innerWidth, vh = innerHeight, M = 12;
  const D = Math.round(Math.min(300, Math.max(200, vw * 0.74), vh * 0.6)), h = D / 2;
  const cl = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  const cx = (v: number) => cl(v, h + M, vw - h - M), cy = (v: number) => cl(v, h + M, vh - h - M);
  let x: number, y: number;
  if (grip === "time") {
    const ang = (mod(r.a.x, DAY_SECONDS) / DAY_SECONDS) * 2 * Math.PI, rad = (R / 100) * D;
    x = cx(fx - rad * Math.sin(ang)); y = cy(fy + rad * Math.cos(ang));
  } else {
    const gap = 44;
    const opts: [number, number, boolean][] = [
      [cx(fx), fy - gap - h, fy - gap - D >= M],
      [fx + gap + h, cy(fy), fx + gap + D <= vw - M],
      [cx(fx), fy + gap + h, fy + gap + D <= vh - M],
      [fx - gap - h, cy(fy), fx - gap - D >= M],
    ];
    const o = opts.find((p) => p[2]) ?? opts[0];
    x = cx(o[0]); y = cy(o[1]);
  }
  r.zm = { grip, c0x: b.left + b.width / 2, c0y: b.top + b.height / 2, s0: b.width / D, x, y, D };
  r.home = { x: r.zm.c0x, y: r.zm.c0y, s: r.zm.s0 };
  r.cx = x; r.cy = y; r.px = D / 100;
  r.s.to(1);
  c.ring.bump();
}

/** The large dial goes back to wherever the header dial is now (the page may have moved). */
function zoomClose(c: Ctl) {
  const r = c.rg;
  if (!r.zm) return;
  const b = dialEl(c).getBoundingClientRect();
  r.home = { x: b.left + b.width / 2, y: b.top + b.height / 2, s: b.width / r.zm.D };
  r.zm = null;
}

export function click(c: Ctl) {
  const r = c.rg;
  if (r.suppress) { r.suppress = false; return; }
  tap(c);
}

function tap(c: Ctl) {
  const r = c.rg;
  if (r.mode === "key") end(c, false);
  if (!c.reduced) r.s.set(r.s.x, 2.5).to(1); // a small push back
  if (!c.canEdit) return hint(c);
  const today = r.today;
  if (c.mode === "week") return c.openDay(today);
  if (c.active !== today) {
    // glide to today the short way round the week
    const t = Math.round(c.dayPos.target) + (mod(today - c.active + 3, 7) - 3);
    c.selected = null;
    c.dayPos.to(t);
    c.setActive(today);
    hap.tick();
    c.announce("Today");
    return;
  }
  if (!c.em) return;
  const now = [...c.work[today]].reverse().find((s) => s.time <= c.nowSec);
  c.select(now && now.uid !== c.selected ? now.uid : null);
}

function hint(c: Ctl) {
  const r = c.rg;
  r.hint = true;
  r.ro = { sat: "Hold the ring and slide round it to look through today", temp: "", col: "", span: "" };
  r.on.to(1);
  clearTimeout(r.hintT);
  r.hintT = window.setTimeout(() => { if (r.mode === "idle") r.on.to(0); }, 2200);
  c.ring.bump();
}

export function key(c: Ctl, e: KeyboardEvent) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    if (!e.repeat) tap(c);
    return;
  }
  const r = c.rg;
  if (e.key === "Escape" && r.mode === "key") {
    e.preventDefault();
    e.stopPropagation();
    end(c, false);
    return;
  }
  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    if (!c.canEdit) return;
    e.preventDefault();
    e.stopPropagation();
    const sec = r.mode === "key" ? mod(r.q, DAY_SECONDS) : c.nowSec;
    const p = period(c, sec);
    if (p) heatSet(c, p.sp.temp + (e.key === "ArrowUp" ? TEMP_STEP : -TEMP_STEP), sec);
    return;
  }
  const step = e.shiftKey ? 3600 : TIME_STEP;
  const map: Record<string, (q: number) => number> = {
    // from "now" (10:40) → 10:45 / 10:30: always land on the 15-minute grid
    ArrowRight: (q) => Math.floor(q / TIME_STEP) * TIME_STEP + step, ArrowLeft: (q) => Math.ceil(q / TIME_STEP) * TIME_STEP - step,
    Home: (q) => q - mod(q, DAY_SECONDS), End: (q) => q - mod(q, DAY_SECONDS) + DAY_SECONDS - TIME_STEP,
  };
  const fn = map[e.key];
  if (!fn) return;
  e.preventDefault();
  e.stopPropagation();
  if (r.mode !== "key") {
    clearTimeout(r.hintT);
    r.mode = "key";
    r.q = r.a.x;
    r.on.to(1);
  }
  r.q = fn(r.q);
  r.a.to(r.q);
  show(c, true);
}

export function blur(c: Ctl) {
  if (c.rg.mode === "key") end(c, false);
}

/** Header readout for the cursor's time, and the period under it highlighted on the ring. */
function show(c: Ctl, say = false) {
  const r = c.rg;
  const sec = mod(r.q, DAY_SECONDS);
  const segs = daySegs(c.work, r.today);
  const i = Math.max(0, segs.findIndex((s) => s.from <= sec && sec < s.to));
  const sg = segs[i];
  r.hint = false;
  r.ro = {
    sat: sec === c.nowSec - mod(c.nowSec, TIME_STEP) ? `now ${formatTime(c.nowSec - mod(c.nowSec, 60))}` : `at ${formatTime(sec)}`,
    temp: fmtTd(sg.temp),
    col: tempColor(sg.temp),
    span: `${formatTime(sg.from)}–${end24(sg.to)}`,
  };
  if (i !== r.seg) {
    if (r.seg >= 0) hap.tick(); // crossing into another period is felt; 15-min steps are only seen
    r.seg = i;
  }
  c.ring.bump();
  if (say) c.announce(`${formatTime(sec)}, ${fmtTd(sg.temp)}`);
}

/** Every frame while the ring is held: the readout's smoothing and steps, the dot under the finger. */
export function frame(c: Ctl) {
  const r = c.rg;
  if (r.mode === "heat" && r.h) heatQuant(c);
  if (r.mode !== "scrub") return;
  const t = performance.now();
  const dt = Math.max(0.001, (t - r.ft) / 1000);
  r.ft = t;
  r.fq += (r.cursor - r.fq) / (1 + 1 / (2 * Math.PI * CUT * dt));
  const ring = R * r.px;
  if (r.zm) r.fine = true; // the large dial: 15-minute steps right on its rim (~7 px each)
  else if (r.dist > FINE * ring) r.fine = true;
  else if (r.dist < COARSE * ring) r.fine = false;
  const step = r.fine ? TIME_STEP : 2 * TIME_STEP;
  const cand = Math.round(r.fq / step) * step;
  if (cand !== r.q && Math.abs(r.fq - r.q) > step * THRESH) { r.q = cand; show(c); }
  r.a.set(r.cursor + r.off.x);
}
