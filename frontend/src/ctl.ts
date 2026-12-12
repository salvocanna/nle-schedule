// The card's state and behaviour, apart from React: Home Assistant's data in, the editable
// working week, navigation, selection, undo, and the animated values. React components read
// it through two small stores (the card, and the ring, which changes on every step of a slide)
// and bind its motion values to styles; the day chart's SVG, which is redrawn from many values
// at once, is painted here on motion's frame loop.
import { frame } from "motion/react";
import { DAY_NAMES, DAY_SECONDS, TIME_STEP, TEMP_MIN, TEMP_MAX, formatTime, zonedNow, type Schedule } from "./model.ts";
import type { CardConfig, Hass, HassEntity } from "./shared.ts";
import { Sp, setReduced, isReduced } from "./sp.ts";
import { type Week, type SP, weekFrom, cloneWeek, carryIn, changedDays } from "./work.ts";
import { SLOP, MIN_PX_PER_SLOT, THRESH, R, lerp, clamp, lerpRect, mod, fmtT, fmtTd, rubber, tempColor, backOut, svgEl, daySegs, type Live, type Rect } from "./ui.ts";

/** Per-setpoint animated display state, keyed by uid; outlives deletion while it shrinks away. */
export interface Vis {
  uid: number;
  day: number;
  temp: Sp;
  time: Sp;
  scale: Sp;
  pop: Sp; // label "pop" on each step
  offX: Sp; // handle offset from its chart position (finger / release)
  offY: Sp;
  ghost: boolean;
  el?: HTMLButtonElement | null;
  dotEl?: HTMLElement | null;
  lastLabel?: string;
  lastShown?: boolean;
  lastColor?: string;
}

export type Gesture =
  | { kind: "none" }
  | {
      kind: "pending" | "armed" | "temp" | "time" | "swipe" | "ignored";
      id: number;
      type: string;
      x0: number; y0: number; x: number; y: number;
      t0: number;
      uid: number | null; // point under the finger
      fromSelected: boolean;
      hx0: number; hy0: number; // handle position at pointerdown
      v0: number; q: number; // start value and current quantized value
      lo: number; hi: number; // value bounds
      g: number; // px per step on the drag axis
      dayPos0: number;
      samples: { t: number; x: number; y: number }[];
      timer: number;
      atLimit: boolean;
    };

export interface Zoom {
  grip: "time" | "heat";
  c0x: number; c0y: number; s0: number; // the header dial: centre and scale relative to the large one
  x: number; y: number; D: number; // the large dial: centre and diameter (viewport px)
}

export interface RingState {
  a: Sp; // the dot: seconds since today's midnight, unwrapped (may run past 24 h)
  off: Sp; // while scrubbing the dot = finger + off; off decays to 0 (no lag behind a moving finger)
  s: Sp; // ring scale
  on: Sp; // readout 0..1
  hs: Sp; // hub shows the heat value (1) or the room temperature (0)
  hp: Sp; // per-step pop of the hub value
  mode: "idle" | "pending" | "scrub" | "key" | "heat";
  grip: "time" | "heat";
  h: { day: number; uid: number; from: number; to: number; carry: boolean; v0: number; q: number; y0: number; y: number; atLimit: boolean; seg: number } | null;
  id: number; type: string; x0: number; y0: number; lx: number; ly: number; timer: number;
  cx: number; cy: number; px: number; // dial centre (client px) and px per viewBox unit
  last: number | null; // last finger angle in seconds (wrapped), for unwrapping
  cursor: number; // where the finger says the cursor is (unwrapped)
  q: number; // quantized time shown (unwrapped)
  seg: number; // today's period under the cursor (highlighted), -1 for none
  suppress: boolean; // swallow the click that follows a hold
  samples: { t: number; a: number }[];
  hintT: number;
  hint: boolean;
  fx: number | null; fy: number | null;
  today: number;
  nm: string; // last transform given to today's bar marker
  fq: number; ft: number; // smoothed cursor and its time
  dist: number; // finger's distance from the centre (px)
  fine: boolean; // 15-minute steps (finger outside the ring) or 30
  lv: number; // the hub value's lean + pop (px), mirrored larger on the large dial
  /** The readout that takes the header's place while the ring is in use. */
  ro: { sat: string; temp: string; col: string; span: string };
  zm: Zoom | null;
  zv: boolean; // the large dial is on screen (also while it goes back)
  zlast: Zoom | null;
  /** Where the large dial goes back to when it closes: the header dial, measured at release. */
  home: { x: number; y: number; s: number };
}

/** A pending change made away from the day chart, shown under the header until previewed or undone. */
export interface Notice { id: number; text: string }

export class Store {
  private n = 0;
  private ls = new Set<() => void>();
  sub = (f: () => void) => { this.ls.add(f); return () => { this.ls.delete(f); }; };
  get = () => this.n;
  bump() { this.n++; for (const f of this.ls) f(); }
}

type EditMod = typeof import("./edit.ts");
type RingMod = typeof import("./ring.ts");

export class Ctl {
  readonly sr: ShadowRoot;
  /** Card-wide changes (data, navigation, selection). */
  readonly main = new Store();
  /** The ring's readout, highlight and large dial. */
  readonly ring = new Store();

  // ---------- Home Assistant ----------
  config?: CardConfig;
  hassObj?: Hass;
  watched: (HassEntity | undefined)[] = [];
  canEdit = true;
  msg = "";
  baseHash?: string;
  /** A newer schedule from the device that arrived while edits were pending. */
  latest?: Schedule;
  live: Live = {};

  // ---------- model ----------
  base?: Schedule;
  baseWeek: Week = [];
  work: Week = [];
  undoStack: Week[] = [];

  // ---------- view ----------
  mode: "week" | "day" = "week";
  active = 0;
  selected: number | null = null;
  vis = new Map<number, Vis>();
  g: Gesture = { kind: "none" };
  sheet = false;
  notice: Notice | null = null;
  svc?: { state: "loading" | "done" | "error"; res?: Record<string, any>; msg?: string };
  W = 300;
  geo = computeGeo(300);
  nowSec = 0;
  holds = 0;
  ghostDay = -1;
  editor?: HTMLElement & { open: (o: object) => void; updateHass?: (h: Hass) => void };

  // ---------- animated values ----------
  morph = new Sp(0, { k: 260, z: 0.88, eps: 0.0005 });
  morphOff = new Sp(0, { k: 260, z: 0.9, eps: 0.05 });
  dayPos = new Sp(0, { k: 300, z: 0.92, eps: 0.0005 });
  kx = new Sp(1, { k: 360, z: 0.95 });
  ky = new Sp(1, { k: 360, z: 0.95 });
  // chart zoom: screen = unzoomed * k + b
  bx = new Sp(0, { k: 360, z: 0.95, eps: 0.05 });
  by = new Sp(0, { k: 360, z: 0.95, eps: 0.05 });
  domLo = new Sp(15, { k: 200, z: 1, eps: 0.005 });
  domHi = new Sp(23, { k: 200, z: 1, eps: 0.005 });
  ghostA = new Sp(0, { k: 300, z: 1 });
  tipS = new Sp(0, { k: 500, z: 0.85 });
  guideS = new Sp(0, { k: 420, z: 1 });
  rowDir = Array.from({ length: 7 }, () => new Sp(0, { k: 260, z: 0.9 }));
  rg: RingState;

  // ---------- lazily loaded behaviour ----------
  em?: EditMod;
  rm?: RingMod;
  private emP?: Promise<EditMod>;
  private rmP?: Promise<RingMod>;

  /** Elements the painter writes to, registered by the components that render them. */
  el: Record<string, any> = {};
  private nowTimer = 0;
  private mq?: MediaQueryList;

  constructor(sr: ShadowRoot) {
    this.sr = sr;
    const z = (x: number, o: ConstructorParameters<typeof Sp>[1]) => new Sp(x, o);
    this.rg = {
      a: z(0, { k: 300, z: 0.9, eps: 2 }), off: z(0, { k: 520, z: 1, eps: 2 }), s: z(1, { k: 520, z: 0.62, eps: 0.0005 }),
      on: z(0, { k: 420, z: 1, eps: 0.002 }), hs: z(0, { k: 420, z: 1, eps: 0.002 }), hp: z(0, { k: 700, z: 0.5, eps: 0.002 }),
      mode: "idle", grip: "time", h: null, id: -1, type: "", x0: 0, y0: 0, lx: 0, ly: 0, timer: 0, cx: 0, cy: 0, px: 1,
      last: null, cursor: 0, q: 0, seg: -1, suppress: false, samples: [], hintT: 0, hint: false, fx: null, fy: null,
      today: 0, nm: "", fq: 0, ft: 0, dist: 40, fine: false, lv: 0, ro: { sat: "", temp: "", col: "", span: "" }, zm: null, zv: false, zlast: null,
      home: { x: 0, y: 0, s: 1 },
    };
    // Any animated value moving repaints the chart on motion's frame loop.
    for (const s of this.springs()) s.mv.on("change", this.kick);
  }
  private springs(): Sp[] {
    const r = this.rg;
    return [this.morph, this.morphOff, this.dayPos, this.kx, this.ky, this.bx, this.by, this.domLo, this.domHi, this.ghostA, this.tipS, this.guideS, ...this.rowDir, r.a, r.off, r.s, r.on, r.hs, r.hp];
  }
  get reduced() { return isReduced(); }

  // ---------- lifecycle ----------
  attach() {
    if (!this.mq) {
      this.mq = matchMedia("(prefers-reduced-motion: reduce)");
      this.mq.addEventListener?.("change", (e) => { setReduced(e.matches); this.main.bump(); });
    }
    setReduced(this.mq.matches);
    clearInterval(this.nowTimer);
    this.nowTimer = window.setInterval(() => this.refreshClock(), 30000);
    this.refreshClock();
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
    idle(() => { void this.loadRing(); if (this.canEdit) void this.loadEdit(); });
  }
  detach() { clearInterval(this.nowTimer); }

  loadEdit() { return (this.emP ??= import("./edit.ts").then((m) => { this.em = m; m.mountHaptics(this.sr); this.main.bump(); return m; })); }
  loadRing() { return (this.rmP ??= import("./ring.ts").then((m) => { this.rm = m; m.mountHaptics(this.sr); this.ring.bump(); return m; })); }

  // ---------- Home Assistant ----------
  setConfig(c: CardConfig) {
    this.config = c;
    if (this.hassObj) this.setHass(this.hassObj, true);
    this.main.bump();
  }

  /** HA pushes `hass` on every state change anywhere; only react when a watched entity changed. */
  setHass(hass: Hass, force = false) {
    const first = !this.hassObj;
    this.hassObj = hass;
    if (!this.config) return;
    const next = [hass.states?.[this.config.entity], this.config.climate_entity ? hass.states?.[this.config.climate_entity] : undefined];
    const admin = !!hass.user?.is_admin;
    if (!first && !force && next.every((x, i) => x === this.watched[i]) && admin === this.canEdit) return;
    this.watched = next;
    this.canEdit = admin;
    this.editor?.updateHass?.(hass);
    const [sensor, climate] = next;
    const a = climate?.attributes ?? {};
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
    this.live = { room: num(a.current_temperature), target: num(a.temperature), action: typeof a.hvac_action === "string" ? a.hvac_action : undefined, tz: hass.config?.time_zone };
    const days = sensor?.attributes?.days;
    this.msg = !sensor ? `Entity ${this.config.entity} not found.` : !days || typeof days !== "object" ? (this.base ? "" : "No schedule yet.") : "";
    if (days && typeof days === "object") {
      const hash = (sensor!.attributes.sha256 as string | undefined) ?? sensor!.state;
      if (hash !== this.baseHash) {
        this.baseHash = hash;
        const s = sensor!.attributes as unknown as Schedule;
        // Never pull the rug from under pending edits or a finger: the preview will report "stale".
        if (this.base && (this.dirty() || this.g.kind !== "none" || this.rg.mode !== "idle")) this.latest = s;
        else this.setSchedule(s);
      }
    }
    if (!this.canEdit && this.mode === "day") this.closeDay();
    this.refreshClock();
  }

  setSchedule(s: Schedule) {
    this.base = s;
    this.baseWeek = weekFrom(s);
    this.work = cloneWeek(this.baseWeek);
    this.latest = undefined;
    this.selected = null;
    this.undoStack = [];
    this.notice = null;
    this.syncVis(true);
    this.fitDomain(true);
    this.refresh();
  }

  dirty() { return !!this.base && changedDays(this.base, this.work).some(Boolean); }
  get ready() { return !!this.base && !this.msg && this.work.length === 7; }

  /** Data or view changed: re-render, repaint. */
  refresh() {
    this.main.bump();
    this.kick();
  }

  // ---------- time ----------
  nowWeekMinute() {
    if (this.live.weekMinute !== undefined) return this.live.weekMinute;
    if (this.live.tz) {
      try {
        const z = zonedNow(new Date(), this.live.tz);
        if (z.weekday >= 0) return z.weekday * 1440 + Math.floor(z.seconds / 60);
      } catch { /* unknown zone: fall back to the browser's */ }
    }
    const d = new Date();
    return ((d.getDay() + 6) % 7) * 1440 + d.getHours() * 60 + d.getMinutes();
  }
  refreshClock() {
    const wm = this.nowWeekMinute();
    this.nowSec = (wm % 1440) * 60;
    this.rg.today = Math.floor(wm / 1440);
    this.rg.nm = "";
    if (this.rg.mode === "idle" && this.rg.a.resting) this.rg.a.set(this.nowSec);
    this.refresh();
    this.ring.bump();
  }
  tempAt(day: number, sec: number, w = this.work) {
    if (w.length !== 7) return undefined;
    let t = carryIn(w, day);
    for (const sp of w[day]) if (sp.time <= sec) t = sp.temp;
    return t;
  }

  // ---------- geometry (computed once per width) ----------
  setWidth(w: number) {
    if (!w || Math.abs(w - this.W) < 0.5) return;
    this.W = w;
    this.geo = computeGeo(w);
    this.refresh();
  }
  stripRect(d: number): Rect {
    const L = this.geo;
    const cy = d * L.rowH + L.rowH / 2;
    return { x0: L.stripX0, y0: cy - L.stripH / 2, x1: L.stripX1, y1: cy + L.stripH / 2 };
  }
  /** Current chart rect: morphs from the day's strip in the week list to the plot. */
  chartRect(): Rect {
    if (this.reduced) return { ...this.geo.P };
    const r = lerpRect(this.stripRect(this.active), this.geo.P, this.morph.x);
    r.y0 += this.morphOff.x;
    r.y1 += this.morphOff.x;
    return r;
  }
  ep() { return this.reduced ? 1 : clamp((this.morph.x - 0.15) / 0.85, 0, 1); }
  xOf(sec: number, C: Rect, ox: number) {
    const x = C.x0 + ox + (sec / DAY_SECONDS) * (C.x1 - C.x0);
    return x * this.kx.x + this.bx.x;
  }
  yOfNoZoom(t: number, C: Rect) {
    const e = this.ep();
    const top = C.y0 + 14 * e, bot = C.y1 - 8 * e;
    return top + ((this.domHi.x - t) / (this.domHi.x - this.domLo.x)) * (bot - top);
  }
  yOf(t: number, C: Rect) { return this.yOfNoZoom(t, C) * this.ky.x + this.by.x; }
  xOfNoZoom(sec: number, C: Rect) { return C.x0 + (sec / DAY_SECONDS) * (C.x1 - C.x0); }
  pxPerHalfDegree() {
    const P = this.geo.P;
    return ((P.y1 - P.y0 - 22) / (this.domHi.target - this.domLo.target)) * 0.5;
  }
  pxPerSlot() {
    const P = this.geo.P;
    return ((P.x1 - P.x0) / DAY_SECONDS) * TIME_STEP;
  }
  limitY(dy: number, g: Extract<Gesture, { id: number }>) {
    // finger offset, rubber-banded past the 9 / 32 °C limits
    const toHi = -((g.hi - g.v0) / 0.5) * g.g;
    const toLo = ((g.v0 - g.lo) / 0.5) * g.g;
    if (dy < toHi - g.g * THRESH) return toHi - g.g * THRESH + rubber(dy - (toHi - g.g * THRESH));
    if (dy > toLo + g.g * THRESH) return toLo + g.g * THRESH + rubber(dy - (toLo + g.g * THRESH));
    return dy;
  }
  limitX(dx: number, g: Extract<Gesture, { id: number }>) {
    const toLo = -((g.v0 - g.lo) / TIME_STEP) * g.g;
    const toHi = ((g.hi - g.v0) / TIME_STEP) * g.g;
    if (dx < toLo - g.g * THRESH) return toLo - g.g * THRESH + rubber(dx - (toLo - g.g * THRESH));
    if (dx > toHi + g.g * THRESH) return toHi + g.g * THRESH + rubber(dx - (toHi + g.g * THRESH));
    return dx;
  }

  // ---------- model helpers ----------
  selectedSP(): SP | undefined {
    if (this.selected === null || this.mode !== "day") return undefined;
    return this.work[this.active]?.find((s) => s.uid === this.selected);
  }
  bounds(day: number, uid: number): [number, number] {
    const sps = this.work[day];
    const i = sps.findIndex((s) => s.uid === uid);
    const lo = i > 0 ? sps[i - 1].time + TIME_STEP : 0;
    const hi = i >= 0 && i < sps.length - 1 ? sps[i + 1].time - TIME_STEP : DAY_SECONDS - TIME_STEP;
    return [lo, hi];
  }

  /** Bring per-point springs in line with the working copy; removed points shrink away. */
  syncVis(instant: boolean) {
    const seen = new Set<number>();
    this.work.forEach((day, d) => {
      for (const sp of day) {
        seen.add(sp.uid);
        let v = this.vis.get(sp.uid);
        if (!v) {
          v = {
            uid: sp.uid, day: d,
            temp: new Sp(sp.temp, { k: 520, z: 0.82, eps: 0.002 }),
            time: new Sp(sp.time, { k: 520, z: 0.9, eps: 1 }),
            scale: new Sp(instant ? 1 : 0, { k: 420, z: 0.7 }),
            pop: new Sp(0, { k: 700, z: 0.5 }),
            offX: new Sp(0, { k: 420, z: 0.78, eps: 0.05 }),
            offY: new Sp(0, { k: 420, z: 0.78, eps: 0.05 }),
            ghost: false,
          };
          for (const s of [v.temp, v.time, v.scale, v.pop, v.offX, v.offY]) s.mv.on("change", this.kick);
          this.vis.set(sp.uid, v);
        }
        v.day = d;
        v.ghost = false;
        if (instant) { v.temp.set(sp.temp); v.time.set(sp.time); }
        else { v.temp.to(sp.temp); v.time.to(sp.time); }
        v.scale.to(1);
      }
    });
    for (const v of this.vis.values()) {
      if (seen.has(v.uid) || v.ghost) continue;
      v.ghost = true;
      // Flatten into the preceding period so the step line closes smoothly.
      const prev = [...this.work[v.day]].reverse().find((s) => s.time < v.time.target);
      const t = prev ? prev.temp : carryIn(this.work, v.day);
      if (t !== undefined) v.temp.to(t);
      v.scale.to(0);
      if (this.selected === v.uid) this.selected = null;
    }
  }

  fitDomain(instant: boolean) {
    let lo = Infinity, hi = -Infinity;
    for (const d of this.work) for (const s of d) { lo = Math.min(lo, s.temp); hi = Math.max(hi, s.temp); }
    if (!Number.isFinite(lo)) { lo = 17; hi = 21; }
    lo = Math.floor(lo) - 1;
    hi = Math.ceil(hi) + 1;
    if (hi - lo < 6) { const m = (hi + lo) / 2; lo = Math.floor(m - 3); hi = lo + 6; }
    if (instant) { this.domLo.set(lo); this.domHi.set(hi); } else { this.domLo.to(lo); this.domHi.to(hi); }
  }

  /** Periods of a day, from animated values (or stored values when `animated` is false). */
  segments(day: number, animated: boolean) {
    type Pt = { time: number; temp: number; uid: number };
    let pts: Pt[];
    if (animated) {
      pts = [];
      for (const v of this.vis.values()) if (v.day === day) pts.push({ time: v.time.x, temp: v.temp.x, uid: v.uid });
      pts.sort((a, b) => a.time - b.time);
    } else pts = this.work[day].map((s) => ({ time: s.time, temp: s.temp, uid: s.uid }));
    let carry = carryIn(this.work, day) ?? 18;
    if (animated) {
      // carry-in follows the animated last point of the previous non-empty day
      for (let i = 1; i <= 7; i++) {
        const dd = (day - i + 7) % 7;
        let best: Vis | null = null;
        for (const v of this.vis.values()) if (v.day === dd && !v.ghost && (!best || v.time.x > best.time.x)) best = v;
        if (best) { carry = best.temp.x; break; }
      }
    }
    const segs: { from: number; to: number; temp: number; uid: number | null }[] = [];
    let t0 = 0, temp = carry, uid: number | null = null;
    for (const p of pts) {
      if (p.time > t0) segs.push({ from: t0, to: p.time, temp, uid });
      t0 = Math.max(t0, p.time);
      temp = p.temp;
      uid = p.uid;
    }
    segs.push({ from: t0, to: DAY_SECONDS, temp, uid });
    return segs;
  }

  // ---------- navigation ----------
  openDay(d: number) {
    if (!this.canEdit || !this.ready || (this.mode === "day" && this.active === d)) return;
    void this.loadEdit();
    const p = this.morph.x;
    if (p > 0.001 && d !== this.active && !this.reduced) {
      // Retarget mid-flight: keep the chart where it is now, then glide.
      const old = lerpRect(this.stripRect(this.active), this.geo.P, p);
      const nw = lerpRect(this.stripRect(d), this.geo.P, p);
      this.morphOff.set(this.morphOff.x + old.y0 - nw.y0, this.morphOff.v).to(0);
      this.ghostDay = this.active;
      this.ghostA.set(1).to(0);
    }
    this.active = d;
    this.dayPos.set(d);
    this.mode = "day";
    this.selected = null;
    this.rowDir.forEach((s, i) => s.to(Math.sign(i - d)));
    this.morph.to(1);
    this.em?.hap.thunk();
    this.updateZoom();
    this.refresh();
    this.announce(`${DAY_NAMES[d]} opened`);
    // keep focus inside the day view for keyboard users
    queueMicrotask(() => this.el.back?.focus({ preventScroll: true }));
  }
  closeDay() {
    if (this.mode === "week") return;
    this.mode = "week";
    this.selected = null;
    const d = mod(Math.round(this.dayPos.target), 7);
    if (d !== this.active) {
      this.active = d;
      this.rowDir.forEach((s, i) => (this.morph.x > 0.98 ? s.set(Math.sign(i - d)) : s.to(Math.sign(i - d))));
    }
    this.dayPos.to(Math.round(this.dayPos.target));
    this.kx.to(1); this.bx.to(0); this.ky.to(1); this.by.to(0);
    this.morph.to(0);
    this.refresh();
    this.announce("Week");
    queueMicrotask(() => this.el.rows?.[this.active]?.focus({ preventScroll: true }));
  }
  stepDay(dir: number) {
    if (this.mode !== "day") return;
    this.selected = null;
    const t = Math.round(this.dayPos.target) + dir;
    this.dayPos.to(t);
    this.setActive(mod(t, 7));
    this.em?.hap.tick();
  }
  setActive(d: number) {
    if (d === this.active) return;
    this.active = d;
    this.selected = null;
    this.rowDir.forEach((s, i) => s.set(Math.sign(i - d)));
    this.updateZoom();
    this.refresh();
  }

  /** Horizontal zoom that puts the selected point's neighbours at least 52 px away. */
  zoomFor(sp: SP) {
    const day = this.work[this.active];
    const i = day.findIndex((s) => s.uid === sp.uid);
    const P = this.geo.P;
    const pps = (P.x1 - P.x0) / DAY_SECONDS;
    let gap = Infinity;
    if (i > 0) gap = Math.min(gap, (sp.time - day[i - 1].time) * pps);
    if (i >= 0 && i < day.length - 1) gap = Math.min(gap, (day[i + 1].time - sp.time) * pps);
    return clamp(52 / gap, 1, 3.2);
  }
  updateZoom() {
    if (this.g.kind === "time") return;
    const sp = this.selectedSP();
    let K = 1, b = 0;
    if (sp && this.mode === "day") {
      K = this.zoomFor(sp);
      // Keep the point where it is on screen (inside the plot) and spread its neighbours around it.
      const P = this.geo.P;
      const u = this.xOfNoZoom(sp.time, P);
      const X = clamp(u * this.kx.target + this.bx.target, P.x0 + 24, P.x1 - 24);
      b = clamp(X - u * K, P.x1 * (1 - K), P.x0 * (1 - K));
    }
    this.kx.to(K);
    this.bx.to(b);
  }
  /** Time drag: at least MIN_PX_PER_SLOT per 15 minutes. */
  zoomForDrag(sp: SP) {
    const K = Math.max(this.zoomFor(sp), MIN_PX_PER_SLOT / this.pxPerSlot());
    const P = this.geo.P;
    const u = this.xOfNoZoom(sp.time, P);
    const X = clamp(u * this.kx.target + this.bx.target, P.x0 + 24, P.x1 - 24);
    this.kx.to(K);
    this.bx.to(clamp(X - u * K, P.x1 * (1 - K), P.x0 * (1 - K)));
    return K;
  }

  // ---------- selection and edits (shared by the chart, the ring and the keyboard) ----------
  select(uid: number | null, haptic = true) {
    if (this.selected === uid) return;
    this.selected = uid;
    if (uid !== null) {
      this.vis.get(uid)?.pop.set(0, 8).to(0);
      if (haptic) this.em?.hap.tick();
      const sp = this.selectedSP();
      if (sp) this.announce(`Selected ${formatTime(sp.time)}, ${fmtTd(sp.temp)}`);
    }
    this.updateZoom();
    this.refresh();
  }

  commit(mut: (w: Week) => void, say?: string) {
    this.undoStack.push(cloneWeek(this.work));
    const w = cloneWeek(this.work);
    mut(w);
    for (const d of w) d.sort((a, b) => a.time - b.time);
    this.work = w;
    this.syncVis(false);
    this.fitDomain(false);
    if (this.selected !== null && !this.work[this.active].some((s) => s.uid === this.selected)) this.selected = null;
    this.refresh();
    if (say) this.announce(say);
  }

  undo() {
    const w = this.undoStack.pop();
    if (!w) return;
    this.work = w;
    if (this.selected !== null && !this.work[this.active].some((s) => s.uid === this.selected)) this.selected = null;
    if (!this.dirty()) this.notice = null;
    this.syncVis(false);
    this.fitDomain(false);
    this.refresh();
    this.em?.hap.thunk();
    this.announce("Undone");
  }

  announce(s: string) {
    const el = this.el.sr as HTMLElement | undefined;
    if (!el) return;
    el.textContent = "";
    setTimeout(() => (el.textContent = s), 30);
  }

  /** The list editor dialog (editor.tsx), loaded on first use. */
  async openListEditor() {
    if (!this.canEdit || !this.hassObj || !this.config || this.dirty()) return;
    await import("./editor.tsx");
    if (!this.editor) {
      this.editor = document.createElement("nle-schedule-editor") as NonNullable<Ctl["editor"]>;
      this.sr.appendChild(this.editor);
    }
    this.editor.open({ hass: this.hassObj, sensorEntity: this.config.entity, climateEntity: this.config.climate_entity, day: this.mode === "day" ? this.active : null, opener: this.el.list, tz: this.live.tz });
  }

  // ---------- the header ----------
  header() {
    const wm = this.nowWeekMinute();
    const day = Math.floor(wm / 1440), sec = (wm % 1440) * 60;
    const sched = this.tempAt(day, sec);
    // Override: the thermostat's target differs from what the stored schedule says for now.
    const stored = this.tempAt(day, sec, this.baseWeek);
    const lt = this.live.target;
    const ov = this.live.override ?? (lt !== undefined && stored !== undefined && lt !== stored);
    const target = ov ? this.live.overrideTemp ?? lt ?? sched : sched;
    const room = this.live.room;
    const heating = this.live.action ? this.live.action === "heating" : room !== undefined && target !== undefined && room < target - 0.05;
    // what happens next: the first later setpoint whose temperature differs
    let next = "", until = "";
    for (let i = 0; i < 8 && !next && this.work.length === 7; i++) {
      const d = (day + i) % 7;
      for (const sp of this.work[d]) {
        if (i === 0 && sp.time <= sec) continue;
        if (i === 7 && sp.time > sec) break;
        if (sp.temp !== sched) { until = `${i === 0 ? "" : i === 1 ? "tmrw " : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d] + " "}${formatTime(sp.time)}`; next = `${fmtT(sp.temp)}°`; break; }
      }
    }
    const mode = ov ? "Manual override" : heating ? "Heating" : "Holding";
    if (ov) { until = this.live.overrideUntil ?? ""; next = stored !== undefined ? `schedule ${fmtT(stored)}°` : ""; }
    const tgt = target !== undefined ? fmtTd(target) : "–";
    const untilText = ov ? [until && `until ${until}`, next].filter(Boolean).join(" · ") : `${until ? `until ${until}` : ""}${next ? ` · then ${next}` : ""}`;
    const label = `Room ${room !== undefined ? room.toFixed(1) : "unknown"} degrees. ${mode}${target !== undefined ? ` to ${tgt}` : ""}${until ? `, until ${until}` : ""}.`;
    return { day, sec, ov, heating, target, room, mode, kind: ov ? "ovr" : heating ? "heat" : "hold", tgt, untilText, label, segs: this.work.length === 7 ? daySegs(this.work, day) : [] };
  }

  // ---------- painting ----------
  private scheduled = false;
  /** Repaint on the next frame (once, however many values changed). */
  kick = () => {
    if (this.scheduled) return;
    this.scheduled = true;
    frame.render(this.paint);
  };
  private paint = () => {
    this.scheduled = false;
    if (this.ready && this.el.plot) {
      if (this.rm && this.rg.mode !== "idle") this.rm.frame(this);
      this.paintChart();
      this.paintRing();
      this.onFrame?.();
    }
    // A finger at rest still needs frames (the readout's filter settles onto it).
    if (this.holds > 0) this.kick();
  };
  /** Test hook: called at the end of every painted frame. */
  onFrame?: () => void;

  /** The ring's dot, the "now" marker left behind while it moves, and the hub value's lean. */
  private paintRing() {
    const r = this.rg;
    if (r.mode === "idle" && r.a.resting && r.a.x !== this.nowSec) r.a.set(this.nowSec); // on "now", back in 0..24 h
    const on = clamp(r.on.x, 0, 1);
    const ang = (mod(r.a.x, DAY_SECONDS) / DAY_SECONDS) * 2 * Math.PI;
    const live = r.mode === "scrub" || r.mode === "key";
    const tf = `translate(${(50 + R * Math.sin(ang)).toFixed(2)} ${(50 - R * Math.cos(ang)).toFixed(2)}) scale(${(1 + 0.55 * on).toFixed(3)})`;
    const na = (this.nowSec / DAY_SECONDS) * 2 * Math.PI;
    const ncx = (50 + R * Math.sin(na)).toFixed(2), ncy = (50 - R * Math.cos(na)).toFixed(2), nop = (live ? on : 0).toFixed(3);
    for (const k of ["", "z"]) {
      const g = this.el[k + "ringnow"] as SVGGElement | undefined, nt = this.el[k + "nt"] as SVGCircleElement | undefined;
      g?.setAttribute("transform", tf);
      if (nt) { nt.setAttribute("cx", ncx); nt.setAttribute("cy", ncy); nt.style.opacity = nop; }
    }
    // today's bar below carries the same cursor, so ring and bar read as one timeline
    const row = this.el.rows?.[r.today] as HTMLElement | undefined;
    const bw = Number(row?.querySelector("svg")?.getAttribute("width")) || 0;
    const mt = `translate(${(((mod(r.a.x, DAY_SECONDS) - this.nowSec) / DAY_SECONDS) * bw).toFixed(1)}px,0)`;
    if (mt !== r.nm) {
      const nm = row?.querySelector<SVGGElement>(".nowmark");
      if (nm) { nm.style.transform = mt; r.nm = mt; }
    }
    // the hub value leans toward the next step, and pops on each one
    let lean = 0;
    if (r.mode === "heat" && r.h && !this.reduced && this.rm) lean = this.rm.lean(r.h);
    r.lv = lean - r.hp.x;
    const hb = this.el.hubb as HTMLElement | undefined;
    if (hb) hb.style.transform = `translate3d(0,${r.lv.toFixed(2)}px,0)`;
    const zt = this.el.zt as HTMLElement | undefined;
    if (zt) zt.style.transform = r.h && r.zm?.grip === "heat" ? `translate3d(0,${(r.lv * 2.2).toFixed(2)}px,0)` : "";
  }

  private paintChart() {
    const L = this.geo;
    const p = this.morph.x;
    const ep = this.ep();
    const inDay = this.mode === "day";
    const reduced = this.reduced;
    const svg = this.el.plot as SVGSVGElement;

    // the active row's strip hides while it is the chart
    this.el.rows?.forEach((r: HTMLElement | null, d: number) => {
      const s = r?.querySelector("svg") as SVGElement | null;
      if (s) s.style.visibility = d === this.active && (p > 0.0005 || inDay) && !reduced ? "hidden" : "visible";
    });

    const showChart = p > 0.0005 || inDay;
    svg.style.visibility = showChart ? "visible" : "hidden";
    const C = this.chartRect();
    svg.style.opacity = (reduced ? p : 1).toFixed(3);
    if (showChart) {
      const rx = lerp(7, 12, ep).toFixed(2);
      const box = { x: C.x0.toFixed(2), y: C.y0.toFixed(2), width: (C.x1 - C.x0).toFixed(2), height: (C.y1 - C.y0).toFixed(2), rx };
      for (const k of ["cliprect", "plotbg", "sky"]) for (const [a, v] of Object.entries(box)) this.el[k].setAttribute(a, v);
      this.el.plotbg.style.opacity = this.el.sky.style.opacity = ep.toFixed(3);
      // time-of-day sky behind the chart; it follows zoom and the day swipe (the gradient repeats every day)
      const skyOx = -this.dayPos.x * (C.x1 - C.x0);
      this.el.skyg.setAttribute("x1", this.xOf(0, C, skyOx).toFixed(2));
      this.el.skyg.setAttribute("x2", this.xOf(DAY_SECONDS, C, skyOx).toFixed(2));
      let gd = "";
      for (let t = Math.ceil(this.domLo.x); t <= this.domHi.x; t++) {
        const y = this.yOf(t, C);
        gd += `M${C.x0.toFixed(1)} ${y.toFixed(1)}H${C.x1.toFixed(1)}`;
      }
      this.el.grid.setAttribute("d", gd);
      this.el.grid.style.opacity = (ep * 0.9).toFixed(3);
    }
    // days visible (cyclic): the active one, its neighbour while swiping, and a crossfading ghost.
    const pos = this.dayPos.x;
    const w = C.x1 - C.x0;
    const want: { day: number; ox: number; alpha: number }[] = [];
    if (showChart) {
      const b = Math.floor(pos);
      for (const k of [b, b + 1]) {
        const off = (k - pos) * w;
        if (Math.abs(off) < w - 0.5) want.push({ day: mod(k, 7), ox: off, alpha: 1 - this.ghostA.x });
      }
      if (this.ghostA.x > 0.002 && this.ghostDay >= 0) want.push({ day: this.ghostDay, ox: 0, alpha: this.ghostA.x });
    }
    const visibleDays = new Map<number, number>();
    (this.el.slots as Slot[]).forEach((slot, i) => {
      const wnt = want[i];
      if (!wnt) { slot.g.style.display = "none"; return; }
      slot.g.style.display = "";
      slot.g.style.opacity = wnt.alpha.toFixed(3);
      if (!visibleDays.has(wnt.day) || wnt.alpha > 0.5) visibleDays.set(wnt.day, wnt.ox);
      this.drawDay(slot, i, wnt.day, C, wnt.ox, ep);
    });

    // handles
    const g = this.g;
    const dragUid = g.kind === "temp" || g.kind === "time" || g.kind === "armed" || g.kind === "pending" ? g.uid : null;
    let probe: { x: number; y: number } | null = null;
    let tipPos: { x: number; y: number } | null = null;
    // points pop in one after another, left to right, as the strip opens into the chart
    const order = new Map<number, number>();
    const act = this.work[this.active];
    act.forEach((sp, i) => order.set(sp.uid, act.length > 1 ? i / (act.length - 1) : 0));
    let removed = false;
    for (const v of this.vis.values()) {
      if (v.ghost && v.scale.x < 0.01 && v.scale.target === 0) { this.vis.delete(v.uid); removed = true; continue; }
      const el = v.el, dot = v.dotEl;
      if (!el || !dot) continue;
      const ox = visibleDays.get(v.day);
      const shown = ox !== undefined && ep > 0.01;
      if (shown !== v.lastShown) { el.style.visibility = shown ? "visible" : "hidden"; v.lastShown = shown; }
      if (!shown) continue;
      let x = this.xOf(v.time.x, C, ox!);
      let y = this.yOf(v.temp.x, C);
      if (dragUid === v.uid && g.kind !== "none") {
        const dx = g.x - g.x0, dy = g.y - g.y0;
        if (g.kind === "temp") { x = g.hx0 + v.offX.x; y = g.hy0 + this.limitY(dy, g); }
        else if (g.kind === "time") { x = g.hx0 + this.limitX(dx, g); y = g.hy0 + v.offY.x; }
        else {
          // before the axis is known: follow softly (no jump when it locks, no jitter at rest)
          const f = Math.min(1, Math.hypot(dx, dy) / SLOP);
          x = g.hx0 + dx * f;
          y = g.hy0 + (g.fromSelected || g.type !== "touch" || g.kind === "armed" ? dy * f : 0);
        }
        probe = { x, y };
      } else { x += v.offX.x; y += v.offY.x; }
      const sel = v.uid === this.selected;
      const st = reduced || v.day !== this.active ? 1 : clamp((ep - 0.3 * (order.get(v.uid) ?? 0)) / 0.7, 0, 1);
      const s = v.scale.x * (sel ? 1.22 + (g.kind === "temp" || g.kind === "time" ? 0.12 : 0) : 1) * (1 + v.pop.x * 0.12) * (reduced ? 1 : backOut(st));
      el.style.transform = `translate3d(${(x - 22).toFixed(2)}px,${(y - 22).toFixed(2)}px,0)`;
      // points zoomed out of the plot fade away instead of hanging over its edge
      const outside = Math.max(0, C.x0 - x, x - C.x1);
      const edgeA = dragUid === v.uid ? 1 : clamp(1 - outside / 14, 0, 1);
      el.style.opacity = (ep * edgeA * Math.min(1, v.scale.x * 1.5) * Math.min(1, st * 2.5)).toFixed(3);
      dot.style.transform = `scale(${s.toFixed(4)})`;
      const shownTemp = dragUid === v.uid && g.kind === "temp" ? g.q : Math.round(v.temp.target * 2) / 2;
      const label = fmtT(shownTemp);
      if (label !== v.lastLabel) { dot.textContent = label; v.lastLabel = label; }
      const col = tempColor(shownTemp);
      if (col !== v.lastColor) { dot.style.backgroundColor = col; dot.style.setProperty("--c", col); v.lastColor = col; }
      if (sel) tipPos = { x, y };
    }
    if (removed) this.main.bump();

    // drag guide: a line from the dragged point to the axis it is changing
    const dragging = g.kind === "temp" || g.kind === "time";
    if (this.guideS.target !== (dragging ? 1 : 0)) this.guideS.to(dragging ? 1 : 0);
    if (probe && dragging) this.el.guide.setAttribute("d", g.kind === "temp" ? `M${C.x0.toFixed(1)} ${probe.y.toFixed(2)}H${C.x1.toFixed(1)}` : `M${probe.x.toFixed(2)} ${C.y0.toFixed(1)}V${C.y1.toFixed(1)}`);
    this.el.guide.style.opacity = (this.guideS.x * 0.9).toFixed(3);

    // time tip above the selected point
    const tip = this.el.tip as HTMLElement;
    const sp = this.selectedSP();
    const tipOn = sp && inDay ? 1 : 0;
    if (this.tipS.target !== tipOn) this.tipS.to(tipOn);
    if (tipPos && sp) {
      const gg = g.kind !== "none" && g.uid === sp.uid ? g : null;
      const txt = gg?.kind === "temp" ? fmtTd(gg.q) : formatTime(gg?.kind === "time" ? gg.q : sp.time);
      if (tip.textContent !== txt) tip.textContent = txt;
      const tw = tip.offsetWidth || 48;
      const tx = clamp(tipPos.x - tw / 2, 0, L.W - tw);
      const above = tipPos.y - 22 - 34 > L.navH - 6;
      const ty = above ? tipPos.y - 22 - 32 : tipPos.y + 26;
      tip.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${(0.85 + 0.15 * this.tipS.x).toFixed(3)})`;
    }
    tip.style.opacity = (this.tipS.x * ep).toFixed(3);

    // axis labels (follow horizontal zoom)
    (this.el.axis as (HTMLElement | null)[] | undefined)?.forEach((s, i) => {
      if (!s) return;
      const h = i * 3;
      const x = this.xOf(h * 3600, C, 0);
      const narrowSkip = L.compact && h % 6 !== 0 && this.kx.x < 1.5;
      const inside = x >= C.x0 - 12 && x <= C.x1 + 12;
      s.style.transform = `translate3d(${(x - 8).toFixed(2)}px,${(C.y1 + 5).toFixed(2)}px,0)`;
      s.style.opacity = (narrowSkip || !inside ? 0 : ep).toFixed(3);
    });

    // day titles slide with the swipe
    const tw = (this.el.titles as HTMLElement | undefined)?.clientWidth || 120;
    (this.el.title as (HTMLElement | null)[] | undefined)?.forEach((s, d) => {
      if (!s) return;
      const k = mod(d - pos + 3.5, 7) - 3.5;
      s.style.transform = `translate3d(calc(-50% + ${(k * tw * 0.62).toFixed(2)}px),-50%,0)`;
      s.style.opacity = clamp(1 - Math.abs(k) * 1.4, 0, 1).toFixed(3);
    });
  }

  private drawDay(slot: Slot, si: number, day: number, C: Rect, ox: number, ep: number) {
    const segs = this.segments(day, true);
    while (slot.areas.length < segs.length) {
      // each block fades from its step line down to the floor (a vertical gradient per block, no mask)
      const id = `f${si}_${slot.areas.length}`;
      const lg = svgEl("linearGradient");
      lg.id = id;
      lg.setAttribute("x2", "0");
      lg.setAttribute("y2", "1");
      const a0 = svgEl("stop"), a1 = svgEl("stop");
      a0.setAttribute("offset", "0");
      a1.setAttribute("offset", "1");
      lg.append(a0, a1);
      (this.el.defs as SVGDefsElement).appendChild(lg);
      const a = svgEl("path");
      a.setAttribute("fill", `url(#${id})`);
      slot.ag.appendChild(a);
      slot.areas.push(a);
      slot.fills.push([a0, a1]);
    }
    while (slot.stops.length < segs.length * 2) slot.stops.push(slot.grad.appendChild(svgEl("stop")));
    let line = "";
    const fillA = lerp(1, 0.62, ep);
    const gap = 0.75 * (1 - ep); // the strip's pill gaps close as it becomes a chart
    const gx0 = this.xOf(0, C, ox), gx1 = this.xOf(DAY_SECONDS, C, ox);
    slot.grad.setAttribute("x1", gx0.toFixed(2));
    slot.grad.setAttribute("x2", gx1.toFixed(2));
    const span = gx1 - gx0 || 1;
    segs.forEach((sg, i) => {
      const x0 = this.xOf(sg.from, C, ox), x1 = this.xOf(sg.to, C, ox);
      const yl = this.yOf(sg.temp, C);
      const yt = lerp(C.y0, yl, ep);
      const a = slot.areas[i];
      a.style.display = "";
      const g0 = i > 0 ? gap : 0, g1 = i < segs.length - 1 ? gap : 0;
      a.setAttribute("d", `M${(x0 + g0).toFixed(2)} ${C.y1.toFixed(2)}V${yt.toFixed(2)}H${(x1 - g1).toFixed(2)}V${C.y1.toFixed(2)}Z`);
      const col = tempColor(sg.temp);
      const [f0, f1] = slot.fills[i];
      f0.setAttribute("stop-color", tempColor(sg.temp, fillA));
      f1.setAttribute("stop-color", tempColor(sg.temp, fillA * lerp(1, 0.14, ep)));
      // the step line carries each period's colour (hard stops), shifted 2 px left so each
      // riser takes the colour of the period it leads into
      const s0 = slot.stops[i * 2], s1 = slot.stops[i * 2 + 1];
      s0.setAttribute("offset", clamp((x0 - 2 - gx0) / span, 0, 1).toFixed(4));
      s1.setAttribute("offset", clamp((x1 - 2 - gx0) / span, 0, 1).toFixed(4));
      s0.setAttribute("stop-color", col);
      s1.setAttribute("stop-color", col);
      line += i === 0 ? `M${x0.toFixed(2)} ${yl.toFixed(2)}` : `V${yl.toFixed(2)}`;
      line += `H${x1.toFixed(2)}`;
    });
    for (let i = segs.length; i < slot.areas.length; i++) slot.areas[i].style.display = "none";
    for (let i = segs.length * 2; i < slot.stops.length; i++) slot.stops[i].setAttribute("offset", "1");
    slot.line.setAttribute("d", line);
    slot.halo.setAttribute("d", line);
    slot.line.style.opacity = slot.halo.style.opacity = ep.toFixed(3);
    const wm = this.nowWeekMinute();
    if (Math.floor(wm / 1440) === day) {
      const sec = (wm % 1440) * 60;
      const x = this.xOf(sec, C, ox).toFixed(2);
      slot.now.style.display = slot.nowDot.style.display = "";
      slot.now.setAttribute("x1", x);
      slot.now.setAttribute("x2", x);
      slot.now.setAttribute("y1", C.y0.toFixed(2));
      slot.now.setAttribute("y2", C.y1.toFixed(2));
      slot.now.style.opacity = slot.nowDot.style.opacity = ep.toFixed(3);
      const cur = segs.find((sg) => sg.from <= sec && sec < sg.to) ?? segs[segs.length - 1];
      slot.nowDot.setAttribute("cx", x);
      slot.nowDot.setAttribute("cy", this.yOf(cur.temp, C).toFixed(2));
    } else slot.now.style.display = slot.nowDot.style.display = "none";
  }

  /** The chart's three day slots (active day, its neighbour while swiping, a fading ghost). Built
   *  once by hand: their areas and gradient stops change in number every frame, which React need not see. */
  buildSlots(slotsG: SVGGElement, defs: SVGDefsElement) {
    if (this.el.slots?.length && slotsG.childElementCount) return;
    const slots: Slot[] = [];
    for (let i = 0; i < 3; i++) {
      const g = svgEl("g"), ag = svgEl("g");
      const line = svgEl("path", "line"), halo = svgEl("path", "halo");
      const grad = svgEl("linearGradient");
      grad.id = `lg${i}`;
      grad.setAttribute("gradientUnits", "userSpaceOnUse");
      defs.appendChild(grad);
      line.setAttribute("stroke", `url(#lg${i})`);
      const now = svgEl("line", "nowl"), nowDot = svgEl("circle", "nowdot");
      nowDot.setAttribute("r", "4");
      g.append(ag, now, halo, line, nowDot);
      slotsG.appendChild(g);
      slots.push({ g, ag, areas: [], fills: [], line, halo, now, nowDot, grad, stops: [] });
    }
    this.el.slots = slots;
    this.el.defs = defs;
  }

  // ---------- events (native listeners: touchmove must be cancellable, which React's are not) ----------
  bindDial(dial: HTMLElement) {
    // A press that lands before ring.ts has loaded only loads it (replaying it late could arm a hold).
    const on = (t: string, f: (e: any) => void, o?: AddEventListenerOptions) => dial.addEventListener(t, f, o);
    on("pointerdown", (e) => (this.rm ? this.rm.down(this, e) : void this.loadRing()));
    on("click", () => void this.loadRing().then((m) => m.click(this)));
    on("keydown", (e) => (this.rm ? this.rm.key(this, e) : void this.loadRing().then((m) => m.key(this, e))));
    on("pointermove", (e) => this.rm?.move(this, e));
    on("pointerup", (e) => this.rm?.up(this, e, false));
    on("pointercancel", (e) => this.rm?.up(this, e, true));
    // Only the dial's own capture ending counts: arming moves a touch's implicit capture from the
    // child under the finger to the dial, and that child's lostpointercapture bubbles up here.
    on("lostpointercapture", (e) => e.target === dial && this.rm?.up(this, e, true));
    on("blur", () => this.rm?.blur(this));
    // once a scrub owns the finger the page must not scroll (needed for hold-then-slide on iOS)
    on("touchmove", (e) => (this.rg.mode === "scrub" || this.rg.mode === "heat") && e.preventDefault(), { passive: false });
    on("contextmenu", (e) => e.preventDefault());
  }
  bindChart(el: HTMLElement, fromHandles: boolean, fromTitles = false) {
    const on = (t: string, f: (e: any) => void, o?: AddEventListenerOptions) => el.addEventListener(t, f, o);
    on("pointerdown", (e) => this.em?.onDown(this, e, el, fromHandles, fromTitles));
    on("pointermove", (e) => this.em?.onMove(this, e));
    on("pointerup", (e) => this.em?.onUp(this, e, false));
    on("pointercancel", (e) => this.em?.onUp(this, e, true));
    if (fromTitles) return;
    on("lostpointercapture", (e) => this.em?.onUp(this, e, true));
    // Once a drag owns the finger, stop the browser from scrolling (needed for hold-then-drag).
    on("touchmove", (e) => { const k = this.g.kind; if (k === "armed" || k === "temp" || k === "time" || k === "swipe") e.preventDefault(); }, { passive: false });
    on("contextmenu", (e) => e.preventDefault());
  }

  /** Test hook: a read-only snapshot of the state the e2e checks look at. */
  inspect() {
    const r = this.rg;
    return {
      ready: this.ready, edit: !!this.em, ringLoaded: !!this.rm, view: this.mode, active: this.active, selected: this.selected,
      morph: this.morph.x, dayPos: this.dayPos.x, dirty: this.dirty(), undo: this.undoStack.length, work: this.work,
      notice: this.notice?.text ?? null, sheet: this.sheet,
      ring: { mode: r.mode, a: r.a.x, on: r.on.x, s: r.s.x, q: r.q, h: r.h && { q: r.h.q, v0: r.h.v0 }, cx: r.cx, cy: r.cy, px: r.px, zoomed: !!r.zm },
    };
  }
}

export interface Slot {
  g: SVGGElement; ag: SVGGElement; line: SVGPathElement; halo: SVGPathElement; now: SVGLineElement; nowDot: SVGCircleElement;
  grad: SVGLinearGradientElement; areas: SVGPathElement[]; fills: SVGStopElement[][]; stops: SVGStopElement[];
}

/** Sizes for a card width (not `layout`: HA sets `card.layout = "grid"` in sections views). */
export function computeGeo(W: number) {
  const compact = W < 420;
  const rowH = compact ? 46 : 50;
  const navH = 48;
  const plotH = compact ? 176 : W < 700 ? 220 : 250;
  const P: Rect = { x0: 20, y0: navH + 30, x1: W - 20, y1: navH + 30 + plotH };
  const inspY = P.y1 + 26;
  const weekH = 7 * rowH + 30;
  const stageH = Math.max(weekH, inspY + 100);
  return { W, compact, rowH, navH, P, inspY, weekH, stageH, stripX0: 52, stripX1: W - 4, stripH: 28 };
}

