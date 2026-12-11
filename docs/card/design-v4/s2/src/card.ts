// "Heating" schedule card, design v4 / s2.
// Vanilla custom element (no Lit needed for this prototype); every moving number is a
// spring from ./motion, and every frame only writes transform / opacity.

import {
  DAY_NAMES,
  DAY_SECONDS,
  DAY_SHORT,
  EditOp,
  Schedule,
  TEMP_MAX,
  TEMP_MIN,
  TIME_STEP,
  applyOp,
  applyOps,
  copyDayOps,
  diff,
  displayTemp,
  entryTemp,
  formatTemp,
  formatTime,
  moveBounds,
  periods,
  setpoints,
} from "../../../../../frontend/src/model";
import { SPRING, Spring, SpringCfg, clamp, gentle, lerp, loop, rubber, spring } from "./motion";
import { haptic, mountHaptics } from "./haptics";
import { CSS } from "./style";

// ---------- layout constants (px) ----------
const ROW = 52; // collapsed day row (touch target ≥ 44)
const HEAD = 52; // header of an open day
const PAD = 12;
const LABEL_W = 58;
const TOP = 26; // room above the bars for bubbles at the top of the range
const AXIS = 26;
const MINI_TOP = 11;
const MINI_H = ROW - 22;
const HIT_R = 30; // finger hit radius around a bubble centre
const SLOP_TOUCH = 9;
const SLOP_MOUSE = 3;
const HOLD_MS = 230;
const AXIS_LOCK = 7;
const MIN_PX_PER_STEP = 11; // a 0.5 °C step is never less than this many px of finger travel
const TIME_PX_PER_STEP = 10; // zoom the time axis so 15 min ≥ 10 px while moving a time

type Live = { roomTemp: number; override: null | { temp: number; until: number } };

interface Item {
  key: string; // setpoint key, or "c" for the period carried over from the previous day
  s: Spring; // start (s since midnight)
  e: Spring; // end
  t: Spring; // temperature
  a: Spring; // presence 0..1 (add / delete)
  seg: HTMLDivElement;
  cap: HTMLDivElement;
  bub?: HTMLDivElement;
  ox: Spring; // bubble offset from rest (finger / release)
  oy: Spring;
  pop: Spring; // bubble scale
  color: string;
  dying: boolean;
  temp: number; // committed (display) temperature, for labels
  time: number;
  compact: boolean;
  bx: number; // last rendered bubble centre (day-local), for hit testing
  by: number;
}

interface DayView {
  i: number;
  el: HTMLDivElement;
  head: HTMLButtonElement;
  sub: HTMLSpanElement;
  chev: HTMLSpanElement;
  clip: HTMLDivElement;
  layer: HTMLDivElement;
  bubbles: HTMLDivElement;
  axis: HTMLDivElement[];
  insp: HTMLDivElement;
  now: HTMLDivElement;
  items: Map<string, Item>;
  open: Spring;
  enter: Spring;
  ghost: HTMLDivElement;
}

interface Gesture {
  id: number;
  touch: boolean;
  day: number;
  key: string | null;
  sx: number; // client coords at down
  sy: number;
  x: number;
  y: number;
  ox: number; // block rect origin at down
  oy: number;
  t0: number;
  phase: "pending" | "held" | "drag" | "empty" | "dead";
  axis: "x" | "y" | null;
  timer: number;
  ax: number; // finger at activation
  ay: number;
  grabDX: number; // finger - bubble centre at activation (kept constant: no jump)
  grabDY: number;
  base: number; // value at activation (temp or time)
  cur: number; // current snapped value
  lo: number;
  hi: number;
  bound: boolean;
  samples: { t: number; x: number; y: number }[];
}

const tempColor = (t: number) => {
  // cool blue → amber → warm red, readable on light and dark cards
  const stops: [number, [number, number, number]][] = [
    [15, [74, 144, 226]],
    [18, [120, 170, 205]],
    [19.5, [222, 170, 70]],
    [21.5, [236, 118, 58]],
    [24, [214, 64, 52]],
  ];
  if (t <= stops[0][0]) return `rgb(${stops[0][1]})`;
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
      const u = (t - t0) / (t1 - t0);
      return `rgb(${c0.map((c, k) => Math.round(lerp(c, c1[k], u))).join(",")})`;
    }
  }
  return `rgb(${stops[stops.length - 1][1]})`;
};

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, parent?: HTMLElement | ShadowRoot, text?: string) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  parent?.appendChild(el);
  return el;
};

const fmtT = (t: number) => {
  const d = displayTemp(t);
  return Number.isInteger(d) ? `${d}` : d.toFixed(1);
};

export class HeatingScheduleCard extends HTMLElement {
  private root: ShadowRoot;
  private original!: Schedule;
  private ops: EditOp[] = [];
  private base!: Schedule; // original + ops
  private live!: Schedule; // base + the op a finger is shaping right now
  private dragOp: EditOp | null = null;
  private days: DayView[] = [];
  private W = 360;
  private Hc = 200;
  private INSP = 64;
  private EH = 400;
  private lo = spring(15, SPRING.shape);
  private hi = spring(23, SPRING.shape);
  private zoom = spring(1, SPRING.layout);
  private zoomAnchor = 0.5;
  private week!: HTMLDivElement;
  private readout!: HTMLDivElement;
  private readA = spring(0, SPRING.pop);
  private readoutB!: HTMLElement;
  private readoutC = "";
  private readoutParts!: [Text, Text];
  private bar!: HTMLDivElement;
  private preview!: HTMLDivElement;
  private previewOpen = spring(0, SPRING.layout);
  private announcer!: HTMLDivElement;
  private status!: HTMLDivElement;
  private openDay = -1;
  private sel: { day: number; key: string } | null = null;
  private addAt: { day: number; time: number } | null = null;
  private g: Gesture | null = null;
  private reduced = false;
  private nowFn: () => { weekday: number; seconds: number } = () => {
    const d = new Date();
    return { weekday: (d.getDay() + 6) % 7, seconds: d.getHours() * 3600 + d.getMinutes() * 60 };
  };
  private liveCtx: Live = { roomTemp: 20.4, override: null };
  private weekH = 0;
  private copyMode = false;
  private heroSig = "";
  private inspVals: { time: HTMLElement; temp: HTMLElement } | null = null;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
  }

  // ---------- public API (as an HA card would receive it) ----------
  setSchedule(s: Schedule) {
    this.original = s;
    this.ops = [];
    this.recompute();
    if (this.days.length) {
      this.syncAll(true);
      this.renderStatus();
    }
  }
  setNow(fn: () => { weekday: number; seconds: number }) {
    this.nowFn = fn;
  }
  setLive(l: Live) {
    this.liveCtx = l;
    this.renderStatus();
  }

  connectedCallback() {
    if (this.days.length) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    this.reduced = mq.matches;
    mq.addEventListener?.("change", (e) => (this.reduced = e.matches));
    this.build();
    const ro = new ResizeObserver((es) => {
      const w = Math.round(es[0].contentRect.width);
      if (w && w !== this.W) this.resize(w);
    });
    ro.observe(this);
    this.resize(Math.round(this.getBoundingClientRect().width) || 360);
    this.syncAll(true);
    setInterval(() => this.renderStatus(), 30_000);
  }

  private cfg(c: SpringCfg) {
    return this.reduced ? gentle(c) : c;
  }

  // ---------- model ----------
  private recompute() {
    this.base = applyOps(this.original, this.ops, { touched_at: 0, touched_by: 0, touched_tzo: 0 });
    this.live = this.dragOp ? this.tryApply(this.base, this.dragOp) : this.base;
  }
  private tryApply(s: Schedule, op: EditOp) {
    try {
      return applyOp(s, op, { touched_at: 0, touched_by: 0, touched_tzo: 0 });
    } catch {
      return s;
    }
  }
  private pushOp(op: EditOp) {
    // consecutive edits of the same setpoint property collapse into one op
    const last = this.ops[this.ops.length - 1];
    if (last && last.op === op.op && last.day === op.day && "key" in last && "key" in op && last.key === op.key && op.op !== "delete") {
      this.ops[this.ops.length - 1] = op;
    } else this.ops.push(op);
    // drop no-op edits (value back to the original)
    this.ops = this.ops.filter((o) => {
      if (o.op === "set_temp" || o.op === "move") {
        const e = this.original.days[o.day]?.[o.key];
        if (e && o.op === "set_temp" && entryTemp(e) !== undefined && displayTemp(entryTemp(e)!) === o.temp) return false;
        if (e && o.op === "move" && e.time === o.time) return false;
      }
      return true;
    });
    this.recompute();
  }
  private tempRange(): [number, number] {
    let mn = Infinity, mx = -Infinity;
    for (let d = 0; d < 7; d++)
      for (const sp of setpoints(this.base, String(d))) {
        const t = entryTemp(sp.entry);
        if (t === undefined) continue;
        mn = Math.min(mn, t);
        mx = Math.max(mx, t);
      }
    if (!isFinite(mn)) return [15, 23];
    let lo = Math.floor(mn - 1), hi = Math.ceil(mx + 1);
    // keep at least MIN_PX_PER_STEP per 0.5 °C when the data allows; at least a 6 °C window
    while (hi - lo < 6) (hi - lo) % 2 ? lo-- : hi++;
    return [Math.max(TEMP_MIN - 1, lo), Math.min(TEMP_MAX + 1, hi)];
  }

  // ---------- DOM ----------
  private build() {
    const r = this.root;
    h("style", undefined, r).textContent = CSS;
    mountHaptics(r);
    const card = h("div", "card", r);
    this.status = h("div", "hero", card);
    this.week = h("div", "week", card);
    this.week.setAttribute("role", "list");
    for (let i = 0; i < 7; i++) this.days.push(this.buildDay(i));
    this.readout = h("div", "readout", this.week);
    this.readoutB = h("b", undefined, this.readout);
    const rs = h("span", undefined, this.readout);
    this.readoutParts = [this.readoutB.appendChild(document.createTextNode("")), rs.appendChild(document.createTextNode(""))];
    this.readout.setAttribute("aria-hidden", "true");
    this.bar = h("div", "bar", card);
    this.preview = h("div", "preview", card);
    this.announcer = h("div", "sr", card);
    this.announcer.setAttribute("aria-live", "polite");
    this.renderBar();
    this.renderStatus();
    loop.every(this.frame);
  }

  private buildDay(i: number): DayView {
    const el = h("div", "day", this.week);
    el.setAttribute("role", "listitem");
    const clip = h("div", "clip", el);
    const head = h("button", "head", el);
    head.setAttribute("aria-expanded", "false");
    const name = h("span", "dname", head, DAY_SHORT[i]);
    name.dataset.long = DAY_NAMES[i];
    const sub = h("span", "dsub", head);
    const chev = h("span", "chev", head, "›");
    chev.setAttribute("aria-hidden", "true");
    const now = h("div", "nowline", clip);
    const ghost = h("div", "origline", clip);
    const layer = h("div", "layer", el);
    const bubbles = h("div", "bubbles", el);
    const axis: HTMLDivElement[] = [];
    for (let k = 0; k <= 8; k++) axis.push(h("div", "tick", el, `${String(k * 3).padStart(2, "0")}`));
    const insp = h("div", "insp", el);
    const dv: DayView = { i, el, head, sub, chev, clip, layer, bubbles, axis, insp, now, items: new Map(), open: spring(0, SPRING.layout), enter: spring(0, SPRING.layout), ghost };
    // staggered entrance: rows cascade in once, when the card first appears
    setTimeout(() => dv.enter.set(1, this.cfg(SPRING.layout)), this.reduced ? 0 : 60 + i * 45);
    head.addEventListener("click", () => this.toggleDay(i));
    layer.addEventListener("pointerdown", (e) => this.onDown(e, dv));
    // iOS / Chrome: once a bubble is held, stop the page from scrolling under the finger.
    layer.addEventListener(
      "touchmove",
      (e) => {
        if (this.g && (this.g.phase === "drag" || this.g.phase === "held")) e.preventDefault();
      },
      { passive: false },
    );
    layer.addEventListener("contextmenu", (e) => e.preventDefault());
    return dv;
  }

  private resize(w: number) {
    this.W = w;
    this.Hc = Math.round(clamp(w * 0.5, 170, 250));
    this.INSP = w < 460 ? 108 : 64;
    this.EH = HEAD + TOP + this.Hc + AXIS + this.INSP + 8;
    for (const d of this.days) {
      d.clip.style.cssText = `left:${PAD - 4}px;width:${w - 2 * PAD + 8}px;height:${this.EH}px`;
      d.layer.style.cssText = `top:${HEAD}px;height:${TOP + this.Hc + AXIS}px`;
      d.insp.style.top = `${HEAD + TOP + this.Hc + AXIS}px`;
      d.insp.style.height = `${this.INSP}px`;
      d.insp.classList.toggle("narrow", w < 460);
      for (const it of d.items.values()) {
        it.seg.style.height = `${this.Hc}px`;
      }
      const step = w < 520 ? 2 : 1; // label every 6 h on narrow cards
      d.axis.forEach((a, k) => (a.style.display = k % step ? "none" : ""));
    }
    this.syncAll(false);
    this.layoutWeek(true);
    loop.wake();
  }

  // ---------- sync model → items (sets spring targets) ----------
  private syncAll(instant: boolean) {
    if (!this.base) return;
    const [lo, hi] = this.tempRange();
    if (instant) {
      this.lo.snap(lo);
      this.hi.snap(hi);
    } else if (!this.g || this.g.phase !== "drag") {
      this.lo.set(lo, this.cfg(SPRING.shape));
      this.hi.set(hi, this.cfg(SPRING.shape));
    }
    for (const d of this.days) this.syncDay(d, instant);
    loop.wake();
  }

  private syncDay(d: DayView, instant = false) {
    const ps = periods(this.live, d.i, 1);
    const seen = new Set<string>();
    const cfg = this.cfg(SPRING.shape);
    let prevEnd = 0;
    for (const p of ps) {
      const key = p.day === String(d.i) ? p.key : "c";
      seen.add(key);
      const temp = entryTemp(p.entry) ?? 18;
      let it = d.items.get(key);
      const created = !it;
      if (!it) it = this.makeItem(d, key, instant ? p.start : prevEnd, instant ? p.end : prevEnd, temp, instant);
      it.dying = false;
      it.time = p.start;
      if (instant) {
        it.s.snap(p.start);
        it.e.snap(p.end);
        it.t.snap(temp);
        it.a.snap(1);
      } else {
        const dragging = this.g?.phase === "drag" && this.g.day === d.i && this.g.key === key;
        it.s.set(p.start, cfg);
        it.e.set(p.end, cfg);
        it.t.set(temp, dragging ? this.cfg({ k: 900, c: 55 }) : cfg);
        it.a.set(1, cfg);
        if (created) it.pop.release(1, 0, this.cfg(SPRING.pop));
      }
      const disp = displayTemp(temp);
      if (disp !== it.temp || created) {
        it.temp = disp;
        it.color = tempColor(disp);
        it.seg.style.setProperty("--c", it.color);
        it.cap.style.backgroundColor = it.color;
        it.bub?.style.setProperty("--c", it.color);
        if (it.bub) {
          (it.bub.firstChild!.firstChild as HTMLElement).textContent = fmtT(disp);
          (it.bub.firstChild as HTMLElement).style.backgroundColor = it.color;
        }
      }
      if (it.bub) this.ariaBubble(d, it);
      prevEnd = p.end;
    }
    for (const it of d.items.values()) {
      if (seen.has(it.key) || it.dying) continue;
      it.dying = true;
      it.e.set(it.s.target, cfg);
      it.a.set(0, cfg);
      if (it.bub) it.bub.tabIndex = -1;
    }
    this.markCompact(d);
    if (!this.dragOp) d.sub.textContent = this.daySummary(d.i); // not per step while a finger drags
  }

  private makeItem(d: DayView, key: string, s: number, e: number, temp: number, instant: boolean): Item {
    const seg = h("div", "seg");
    const cap = h("div", "cap");
    seg.style.height = `${this.Hc}px`;
    d.clip.insertBefore(seg, d.now);
    d.clip.insertBefore(cap, d.now);
    const it: Item = {
      key,
      s: spring(s, SPRING.shape),
      e: spring(e, SPRING.shape),
      t: spring(temp, SPRING.shape),
      a: spring(instant ? 1 : 0, SPRING.shape),
      seg,
      cap,
      ox: spring(0, SPRING.settle),
      oy: spring(0, SPRING.settle),
      pop: spring(instant ? 1 : 0.2, SPRING.pop),
      color: "",
      dying: false,
      temp: NaN,
      time: s,
      compact: false,
      bx: -999,
      by: -999,
    };
    if (key !== "c") {
      const bub = h("div", "bub", d.bubbles);
      bub.setAttribute("role", "slider");
      bub.setAttribute("aria-valuemin", String(TEMP_MIN));
      bub.setAttribute("aria-valuemax", String(TEMP_MAX));
      bub.tabIndex = -1;
      const dot = h("div", "dot", bub);
      h("span", "lbl", dot);
      h("div", "ripple", bub);
      h("div", "halo", bub);
      bub.addEventListener("keydown", (ev) => this.onKey(ev, d, key));
      bub.addEventListener("focus", () => {
        if (!this.g) this.select(d.i, key, false);
      });
      it.bub = bub;
    }
    d.items.set(key, it);
    return it;
  }

  private markCompact(d: DayView) {
    // bubbles too close to show their number get a small dot (the number shows in the inspector)
    const list = [...d.items.values()].filter((x) => x.bub && !x.dying).sort((a, b) => a.time - b.time);
    const pxPerSec = (this.W - 2 * PAD) / DAY_SECONDS;
    list.forEach((it, k) => {
      const prev = list[k - 1], next = list[k + 1];
      const near = (o?: Item) => o && Math.abs(o.time - it.time) * pxPerSec < 40 && Math.abs(o.temp - it.temp) < 2.5;
      const c = !!(near(prev) || near(next));
      if (c !== it.compact) {
        it.compact = c;
        it.bub!.classList.toggle("compact", c);
      }
    });
  }

  private daySummary(i: number) {
    const sps = setpoints(this.base, String(i));
    const ts = sps.map((s) => entryTemp(s.entry)).filter((t): t is number => t !== undefined).map(displayTemp);
    if (!ts.length) return "no setpoints";
    return `${sps.length} setpoints · ${fmtT(Math.min(...ts))}–${formatTemp(Math.max(...ts))}`;
  }

  private ariaBubble(d: DayView, it: Item) {
    const b = it.bub!;
    const sps = setpoints(this.live, String(d.i));
    const idx = sps.findIndex((s) => s.key === it.key);
    b.setAttribute("aria-valuenow", String(it.temp));
    b.setAttribute("aria-valuetext", `${it.temp} degrees from ${formatTime(it.time)}`);
    b.setAttribute("aria-label", `${DAY_NAMES[d.i]}, setpoint ${idx + 1} of ${sps.length}. Up and down change temperature, left and right move the time, Delete removes it.`);
  }

  // ---------- open / close ----------
  private toggleDay(i: number) {
    const next = this.openDay === i ? -1 : i;
    this.openDay = next;
    this.sel = null;
    this.addAt = null;
    this.copyMode = false;
    for (const d of this.days) {
      const o = d.i === next;
      d.open.set(o ? 1 : 0, this.cfg(SPRING.layout));
      d.head.setAttribute("aria-expanded", String(o));
      d.el.classList.toggle("open", o);
      if (d.items) for (const it of d.items.values()) if (it.bub) it.bub.tabIndex = o && !it.dying ? 0 : -1;
    }
    if (next >= 0) this.renderInsp(this.days[next]);
    this.layoutWeek(false);
    loop.wake();
  }

  private targetWeekH() {
    return 7 * ROW + (this.openDay >= 0 ? this.EH - ROW : 0);
  }
  /** The week container's height is a layout property: it changes once per open/close
   *  (grow first, shrink after the motion settles), never per frame. */
  private layoutWeek(force: boolean) {
    const t = this.targetWeekH();
    const cur = this.days.reduce((s, d) => s + ROW + (this.EH - ROW) * Math.max(0, d.open.x), 0);
    const hgt = force ? t : Math.max(t, Math.ceil(cur), this.weekH);
    if (hgt !== this.weekH) {
      this.weekH = hgt;
      this.week.style.height = `${hgt}px`;
    }
  }

  // ---------- frame ----------
  private frame = (): boolean => {
    const W = this.W;
    let y = 0;
    let busy = false;
    const lo = this.lo.x, hi = this.hi.x;
    const now = this.nowFn();
    const g = this.g;
    for (const d of this.days) {
      const p = d.open.x;
      const pc = clamp(p, 0, 1);
      if (d.open.moving) busy = true;
      const en = d.enter.x;
      if (d.enter.moving) busy = true;
      d.el.style.transform = `translate3d(0,${y + (1 - en) * 18}px,0)`;
      d.el.style.opacity = String(clamp(en, 0, 1));
      y += ROW + (this.EH - ROW) * Math.max(0, p);
      // chart geometry, interpolated between the mini strip and the open chart
      const left = lerp(LABEL_W, PAD, p) - (PAD - 4);
      const width = lerp(W - LABEL_W - PAD, W - 2 * PAD, p);
      const bottom = lerp(MINI_TOP + MINI_H, HEAD + TOP + this.Hc, p);
      const height = lerp(MINI_H, this.Hc, p);
      const isOpen = this.openDay === d.i || p > 0.001;
      const z = this.openDay === d.i ? this.zoom.x : 1;
      const za = this.zoomAnchor;
      const xmap = (sec: number) => left + width * (za + (sec / DAY_SECONDS - za) * z);
      const frac = (t: number) => clamp((t - lo) / (hi - lo), 0.06, 1.25);
      let ghostShown = false;
      for (const it of d.items.values()) {
        const x0 = xmap(it.s.x), x1 = xmap(it.e.x);
        const f = frac(it.t.x) * clamp(it.a.x, 0, 1);
        const top = bottom - height * f;
        it.seg.style.transform = `translate3d(${x0}px,${bottom - this.Hc}px,0) scale(${Math.max(0, x1 - x0) / 100},${(height * f) / this.Hc})`;
        it.cap.style.transform = `translate3d(${x0}px,${top - 1.5}px,0) scaleX(${Math.max(0, x1 - x0) / 100})`;
        if (g && g.phase === "drag" && g.axis === "y" && g.day === d.i && g.key === it.key) {
          const gy = bottom - height * frac(g.base);
          d.ghost.style.transform = `translate3d(${x0}px,${gy}px,0) scaleX(${Math.max(0, x1 - x0) / 100})`;
          d.ghost.style.opacity = g.cur !== g.base ? "1" : "0";
          ghostShown = true;
        }
        if (it.bub) {
          const restX = xmap(it.s.x) + (PAD - 4);
          const restY = top;
          let bx: number, by: number;
          if (g && g.phase !== "pending" && g.phase !== "empty" && g.phase !== "dead" && g.day === d.i && g.key === it.key) {
            ({ bx, by } = this.fingerBubble(g, restX, restY));
            it.ox.snap(bx - restX);
            it.oy.snap(by - restY);
          } else {
            bx = restX + it.ox.x;
            by = restY + it.oy.x;
          }
          it.bx = bx;
          it.by = by;
          const inView = bx > PAD - 6 && bx < W - PAD + 6;
          const sel = this.sel && this.sel.day === d.i && this.sel.key === it.key;
          const op = isOpen ? clamp((p - 0.35) / 0.65, 0, 1) * clamp(it.a.x, 0, 1) * (inView ? 1 : 0) : 0;
          const sc = lerp(0.4, 1, clamp(p, 0, 1)) * it.pop.x;
          it.bub.style.transform = `translate3d(${bx - 22}px,${by - 22}px,0) scale(${sc})`;
          it.bub.style.opacity = String(op);
          it.bub.classList.toggle("sel", !!sel);
          // hold-to-grab progress ring
          const halo = it.bub.lastChild as HTMLElement;
          let hp = 0;
          if (g && g.day === d.i && g.key === it.key) {
            if (g.phase === "pending" && g.touch) hp = clamp((performance.now() - g.t0) / HOLD_MS, 0, 1) * 0.9;
            else if (g.phase === "held" || g.phase === "drag") hp = 1;
          }
          halo.style.transform = `scale(${0.6 + hp * 0.7})`;
          halo.style.opacity = String(hp ? 0.25 + hp * 0.35 : 0);
        }
        if (it.dying && !it.a.moving && !it.e.moving) {
          it.seg.remove();
          it.cap.remove();
          it.bub?.remove();
          for (const s of [it.s, it.e, it.t, it.a, it.ox, it.oy, it.pop]) loop.untrack(s);
          d.items.delete(it.key);
        }
      }
      if (!ghostShown && d.ghost.style.opacity !== "0") d.ghost.style.opacity = "0";
      // now line (today only)
      if (now.weekday === d.i) {
        d.now.style.transform = `translate3d(${xmap(now.seconds)}px,${bottom - height - 4}px,0) scaleY(${(height + 4) / 100})`;
        d.now.style.opacity = "1";
      } else d.now.style.opacity = "0";
      // axis ticks + inspector fade in with the chart
      const ap = clamp((p - 0.5) * 2, 0, 1);
      if (ap > 0 || d.axis[0].style.opacity !== "0") {
        d.axis.forEach((a, k) => {
          a.style.transform = `translate3d(${xmap(k * 3 * 3600) + (PAD - 4) - 12}px,${bottom + 6}px,0)`;
          a.style.opacity = String(ap);
        });
      }
      d.insp.style.opacity = String(ap);
      d.insp.style.transform = `translate3d(0,${lerp(-12, 0, ap)}px,0)`;
      d.insp.style.visibility = pc > 0.05 ? "visible" : "hidden";
      d.chev.style.transform = `rotate(${90 * pc}deg)`;
      d.layer.style.pointerEvents = this.openDay === d.i ? "auto" : "none";
      d.el.style.zIndex = p > 0.01 ? "2" : "1";
    }
    // the floating read-out above the finger
    const ra = this.readA.x;
    if (g && (g.phase === "drag" || g.phase === "held") && g.key) {
      const it = this.days[g.day].items.get(g.key);
      if (it) {
        const dy = this.days.slice(0, g.day).reduce((s, d) => s + ROW + (this.EH - ROW) * Math.max(0, d.open.x), 0);
        const rx = clamp(it.bx, 44, W - 44);
        const ry = dy + it.by - 74;
        this.readout.style.transform = `translate3d(${rx - 44}px,${ry}px,0) scale(${lerp(0.6, 1, ra)})`;
      }
    }
    this.readout.style.opacity = String(clamp(ra, 0, 1));
    // the preview panel slides/fades; it has its own height, set once
    const pp = this.previewOpen.x;
    this.preview.style.opacity = String(clamp(pp, 0, 1));
    this.preview.style.transform = `translate3d(0,${lerp(-16, 0, pp)}px,0)`;
    if (!this.previewOpen.moving && this.previewOpen.target === 0 && this.preview.style.display !== "none") this.preview.style.display = "none";
    if (!busy && this.weekH !== this.targetWeekH()) this.layoutWeek(true);
    return busy || !!(g && g.phase !== "dead");
  };

  /** Where the dragged bubble is drawn: exactly under the finger (minus the constant grab offset). */
  private fingerBubble(g: Gesture, restX: number, restY: number) {
    const fx = g.x - g.ox, fy = g.y - g.oy; // finger, day-local
    if (g.phase === "held" || g.axis === null) return { bx: restX, by: restY };
    if (g.axis === "y") {
      let by = fy - g.grabDY;
      // past 9 / 32 °C the bubble resists (rubber band) instead of following
      const lim = this.tempToY(g.day, g.cur === TEMP_MAX ? TEMP_MAX : TEMP_MIN);
      if (g.bound) by = lim + rubber(by - lim, 40);
      return { bx: restX, by };
    }
    let bx = fx - g.grabDX;
    if (g.bound) {
      const lim = this.timeToX(g.day, g.cur);
      bx = lim + rubber(bx - lim, 40);
    }
    return { bx, by: restY };
  }

  // geometry of the open day (p = 1), day-local coordinates of bubble centres
  private tempToY(_day: number, t: number) {
    const f = (t - this.lo.x) / (this.hi.x - this.lo.x);
    return HEAD + TOP + this.Hc - this.Hc * f;
  }
  private yToTemp(y: number) {
    const f = (HEAD + TOP + this.Hc - y) / this.Hc;
    return this.lo.x + f * (this.hi.x - this.lo.x);
  }
  private pxPerStep() {
    return (this.Hc / (this.hi.x - this.lo.x)) * 0.5;
  }
  private timeToX(_day: number, sec: number) {
    const width = this.W - 2 * PAD, z = this.zoom.x, za = this.zoomAnchor;
    return PAD + width * (za + (sec / DAY_SECONDS - za) * z);
  }
  private xToTime(x: number) {
    const width = this.W - 2 * PAD, z = this.zoom.x, za = this.zoomAnchor;
    return (za + ((x - PAD) / width - za) / z) * DAY_SECONDS;
  }

  // ---------- gestures ----------
  private onDown(e: PointerEvent, d: DayView) {
    if (this.g || e.button > 0 || this.openDay !== d.i || d.open.x < 0.85) return;
    const r = d.el.getBoundingClientRect(); // one read per gesture, never per frame
    const lx = e.clientX - r.left, ly = e.clientY - r.top;
    let best: Item | null = null, bd = HIT_R;
    for (const it of d.items.values()) {
      if (!it.bub || it.dying) continue;
      const dist = Math.hypot(it.bx - lx, it.by - ly);
      if (dist < bd) (bd = dist), (best = it);
    }
    const touch = e.pointerType !== "mouse";
    const g: Gesture = {
      id: e.pointerId,
      touch,
      day: d.i,
      key: best?.key ?? null,
      sx: e.clientX,
      sy: e.clientY,
      x: e.clientX,
      y: e.clientY,
      ox: r.left,
      oy: r.top,
      t0: performance.now(),
      phase: best ? "pending" : "empty",
      axis: null,
      timer: 0,
      ax: 0,
      ay: 0,
      grabDX: 0,
      grabDY: 0,
      base: 0,
      cur: 0,
      lo: 0,
      hi: 0,
      bound: false,
      samples: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }],
    };
    this.g = g;
    const tgt = e.currentTarget as HTMLElement;
    const move = (ev: PointerEvent) => ev.pointerId === g.id && this.onMove(ev, g);
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== g.id) return;
      tgt.removeEventListener("pointermove", move);
      tgt.removeEventListener("pointerup", end);
      tgt.removeEventListener("pointercancel", end);
      this.onUp(ev, g, ev.type === "pointercancel");
    };
    tgt.addEventListener("pointermove", move);
    tgt.addEventListener("pointerup", end);
    tgt.addEventListener("pointercancel", end);
    if (best && touch) {
      g.timer = window.setTimeout(() => {
        if (g.phase !== "pending") return;
        g.phase = "held";
        try {
          tgt.setPointerCapture(g.id);
        } catch { /* synthetic pointers */ }
        haptic("grab");
        this.ripple(best!);
        best!.pop.set(1.22, this.cfg(SPRING.pop));
        this.readA.set(1, this.cfg(SPRING.pop));
        this.showReadout(g, best!);
        g.ax = g.x;
        g.ay = g.y;
      }, HOLD_MS);
    }
    if (!touch) {
      try {
        tgt.setPointerCapture(g.id);
      } catch { /* ignore */ }
    }
    loop.wake();
  }

  private onMove(e: PointerEvent, g: Gesture) {
    const evs = (e.getCoalescedEvents?.() ?? []).length ? e.getCoalescedEvents() : [e];
    for (const ev of evs) g.samples.push({ t: ev.timeStamp, x: ev.clientX, y: ev.clientY });
    while (g.samples.length > 2 && g.samples[g.samples.length - 1].t - g.samples[0].t > 90) g.samples.shift();
    g.x = e.clientX;
    g.y = e.clientY;
    const dx = g.x - g.sx, dy = g.y - g.sy;
    const dist = Math.hypot(dx, dy);
    if (g.phase === "pending") {
      if (dist < (g.touch ? SLOP_TOUCH : SLOP_MOUSE)) return;
      if (g.touch && Math.abs(dy) >= Math.abs(dx)) {
        // vertical first move without a hold: that's a page scroll. Let it go.
        g.phase = "dead";
        clearTimeout(g.timer);
        return;
      }
      // horizontal on touch (never a scroll), or any direction with a mouse: start now
      g.ax = g.x;
      g.ay = g.y;
      this.activate(g, Math.abs(dx) > Math.abs(dy) ? "x" : "y", e.currentTarget as HTMLElement);
    } else if (g.phase === "held") {
      const ddx = g.x - g.ax, ddy = g.y - g.ay;
      if (Math.hypot(ddx, ddy) < AXIS_LOCK) return;
      g.ax = g.x;
      g.ay = g.y;
      this.activate(g, Math.abs(ddx) > Math.abs(ddy) ? "x" : "y", e.currentTarget as HTMLElement);
    } else if (g.phase === "empty") {
      if (dist > SLOP_TOUCH) g.phase = "dead";
      return;
    }
    if (g.phase === "drag") this.dragUpdate(g);
  }

  private activate(g: Gesture, axis: "x" | "y", tgt: HTMLElement) {
    clearTimeout(g.timer);
    const d = this.days[g.day];
    const it = d.items.get(g.key!);
    if (!it) return;
    try {
      tgt.setPointerCapture(g.id);
    } catch { /* ignore */ }
    if (g.phase === "pending") {
      haptic("grab");
      this.ripple(it);
    }
    g.phase = "drag";
    g.axis = axis;
    // constant finger→bubble offset from here on: the bubble never jumps to the finger
    g.grabDX = g.x - g.ox - it.bx;
    g.grabDY = g.y - g.oy - it.by;
    this.sel = { day: g.day, key: g.key! };
    this.addAt = null;
    if (axis === "y") {
      g.base = g.cur = it.temp;
      g.lo = TEMP_MIN;
      g.hi = TEMP_MAX;
    } else {
      g.base = g.cur = it.time;
      [g.lo, g.hi] = moveBounds(this.base, String(g.day), g.key!);
      // magnify the time axis around this bubble so 15 min is a comfortable distance
      const pxPerStep = ((this.W - 2 * PAD) / DAY_SECONDS) * TIME_STEP;
      const z = Math.max(1, TIME_PX_PER_STEP / pxPerStep);
      this.zoomAnchor = it.time / DAY_SECONDS;
      this.zoom.set(z, this.cfg(SPRING.layout));
    }
    it.pop.set(1.22, this.cfg(SPRING.pop));
    this.readA.set(1, this.cfg(SPRING.pop));
    this.showReadout(g, it);
    this.renderInsp(d);
    loop.wake();
  }

  private dragUpdate(g: Gesture) {
    const d = this.days[g.day];
    const it = d.items.get(g.key!);
    if (!it) return;
    let raw: number, step: number;
    if (g.axis === "y") {
      const by = g.y - g.oy - g.grabDY;
      const pps = this.pxPerStep();
      raw = pps >= MIN_PX_PER_STEP ? this.yToTemp(by) : g.base + ((g.ay - g.y) / MIN_PX_PER_STEP) * 0.5;
      step = 0.5;
    } else {
      raw = this.xToTime(g.x - g.ox - g.grabDX);
      step = TIME_STEP;
    }
    // hysteresis: a value changes only once the finger is 66 % of a step past the current
    // one, so a finger resting on a boundary (or trembling) never flickers between values
    // Leaving the grabbed value needs a full step of travel (a dead zone that swallows a
    // trembling finger, whichever edge of the tremor the grab happened at).
    let next = g.cur;
    const need = g.cur === g.base ? step * 1.0 : step * 0.66;
    if (Math.abs(raw - g.cur) > need) next = Math.round(raw / step) * step;
    const clamped = clamp(next, g.lo, g.hi);
    const bound = raw < g.lo - step * 0.4 || raw > g.hi + step * 0.4;
    if (bound && !g.bound) haptic("bound");
    g.bound = bound;
    if (clamped !== g.cur) {
      g.cur = clamped;
      haptic("step");
      this.dragOp = g.axis === "y" ? { op: "set_temp", day: String(g.day), key: g.key!, temp: g.cur } : { op: "move", day: String(g.day), key: g.key!, time: g.cur };
      this.recompute();
      this.syncDay(d);
      if (g.day < 6) this.syncDay(this.days[g.day + 1]);
      else this.syncDay(this.days[0]);
      this.showReadout(g, it);
      if (this.inspVals) {
        if (g.axis === "y") {
          this.inspVals.temp.textContent = `${fmtT(g.cur)}°`;
          this.inspVals.temp.style.color = tempColor(g.cur);
        } else this.inspVals.time.textContent = formatTime(g.cur);
      }
      // a little "tick" on the value for every step (compositor-only animation)
      if (!this.reduced) this.readoutB.animate([{ transform: "translateY(-3px) scale(1.1)" }, { transform: "none" }], { duration: 160, easing: "ease-out" });
    }
    loop.wake();
  }

  /** A ring that bursts out of a bubble when it is picked up. */
  private ripple(it: Item) {
    if (this.reduced || !it.bub) return;
    (it.bub.children[1] as HTMLElement).animate(
      [{ transform: "scale(.7)", opacity: 0.55 }, { transform: "scale(2.1)", opacity: 0 }],
      { duration: 420, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
  }

  /** A committed edit flies from the bubble into the change counter. */
  private flyToBar(it: Item, text: string) {
    if (!it.bub) return;
    const card = this.root.querySelector(".card") as HTMLElement;
    const cr = card.getBoundingClientRect(), br = it.bub.getBoundingClientRect();
    const target = this.bar.querySelector(".count") as HTMLElement | null;
    const tr = (target ?? this.bar).getBoundingClientRect();
    if (this.reduced) {
      target?.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 250 });
      return;
    }
    const chip = h("div", "fly", card, text);
    chip.style.setProperty("--c", it.color);
    const x0 = br.left - cr.left + br.width / 2 - 26, y0 = br.top - cr.top - 6;
    const x1 = tr.left - cr.left + 10, y1 = tr.top - cr.top + tr.height / 2 - 14;
    const mx = (x0 + x1) / 2 + 30, my = Math.min(y0, y1) - 40;
    const a = chip.animate(
      [
        { transform: `translate(${x0}px,${y0}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${x0}px,${y0 - 18}px) scale(1.1)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${mx}px,${my}px) scale(.95)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: 0.2 },
      ],
      { duration: 620, easing: "cubic-bezier(.45,0,.3,1)" },
    );
    a.onfinish = () => {
      chip.remove();
      (this.bar.querySelector(".count") as HTMLElement | null)?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }],
        { duration: 260, easing: "ease-out" },
      );
    };
  }

  private showReadout(g: Gesture, it: Item) {
    const big = g.axis === "x" ? formatTime(g.cur) : `${fmtT(g.axis === "y" ? g.cur : it.temp)}°`;
    const small = g.axis === "x" ? `${fmtT(it.temp)}°` : g.axis === "y" ? `from ${formatTime(it.time)}` : "slide ↕ temp · ↔ time";
    // text nodes only: no innerHTML, no forced layout
    const [bEl, sEl] = this.readoutParts;
    if (bEl.data !== big) bEl.data = big;
    if (sEl.data !== small) sEl.data = small;
    if (this.readout.classList.contains("bound") !== g.bound) this.readout.classList.toggle("bound", g.bound);
    const c = tempColor(g.axis === "y" ? g.cur : it.temp);
    if (this.readoutC !== c) this.readout.style.setProperty("--c", (this.readoutC = c));
  }

  private onUp(e: PointerEvent, g: Gesture, cancelled: boolean) {
    clearTimeout(g.timer);
    this.g = null;
    const d = this.days[g.day];
    const it = g.key ? d.items.get(g.key) : undefined;
    const quick = Math.hypot(g.x - g.sx, g.y - g.sy) < (g.touch ? SLOP_TOUCH : SLOP_MOUSE);
    if (g.phase === "pending" && !cancelled && quick && g.key) {
      this.select(g.day, g.key, true);
    } else if (g.phase === "held" && it) {
      // held but never slid: treat as a select
      this.select(g.day, g.key!, true);
    } else if (g.phase === "empty" && !cancelled && quick) {
      const r = d.el.getBoundingClientRect();
      const t = Math.round(this.xToTime(e.clientX - r.left) / TIME_STEP) * TIME_STEP;
      this.proposeAdd(g.day, clamp(t, 0, DAY_SECONDS - TIME_STEP));
    } else if (g.phase === "drag" && it) {
      const s0 = g.samples[0], s1 = g.samples[g.samples.length - 1];
      const dt = Math.max(16, s1.t - s0.t) / 1000;
      const vx = g.axis === "x" ? (s1.x - s0.x) / dt : 0, vy = g.axis === "y" ? (s1.y - s0.y) / dt : 0;
      const op = this.dragOp;
      this.dragOp = null;
      let dropped = "";
      if (op && !cancelled && g.cur !== g.base) {
        this.pushOp(op);
        this.announce(op.op === "set_temp" ? `${DAY_NAMES[g.day]} ${formatTime(it.time)} set to ${g.cur} degrees` : `${DAY_NAMES[g.day]} setpoint moved to ${formatTime(g.cur)}`);
        haptic("drop");
        dropped = op.op === "set_temp" ? `${fmtT(g.cur)}°` : formatTime(g.cur);
      } else this.recompute();
      // keep the bubble where the finger left it; springs carry its velocity home
      it.ox.release(0, vx, this.cfg(SPRING.settle));
      it.oy.release(0, vy, this.cfg(SPRING.settle));
      this.syncAll(false);
      this.renderBar();
      this.renderInsp(d);
      if (dropped) this.flyToBar(it, dropped);
    }
    for (const x of d.items.values()) if (!(this.sel && this.sel.key === x.key && this.sel.day === g.day)) x.pop.set(1, this.cfg(SPRING.pop));
    if (it) it.pop.set(this.sel?.key === it.key ? 1.08 : 1, this.cfg(SPRING.pop));
    this.zoom.set(1, this.cfg(SPRING.layout));
    this.readA.set(0, this.cfg(SPRING.pop));
    loop.wake();
  }

  private select(day: number, key: string | null, toggle: boolean) {
    const same = this.sel && this.sel.day === day && this.sel.key === key;
    this.sel = toggle && same ? null : key ? { day, key } : null;
    this.addAt = null;
    const d = this.days[day];
    for (const it of d.items.values()) it.pop.set(this.sel?.key === it.key ? 1.08 : 1, this.cfg(SPRING.pop));
    this.renderInsp(d);
    loop.wake();
  }

  private proposeAdd(day: number, time: number) {
    if (setpoints(this.base, String(day)).some((s) => s.entry.time === time)) return;
    this.sel = null;
    this.addAt = { day, time };
    this.renderInsp(this.days[day]);
  }

  // ---------- keyboard ----------
  private onKey(e: KeyboardEvent, d: DayView, key: string) {
    const it = d.items.get(key);
    if (!it) return;
    let op: EditOp | null = null;
    const big = e.shiftKey;
    switch (e.key) {
      case "ArrowUp":
      case "ArrowDown": {
        const t = clamp(it.temp + (e.key === "ArrowUp" ? 1 : -1) * (big ? 1 : 0.5), TEMP_MIN, TEMP_MAX);
        if (t !== it.temp) op = { op: "set_temp", day: String(d.i), key, temp: t };
        else haptic("bound");
        break;
      }
      case "ArrowLeft":
      case "ArrowRight": {
        const [lo, hi] = moveBounds(this.base, String(d.i), key);
        const t = clamp(it.time + (e.key === "ArrowRight" ? 1 : -1) * TIME_STEP * (big ? 4 : 1), lo, hi);
        if (t !== it.time) op = { op: "move", day: String(d.i), key, time: t };
        break;
      }
      case "Delete":
      case "Backspace":
        op = { op: "delete", day: String(d.i), key };
        break;
      case "Escape":
        this.select(d.i, null, false);
        d.head.focus();
        break;
      default:
        return;
    }
    e.preventDefault();
    if (op) this.commit(op, d);
  }

  private commit(op: EditOp, d: DayView) {
    this.pushOp(op);
    if (op.op === "delete") {
      const sps = setpoints(this.base, String(d.i));
      this.sel = null;
      this.syncAll(false);
      const nextIt = sps[0] && d.items.get(sps[0].key);
      nextIt?.bub?.focus();
      this.announce("Setpoint deleted");
    } else {
      this.syncAll(false);
      const it = "key" in op ? d.items.get(op.key) : undefined;
      if (it) {
        this.sel = { day: d.i, key: it.key };
        it.pop.v = 6; // a little "tick" on each step
        loop.wake();
        this.announce(`${formatTime(it.time)}, ${it.temp} degrees`);
      }
    }
    haptic("step");
    this.renderBar();
    this.renderInsp(d);
    const it = "key" in op && op.op !== "delete" ? d.items.get(op.key) : undefined;
    if (it) this.flyToBar(it, op.op === "set_temp" ? `${fmtT(op.temp)}°` : formatTime((op as { time: number }).time));
  }

  // ---------- inspector (spawned under the open day) ----------
  private renderInsp(d: DayView) {
    const el = d.insp;
    el.textContent = "";
    this.inspVals = null;
    if (this.copyMode) {
      h("div", "ihint", el, `Copy ${DAY_NAMES[d.i]} to:`);
      const row = h("div", "irow", el);
      for (let k = 0; k < 7; k++) {
        if (k === d.i) continue;
        const b = h("button", "chip", row, DAY_SHORT[k]);
        b.addEventListener("click", () => {
          const ops = copyDayOps(this.base, String(d.i), [String(k)]);
          for (const o of ops) this.ops.push(o);
          this.recompute();
          this.syncAll(false);
          this.renderBar();
          b.disabled = true;
          b.textContent = `${DAY_SHORT[k]} ✓`;
          haptic("drop");
          this.announce(`Copied to ${DAY_NAMES[k]}`);
        });
      }
      const done = h("button", "chip ghost", row, "Done");
      done.addEventListener("click", () => {
        this.copyMode = false;
        this.renderInsp(d);
      });
      return;
    }
    if (this.sel && this.sel.day === d.i) {
      const it = d.items.get(this.sel.key);
      if (!it) return;
      const key = it.key;
      const sps = setpoints(this.live, String(d.i));
      const idx = sps.findIndex((s) => s.key === key);
      const end = idx < sps.length - 1 ? sps[idx + 1].entry.time : null;
      const row1 = h("div", "irow", el);
      const nav = (dir: number, label: string) => {
        const b = h("button", "ib", row1, label);
        b.setAttribute("aria-label", dir < 0 ? "Previous setpoint" : "Next setpoint");
        b.disabled = !sps[idx + dir];
        b.addEventListener("click", () => sps[idx + dir] && this.select(d.i, sps[idx + dir].key, false));
      };
      nav(-1, "‹");
      const tg = h("div", "grp", row1);
      const tm = h("button", "ib", tg, "−");
      tm.setAttribute("aria-label", "15 minutes earlier");
      const tv = h("div", "val", tg, formatTime(it.time));
      tv.title = end !== null ? `${formatTime(it.time)}–${formatTime(end)}` : `from ${formatTime(it.time)}`;
      const tp = h("button", "ib", tg, "+");
      tp.setAttribute("aria-label", "15 minutes later");
      const [lo, hi] = moveBounds(this.base, String(d.i), key);
      tm.disabled = it.time <= lo;
      tp.disabled = it.time >= hi;
      tm.addEventListener("click", () => this.commit({ op: "move", day: String(d.i), key, time: it.time - TIME_STEP }, d));
      tp.addEventListener("click", () => this.commit({ op: "move", day: String(d.i), key, time: it.time + TIME_STEP }, d));
      nav(1, "›");
      const row2 = this.INSP > 70 ? h("div", "irow", el) : row1;
      const gg = h("div", "grp", row2);
      const m = h("button", "ib", gg, "−");
      m.setAttribute("aria-label", "Half a degree cooler");
      const v = h("div", "val temp", gg, `${fmtT(it.temp)}°`);
      this.inspVals = { time: tv, temp: v };
      v.style.color = it.color;
      const p = h("button", "ib", gg, "+");
      p.setAttribute("aria-label", "Half a degree warmer");
      m.disabled = it.temp <= TEMP_MIN;
      p.disabled = it.temp >= TEMP_MAX;
      m.addEventListener("click", () => this.commit({ op: "set_temp", day: String(d.i), key, temp: it.temp - 0.5 }, d));
      p.addEventListener("click", () => this.commit({ op: "set_temp", day: String(d.i), key, temp: it.temp + 0.5 }, d));
      const del = h("button", "ib danger", row2, "Delete");
      del.disabled = sps.length <= 1;
      del.addEventListener("click", () => this.commit({ op: "delete", day: String(d.i), key }, d));
      return;
    }
    if (this.addAt && this.addAt.day === d.i) {
      const at = this.addAt.time;
      const ps = periods(this.base, d.i, 1).find((p) => p.start <= at && at < p.end);
      const temp = displayTemp(entryTemp(ps?.entry ?? ({} as never)) ?? 19);
      const row = h("div", "irow", el);
      const add = h("button", "chip primary", row, `+ Add ${formatTime(at)} at ${fmtT(temp)}°`);
      add.addEventListener("click", () => {
        this.addAt = null;
        this.pushOp({ op: "add", day: String(d.i), time: at, temp });
        const key = setpoints(this.base, String(d.i)).find((s) => s.entry.time === at)?.key;
        this.syncAll(false);
        if (key) {
          const it = d.items.get(key);
          if (it?.bub) it.bub.tabIndex = 0;
          this.select(d.i, key, false);
        }
        haptic("drop");
        this.renderBar();
        const nit = key ? d.items.get(key) : undefined;
        if (nit) requestAnimationFrame(() => this.flyToBar(nit, `+ ${formatTime(at)}`));
        this.announce(`Added ${formatTime(at)}`);
      });
      const x = h("button", "chip ghost", row, "Cancel");
      x.addEventListener("click", () => {
        this.addAt = null;
        this.renderInsp(d);
      });
      return;
    }
    const wide = this.INSP < 70;
    const row = h("div", "irow", el);
    h("div", "ihint", wide ? row : el, "Tap a bubble to adjust it, or hold it and slide: up/down for temperature, sideways for time. Tap an empty spot to add one.");
    if (!wide) el.appendChild(row);
    const cp = h("button", "chip ghost", row, "Copy day to…");
    cp.addEventListener("click", () => {
      this.copyMode = true;
      this.renderInsp(d);
    });
  }

  // ---------- status, change bar, preview ----------
  /** Hero: today's schedule as a 24 h ring around the room temperature, and what's next. */
  private renderStatus() {
    if (!this.status) return;
    const now = this.nowFn();
    const ps = this.base ? periods(this.base, now.weekday, 1) : [];
    const cur = ps.find((p) => p.start <= now.seconds && now.seconds < p.end);
    const nxt = cur ? ps[ps.indexOf(cur) + 1] ?? periods(this.base, (now.weekday + 1) % 7, 1)[1] : undefined;
    const o = this.liveCtx.override;
    const target = o ? o.temp : cur ? entryTemp(cur.entry) : undefined;
    const room = this.liveCtx.roomTemp;
    const heating = target !== undefined && target > room + 0.2;
    const R = 38, C = 2 * Math.PI * R, gap = 1.6;
    const arcs = ps
      .map((p) => {
        const t = displayTemp(entryTemp(p.entry) ?? 18);
        const len = Math.max(0, ((p.end - p.start) / DAY_SECONDS) * C - gap);
        return `<circle r="${R}" cx="50" cy="50" stroke="${tempColor(t)}" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-(p.start / DAY_SECONDS) * C).toFixed(2)}"/>`;
      })
      .join("");
    const a = (now.seconds / DAY_SECONDS) * 2 * Math.PI;
    const nx = 50 + R * Math.sin(a), ny = 50 - R * Math.cos(a);
    const icon = o
      ? `<svg class="ico" viewBox="0 0 24 24"><path d="M9 11V5a1.5 1.5 0 013 0v5-6.5a1.5 1.5 0 013 0V11v-4a1.5 1.5 0 013 0v7c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2.3-4a1.4 1.4 0 012.3-1.6L9 13"/></svg>`
      : heating
        ? `<svg class="ico flame" viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2.5 1.2-3.9 2.3-5 .2 1.6.9 2.6 2 3-.6-3.4.3-6.4.7-9z"/></svg>`
        : `<svg class="ico moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>`;
    const mode = o ? "Manual override" : heating ? "Heating" : "Holding";
    const tc = target !== undefined ? tempColor(displayTemp(target)) : "var(--fg2)";
    const until = o ? formatTime(o.until) : cur ? formatTime(cur.end % DAY_SECONDS) : "";
    const then = nxt ? ` · then ${formatTemp(entryTemp(nxt.entry))}` : "";
    const sig = [arcs, nx.toFixed(1), mode, target, until, then, room].join("|");
    if (sig === this.heroSig) return;
    const first = !this.heroSig;
    this.heroSig = sig;
    this.status.style.setProperty("--tc", tc);
    this.status.innerHTML = `
      <div class="dial" aria-hidden="true"><svg viewBox="0 0 100 100"><g class="arcs"><circle class="track" r="${R}" cx="50" cy="50"/>${arcs}</g>
        <circle class="nowdot" cx="${nx.toFixed(2)}" cy="${ny.toFixed(2)}" r="5"/></svg>
        <div class="roomt"><b>${room.toFixed(1)}°</b><span>inside</span></div></div>
      <div class="htxt"><div class="htitle">Heating</div>
        <div class="mode ${o ? "ovr" : heating ? "heat" : "hold"}">${icon}<span>${mode}</span></div>
        <div class="tgt">${target !== undefined ? `<b>${formatTemp(target)}</b>` : ""}<span>${until ? `until ${until}` : ""}${then}</span></div></div>`;
    this.status.setAttribute("aria-label", `Room ${room.toFixed(1)} degrees. ${mode}${target !== undefined ? ` to ${displayTemp(target)} degrees` : ""}${until ? ` until ${until}` : ""}.`);
    this.status.setAttribute("role", "status");
    if (first && !this.reduced) this.status.querySelector(".arcs")!.animate([{ opacity: 0, transform: "rotate(-150deg) scale(.85)" }, { opacity: 1, transform: "rotate(-90deg) scale(1)" }], { duration: 700, easing: "cubic-bezier(.2,.9,.25,1.15)" });
  }

  private renderBar() {
    this.renderStatus();
    const n = this.ops.length;
    const b = this.bar;
    b.textContent = "";
    b.classList.toggle("on", n > 0);
    if (!n) {
      h("span", "muted", b, "No changes");
      if (this.previewOpen.target) this.togglePreview(false);
      return;
    }
    h("span", "count", b, `${n} change${n > 1 ? "s" : ""}`);
    const u = h("button", "chip ghost", b, "Undo");
    u.addEventListener("click", () => {
      this.ops.pop();
      this.sel = null;
      this.recompute();
      this.syncAll(false);
      this.renderBar();
      if (this.openDay >= 0) this.renderInsp(this.days[this.openDay]);
      this.announce("Undone");
    });
    const r = h("button", "chip ghost", b, "Reset");
    r.addEventListener("click", () => {
      this.ops = [];
      this.sel = null;
      this.recompute();
      this.syncAll(false);
      this.renderBar();
      if (this.openDay >= 0) this.renderInsp(this.days[this.openDay]);
    });
    const p = h("button", "chip primary", b, this.previewOpen.target ? "Hide preview" : "Preview");
    p.setAttribute("aria-expanded", String(!!this.previewOpen.target));
    p.addEventListener("click", () => this.togglePreview(!this.previewOpen.target));
    if (this.previewOpen.target) this.fillPreview();
  }

  private togglePreview(open: boolean) {
    this.previewOpen.set(open ? 1 : 0, this.cfg(SPRING.layout));
    if (open) {
      this.preview.style.display = "block";
      this.fillPreview();
    }
    this.renderBar();
    loop.wake();
  }

  private fillPreview() {
    const el = this.preview;
    el.textContent = "";
    h("div", "ptitle", el, "Would-be request (preview only, nothing is sent)");
    const ul = h("ul", "plist", el);
    for (const c of diff(this.original, this.base)) h("li", c.kind, ul, c.text);
    const pre = h("pre", "json", el);
    pre.textContent = JSON.stringify({ ops: this.ops }, null, 1);
  }

  private announce(msg: string) {
    this.announcer.textContent = msg;
  }

  // ---------- test hooks (used by the measurement scripts) ----------
  debugBubble(day: number, key: string) {
    const d = this.days[day];
    const it = d.items.get(key);
    if (!it?.bub) return null;
    const r = it.bub.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, temp: it.temp, time: it.time };
  }
  debugRows() {
    return this.days.map((d) => ({ open: d.open.x, v: d.open.v, top: d.head.getBoundingClientRect().top }));
  }
  debugHead(i: number) {
    const r = this.days[i].head.getBoundingClientRect();
    return { x: r.left + 30, y: r.top + r.height / 2 };
  }
  debugState() {
    return { ops: this.ops, open: this.openDay, sel: this.sel, g: this.g?.phase ?? null, axis: this.g?.axis ?? null, cur: this.g?.cur ?? null, zoom: this.zoom.x, pxPerStep: this.pxPerStep() };
  }
}

customElements.define("heating-schedule-card-s2", HeatingScheduleCard);
