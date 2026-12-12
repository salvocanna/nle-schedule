// The header's 24-hour ring as a control (loaded on idle or on the first touch, so the card's eager
// code stays within budget). Two grips, chosen by where the hold starts:
//   the rim (the ring and anything outside the number) is time; the hub (the number) is heat.
//   hold the hub + slide up/down → "heat to" for the period in effect now, in 0.5 °C steps; let go
//                and it is one pending change (undo, Preview → preview service; nothing is sent).
//                Read-only users: the hub is a rim (it scrubs). Keyboard: ↑/↓ on the dial change
//                the period at the dot; a visually hidden range input does the same for "now"
//                (the screen reader's adjustable control).
//   tap        → "go to now", one level closer each time: week → today's chart → the setpoint
//                in effect now → (again) deselect. Read-only users: a hint about holding.
//   hold+slide → scrub through today: the now-dot leaves its place and follows the finger round
//                the ring (by angle, so sliding outward gives finer control and uncovers the
//                ring); the header shows that time's temperature; release and it springs home.
//   mouse/pen  → drag scrubs at once (no page scroll to protect). Keyboard: Enter/Space = tap,
//                ←/→ scrub 15 min (Shift: 1 h), Home/End, Escape or leaving returns to now.
import { DAY_SECONDS, DAY_SHORT, TIME_STEP, TEMP_MIN, TEMP_MAX, TEMP_STEP, formatTime } from "./model.ts";
import { Spring, reducedMotion } from "./spring.ts";
import { SLOP, HOLD_MS, THRESH, MIN_PX_PER_HALF_DEGREE, mod, fmtTd, daySegs, tempColor } from "./ui.ts";
import type { SP } from "./work.ts";
import * as hap from "./haptics.ts";
import type { NleScheduleCard } from "./card.ts";

type C = NleScheduleCard;
const DEAD = 13; // px around the centre where the angle is too unsteady to follow
// Precision follows distance, like a jog wheel: with the finger on the ring (r ≈ 35 px, where
// 1 px ≈ 6 min) the readout steps by 30 minutes; slide outward past FINE × the ring's radius and
// it steps by 15. The readout reads a lightly smoothed cursor (CUT Hz); the dot itself stays raw.
const FINE = 1.7, COARSE = 1.45, CUT = 2;
const R = 38; // ring radius in the 100-unit viewBox
// The hub: a hold that starts within HUB × the ring's radius (never under 22 px, so the grip is
// at least 44 px across) takes the heat grip. Its gain: G px of vertical travel per 0.5 °C.
const HUB = 0.66, HUB_MIN = 22, G = MIN_PX_PER_HALF_DEGREE;
const LINGER = 1600; // ms the changed value stays on show after the finger lifts

export interface RingState {
  a: Spring; // the dot: seconds since today's midnight, unwrapped (may run past 24 h)
  off: Spring; // while scrubbing the dot = finger + off; off decays to 0 (no lag behind a moving finger)
  s: Spring; // ring scale
  on: Spring; // scrub readout 0..1
  mode: "idle" | "pending" | "scrub" | "key" | "heat";
  grip: "time" | "heat"; // which grip the pending hold will take
  hs: Spring; // hub shows the heat value (1) or the room temperature (0)
  hp: Spring; // per-step pop of the hub value
  h: { day: number; uid: number; from: number; to: number; carry: boolean; v0: number; q: number; y0: number; y: number; atLimit: boolean; seg: number; col: string } | null;
  lingerT: number;
  id: number; type: string; x0: number; y0: number; lx: number; ly: number; timer: number;
  cx: number; cy: number; px: number; // dial centre (client px) and px per viewBox unit
  last: number | null; // last finger angle in seconds (wrapped), for unwrapping
  cursor: number; // where the finger says the cursor is (unwrapped)
  locked: boolean; // the cursor has reached the finger and now follows it 1:1
  q: number; // quantized time shown (unwrapped)
  seg: number;
  suppress: boolean; // swallow the click that follows a hold
  samples: { t: number; a: number }[];
  hintT: number;
  fx: number | null; fy: number | null; // finger (test hook)
  today: number; // today's weekday, refreshed with the header (Intl is too slow for every frame)
  nm: string; // last transform given to today's bar marker
  fq: number; ft: number; // smoothed cursor and its time
  dist: number; // finger's distance from the centre (px)
  fine: boolean; // 15-minute steps (finger outside the ring) or 30
  lv: number; // the hub value's lean + pop (px), mirrored larger on the big dial
  z: Spring; // the held dial grown large (1) or back in the header (0)
  zm: { c0x: number; c0y: number; x: number; y: number; s0: number; D: number } | null; // its geometry while shown
}

// Kept here, not in styles.ts: the card's eager CSS is part of its size budget.
const CSS = `.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap} .dial{cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none} .dial svg{will-change:transform} .dial .nt{fill: none;stroke: var(--hc-fg);stroke-width: 1.4;opacity: 0;} .arcs circle.hot{stroke-width: 13;} .dial.scrubbing .arcs circle:not(.hot){opacity: .32 !important;} .scrub{position: absolute;left: 0;right: 0;bottom: 0;top: 19px;display: flex;flex-direction: column;justify-content: center;gap: 1px;visibility: hidden;pointer-events: none;will-change: transform, opacity;} .scrub .sat{font-size: 15px;font-weight: 500;font-variant-numeric: tabular-nums;} .scrub .sv{display: flex;align-items: baseline;column-gap: 8px;flex-wrap: wrap;} .scrub .stemp{font-size: 30px;font-weight: 600;letter-spacing: -.03em;line-height: 1.05;font-variant-numeric: tabular-nums;} .scrub .span{font-size: 12.5px;color: var(--hc-fg2);font-variant-numeric: tabular-nums;} .scrub.hint .sv{display: none;} .scrub.hint .sat{font-size: 13px;color: var(--hc-fg2);line-height: 1.3;} .arcs circle{transition-property: stroke-dasharray, stroke-dashoffset, stroke, opacity, stroke-width;} @container (max-width: 330px){.scrub .stemp{font-size: 26px;}} @media (prefers-reduced-motion: reduce){.arcs circle{transition: none;}}
.hubv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;pointer-events:none;opacity:0;will-change:transform,opacity}
.hubv b{font-size:21px;font-weight:650;letter-spacing:-.03em;font-variant-numeric:tabular-nums;will-change:transform}
.hubv span{font-size:9px;color:var(--hc-fg2);margin-top:3px;text-transform:uppercase;letter-spacing:.08em}
.hubv i{position:absolute;left:50%;width:0;height:0;margin-left:-4px;border:4px solid transparent;opacity:.55}
.hubv i.up{top:22%;border-bottom-color:var(--hc-fg);border-top:0}.hubv i.dn{bottom:22%;border-top-color:var(--hc-fg);border-bottom:0}
.roomt{will-change:opacity}
.dial.heatgrip .arcs circle.hot{transition:none}
.dial.kf{box-shadow:0 0 0 2px var(--hc-accent)}
@container (max-width: 330px){.hubv b{font-size:17px}.hubv span{font-size:8px}}
.zoom{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;color:var(--hc-fg)}
.zoom:not(:popover-open){display:none}
.zbg{position:absolute;inset:0;background:color-mix(in srgb,var(--hc-bg) 80%,transparent);opacity:0;will-change:opacity}
.zr{position:absolute;left:0;top:0;border-radius:50%;background:var(--hc-bg);box-shadow:0 14px 44px rgba(0,0,0,.28),0 0 0 1px var(--hc-line);transform-origin:50% 50%;will-change:transform}
.zr svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.zr .track{fill:none;stroke:color-mix(in srgb,var(--hc-fg) 8%,transparent);stroke-width:9}
.zr .hr{font-size:4.3px;fill:var(--hc-fg2);text-anchor:middle;dominant-baseline:central;font-variant-numeric:tabular-nums}
.zoom.scrubbing .arcs circle:not(.hot){opacity:.32 !important}
.zoom.heatgrip .arcs circle.hot{transition:none}
.zc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.1;opacity:0}
.za{font-size:15px;font-weight:500;font-variant-numeric:tabular-nums;max-width:62%}
.zt{font-size:56px;font-weight:650;letter-spacing:-.04em;line-height:1;margin:4px 0 3px;font-variant-numeric:tabular-nums;will-change:transform}
.zs{font-size:13.5px;color:var(--hc-fg2);font-variant-numeric:tabular-nums;max-width:62%}
.zc i{width:0;height:0;border:7px solid transparent;opacity:0;margin:6px 0}
.zoom.heatgrip .zc i{opacity:.5}
.zc i.up{border-bottom-color:var(--hc-fg);border-top:0}.zc i.dn{border-top-color:var(--hc-fg);border-bottom:0}`;

const methods: ThisType<C> & Partial<C> = {
  ringInit() {
    if (this.rg) return this.rg;
    const a = new Spring(this.nowSec, { k: 300, zeta: 0.9, eps: 2 }, this.anim);
    const s = new Spring(1, { k: 520, zeta: 0.62, eps: 0.0005 }, this.anim);
    const on = new Spring(0, { k: 420, zeta: 1, eps: 0.002 }, this.anim);
    const off = new Spring(0, { k: 520, zeta: 1, eps: 2 }, this.anim);
    const hs = new Spring(0, { k: 420, zeta: 1, eps: 0.002 }, this.anim);
    const hp = new Spring(0, { k: 700, zeta: 0.5, eps: 0.002 }, this.anim);
    const z = new Spring(0, { k: 340, zeta: 0.8, eps: 0.001 }, this.anim);
    this.anim.track(a, s, on, off, hs, hp, z);
    hap.mountHaptics(this.sr);
    const st = document.createElement("style");
    st.textContent = CSS;
    this.sr.appendChild(st);
    // its parts: a marker left at "now" while scrubbing, the readout, the spoken summary
    const dial = this.$(".dial");
    const nt = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    nt.setAttribute("class", "nt");
    nt.setAttribute("r", "2.4");
    this.$(".dial svg").insertBefore(nt, this.$(".ringnow"));
    this.$(".htxt").insertAdjacentHTML("beforeend", `<div class="scrub" aria-hidden="true"><div class="sat"></div><div class="sv"><b class="stemp"></b><span class="span"></span></div></div>`);
    dial.insertAdjacentHTML("beforeend", `<span class="vh" id="ringdesc"></span><div class="hubv" aria-hidden="true"><i class="up"></i><b></b><span>heat to</span><i class="dn"></i></div>`);
    // The heat grip for screen readers and keyboards: a native range is "adjustable" to VoiceOver
    // and TalkBack (swipe up/down). It sits after the header (a button can't hold a control, and
    // the header is a live region).
    this.$(".hero").insertAdjacentHTML("afterend", `<input type="range" class="vh heatnow" min="${TEMP_MIN}" max="${TEMP_MAX}" step="${TEMP_STEP}">`);
    const rng = this.$<HTMLInputElement>(".heatnow");
    rng.addEventListener("input", () => this.ringHeatSet(Number(rng.value), this.nowSec));
    rng.addEventListener("focus", () => dial.classList.add("kf"));
    rng.addEventListener("blur", () => dial.classList.remove("kf"));
    dial.setAttribute("aria-describedby", "ringdesc");
    const lis = (t: string, f: (e: any) => void, o?: AddEventListenerOptions) => dial.addEventListener(t, f, o);
    lis("pointermove", (e) => this.ringMove(e));
    lis("pointerup", (e) => this.ringUp(e, false));
    lis("pointercancel", (e) => this.ringUp(e, true));
    // Only the dial's own capture ending counts: arming moves a touch's implicit capture from the
    // child under the finger to the dial, and that child's lostpointercapture bubbles up here.
    lis("lostpointercapture", (e) => e.target === dial && this.ringUp(e, true));
    lis("blur", () => this.ringBlur());
    // once a scrub owns the finger the page must not scroll (needed for hold-then-slide on iOS)
    lis("touchmove", (e) => (this.rg?.mode === "scrub" || this.rg?.mode === "heat") && e.preventDefault(), { passive: false });
    lis("contextmenu", (e) => e.preventDefault());
    queueMicrotask(() => this.ringAria());
    this.rg = { a, off, s, on, hs, hp, grip: "time", h: null, lingerT: 0, mode: "idle", id: -1, type: "", x0: 0, y0: 0, lx: 0, ly: 0, timer: 0, cx: 0, cy: 0, px: 1, last: null, cursor: 0, locked: false, q: 0, seg: -1, suppress: false, samples: [], hintT: 0, fx: null, fy: null, today: Math.floor(this.nowWeekMinute() / 1440), nm: "", fq: 0, ft: 0, dist: 40, fine: false, lv: 0, z, zm: null };
    return this.rg;
  },

  ringEvent(e: Event) {
    if (e.type === "pointerdown") this.ringDown(e as PointerEvent);
    else if (e.type === "click") this.ringClick();
    else this.ringKey(e as KeyboardEvent);
  },

  ringDown(e: PointerEvent) {
    const r = this.ringInit();
    if (r.mode === "scrub" || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (r.mode === "key") this.ringEnd(false);
    if (r.mode === "heat") return;
    const b = this.$(".dial").getBoundingClientRect();
    const hub = Math.max(HUB_MIN, HUB * R * (b.width / 100));
    r.grip = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) < hub && this.canEdit ? "heat" : "time";
    Object.assign(r, { mode: "pending", id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, cx: b.left + b.width / 2, cy: b.top + b.height / 2, px: b.width / 100, suppress: false });
    clearTimeout(r.timer);
    r.timer = window.setTimeout(() => this.ringArm(r.lx, r.ly), HOLD_MS);
    if (!reducedMotion) r.s.to(0.95); // pressed in
    this.anim.kick();
  },

  ringMove(e: PointerEvent) {
    const r = this.rg;
    if (!r || e.pointerId !== r.id) return;
    if (r.mode === "pending") {
      r.lx = e.clientX; r.ly = e.clientY;
      if (Math.hypot(e.clientX - r.x0, e.clientY - r.y0) < SLOP) return;
      clearTimeout(r.timer);
      // Touch: movement before the hold is a scroll (or nothing); the page keeps it.
      if (r.type === "touch") { r.mode = "idle"; r.suppress = true; r.s.to(1); return; }
      this.ringArm(e.clientX, e.clientY);
    }
    if (r.mode === "scrub") this.ringFollow(e.clientX, e.clientY, e.timeStamp);
    else if (r.mode === "heat" && r.h) { r.fx = e.clientX; r.fy = e.clientY; r.h.y = e.clientY; this.anim.kick(); }
  },

  ringArm(x: number, y: number) {
    const r = this.rg!;
    if (r.mode !== "pending") return;
    if (r.grip === "heat" && this.ringHeatArm(y)) return;
    r.mode = "scrub";
    r.suppress = true;
    this.anim.holds++; // keep frames coming while the finger rests
    try { this.$(".dial").setPointerCapture(r.id); } catch { /* gone or synthetic */ }
    hap.thunk();
    r.s.to(reducedMotion ? 1 : 1.07);
    r.on.to(1);
    this.zoomOpen("time", x, y);
    r.locked = false;
    r.last = null;
    r.samples = [];
    const from = r.a.x;
    r.cursor = from;
    r.ft = performance.now();
    r.q = Math.round(from / TIME_STEP) * TIME_STEP;
    this.$(".dial").classList.add("scrubbing");
    r.fq = r.cursor;
    this.ringFollow(x, y, performance.now());
    r.fq = r.cursor;
    r.fine = !!r.zm || r.dist > FINE * R * r.px;
    r.q = Math.round(r.cursor / TIME_STEP / (r.fine ? 1 : 2)) * TIME_STEP * (r.fine ? 1 : 2);
    // The dot flies from where it is (now, or mid-way home) to the finger, keeping its speed.
    if (reducedMotion) r.off.set(0);
    else r.off.set(from - r.cursor, r.a.v).to(0);
    this.ringShow();
  },

  /** The finger's angle round the dial → cursor time (unwrapped so it can circle past midnight). */
  ringFollow(x: number, y: number, t: number) {
    const r = this.rg!;
    r.fx = x; r.fy = y;
    const dx = x - r.cx, dy = y - r.cy;
    const dist = Math.hypot(dx, dy);
    if (dist < DEAD) { r.last = null; return; }
    const sec = mod(Math.atan2(dx, -dy) / (2 * Math.PI), 1) * DAY_SECONDS;
    if (r.last === null) r.cursor += mod(sec - r.cursor + DAY_SECONDS / 2, DAY_SECONDS) - DAY_SECONDS / 2;
    else r.cursor += mod(sec - r.last + DAY_SECONDS / 2, DAY_SECONDS) - DAY_SECONDS / 2;
    r.last = sec;
    r.samples.push({ t, a: r.cursor });
    if (r.samples.length > 6) r.samples.shift();
    r.dist = dist;
    this.anim.kick();
  },

  ringUp(e: PointerEvent, cancelled: boolean) {
    const r = this.rg;
    if (!r || e.pointerId !== r.id) return;
    clearTimeout(r.timer);
    if (r.mode === "pending") {
      r.mode = "idle";
      r.s.to(1);
      if (cancelled) r.suppress = true;
      this.anim.kick();
      return; // a tap: the click that follows does the work
    }
    if (r.mode === "scrub") this.ringEnd(true);
    else if (r.mode === "heat") this.ringHeatEnd(!cancelled);
  },

  /** Back to now: the dot springs home along the shortest way, keeping the finger's speed. */
  ringEnd(fling: boolean) {
    const r = this.rg!;
    if (r.mode === "scrub") this.anim.holds = Math.max(0, this.anim.holds - 1);
    r.mode = "idle";
    r.fx = r.fy = null;
    const home = r.a.x + (mod(this.nowSec - r.a.x + DAY_SECONDS / 2, DAY_SECONDS) - DAY_SECONDS / 2);
    let v = 0;
    if (fling && r.samples.length > 1) {
      const s0 = r.samples[0], s1 = r.samples[r.samples.length - 1];
      if (s1.t - s0.t > 8 && performance.now() - s1.t < 80) v = ((s1.a - s0.a) / (s1.t - s0.t)) * 1000;
    }
    r.off.set(0);
    if (reducedMotion) r.a.set(home);
    else r.a.to(home, Math.max(-40000, Math.min(40000, v)));
    r.s.to(1);
    r.on.to(0);
    r.z.to(0);
    r.seg = -1;
    this.$(".dial").classList.remove("scrubbing");
    this.$(".arcs").querySelectorAll(".hot").forEach((c) => c.classList.remove("hot"));
    this.anim.kick();
  },

  /** The setpoint in effect at `sec` today (or the one carried in from an earlier day) and its period. */
  ringPeriod(sec: number) {
    const today = this.rg?.today ?? Math.floor(this.nowWeekMinute() / 1440);
    let day = today, sp: SP | undefined = [...this.work[today]].reverse().find((p) => p.time <= sec);
    for (let i = 1; i <= 7 && !sp; i++) { day = (today - i + 7) % 7; sp = this.work[day].at(-1); }
    if (!sp) return null;
    const segs = daySegs(this.work, today);
    const seg = Math.max(0, segs.findIndex((g) => g.from <= sec && sec < g.to));
    return { day, sp, carry: day !== today, from: segs[seg].from, to: segs[seg].to, seg };
  },

  /** Hold on the hub: take the heat grip (false if there is nothing it may change). */
  ringHeatArm(y: number) {
    const r = this.rg!;
    if (!this.canEdit || !this.edit || this.sheetS.target > 0 || this.g.kind !== "none") { if (this.canEdit && !this.edit) void this.loadEdit(); return false; }
    const p = this.ringPeriod(this.nowSec);
    if (!p) return false;
    clearTimeout(r.lingerT);
    clearTimeout(r.hintT);
    r.mode = "heat";
    r.suppress = true;
    this.anim.holds++;
    try { this.$(".dial").setPointerCapture(r.id); } catch { /* gone or synthetic */ }
    r.h = { day: p.day, uid: p.sp.uid, from: p.from, to: p.to, carry: p.carry, v0: p.sp.temp, q: p.sp.temp, y0: y, y, atLimit: false, seg: p.seg, col: "" };
    r.fx = r.lx; r.fy = y;
    hap.thunk();
    r.s.to(reducedMotion ? 1 : 1.07);
    r.on.to(1);
    r.hs.to(1);
    this.zoomOpen("heat", r.lx, y);
    const dial = this.$(".dial");
    dial.classList.add("scrubbing", "heatgrip");
    [...this.$(".arcs").children].forEach((c, k) => c.classList.toggle("hot", k === p.seg));
    r.seg = p.seg;
    this.ringHeatShow(false);
    this.anim.kick();
    return true;
  },

  /** Every frame of the heat grip: finger height → value, in 0.5 °C steps with hysteresis. */
  ringHeatQuant() {
    const r = this.rg!, h = r.h!;
    const raw = h.v0 + ((h.y0 - h.y) / G) * TEMP_STEP;
    const cand = Math.min(TEMP_MAX, Math.max(TEMP_MIN, Math.round(raw / TEMP_STEP) * TEMP_STEP));
    if (cand !== h.q && Math.abs(raw - h.q) > TEMP_STEP * THRESH) {
      if (!reducedMotion) r.hp.set(r.hp.x, 120 * Math.sign(cand - h.q)).to(0);
      h.q = cand;
      hap.tick();
      this.ringHeatShow(false);
    }
    const over = raw > TEMP_MAX + TEMP_STEP * THRESH || raw < TEMP_MIN - TEMP_STEP * THRESH;
    if (over && !h.atLimit) hap.bump();
    h.atLimit = over;
  },

  ringHeatShow(after: boolean) {
    const r = this.rg!, h = r.h!;
    const col = tempColor(h.q);
    this.$(".hubv b").textContent = fmtTd(h.q);
    this.$(".scrub").classList.remove("hint");
    const ov = this.$(".mode").classList.contains("ovr");
    const span = `${h.carry ? `from ${DAY_SHORT[h.day]} ` : ""}${formatTime(h.carry ? this.work[h.day].find((s) => s.uid === h.uid)?.time ?? 0 : h.from)}–${h.to >= DAY_SECONDS ? "24:00" : formatTime(h.to)}`;
    this.$(".scrub .sat").textContent = after ? (h.q === h.v0 ? "Unchanged" : "Changed · not sent yet") : `now ${span}`;
    const b = this.$(".scrub .stemp");
    b.textContent = fmtTd(h.q);
    b.style.color = `color-mix(in srgb, ${col} 85%, var(--hc-fg))`;
    this.$(".scrub .span").textContent = h.q === h.v0 ? (ov ? "override on: applies later" : "slide up warmer, down cooler") : `was ${fmtTd(h.v0)}${after ? " · Preview to check" : ""}`;
    if (col !== h.col) {
      h.col = col;
      const arc = this.$(".arcs").children[h.seg] as SVGElement | undefined;
      if (arc) arc.style.stroke = col;
    }
  },

  /** The finger lifts (commit) or the gesture is taken away (revert). */
  ringHeatEnd(keep: boolean) {
    const r = this.rg!, h = r.h!;
    this.anim.holds = Math.max(0, this.anim.holds - 1);
    r.mode = "idle";
    r.fx = r.fy = null;
    r.s.to(1);
    r.z.to(0);
    const changed = keep && h.q !== h.v0;
    if (!changed) h.q = h.v0;
    this.ringHeatShow(true);
    if (changed) {
      hap.thunk();
      const { day, uid, q } = h;
      this.commit((w) => { const sp = w[day].find((s) => s.uid === uid); if (sp) sp.temp = q; }, `Heat to ${fmtTd(q)} now, until ${h.to >= DAY_SECONDS ? "midnight" : formatTime(h.to)}. Not sent; Preview to check.`);
    }
    this.$(".dial").classList.remove("heatgrip");
    const done = () => {
      if (r.mode !== "idle") return;
      r.on.to(0);
      r.hs.to(0);
      r.seg = -1;
      r.h = null;
      this.$(".dial").classList.remove("scrubbing");
      this.$(".arcs").querySelectorAll(".hot").forEach((c) => c.classList.remove("hot"));
      this.anim.kick();
    };
    clearTimeout(r.lingerT);
    if (changed) r.lingerT = window.setTimeout(done, LINGER);
    else done();
    this.anim.kick();
  },

  /** Keyboard and screen reader: set the heat of the period at `sec` today (one pending change). */
  ringHeatSet(t: number, sec: number) {
    if (!this.canEdit) return;
    if (!this.edit) { void this.loadEdit().then(() => this.ringHeatSet(t, sec)); return; }
    const p = this.ringPeriod(sec);
    if (!p) return;
    const q = Math.min(TEMP_MAX, Math.max(TEMP_MIN, Math.round(t / TEMP_STEP) * TEMP_STEP));
    if (q === p.sp.temp) { hap.bump(); return; }
    hap.tick();
    this.commit((w) => { const sp = w[p.day].find((s) => s.uid === p.sp.uid); if (sp) sp.temp = q; }, `${formatTime(p.from)} to ${p.to >= DAY_SECONDS ? "midnight" : formatTime(p.to)}: heat to ${fmtTd(q)}. Not sent.`);
    const r = this.rg!;
    if (r.mode === "key") this.ringShow();
  },

  /** The held dial grows out of the header into a large dial (touch and pen; not keyboard or mouse).
   *  Time grip: placed so the finger sits on its rim where the dot is, so nothing jumps and the
   *  finger traces the large ring. Heat grip: placed clear of the finger (above it, else beside or
   *  below), so the number being changed is never under the thumb. */
  zoomOpen(grip: "time" | "heat", fx: number, fy: number) {
    const r = this.rg!;
    if (r.type === "mouse" || typeof HTMLElement.prototype.showPopover !== "function") return;
    let zo = this.$(".zoom");
    if (!zo) {
      const hrs = [0, 6, 12, 18].map((h) => { const a = (h / 24) * 2 * Math.PI; return `<text class="hr" x="${(50 + 29 * Math.sin(a)).toFixed(1)}" y="${(50 - 29 * Math.cos(a)).toFixed(1)}">${String(h).padStart(2, "0")}</text>`; }).join("");
      const zt = document.createElement("template");
      zt.innerHTML = `<div class="zoom" popover="manual" aria-hidden="true"><div class="zbg"></div><div class="zr"><svg viewBox="0 0 100 100"><circle class="track" r="38" cx="50" cy="50"/><g class="arcs"></g>${hrs}<circle class="nt" r="1.6"/><g class="ringnow"><circle class="nh" r="4.4"/><circle class="nd" r="3"/></g></svg><div class="zc"><i class="up"></i><div class="za"></div><b class="zt"></b><div class="zs"></div><i class="dn"></i></div></div></div>`;
      this.sr.appendChild(zt.content);
      zo = this.$(".zoom");
    }
    if (!r.zm || r.z.x < 0.02) {
      const b = this.$(".dial").getBoundingClientRect();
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
      r.zm = { c0x: b.left + b.width / 2, c0y: b.top + b.height / 2, x, y, s0: b.width / D, D };
      const zr = this.$(".zr");
      zr.style.width = zr.style.height = `${D}px`;
    }
    zo.classList.toggle("heatgrip", grip === "heat");
    if (!zo.matches(":popover-open")) zo.showPopover();
    r.cx = r.zm.x; r.cy = r.zm.y; r.px = r.zm.D / 100;
    r.s.to(1);
    r.z.to(1);
  },

  /** Every frame while the large dial is out: its morph, and a mirror of the small dial and readout. */
  zoomFrame() {
    const r = this.rg!, m = r.zm;
    if (!m) return;
    const zo = this.$(".zoom"), dial = this.$(".dial");
    const z = r.z.x, zc = Math.max(0, Math.min(1, z));
    if (r.z.target === 0 && r.z.resting) {
      r.zm = null;
      if (zo.matches(":popover-open")) zo.hidePopover();
      dial.style.opacity = "";
      return;
    }
    const k = reducedMotion ? 1 : z;
    const x = m.c0x + (m.x - m.c0x) * k, y = m.c0y + (m.y - m.c0y) * k, sc = reducedMotion ? 1 : m.s0 + (1 - m.s0) * z;
    const zr = this.$(".zr");
    zr.style.transform = `translate3d(${(x - m.D / 2).toFixed(1)}px,${(y - m.D / 2).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
    zr.style.opacity = reducedMotion ? zc.toFixed(3) : "1";
    this.$(".zbg").style.opacity = zc.toFixed(3);
    dial.style.opacity = reducedMotion ? (1 - zc).toFixed(3) : "0";
    this.$(".zc").style.opacity = Math.max(0, Math.min(1, (z - 0.35) / 0.65)).toFixed(3);
    // mirror the small dial (attributes only where they changed)
    const cp = (a: Element, b: Element, n: string) => { const v = a.getAttribute(n); if (v !== b.getAttribute(n)) v === null ? b.removeAttribute(n) : b.setAttribute(n, v); };
    const big = zr.querySelector("svg")!;
    cp(this.$(".dial .ringnow"), big.querySelector(".ringnow")!, "transform");
    const nt = this.$(".dial .nt"), bnt = big.querySelector<SVGElement>(".nt")!;
    if (nt) { cp(nt, bnt, "cx"); cp(nt, bnt, "cy"); cp(nt, bnt, "style"); }
    const sa = this.$(".dial .arcs"), ba = big.querySelector(".arcs")!;
    while (ba.childElementCount < sa.childElementCount) ba.appendChild(sa.children[ba.childElementCount].cloneNode());
    [...sa.children].forEach((c, i) => { const d = ba.children[i]; for (const n of ["class", "style", "r", "cx", "cy", "stroke-linecap"]) cp(c, d, n); });
    const scr = dial.classList.contains("scrubbing");
    if (zo.classList.contains("scrubbing") !== scr) zo.classList.toggle("scrubbing", scr);
    // the readout, large, in the middle of the dial
    const tx = (a: string, b: string) => { const v = this.$(a).textContent; const e = this.$(b); if (e.textContent !== v) e.textContent = v; };
    tx(".scrub .sat", ".za"); tx(".scrub .stemp", ".zt"); tx(".scrub .span", ".zs");
    const zt = this.$(".zt");
    const col = this.$(".scrub .stemp").style.color;
    if (zt.style.color !== col) zt.style.color = col;
    const lean = r.h && zo.classList.contains("heatgrip") ? `translate3d(0,${(r.lv * 2.2).toFixed(2)}px,0)` : "";
    if (zt.style.transform !== lean) zt.style.transform = lean;
  },

  ringClick() {
    const r = this.ringInit();
    if (r.suppress) { r.suppress = false; return; }
    this.ringTap();
  },

  ringTap() {
    const r = this.ringInit();
    if (r.mode === "key") this.ringEnd(false);
    if (!reducedMotion) r.s.set(r.s.x, 2.5).to(1); // a small push back
    if (!this.canEdit) return this.ringHint();
    const today = Math.floor(this.nowWeekMinute() / 1440);
    if (this.mode === "week") return this.openDay(today);
    if (this.active !== today) {
      // glide to today the short way round the week
      const t = Math.round(this.dayPos.target) + (mod(today - this.active + 3, 7) - 3);
      this.selected = null;
      this.dayPos.to(t);
      this.setActive(today);
      hap.tick();
      this.announce("Today");
      return;
    }
    if (!this.edit) return;
    const now = [...this.work[today]].reverse().find((s) => s.time <= this.nowSec);
    this.select(now && now.uid !== this.selected ? now.uid : null);
  },

  ringHint() {
    const r = this.ringInit();
    const sc = this.$(".scrub");
    sc.classList.add("hint");
    this.$(".scrub .sat").textContent = "Hold the ring and slide round it to look through today";
    r.on.to(1);
    clearTimeout(r.hintT);
    r.hintT = window.setTimeout(() => r.mode === "idle" && r.on.to(0), 2200);
    this.anim.kick();
  },

  ringKey(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) this.ringTap();
      return;
    }
    const r = this.ringInit();
    if (e.key === "Escape" && r.mode === "key") {
      e.preventDefault();
      e.stopPropagation();
      this.ringEnd(false);
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!this.canEdit) return;
      e.preventDefault();
      e.stopPropagation();
      const sec = r.mode === "key" ? mod(r.q, DAY_SECONDS) : this.nowSec;
      const p = this.ringPeriod(sec);
      if (p) this.ringHeatSet(p.sp.temp + (e.key === "ArrowUp" ? TEMP_STEP : -TEMP_STEP), sec);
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
      this.$(".dial").classList.add("scrubbing");
    }
    r.q = fn(r.q);
    r.a.to(r.q);
    this.ringShow(true);
  },

  ringBlur() {
    if (this.rg?.mode === "key") this.ringEnd(false);
  },

  /** Header readout for the cursor's time, and the period under it highlighted on the ring. */
  ringShow(say = false) {
    const r = this.rg!;
    const today = r.today;
    const sec = mod(r.q, DAY_SECONDS);
    const segs = daySegs(this.work, today);
    const i = Math.max(0, segs.findIndex((s) => s.from <= sec && sec < s.to));
    const sg = segs[i];
    this.$(".scrub").classList.remove("hint");
    this.$(".scrub .sat").textContent = sec === this.nowSec - mod(this.nowSec, TIME_STEP) ? `now ${formatTime(this.nowSec - mod(this.nowSec, 60))}` : `at ${formatTime(sec)}`;
    const b = this.$(".scrub .stemp");
    b.textContent = fmtTd(sg.temp);
    b.style.color = `color-mix(in srgb, ${tempColor(sg.temp)} 85%, var(--hc-fg))`;
    this.$(".scrub .span").textContent = `${formatTime(sg.from)}–${sg.to >= DAY_SECONDS ? "24:00" : formatTime(sg.to)}`;
    if (i !== r.seg) {
      if (r.seg >= 0) hap.tick(); // crossing into another period is felt; 15-min steps are only seen
      r.seg = i;
      [...this.$(".arcs").children].forEach((c, k) => c.classList.toggle("hot", k === i));
    }
    if (say) this.announce(`${formatTime(sec)}, ${fmtTd(sg.temp)}`);
  },

  /** What the ring says to a screen reader: today's periods in one sentence (the scrub, all at once). */
  ringAria() {
    const today = Math.floor(this.nowWeekMinute() / 1440);
    this.$(".dial").setAttribute("aria-label", `Today${this.canEdit ? ". Press to go to now" : ""}. Left and right arrows look through the day${this.canEdit ? "; up and down change the heat at the dot" : ""}.`);
    const rng = this.$<HTMLInputElement>(".heatnow");
    rng.hidden = !this.canEdit;
    const p = this.ringPeriod(this.nowSec);
    if (p && this.canEdit) {
      rng.value = String(p.sp.temp);
      rng.setAttribute("aria-label", "Heat to now, in today's schedule");
      rng.setAttribute("aria-valuetext", `${fmtTd(p.sp.temp)}, from ${formatTime(p.from)} until ${p.to >= DAY_SECONDS ? "midnight" : formatTime(p.to)}`);
    }
    this.$("#ringdesc").textContent = `Today: ${daySegs(this.work, today).map((s) => `${fmtTd(s.temp)} until ${s.to >= DAY_SECONDS ? "midnight" : formatTime(s.to)}`).join(", ")}.`;
  },

  /** Every frame of a scrub (so a finger that stops still lets the filter settle onto it). */
  ringQuant() {
    const r = this.rg!;
    const t = performance.now();
    const dt = Math.max(0.001, (t - r.ft) / 1000);
    r.ft = t;
    r.fq += (r.cursor - r.fq) / (1 + 1 / (2 * Math.PI * CUT * dt));
    const ring = R * r.px;
    if (r.zm) r.fine = true; // the large dial: 15-minute steps right on its rim (~7 px each)
    else if (r.dist > FINE * ring) r.fine = true;
    else if (r.dist < COARSE * ring) r.fine = false;
    // Snap with hysteresis: a step changes only 0.2 of a step past the half-way point, so a
    // resting or trembling finger never flickers between two values.
    const step = r.fine ? TIME_STEP : 2 * TIME_STEP;
    const cand = Math.round(r.fq / step) * step;
    if (cand !== r.q && Math.abs(r.fq - r.q) > step * THRESH) { r.q = cand; this.ringShow(); }
  },

  ringFrame() {
    const r = this.rg!;
    if (r.mode === "idle" && r.a.resting) {
      if (r.a.x !== this.nowSec) r.a.set(this.nowSec); // on "now", unwrapped value back in 0..24 h
    }
    if (r.mode === "heat") this.ringHeatQuant();
    if (r.mode === "scrub") {
      this.ringQuant();
      r.a.set(r.cursor + r.off.x, r.off.v);
      r.locked = r.off.resting;
    }
    const on = Math.max(0, Math.min(1, r.on.x));
    const ang = (mod(r.a.x, DAY_SECONDS) / DAY_SECONDS) * 2 * Math.PI;
    const live = r.mode === "scrub" || r.mode === "key";
    this.$(".ringnow").setAttribute("transform", `translate(${(50 + R * Math.sin(ang)).toFixed(2)} ${(50 - R * Math.cos(ang)).toFixed(2)}) scale(${(1 + 0.55 * on).toFixed(3)})`);
    const na = (this.nowSec / DAY_SECONDS) * 2 * Math.PI;
    const nt = this.$(".nt");
    nt.setAttribute("cx", (50 + R * Math.sin(na)).toFixed(2));
    nt.setAttribute("cy", (50 - R * Math.cos(na)).toFixed(2));
    nt.style.opacity = (live ? on : 0).toFixed(3);
    // today's bar below carries the same cursor, so ring and bar read as one timeline
    const row = this.rows[r.today];
    const bw = Number(row?.querySelector("svg")?.getAttribute("width")) || 0;
    const tf = `translate(${(((mod(r.a.x, DAY_SECONDS) - this.nowSec) / DAY_SECONDS) * bw).toFixed(1)}px,0)`;
    if (tf !== r.nm) {
      const nm = row?.querySelector<SVGGElement>(".nowmark");
      if (nm) nm.style.transform = tf;
      r.nm = tf;
    }
    (this.$(".dial svg") as HTMLElement).style.transform = `scale(${r.s.x.toFixed(4)})`;
    // the hub: room temperature gives way to the value being set; it leans toward the next step
    const hs = Math.max(0, Math.min(1, r.hs.x));
    this.$(".roomt").style.opacity = (1 - hs).toFixed(3);
    const hv = this.$(".hubv");
    hv.style.opacity = hs.toFixed(3);
    hv.style.transform = `scale(${(0.85 + 0.15 * hs).toFixed(3)})`;
    let lean = 0;
    if (r.mode === "heat" && r.h && !reducedMotion) {
      const res = ((r.h.y0 - r.h.y) / G) * TEMP_STEP + r.h.v0 - r.h.q; // °C past the shown step
      lean = -7 * Math.tanh((res / TEMP_STEP) * 0.9);
    }
    r.lv = lean - r.hp.x;
    (hv.firstElementChild!.nextElementSibling as HTMLElement).style.transform = `translate3d(0,${r.lv.toFixed(2)}px,0)`;
    // the header's own lines step back and the readout takes their place, in the same spots
    const rest = (1 - Math.min(1, on * 1.6)).toFixed(3);
    for (const el of [this.$(".mode"), this.$(".tgt")]) el.style.opacity = rest;
    const sc = this.$(".scrub");
    sc.style.opacity = Math.max(0, on * 1.4 - 0.4).toFixed(3);
    sc.style.transform = `translate3d(0,${((1 - on) * 6).toFixed(2)}px,0)`;
    sc.style.visibility = on < 0.002 ? "hidden" : "visible";
    this.zoomFrame();
  },
};

export function install(proto: C) {
  Object.assign(proto, methods);
  // ride along with the card's own frame and header refresh
  const frame = proto.frame, header = proto.refreshHeader;
  proto.frame = function (this: C, dt: number, now: number) {
    const more = frame.call(this, dt, now);
    if (this.rg && this.L && this.base) this.ringFrame();
    return more;
  };
  proto.refreshHeader = function (this: C) {
    header.call(this);
    if (this.rg && this.base) {
      this.rg.today = Math.floor(this.nowWeekMinute() / 1440);
      this.rg.nm = ""; // the bars may have been redrawn
      this.ringAria();
    }
  };
}
