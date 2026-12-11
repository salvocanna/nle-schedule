// The header's 24-hour ring as a control (loaded on idle or on the first touch, so the card's eager
// code stays within budget). Read-only: nothing here edits the schedule.
//   tap        → "go to now", one level closer each time: week → today's chart → the setpoint
//                in effect now → (again) deselect. Read-only users: a hint about holding.
//   hold+slide → scrub through today: the now-dot leaves its place and follows the finger round
//                the ring (by angle, so sliding outward gives finer control and uncovers the
//                ring); the header shows that time's temperature; release and it springs home.
//   mouse/pen  → drag scrubs at once (no page scroll to protect). Keyboard: Enter/Space = tap,
//                ←/→ scrub 15 min (Shift: 1 h), Home/End, Escape or leaving returns to now.
import { DAY_SECONDS, TIME_STEP, formatTime } from "./model.ts";
import { Spring, reducedMotion } from "./spring.ts";
import { SLOP, HOLD_MS, THRESH, mod, fmtTd, daySegs, tempColor } from "./ui.ts";
import * as hap from "./haptics.ts";
import type { NleScheduleCard } from "./card.ts";

type C = NleScheduleCard;
const DEAD = 13; // px around the centre where the angle is too unsteady to follow
// Precision follows distance, like a jog wheel: with the finger on the ring (r ≈ 35 px, where
// 1 px ≈ 6 min) the readout steps by 30 minutes; slide outward past FINE × the ring's radius and
// it steps by 15. The readout reads a lightly smoothed cursor (CUT Hz); the dot itself stays raw.
const FINE = 1.7, COARSE = 1.45, CUT = 2;
const R = 38; // ring radius in the 100-unit viewBox

export interface RingState {
  a: Spring; // the dot: seconds since today's midnight, unwrapped (may run past 24 h)
  off: Spring; // while scrubbing the dot = finger + off; off decays to 0 (no lag behind a moving finger)
  s: Spring; // ring scale
  on: Spring; // scrub readout 0..1
  mode: "idle" | "pending" | "scrub" | "key";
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
}

// Kept here, not in styles.ts: the card's eager CSS is part of its size budget.
const CSS = `.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap} .dial{cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none} .dial svg{will-change:transform} .dial .nt{fill: none;stroke: var(--hc-fg);stroke-width: 1.4;opacity: 0;} .arcs circle.hot{stroke-width: 13;} .dial.scrubbing .arcs circle:not(.hot){opacity: .32 !important;} .scrub{position: absolute;left: 0;right: 0;bottom: 0;top: 19px;display: flex;flex-direction: column;justify-content: center;gap: 1px;visibility: hidden;pointer-events: none;will-change: transform, opacity;} .scrub .sat{font-size: 15px;font-weight: 500;font-variant-numeric: tabular-nums;} .scrub .sv{display: flex;align-items: baseline;column-gap: 8px;flex-wrap: wrap;} .scrub .stemp{font-size: 30px;font-weight: 600;letter-spacing: -.03em;line-height: 1.05;font-variant-numeric: tabular-nums;} .scrub .span{font-size: 12.5px;color: var(--hc-fg2);font-variant-numeric: tabular-nums;} .scrub.hint .sv{display: none;} .scrub.hint .sat{font-size: 13px;color: var(--hc-fg2);line-height: 1.3;} .arcs circle{transition-property: stroke-dasharray, stroke-dashoffset, stroke, opacity, stroke-width;} @container (max-width: 330px){.scrub .stemp{font-size: 26px;}} @media (prefers-reduced-motion: reduce){.arcs circle{transition: none;}}`;

const methods: ThisType<C> & Partial<C> = {
  ringInit() {
    if (this.rg) return this.rg;
    const a = new Spring(this.nowSec, { k: 300, zeta: 0.9, eps: 2 }, this.anim);
    const s = new Spring(1, { k: 520, zeta: 0.62, eps: 0.0005 }, this.anim);
    const on = new Spring(0, { k: 420, zeta: 1, eps: 0.002 }, this.anim);
    const off = new Spring(0, { k: 520, zeta: 1, eps: 2 }, this.anim);
    this.anim.track(a, s, on, off);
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
    dial.insertAdjacentHTML("beforeend", `<span class="vh" id="ringdesc"></span>`);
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
    lis("touchmove", (e) => this.rg?.mode === "scrub" && e.preventDefault(), { passive: false });
    lis("contextmenu", (e) => e.preventDefault());
    queueMicrotask(() => this.ringAria());
    this.rg = { a, off, s, on, mode: "idle", id: -1, type: "", x0: 0, y0: 0, lx: 0, ly: 0, timer: 0, cx: 0, cy: 0, px: 1, last: null, cursor: 0, locked: false, q: 0, seg: -1, suppress: false, samples: [], hintT: 0, fx: null, fy: null, today: Math.floor(this.nowWeekMinute() / 1440), nm: "", fq: 0, ft: 0, dist: 40, fine: false };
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
    const b = this.$(".dial").getBoundingClientRect();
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
  },

  ringArm(x: number, y: number) {
    const r = this.rg!;
    if (r.mode !== "pending") return;
    r.mode = "scrub";
    r.suppress = true;
    this.anim.holds++; // keep frames coming while the finger rests
    try { this.$(".dial").setPointerCapture(r.id); } catch { /* gone or synthetic */ }
    hap.thunk();
    r.s.to(reducedMotion ? 1 : 1.07);
    r.on.to(1);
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
    r.fine = r.dist > FINE * R * r.px;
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
    r.seg = -1;
    this.$(".dial").classList.remove("scrubbing");
    this.$(".arcs").querySelectorAll(".hot").forEach((c) => c.classList.remove("hot"));
    this.anim.kick();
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
    this.$(".dial").setAttribute("aria-label", `Today${this.canEdit ? ". Press to go to now" : ""}. Arrow keys look through the day.`);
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
    if (r.dist > FINE * ring) r.fine = true;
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
    // the header's own lines step back and the readout takes their place, in the same spots
    const rest = (1 - Math.min(1, on * 1.6)).toFixed(3);
    for (const el of [this.$(".mode"), this.$(".tgt")]) el.style.opacity = rest;
    const sc = this.$(".scrub");
    sc.style.opacity = Math.max(0, on * 1.4 - 0.4).toFixed(3);
    sc.style.transform = `translate3d(0,${((1 - on) * 6).toFixed(2)}px,0)`;
    sc.style.visibility = on < 0.002 ? "hidden" : "visible";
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
