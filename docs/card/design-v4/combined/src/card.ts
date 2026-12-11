// "Heating" schedule card, combined prototype: s2's ring heading on s1's day bars and editor.
// One rAF loop renders everything from springs + state; the DOM is built once and only
// transforms, opacity and SVG path data change per frame.
import { DAY_NAMES, DAY_SHORT, DAY_SECONDS, TIME_STEP, TEMP_MIN, TEMP_MAX, formatTime, type Schedule } from "../../../../../frontend/src/model";
import { Spring, animator, setReducedMotion, reducedMotion } from "./spring";
import { type Week, type SP, weekFrom, cloneWeek, carryIn, preview, changedDays, freeSlotNear, newUid } from "./work";
import { css } from "./styles";
import * as hap from "./haptics";

// ---------- tuning ----------
const SLOP = 8; // px before a touch counts as movement
const HOLD_MS = 320; // press-and-hold to arm a point / add one
const MIN_PX_PER_HALF_DEGREE = 16; // drag gain floor for temperature
const MIN_PX_PER_SLOT = 11; // drag gain floor for time (one 15-min slot)
const THRESH = 0.7; // steps of travel from the current value needed to change it (0.5 = no hysteresis)
const HIT_R = 34; // nearest-point hit radius (px)

interface Live {
  room?: number;
  override?: boolean;
  overrideUntil?: string;
  /** Target while a manual override is active (falls back to the schedule's). */
  overrideTemp?: number;
  /** Minutes since Monday 00:00 for "now" (home time zone). Defaults to the browser clock. */
  weekMinute?: number;
}

interface Rect { x0: number; y0: number; x1: number; y1: number }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x0: lerp(a.x0, b.x0, t), y0: lerp(a.y0, b.y0, t), x1: lerp(a.x1, b.x1, t), y1: lerp(a.y1, b.y1, t) });
const mod = (n: number, m: number) => ((n % m) + m) % m;
const fmtT = (t: number) => (Number.isInteger(t) ? `${t}` : t.toFixed(1));
const fmtTd = (t: number) => `${t.toFixed(1)}°`;
/** Rubber band: free up to 0, then resistance that grows with distance. */
const rubber = (excess: number) => Math.sign(excess) * (1 - 1 / (Math.abs(excess) / 90 + 1)) * 90;

// Temperature colour ramp (independent of theme; text on it is always dark).
const STOPS: [number, [number, number, number]][] = [
  [14, [74, 128, 214]],
  [17, [124, 166, 206]],
  [19, [238, 190, 86]],
  [21, [240, 128, 60]],
  [23.5, [218, 72, 52]],
];
function tempRGB(t: number): [number, number, number] {
  if (t <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [ta, a] = STOPS[i - 1], [tb, b] = STOPS[i];
      const f = (t - ta) / (tb - ta);
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    }
  }
  return STOPS[STOPS.length - 1][1];
}
const tempColor = (t: number, a = 1) => {
  const [r, g, b] = tempRGB(t);
  return `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
};

const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2.6c.9 3.6 5.6 5.9 5.6 10.6a5.6 5.6 0 0 1-11.2 0c0-2.5 1.3-4.2 2.8-5.3.1 1.8.9 2.9 2 3.4-.6-3.1.2-6.2.8-8.7z"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M9 11V5a1.5 1.5 0 013 0v5-6.5a1.5 1.5 0 013 0V11v-4a1.5 1.5 0 013 0v7c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2.3-4a1.4 1.4 0 012.3-1.6L9 13"/></svg>',
};
/** Ease with a little overshoot, for points popping in as the chart opens. */
const backOut = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const SVGNS = "http://www.w3.org/2000/svg";
const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, cls?: string) => {
  const e = document.createElementNS(SVGNS, tag);
  if (cls) e.setAttribute("class", cls);
  return e;
};
/** A day's periods for any week (used by the week strips and the before/after preview). */
function daySegs(w: Week, day: number) {
  const segs: { from: number; to: number; temp: number }[] = [];
  let t0 = 0, temp = carryIn(w, day) ?? 18;
  for (const p of w[day]) {
    if (p.time > t0) segs.push({ from: t0, to: p.time, temp });
    t0 = Math.max(t0, p.time);
    temp = p.temp;
  }
  segs.push({ from: t0, to: DAY_SECONDS, temp });
  return segs;
}
/** Small pill-segmented strip as an SVG string, in a 0..w × 0..h box. */
function stripSVG(segs: { from: number; to: number; temp: number }[], w: number, h: number, labels: boolean, gap = 1.5) {
  let s = "";
  for (const sg of segs) {
    const x0 = (sg.from / DAY_SECONDS) * w, x1 = (sg.to / DAY_SECONDS) * w;
    const g0 = sg.from > 0 ? gap / 2 : 0, g1 = sg.to < DAY_SECONDS ? gap / 2 : 0;
    const ww = Math.max(0.5, x1 - x0 - g0 - g1);
    s += `<rect x="${(x0 + g0).toFixed(2)}" y="0" width="${ww.toFixed(2)}" height="${h}" rx="${Math.min(4, ww / 2).toFixed(1)}" fill="${tempColor(sg.temp)}"/>`;
    if (labels && x1 - x0 > 30) s += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${h / 2 + 4}" text-anchor="middle" font-size="11" font-weight="650" fill="#18181a" opacity=".8">${fmtT(sg.temp)}</text>`;
  }
  return s;
}

/** Per-setpoint animated display state, keyed by uid; outlives deletion while it shrinks away. */
interface Vis {
  uid: number;
  day: number;
  temp: Spring;
  time: Spring;
  scale: Spring;
  pop: Spring; // label "pop" on each step
  offX: Spring; // handle offset from its chart position (finger / release)
  offY: Spring;
  ghost: boolean;
  el?: HTMLButtonElement;
  dotEl?: HTMLElement;
  lastLabel?: string;
  lastShown?: boolean;
  lastColor?: string;
}

type Gesture =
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

export class HeatingCard extends HTMLElement {
  private base!: Schedule;
  private work!: Week;
  private undoStack: Week[] = [];
  private live: Live = {};
  private sr = this.attachShadow({ mode: "open" });
  // ui state
  private mode: "week" | "day" = "week";
  private active = 0; // day shown in day mode
  private selected: number | null = null;
  private vis = new Map<number, Vis>();
  private g: Gesture = { kind: "none" };
  private W = 300;
  private L!: ReturnType<HeatingCard["layout"]>;
  // springs
  private morph = new Spring(0, { k: 260, zeta: 0.88, eps: 0.0005 });
  private morphOff = new Spring(0, { k: 260, zeta: 0.9, eps: 0.05 });
  private dayPos = new Spring(0, { k: 300, zeta: 0.92, eps: 0.0005 });
  private selS = new Spring(0, { k: 420, zeta: 0.9 });
  private sheetS = new Spring(0, { k: 380, zeta: 0.84, eps: 0.0005 });
  private kx = new Spring(1, { k: 360, zeta: 0.95 });
  private ky = new Spring(1, { k: 360, zeta: 0.95 });
  private domLo = new Spring(15, { k: 200, zeta: 1, eps: 0.005 });
  private domHi = new Spring(23, { k: 200, zeta: 1, eps: 0.005 });
  private ghostA = new Spring(0, { k: 300, zeta: 1 });
  private ghostDay = -1;
  private tipS = new Spring(0, { k: 500, zeta: 0.85 });
  private guideS = new Spring(0, { k: 420, zeta: 1 });
  private lastCount = 0;
  private rowDir = Array.from({ length: 7 }, () => new Spring(0, { k: 260, zeta: 0.9 }));
  // chart zoom: screen = unzoomed * k + b (k and b are springs, so zoom/pan retarget smoothly)
  private bx = new Spring(0, { k: 360, zeta: 0.95, eps: 0.05 });
  private by = new Spring(0, { k: 360, zeta: 0.95, eps: 0.05 });
  // dom
  private $ = <T extends Element = HTMLElement>(s: string) => this.sr.querySelector(s) as unknown as T;
  private rows: HTMLButtonElement[] = [];
  private slots: { g: SVGGElement; ag: SVGGElement; areas: SVGPathElement[]; fills: SVGStopElement[][]; line: SVGPathElement; halo: SVGPathElement; now: SVGLineElement; nowDot: SVGCircleElement; grad: SVGLinearGradientElement; stops: SVGStopElement[] }[] = [];
  private axisSpans: HTMLSpanElement[] = [];
  private titleSpans: HTMLSpanElement[] = [];
  private nowTimer = 0;
  private dirtyStatic = true;
  /** Test hook: called at the end of every rendered frame. */
  onFrame?: (info: { t: number; finger: { x: number; y: number } | null; handle: { x: number; y: number } | null; kind: string; uid: number | null; q: number | null }) => void;

  constructor() {
    super();
    animator.track(this.morph, this.morphOff, this.dayPos, this.selS, this.sheetS, this.kx, this.ky, this.bx, this.by, this.domLo, this.domHi, this.ghostA, this.tipS, this.guideS, ...this.rowDir);
  }

  // ---------- public API ----------
  set schedule(s: Schedule) {
    this.base = s;
    this.work = weekFrom(s);
    this.undoStack = [];
    this.syncVis(true);
    this.fitDomain(true);
    if (this.isConnected) this.refresh();
  }
  set liveContext(l: Live) {
    this.live = l;
    if (this.isConnected) this.refreshHeader();
  }

  connectedCallback() {
    if (!this.sr.firstChild) this.build();
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    mq.addEventListener?.("change", (e) => setReducedMotion(e.matches));
    this.nowTimer = window.setInterval(() => this.refreshHeader(), 30000);
    this.refresh();
    // Paint the chart once, invisibly, soon after load, so the first real open doesn't pay for it.
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
    idle(() => {
      if (this.mode !== "week" || this.morph.x > 0) return;
      this.warming = 3;
      const tick = () => { animator.kick(); if (this.warming > 0) requestAnimationFrame(tick); };
      tick();
    });
  }
  disconnectedCallback() {
    clearInterval(this.nowTimer);
  }

  // ---------- build ----------
  private build() {
    this.sr.innerHTML = `<style>${css}</style>
<div class="card">
  <header class="hero" role="status">
    <div class="dial" aria-hidden="true"><span class="glow"></span>
      <svg viewBox="0 0 100 100"><circle class="track" r="38" cx="50" cy="50"/><g class="arcs"></g>
        <g class="ringnow"><circle class="nh" r="6.5"/><circle class="nd" r="4.5"/></g></svg>
      <div class="roomt"><b></b><span>inside</span></div></div>
    <div class="htxt"><h2>Heating</h2>
      <div class="mode"><span class="ico"></span><span class="mt"></span></div>
      <div class="tgt"><b></b><span class="until"></span></div></div>
  </header>
  <div class="stage">
    <div class="week" role="list" aria-label="Week schedule"></div>
    <div class="legend" aria-hidden="true"><span>cooler</span><span class="grad"></span><span>warmer</span><span class="hint">Tap a day</span></div>
    <svg class="plot" aria-hidden="true">
      <defs>
        <clipPath id="clip"><rect class="cliprect"/></clipPath>
        <linearGradient id="sky" class="skyg" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
          <stop offset="0" class="s-night"/><stop offset=".21" class="s-night"/><stop offset=".3" class="s-dawn"/><stop offset=".42" class="s-day"/>
          <stop offset=".68" class="s-day"/><stop offset=".79" class="s-dusk"/><stop offset=".9" class="s-night"/><stop offset="1" class="s-night"/>
        </linearGradient>
      </defs>
      <rect class="plotbg"/>
      <rect class="sky" fill="url(#sky)"/>
      <g clip-path="url(#clip)"><path class="grid"/><g class="slots"></g><path class="guide"/></g>
      <path class="line-on-top"/>
    </svg>
    <div class="hit" aria-hidden="true"></div>
    <div class="axis" aria-hidden="true"></div>
    <div class="handles" role="group" aria-label="Setpoints"></div>
    <div class="tip" aria-hidden="true"></div>
    <div class="nav">
      <button class="ib back" aria-label="Back to week">${ICON.back}<span>Week</span></button>
      <div class="titles" aria-live="polite"></div>
      <button class="ib prev" aria-label="Previous day">${ICON.prev}</button>
      <button class="ib next" aria-label="Next day">${ICON.next}</button>
    </div>
    <div class="insp">
      <div class="layer empty">
        <div class="r1"><span class="hinttext">Tap a point to edit it. Drag it sideways to move it. Hold the chart to add a point.</span></div>
        <div class="r2"><button class="tb add0">${ICON.plus}Add point</button></div>
      </div>
      <div class="layer selp">
        <div class="r1">
          <div class="stepper"><button class="ib tminus" aria-label="15 minutes earlier">${ICON.minus}</button><span class="val tval"></span><button class="ib tplus" aria-label="15 minutes later">${ICON.plus}</button></div>
          <div class="stepper"><button class="ib cminus" aria-label="Half a degree cooler">${ICON.minus}</button><span class="val cval"></span><button class="ib cplus" aria-label="Half a degree warmer">${ICON.plus}</button></div>
        </div>
        <div class="r2">
          <button class="ib pp" aria-label="Previous point">${ICON.prev}</button>
          <button class="tb del">${ICON.trash}Delete</button>
          <button class="tb add">${ICON.plus}Add</button>
          <button class="ib np" aria-label="Next point">${ICON.next}</button>
        </div>
      </div>
    </div>
  </div>
  <div class="bar">
    <span class="count" aria-live="polite"></span>
    <button class="tb undo">Undo</button>
    <button class="tb primary prevw">Preview</button>
  </div>
  <div class="scrim"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Preview of changes">
    <h3>Your changes</h3>
    <div class="note">Preview only. Nothing is sent to the thermostat.</div>
    <div class="body"></div>
    <div class="acts"><button class="tb discard">Discard all</button><button class="tb primary done">Done</button></div>
  </div>
  <div class="sr" aria-live="assertive"></div>
</div>`;
    hap.mountHaptics(this.sr);
    const week = this.$(".week");
    for (let d = 0; d < 7; d++) {
      const b = document.createElement("button");
      b.className = "row";
      b.setAttribute("role", "listitem");
      b.innerHTML = `<span class="press"></span><span class="lbl"><span class="nm">${DAY_SHORT[d]}</span><span class="dot"></span></span><svg></svg>`;
      b.addEventListener("click", () => this.openDay(d));
      week.appendChild(b);
      this.rows.push(b);
    }
    const slotsG = this.$(".slots");
    const defs = this.$("svg.plot defs");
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
      this.slots.push({ g, ag, areas: [], fills: [], line, halo, now, nowDot, grad, stops: [] });
    }
    const axis = this.$(".axis");
    for (let h = 0; h <= 24; h += 3) {
      const s = document.createElement("span");
      s.textContent = String(h).padStart(2, "0");
      axis.appendChild(s);
      this.axisSpans.push(s);
    }
    const titles = this.$(".titles");
    for (let d = 0; d < 7; d++) {
      const s = document.createElement("span");
      s.textContent = DAY_NAMES[d];
      titles.appendChild(s);
      this.titleSpans.push(s);
    }
    this.$(".legend .grad").setAttribute("style", `background:linear-gradient(90deg,${[15, 17, 19, 21, 23].map((t) => tempColor(t)).join(",")})`);

    // buttons
    const on = (sel: string, fn: () => void) => this.$(sel).addEventListener("click", fn);
    on(".back", () => this.closeDay());
    on(".prev", () => this.stepDay(-1));
    on(".next", () => this.stepDay(1));
    on(".tminus", () => this.nudge("time", -1));
    on(".tplus", () => this.nudge("time", 1));
    on(".cminus", () => this.nudge("temp", -1));
    on(".cplus", () => this.nudge("temp", 1));
    on(".del", () => this.deleteSelected());
    on(".add", () => this.addPoint());
    on(".add0", () => this.addPoint());
    on(".pp", () => this.selectSibling(-1));
    on(".np", () => this.selectSibling(1));
    on(".undo", () => this.undo());
    on(".prevw", () => this.openSheet(true));
    on(".done", () => this.openSheet(false));
    on(".scrim", () => this.openSheet(false));
    on(".discard", () => this.discardAll());

    // gestures
    const hit = this.$(".hit");
    const handles = this.$(".handles");
    for (const el of [hit, handles]) {
      el.addEventListener("pointerdown", (e) => this.onDown(e as PointerEvent, el === handles));
      el.addEventListener("pointermove", (e) => this.onMove(e as PointerEvent));
      el.addEventListener("pointerup", (e) => this.onUp(e as PointerEvent, false));
      el.addEventListener("pointercancel", (e) => this.onUp(e as PointerEvent, true));
      el.addEventListener("lostpointercapture", (e) => this.onUp(e as PointerEvent, true));
      // Once a drag owns the finger, stop the browser from scrolling (needed for hold-then-drag).
      el.addEventListener("touchmove", (e) => {
        if (this.g.kind === "armed" || this.g.kind === "temp" || this.g.kind === "time" || this.g.kind === "swipe") e.preventDefault();
      }, { passive: false });
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    // Horizontal swipe on the day title also changes day.
    const titlesEl = this.$(".titles");
    titlesEl.addEventListener("pointerdown", (e) => this.onDown(e as PointerEvent, false, true));
    titlesEl.addEventListener("pointermove", (e) => this.onMove(e as PointerEvent));
    titlesEl.addEventListener("pointerup", (e) => this.onUp(e as PointerEvent, false));
    titlesEl.addEventListener("pointercancel", (e) => this.onUp(e as PointerEvent, true));
    this.sr.addEventListener("keydown", (e) => this.onKey(e as KeyboardEvent));

    new ResizeObserver(() => {
      const w = this.$(".stage").clientWidth;
      if (w && Math.abs(w - this.W) > 0.5) {
        this.W = w;
        this.relayout();
      }
    }).observe(this.$(".stage"));
    this.W = this.$(".stage").clientWidth || 300;
    animator.render = (dt, now) => this.frame(dt, now);
  }

  // ---------- layout (computed once per width) ----------
  private layout() {
    const W = this.W;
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
  private stripRect(d: number): Rect {
    const L = this.L;
    const cy = d * L.rowH + L.rowH / 2;
    return { x0: L.stripX0, y0: cy - L.stripH / 2, x1: L.stripX1, y1: cy + L.stripH / 2 };
  }
  private relayout() {
    this.L = this.layout();
    const L = this.L;
    const stage = this.$(".stage");
    stage.style.height = `${L.stageH}px`;
    this.rows.forEach((r, d) => {
      r.style.top = `${d * L.rowH}px`;
      r.style.height = `${L.rowH}px`;
    });
    const legend = this.$(".legend");
    legend.style.top = `${7 * L.rowH + 6}px`;
    legend.style.height = `20px`;
    const svg = this.$<SVGSVGElement>("svg.plot");
    svg.setAttribute("width", String(L.W));
    svg.setAttribute("height", String(L.stageH));
    const hit = this.$(".hit");
    Object.assign(hit.style, { left: "0px", top: `${L.navH}px`, width: `${L.W}px`, height: `${L.P.y1 + 22 - L.navH}px` });
    const insp = this.$(".insp");
    insp.style.top = `${L.inspY}px`;
    this.dirtyStatic = true;
    this.refresh();
  }

  // ---------- data → static DOM ----------
  private refresh() {
    if (!this.base || !this.sr.firstChild) return;
    if (!this.L) {
      this.relayout();
      return;
    }
    this.renderStrips();
    this.refreshHeader();
    this.refreshBar();
    this.refreshInspector();
    animator.kick();
  }

  private nowWeekMinute() {
    if (this.live.weekMinute !== undefined) return this.live.weekMinute;
    const d = new Date();
    return ((d.getDay() + 6) % 7) * 1440 + d.getHours() * 60 + d.getMinutes();
  }
  private tempAt(day: number, sec: number) {
    let t = carryIn(this.work, day);
    for (const sp of this.work[day]) if (sp.time <= sec) t = sp.temp;
    return t;
  }

  /** Frames left of an invisible first paint of the chart (WebKit pays a one-time cost on the first open). */
  private warming = 0;
  private heroFirst = true;
  private heroMode = "";
  private refreshHeader() {
    if (!this.base || !this.sr.firstChild) return;
    const wm = this.nowWeekMinute();
    const day = Math.floor(wm / 1440), sec = (wm % 1440) * 60;
    const sched = this.tempAt(day, sec);
    const ov = !!this.live.override;
    const target = ov ? this.live.overrideTemp ?? sched : sched;
    const room = this.live.room;
    const heating = room !== undefined && target !== undefined && room < target - 0.05;
    const card = this.$(".card");
    card.classList.toggle("heating", heating && !ov);
    card.style.setProperty("--orb", tempColor(target ?? 18));
    // ring: today's periods as pill arcs, same colours and gaps as the day bars
    const R = 38, C = 2 * Math.PI * R, SW = 9, GAP = 2.2;
    const segs = daySegs(this.work, day);
    const g = this.$(".arcs");
    while (g.childElementCount < segs.length) { const c = g.appendChild(svgEl("circle")); c.setAttribute("r", "38"); c.setAttribute("cx", "50"); c.setAttribute("cy", "50"); }
    [...g.children].forEach((c, i) => {
      const el = c as SVGCircleElement, sg = segs[i];
      if (!sg) { el.style.strokeDasharray = `0.001 ${C}`; el.style.opacity = "0"; return; }
      const a0 = (sg.from / DAY_SECONDS) * C, len = ((sg.to - sg.from) / DAY_SECONDS) * C;
      const inset = segs.length > 1 ? (SW + GAP) / 2 : 0;
      el.style.strokeDasharray = `${Math.max(0.001, len - 2 * inset).toFixed(2)} ${C.toFixed(2)}`;
      el.style.strokeDashoffset = (-(a0 + inset)).toFixed(2);
      el.style.stroke = tempColor(sg.temp);
      el.style.opacity = "1";
      el.setAttribute("stroke-linecap", segs.length > 1 ? "round" : "butt");
    });
    const ang = (sec / DAY_SECONDS) * 2 * Math.PI;
    this.$(".ringnow").setAttribute("transform", `translate(${(50 + R * Math.sin(ang)).toFixed(2)} ${(50 - R * Math.cos(ang)).toFixed(2)})`);
    this.$(".roomt b").textContent = room !== undefined ? `${room.toFixed(1)}°` : "–";
    // what happens next: the first later setpoint whose temperature differs
    let next = "", until = "";
    for (let i = 0; i < 8 && !next; i++) {
      const d = (day + i) % 7;
      for (const sp of this.work[d]) {
        if (i === 0 && sp.time <= sec) continue;
        if (i === 7 && sp.time > sec) break;
        if (sp.temp !== sched) { until = `${i === 0 ? "" : i === 1 ? "tmrw " : DAY_SHORT[d] + " "}${formatTime(sp.time)}`; next = `${fmtT(sp.temp)}°`; break; }
      }
    }
    const mode = ov ? "Manual override" : heating ? "Heating" : "Holding";
    if (ov) { until = this.live.overrideUntil ?? ""; next = ""; }
    const modeEl = this.$(".mode");
    modeEl.className = `mode ${ov ? "ovr" : heating ? "heat" : "hold"}`;
    if (mode !== this.heroMode) {
      const ico = this.$(".mode .ico");
      ico.innerHTML = ov ? ICON.hand : heating ? ICON.flame : ICON.moon;
      this.$(".mode .mt").textContent = mode;
      if (!this.heroFirst && !reducedMotion) ico.animate([{ transform: "scale(.4) rotate(-25deg)", opacity: 0 }, { transform: "scale(1.15)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
      this.heroMode = mode;
    }
    const tgt = target !== undefined ? fmtTd(target) : "–";
    this.$(".tgt b").textContent = tgt;
    this.$(".until").textContent = `${until ? `until ${until}` : ""}${next ? ` · then ${next}` : ""}`;
    this.$(".hero").setAttribute("aria-label", `Room ${room !== undefined ? room.toFixed(1) : "unknown"} degrees. ${mode}${target !== undefined ? ` to ${tgt}` : ""}${until ? `, until ${until}` : ""}.`);
    if (this.heroFirst && !reducedMotion) {
      // arcs sweep in clockwise, with the same overshoot as the points popping onto a chart
      g.animate([{ opacity: 0, transform: "rotate(-60deg) scale(.86)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.9,.25,1.18)" });
    }
    this.heroFirst = false;
    this.rows.forEach((r, d) => r.classList.toggle("today", d === day));
    animator.kick();
  }

  private renderStrips() {
    const L = this.L;
    const changed = changedDays(this.base, this.work);
    const wm = this.nowWeekMinute();
    for (let d = 0; d < 7; d++) {
      const R = this.stripRect(0);
      const w = R.x1 - R.x0, h = R.y1 - R.y0;
      const svg = this.rows[d].querySelector("svg")!;
      svg.setAttribute("width", String(w));
      svg.setAttribute("height", String(h));
      svg.style.left = `${R.x0}px`;
      svg.style.top = `${(L.rowH - h) / 2}px`;
      let s = `<defs><clipPath id="rc${d}"><rect width="${w}" height="${h}" rx="8"/></clipPath></defs><g clip-path="url(#rc${d})">${stripSVG(daySegs(this.work, d), w, h, true)}</g>`;
      if (Math.floor(wm / 1440) === d) {
        const x = (((wm % 1440) * 60) / DAY_SECONDS) * w;
        s += `<g class="nowmark"><line x1="${x}" x2="${x}" y1="-2" y2="${h + 2}" class="nh"/><line x1="${x}" x2="${x}" y1="-2" y2="${h + 2}" class="nl"/><circle cx="${x}" cy="-3" r="3.5" class="nd"/></g>`;
      }
      svg.innerHTML = s;
      this.rows[d].classList.toggle("changed", changed[d]);
      const n = this.work[d].length;
      this.rows[d].setAttribute("aria-label", `${DAY_NAMES[d]}, ${n} setpoint${n === 1 ? "" : "s"}${changed[d] ? ", changed" : ""}. Open to edit.`);
    }
  }

  private refreshBar() {
    const p = preview(this.base, this.work);
    const n = p.changes.length;
    this.$(".count").innerHTML = n ? `<b>${n}</b> change${n === 1 ? "" : "s"}<small>not sent yet</small>` : `All saved<small>tap a day to edit</small>`;
    if (n !== this.lastCount && !reducedMotion) this.$(".count").animate?.([{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.3,1.6,.5,1)" });
    this.$(".bar").classList.toggle("dirty", n > 0);
    this.lastCount = n;
    (this.$(".undo") as HTMLButtonElement).disabled = !this.undoStack.length;
    (this.$(".prevw") as HTMLButtonElement).disabled = !n;
    if (this.sheetS.target > 0) this.fillSheet();
  }

  private refreshInspector() {
    const sp = this.selectedSP();
    this.selS.to(sp ? 1 : 0);
    this.$(".empty").toggleAttribute("inert", !!sp);
    this.$(".selp").toggleAttribute("inert", !sp);
    if (sp) {
      const g = this.g.kind !== "none" && "uid" in this.g && this.g.uid === sp.uid ? this.g : null;
      const time = g && g.kind === "time" ? g.q : sp.time;
      const temp = g && g.kind === "temp" ? g.q : sp.temp;
      this.$(".tval").innerHTML = `${formatTime(time)}<small>from</small>`;
      this.$(".cval").innerHTML = `${fmtTd(temp)}<small>heat to</small>`;
      const [lo, hi] = this.bounds(this.active, sp.uid);
      (this.$(".tminus") as HTMLButtonElement).disabled = time <= lo;
      (this.$(".tplus") as HTMLButtonElement).disabled = time >= hi;
      (this.$(".cminus") as HTMLButtonElement).disabled = temp <= TEMP_MIN;
      (this.$(".cplus") as HTMLButtonElement).disabled = temp >= TEMP_MAX;
    }
    if (this.g.kind !== "time") this.updateZoom();
  }

  // ---------- model helpers ----------
  private selectedSP(): SP | undefined {
    if (this.selected === null || this.mode !== "day") return undefined;
    return this.work[this.active].find((s) => s.uid === this.selected);
  }
  private bounds(day: number, uid: number): [number, number] {
    const sps = this.work[day];
    const i = sps.findIndex((s) => s.uid === uid);
    const lo = i > 0 ? sps[i - 1].time + TIME_STEP : 0;
    const hi = i >= 0 && i < sps.length - 1 ? sps[i + 1].time - TIME_STEP : DAY_SECONDS - TIME_STEP;
    return [lo, hi];
  }
  private commit(mut: (w: Week) => void, say?: string) {
    this.undoStack.push(cloneWeek(this.work));
    const w = cloneWeek(this.work);
    mut(w);
    for (const d of w) d.sort((a, b) => a.time - b.time);
    this.work = w;
    this.syncVis(false);
    this.fitDomain(false);
    this.refresh();
    if (say) this.announce(say);
  }
  private undo() {
    const w = this.undoStack.pop();
    if (!w) return;
    this.work = w;
    if (this.selected !== null && !this.work[this.active].some((s) => s.uid === this.selected)) this.selected = null;
    this.syncVis(false);
    this.fitDomain(false);
    this.refresh();
    hap.thunk();
    this.announce("Undone");
  }
  private discardAll() {
    if (!this.undoStack.length) return;
    this.undoStack.push(cloneWeek(this.work));
    // Restore stored values onto the same uids so everything animates back in place.
    const fresh = weekFrom(this.base);
    const byKey = new Map<string, number>();
    this.work.forEach((d, i) => d.forEach((s) => s.key !== null && byKey.set(`${i}:${s.key}`, s.uid)));
    fresh.forEach((d, i) => d.forEach((s) => { const u = byKey.get(`${i}:${s.key}`); if (u) s.uid = u; }));
    this.work = fresh;
    this.selected = null;
    this.syncVis(false);
    this.fitDomain(false);
    this.openSheet(false);
    this.refresh();
    this.announce("All changes discarded");
  }

  /** Bring per-point springs in line with the working copy; removed points shrink away. */
  private syncVis(instant: boolean) {
    const seen = new Set<number>();
    this.work.forEach((day, d) => {
      for (const sp of day) {
        seen.add(sp.uid);
        let v = this.vis.get(sp.uid);
        if (!v) {
          v = {
            uid: sp.uid, day: d,
            temp: new Spring(sp.temp, { k: 520, zeta: 0.82, eps: 0.002 }),
            time: new Spring(sp.time, { k: 520, zeta: 0.9, eps: 1 }),
            scale: new Spring(instant ? 1 : 0, { k: 420, zeta: 0.7 }),
            pop: new Spring(0, { k: 700, zeta: 0.5 }),
            offX: new Spring(0, { k: 420, zeta: 0.78, eps: 0.05 }),
            offY: new Spring(0, { k: 420, zeta: 0.78, eps: 0.05 }),
            ghost: false,
          };
          animator.track(v.temp, v.time, v.scale, v.pop, v.offX, v.offY);
          this.vis.set(sp.uid, v);
        }
        v.day = d;
        v.ghost = false;
        if (instant) {
          v.temp.set(sp.temp);
          v.time.set(sp.time);
        } else {
          v.temp.to(sp.temp);
          v.time.to(sp.time);
        }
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

  private fitDomain(instant: boolean) {
    let lo = Infinity, hi = -Infinity;
    for (const d of this.work) for (const s of d) { lo = Math.min(lo, s.temp); hi = Math.max(hi, s.temp); }
    if (!Number.isFinite(lo)) { lo = 17; hi = 21; }
    lo = Math.floor(lo) - 1;
    hi = Math.ceil(hi) + 1;
    if (hi - lo < 6) { const m = (hi + lo) / 2; lo = Math.floor(m - 3); hi = lo + 6; }
    if (instant) { this.domLo.set(lo); this.domHi.set(hi); } else { this.domLo.to(lo); this.domHi.to(hi); }
  }

  /** Periods of a day, from animated values (or stored values when `animated` is false). */
  private segments(day: number, animated: boolean) {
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

  // ---------- geometry ----------
  /** Current chart rect: morphs from the day's strip in the week list to the plot. */
  private chartRect(): Rect {
    const p = this.morph.x;
    if (reducedMotion) {
      const r = { ...this.L.P };
      return r;
    }
    const r = lerpRect(this.stripRect(this.active), this.L.P, p);
    r.y0 += this.morphOff.x;
    r.y1 += this.morphOff.x;
    return r;
  }
  private ep() {
    return reducedMotion ? 1 : clamp((this.morph.x - 0.15) / 0.85, 0, 1);
  }
  private xOf(sec: number, C: Rect, ox: number) {
    const x = C.x0 + ox + (sec / DAY_SECONDS) * (C.x1 - C.x0);
    return x * this.kx.x + this.bx.x;
  }
  private yOf(t: number, C: Rect) {
    const e = this.ep();
    const top = C.y0 + 14 * e, bot = C.y1 - 8 * e;
    const y = top + ((this.domHi.x - t) / (this.domHi.x - this.domLo.x)) * (bot - top);
    return y * this.ky.x + this.by.x;
  }
  private pxPerHalfDegree() {
    const P = this.L.P;
    return ((P.y1 - P.y0 - 22) / (this.domHi.target - this.domLo.target)) * 0.5;
  }
  private pxPerSlot() {
    const P = this.L.P;
    return ((P.x1 - P.x0) / DAY_SECONDS) * TIME_STEP;
  }

  // ---------- the frame ----------
  private frame(_dt: number, now: number) {
    if (!this.L || !this.base) return false;
    const L = this.L;
    const p = this.morph.x;
    const ep = this.ep();
    const inDay = this.mode === "day";
    const reduced = reducedMotion;
    const warm = this.warming > 0 && p < 0.0005 && !inDay;
    if (this.warming > 0) this.warming--;

    // week rows: the others make room and fade; the active row's strip becomes the chart.
    for (let d = 0; d < 7; d++) {
      const r = this.rows[d];
      const isA = d === this.active;
      const push = reduced ? 0 : this.rowDir[d].x * 30 * p;
      const op = isA ? 1 - Math.min(1, p * 3) : 1 - Math.min(1, p * 1.6);
      r.style.transform = `translate3d(0,${push.toFixed(2)}px,0)`;
      r.style.opacity = op.toFixed(3);
      const svg = r.querySelector("svg") as SVGElement;
      const hideStrip = isA && (p > 0.0005 || inDay) && !reduced;
      svg.style.visibility = hideStrip ? "hidden" : "visible";
      r.style.visibility = op < 0.002 ? "hidden" : "visible";
      r.style.pointerEvents = inDay ? "none" : "auto";
    }
    const legend = this.$(".legend");
    legend.style.opacity = (1 - Math.min(1, p * 2)).toFixed(3);

    // chart
    const svg = this.$<SVGSVGElement>("svg.plot");
    const showChart = p > 0.0005 || inDay || warm;
    svg.style.visibility = showChart ? "visible" : "hidden";
    const C = this.chartRect();
    const plotAlpha = warm ? 0.004 : reduced ? p : 1;
    svg.style.opacity = plotAlpha.toFixed(3);
    if (showChart) {
      const rx = lerp(7, 12, ep);
      const clip = this.$(".cliprect");
      clip.setAttribute("x", C.x0.toFixed(2));
      clip.setAttribute("y", C.y0.toFixed(2));
      clip.setAttribute("width", (C.x1 - C.x0).toFixed(2));
      clip.setAttribute("height", (C.y1 - C.y0).toFixed(2));
      clip.setAttribute("rx", rx.toFixed(2));
      const bg = this.$(".plotbg");
      bg.setAttribute("x", C.x0.toFixed(2));
      bg.setAttribute("y", C.y0.toFixed(2));
      bg.setAttribute("width", (C.x1 - C.x0).toFixed(2));
      bg.setAttribute("height", (C.y1 - C.y0).toFixed(2));
      bg.setAttribute("rx", rx.toFixed(2));
      bg.style.opacity = ep.toFixed(3);
      // time-of-day sky behind the chart; it follows zoom and the day swipe (the gradient repeats every day)
      const sky = this.$(".sky");
      for (const a of ["x", "y", "width", "height", "rx"]) sky.setAttribute(a, bg.getAttribute(a)!);
      sky.style.opacity = ep.toFixed(3);
      const skyOx = -this.dayPos.x * (C.x1 - C.x0);
      const skyG = this.$(".skyg");
      skyG.setAttribute("x1", this.xOf(0, C, skyOx).toFixed(2));
      skyG.setAttribute("x2", this.xOf(DAY_SECONDS, C, skyOx).toFixed(2));
      // grid: whole degrees
      let gd = "";
      for (let t = Math.ceil(this.domLo.x); t <= this.domHi.x; t++) {
        const y = this.yOf(t, C);
        gd += `M${C.x0.toFixed(1)} ${y.toFixed(1)}H${C.x1.toFixed(1)}`;
      }
      const grid = this.$(".grid");
      grid.setAttribute("d", gd);
      grid.style.opacity = (ep * 0.9).toFixed(3);
    }
    // days visible (cyclic): the active one, its neighbour while swiping, and a crossfading ghost.
    const pos = this.dayPos.x;
    const w = C.x1 - C.x0;
    const want: { day: number; ox: number; alpha: number }[] = [];
    if (showChart) {
      const base = Math.floor(pos);
      for (const k of [base, base + 1]) {
        const off = (k - pos) * w;
        if (Math.abs(off) < w - 0.5) want.push({ day: mod(k, 7), ox: off, alpha: 1 - this.ghostA.x });
      }
      if (this.ghostA.x > 0.002 && this.ghostDay >= 0) want.push({ day: this.ghostDay, ox: 0, alpha: this.ghostA.x });
    }
    const visibleDays = new Map<number, number>(); // day -> ox
    this.slots.forEach((slot, i) => {
      const wnt = want[i];
      if (!wnt) {
        slot.g.style.display = "none";
        return;
      }
      slot.g.style.display = "";
      slot.g.style.opacity = wnt.alpha.toFixed(3);
      if (!visibleDays.has(wnt.day) || wnt.alpha > 0.5) visibleDays.set(wnt.day, wnt.ox);
      this.drawDay(slot, wnt.day, C, wnt.ox, ep);
    });

    // handles
    const dragUid = this.g.kind === "temp" || this.g.kind === "time" || this.g.kind === "armed" || this.g.kind === "pending" ? this.g.uid : null;
    let probeHandle: { x: number; y: number } | null = null;
    let tipPos: { x: number; y: number } | null = null;
    // points pop in one after another, left to right, as the strip opens into the chart
    const order = new Map<number, number>();
    const act = this.work[this.active];
    act.forEach((sp, i) => order.set(sp.uid, act.length > 1 ? i / (act.length - 1) : 0));
    for (const v of this.vis.values()) {
      if (v.ghost && v.scale.x < 0.01 && v.scale.target === 0) {
        v.el?.remove();
        this.vis.delete(v.uid);
        continue;
      }
      const ox = visibleDays.get(v.day);
      const shown = ox !== undefined && ep > 0.01;
      if (!v.el) this.makeHandle(v);
      const el = v.el!;
      if (shown !== v.lastShown) {
        el.style.visibility = shown ? "visible" : "hidden";
        v.lastShown = shown;
      }
      if (!shown) continue;
      let x = this.xOf(v.time.x, C, ox!);
      let y = this.yOf(v.temp.x, C);
      if (dragUid === v.uid && this.g.kind !== "none") {
        const gg = this.g;
        const dx = gg.x - gg.x0, dy = gg.y - gg.y0;
        if (gg.kind === "temp") {
          x = gg.hx0 + v.offX.x;
          y = gg.hy0 + this.limitY(dy, gg);
        } else if (gg.kind === "time") {
          x = gg.hx0 + this.limitX(dx, gg);
          y = gg.hy0 + v.offY.x;
        } else {
          // before the axis is known: follow softly (no jump when it locks, no jitter at rest)
          const d = Math.hypot(dx, dy);
          const f = Math.min(1, d / SLOP);
          x = gg.hx0 + dx * f;
          y = gg.hy0 + (gg.fromSelected || gg.type !== "touch" || gg.kind === "armed" ? dy * f : 0);
        }
        probeHandle = { x, y };
      } else {
        x += v.offX.x;
        y += v.offY.x;
      }
      const sel = v.uid === this.selected;
      const st = reduced || v.day !== this.active ? 1 : clamp((ep - 0.3 * (order.get(v.uid) ?? 0)) / 0.7, 0, 1);
      const s = v.scale.x * (sel ? 1.22 + (this.g.kind === "temp" || this.g.kind === "time" ? 0.12 : 0) : 1) * (1 + v.pop.x * 0.12) * (reduced ? 1 : backOut(st));
      el.style.transform = `translate3d(${(x - 22).toFixed(2)}px,${(y - 22).toFixed(2)}px,0)`;
      // points zoomed out of the plot fade away instead of hanging over its edge
      const outside = Math.max(0, C.x0 - x, x - C.x1);
      const edgeA = dragUid === v.uid ? 1 : clamp(1 - outside / 14, 0, 1);
      el.style.opacity = (ep * edgeA * Math.min(1, v.scale.x * 1.5) * Math.min(1, st * 2.5)).toFixed(3);
      v.dotEl!.style.transform = `scale(${s.toFixed(4)})`;
      const shownTemp = dragUid === v.uid && this.g.kind === "temp" ? this.g.q : Math.round(v.temp.target * 2) / 2;
      const label = fmtT(shownTemp);
      if (label !== v.lastLabel) {
        v.dotEl!.textContent = label;
        v.lastLabel = label;
      }
      const col = tempColor(shownTemp);
      if (col !== v.lastColor) {
        v.dotEl!.style.backgroundColor = col;
        v.dotEl!.style.setProperty("--c", col);
        v.lastColor = col;
      }
      el.classList.toggle("sel", sel && inDay);
      if (sel) tipPos = { x, y };
    }

    // drag guide: a line from the dragged point to the axis it is changing
    const dragging = this.g.kind === "temp" || this.g.kind === "time";
    this.guideS.to(dragging ? 1 : 0);
    const guide = this.$(".guide");
    if (probeHandle && dragging) {
      const h = probeHandle as { x: number; y: number };
      guide.setAttribute("d", this.g.kind === "temp" ? `M${C.x0.toFixed(1)} ${h.y.toFixed(2)}H${C.x1.toFixed(1)}` : `M${h.x.toFixed(2)} ${C.y0.toFixed(1)}V${C.y1.toFixed(1)}`);
    }
    guide.style.opacity = (this.guideS.x * 0.9).toFixed(3);

    // time tip above the selected point
    const tip = this.$(".tip");
    const sp = this.selectedSP();
    this.tipS.to(sp && inDay ? 1 : 0);
    if (tipPos && sp) {
      const g = this.g.kind !== "none" && this.g.uid === sp.uid ? this.g : null;
      const time = g?.kind === "time" ? g.q : sp.time;
      const txt = g?.kind === "temp" ? `${fmtTd(g.q)}` : formatTime(time);
      if (tip.textContent !== txt) tip.textContent = txt;
      const tw = tip.offsetWidth || 48; // cached by the browser; text changes only on steps
      const tx = clamp(tipPos.x - tw / 2, 0, L.W - tw);
      const above = tipPos.y - 22 - 34 > L.navH - 6;
      const ty = above ? tipPos.y - 22 - 32 : tipPos.y + 26;
      tip.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${(0.85 + 0.15 * this.tipS.x).toFixed(3)})`;
    }
    tip.style.opacity = (this.tipS.x * ep).toFixed(3);

    // axis labels (follow horizontal zoom)
    this.axisSpans.forEach((s, i) => {
      const h = i * 3;
      const x = this.xOf(h * 3600, C, 0);
      const narrowSkip = L.compact && h % 6 !== 0 && this.kx.x < 1.5;
      const inside = x >= C.x0 - 12 && x <= C.x1 + 12;
      s.style.transform = `translate3d(${(x - 8).toFixed(2)}px,${(C.y1 + 5).toFixed(2)}px,0)`;
      s.style.opacity = (narrowSkip || !inside ? 0 : ep).toFixed(3);
    });

    // nav + titles
    const nav = this.$(".nav");
    const ui = reduced ? p : ep;
    nav.style.opacity = ui.toFixed(3);
    nav.style.transform = `translate3d(0,${((1 - ui) * -10).toFixed(2)}px,0)`;
    nav.style.visibility = ui < 0.002 && !inDay ? "hidden" : "visible";
    nav.style.pointerEvents = inDay ? "auto" : "none";
    const tw = this.$(".titles").clientWidth || 120;
    this.titleSpans.forEach((s, d) => {
      let k = d - pos;
      k = mod(k + 3.5, 7) - 3.5;
      const x = k * tw * 0.62;
      s.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px),-50%,0)`;
      s.style.opacity = clamp(1 - Math.abs(k) * 1.4, 0, 1).toFixed(3);
    });
    const hit = this.$(".hit");
    hit.style.pointerEvents = inDay ? "auto" : "none";

    // inspector
    const insp = this.$(".insp");
    insp.style.opacity = ui.toFixed(3);
    insp.style.transform = `translate3d(0,${((1 - ui) * 14).toFixed(2)}px,0)`;
    insp.style.visibility = ui < 0.002 && !inDay ? "hidden" : "visible";
    insp.style.pointerEvents = inDay ? "auto" : "none";
    const sv = this.selS.x;
    const empty = this.$(".empty"), selp = this.$(".selp");
    empty.style.opacity = clamp(1 - sv * 1.6, 0, 1).toFixed(3);
    empty.style.transform = `translate3d(0,${(sv * -8).toFixed(2)}px,0)`;
    empty.style.visibility = sv > 0.99 ? "hidden" : "visible";
    selp.style.opacity = clamp(sv * 1.4 - 0.4, 0, 1).toFixed(3);
    selp.style.transform = `translate3d(0,${((1 - sv) * 8).toFixed(2)}px,0)`;
    selp.style.visibility = sv < 0.01 ? "hidden" : "visible";

    // sheet
    const sh = this.sheetS.x;
    const sheet = this.$(".sheet"), scrim = this.$(".scrim");
    sheet.style.visibility = scrim.style.visibility = sh > 0.002 || this.sheetS.target > 0 ? "visible" : "hidden";
    scrim.style.opacity = clamp(sh, 0, 1).toFixed(3);
    sheet.style.opacity = clamp(sh * 1.5, 0, 1).toFixed(3);
    const sc = reduced ? 0.98 + 0.02 * sh : 0.6 + 0.4 * sh;
    sheet.style.transform = `translate3d(0,${((1 - sh) * (reduced ? 6 : 24)).toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
    sheet.style.pointerEvents = scrim.style.pointerEvents = this.sheetS.target > 0 ? "auto" : "none";

    const gk = this.g.kind;
    this.onFrame?.({ t: now, finger: gk !== "none" ? { x: this.g.x, y: this.g.y } : null, handle: probeHandle, kind: gk, uid: gk !== "none" ? this.g.uid : null, q: gk === "temp" || gk === "time" ? this.g.q : null });
    return gk !== "none";
  }

  private limitY(dy: number, g: Extract<Gesture, { id: number }>) {
    // finger offset, rubber-banded past the 9 / 32 °C limits
    const toHi = -((g.hi - g.v0) / 0.5) * g.g; // px (negative: up)
    const toLo = ((g.v0 - g.lo) / 0.5) * g.g;
    if (dy < toHi - g.g * THRESH) return toHi - g.g * THRESH + rubber(dy - (toHi - g.g * THRESH));
    if (dy > toLo + g.g * THRESH) return toLo + g.g * THRESH + rubber(dy - (toLo + g.g * THRESH));
    return dy;
  }
  private limitX(dx: number, g: Extract<Gesture, { id: number }>) {
    const toLo = -((g.v0 - g.lo) / TIME_STEP) * g.g;
    const toHi = ((g.hi - g.v0) / TIME_STEP) * g.g;
    if (dx < toLo - g.g * THRESH) return toLo - g.g * THRESH + rubber(dx - (toLo - g.g * THRESH));
    if (dx > toHi + g.g * THRESH) return toHi + g.g * THRESH + rubber(dx - (toHi + g.g * THRESH));
    return dx;
  }

  private drawDay(slot: (typeof this.slots)[number], day: number, C: Rect, ox: number, ep: number) {
    const segs = this.segments(day, true);
    while (slot.areas.length < segs.length) {
      // each block fades from its step line down to the floor (a vertical gradient per block, no mask)
      const id = `f${this.slots.indexOf(slot)}_${slot.areas.length}`;
      const lg = svgEl("linearGradient");
      lg.id = id;
      lg.setAttribute("x2", "0");
      lg.setAttribute("y2", "1");
      const a0 = svgEl("stop"), a1 = svgEl("stop");
      a0.setAttribute("offset", "0");
      a1.setAttribute("offset", "1");
      lg.append(a0, a1);
      this.$("svg.plot defs").appendChild(lg);
      const a = svgEl("path");
      a.setAttribute("fill", `url(#${id})`);
      slot.ag.appendChild(a);
      slot.areas.push(a);
      slot.fills.push([a0, a1]);
    }
    while (slot.stops.length < segs.length * 2) {
      const st = svgEl("stop");
      slot.grad.appendChild(st);
      slot.stops.push(st);
    }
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
      // the step line carries each period's colour (hard stops)
      const s0 = slot.stops[i * 2], s1 = slot.stops[i * 2 + 1];
      // shifted 2 px left so each riser takes the colour of the period it leads into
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
    slot.line.style.opacity = ep.toFixed(3);
    slot.halo.style.opacity = ep.toFixed(3);
    const wm = this.nowWeekMinute();
    if (Math.floor(wm / 1440) === day) {
      const sec = (wm % 1440) * 60;
      const x = this.xOf(sec, C, ox);
      slot.now.style.display = slot.nowDot.style.display = "";
      slot.now.setAttribute("x1", x.toFixed(2));
      slot.now.setAttribute("x2", x.toFixed(2));
      slot.now.setAttribute("y1", C.y0.toFixed(2));
      slot.now.setAttribute("y2", C.y1.toFixed(2));
      slot.now.style.opacity = ep.toFixed(3);
      const cur = segs.find((sg) => sg.from <= sec && sec < sg.to) ?? segs[segs.length - 1];
      slot.nowDot.setAttribute("cx", x.toFixed(2));
      slot.nowDot.setAttribute("cy", this.yOf(cur.temp, C).toFixed(2));
      slot.nowDot.style.opacity = ep.toFixed(3);
    } else slot.now.style.display = slot.nowDot.style.display = "none";
  }

  private makeHandle(v: Vis) {
    const el = document.createElement("button");
    el.className = "h";
    el.setAttribute("role", "slider");
    el.setAttribute("aria-valuemin", String(TEMP_MIN));
    el.setAttribute("aria-valuemax", String(TEMP_MAX));
    el.tabIndex = -1;
    const dot = document.createElement("span");
    dot.className = "dot";
    el.appendChild(dot);
    el.addEventListener("focus", () => {
      if (this.mode === "day" && v.day === this.active && this.selected !== v.uid) this.select(v.uid, false);
    });
    this.$(".handles").appendChild(el);
    v.el = el;
    v.dotEl = dot;
    this.updateAria(v);
  }
  private updateAria(v: Vis) {
    const sp = this.work[v.day]?.find((s) => s.uid === v.uid);
    if (!v.el || !sp) return;
    v.el.setAttribute("aria-valuenow", String(sp.temp));
    v.el.setAttribute("aria-valuetext", `From ${formatTime(sp.time)}, ${fmtTd(sp.temp)}`);
    v.el.setAttribute("aria-label", `${DAY_NAMES[v.day]} setpoint. Up and down change temperature, left and right change time, Delete removes.`);
    v.el.tabIndex = this.mode === "day" && v.day === this.active ? 0 : -1;
  }
  private updateAllAria() {
    for (const v of this.vis.values()) if (!v.ghost) this.updateAria(v);
  }

  // ---------- navigation ----------
  private openDay(d: number) {
    if (this.mode === "day" && this.active === d) return;
    const p = this.morph.x;
    if (p > 0.001 && d !== this.active && !reducedMotion) {
      // Retarget mid-flight: keep the chart where it is now, then glide.
      const old = lerpRect(this.stripRect(this.active), this.L.P, p);
      const nw = lerpRect(this.stripRect(d), this.L.P, p);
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
    hap.thunk();
    this.refreshInspector();
    animator.kick();
    this.updateAllAria();
    this.announce(`${DAY_NAMES[d]} opened`);
    // keep focus inside the day view for keyboard users
    queueMicrotask(() => (this.$(".back") as HTMLElement).focus({ preventScroll: true }));
  }
  private closeDay() {
    if (this.mode === "week") return;
    this.mode = "week";
    this.selected = null;
    const d = mod(Math.round(this.dayPos.target), 7);
    if (d !== this.active) {
      this.active = d;
      this.rowDir.forEach((s, i) => (this.morph.x > 0.98 ? s.set(Math.sign(i - d)) : s.to(Math.sign(i - d))));
    }
    this.dayPos.to(Math.round(this.dayPos.target));
    this.kx.to(1);
    this.bx.to(0);
    this.ky.to(1);
    this.by.to(0);
    this.morph.to(0);
    this.refreshInspector();
    animator.kick();
    this.updateAllAria();
    this.announce("Week");
    queueMicrotask(() => this.rows[this.active].focus({ preventScroll: true }));
  }
  private stepDay(dir: number) {
    if (this.mode !== "day") return;
    this.selected = null;
    const t = Math.round(this.dayPos.target) + dir;
    this.dayPos.to(t);
    this.setActive(mod(t, 7));
    hap.tick();
  }
  private setActive(d: number) {
    if (d === this.active) return;
    this.active = d;
    this.selected = null;
    this.rowDir.forEach((s, i) => s.set(Math.sign(i - d)));
    this.refreshInspector();
    animator.kick();
    this.updateAllAria();
  }

  // ---------- selection & edits ----------
  private select(uid: number | null, haptic = true) {
    if (this.selected === uid) return;
    this.selected = uid;
    if (uid !== null) {
      const v = this.vis.get(uid);
      v?.pop.set(0, 8);
      if (haptic) hap.tick();
      const sp = this.selectedSP();
      if (sp) this.announce(`Selected ${formatTime(sp.time)}, ${fmtTd(sp.temp)}`);
    }
    this.refreshInspector();
    this.updateZoom();
    animator.kick();
  }
  private selectSibling(dir: number) {
    const day = this.work[this.active];
    if (!day.length) return;
    const i = day.findIndex((s) => s.uid === this.selected);
    const j = i < 0 ? 0 : clamp(i + dir, 0, day.length - 1);
    this.select(day[j].uid);
    this.vis.get(day[j].uid)?.el?.focus({ preventScroll: true });
  }
  private nudge(what: "time" | "temp", dir: number) {
    const sp = this.selectedSP();
    if (!sp) return;
    if (what === "temp") {
      const t = clamp(sp.temp + dir * 0.5, TEMP_MIN, TEMP_MAX);
      if (t === sp.temp) return hap.bump();
      this.commit((w) => { w[this.active].find((s) => s.uid === sp.uid)!.temp = t; }, fmtTd(t));
    } else {
      const [lo, hi] = this.bounds(this.active, sp.uid);
      const t = clamp(sp.time + dir * TIME_STEP, lo, hi);
      if (t === sp.time) return hap.bump();
      this.commit((w) => { w[this.active].find((s) => s.uid === sp.uid)!.time = t; }, formatTime(t));
    }
    this.vis.get(sp.uid)?.pop.set(0, 8);
    hap.tick();
    this.updateAria(this.vis.get(sp.uid)!);
  }
  private deleteSelected() {
    const sp = this.selectedSP();
    if (!sp) return;
    const day = this.work[this.active];
    const i = day.findIndex((s) => s.uid === sp.uid);
    this.commit((w) => { w[this.active] = w[this.active].filter((s) => s.uid !== sp.uid); }, `Deleted ${formatTime(sp.time)}`);
    hap.thunk();
    const rest = this.work[this.active];
    this.selected = rest.length ? rest[Math.min(i, rest.length - 1)].uid : null;
    this.refreshInspector();
    if (this.selected !== null) this.vis.get(this.selected)?.el?.focus({ preventScroll: true });
  }
  /** Add a point: after the selected one, else in the middle of the longest period. */
  private addPoint(at?: number): number | null {
    const day = this.work[this.active];
    let t: number | null;
    if (at !== undefined) t = freeSlotNear(day, at);
    else {
      const sel = this.selectedSP();
      const segs = this.segments(this.active, false);
      let seg = segs[0];
      if (sel) seg = segs.find((s) => s.uid === sel.uid) ?? seg;
      else for (const s of segs) if (s.to - s.from > seg.to - seg.from) seg = s;
      t = freeSlotNear(day, (seg.from + seg.to) / 2);
    }
    if (t === null) { hap.bump(); return null; }
    const temp = this.tempAt(this.active, t) ?? 19;
    const sp: SP = { uid: newUid(), key: null, time: t, temp };
    this.commit((w) => { w[this.active].push({ ...sp }); }, `Added ${formatTime(t!)}, ${fmtTd(temp)}`);
    hap.thunk();
    this.selected = sp.uid;
    this.refreshInspector();
    this.updateAllAria();
    return sp.uid;
  }

  // ---------- gestures ----------
  private onDown(e: PointerEvent, fromHandles: boolean, fromTitles = false) {
    if (this.mode !== "day" || this.g.kind !== "none") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const rect = this.$(".stage").getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    let uid: number | null = null;
    let hx = 0, hy = 0;
    const settled = Math.abs(this.dayPos.x - this.dayPos.target) < 0.02;
    if (!fromTitles && settled) {
      const C = this.chartRect();
      let best = HIT_R;
      for (const v of this.vis.values()) {
        if (v.ghost || v.day !== this.active) continue;
        const vx = this.xOf(v.time.x, C, 0) + v.offX.x, vy = this.yOf(v.temp.x, C) + v.offY.x;
        // the selected point is a little "bigger" to the finger
        const d = Math.hypot(vx - x, (vy - y) * 0.9) - (v.uid === this.selected ? 8 : 0);
        if (d < best) { best = d; uid = v.uid; hx = vx; hy = vy; }
      }
    }
    if (fromHandles && uid === null) return;
    const el = e.currentTarget as HTMLElement;
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const fromSelected = uid !== null && uid === this.selected;
    // A spring in flight under the finger stops dead where it is: the finger owns it now.
    if (uid !== null) {
      const v = this.vis.get(uid)!;
      v.offX.set(0); v.offY.set(0);
      hx = this.xOf(v.time.x, this.chartRect(), 0);
      hy = this.yOf(v.temp.x, this.chartRect());
    }
    this.g = {
      kind: "pending", id: e.pointerId, type: e.pointerType, x0: x, y0: y, x, y, t0: e.timeStamp,
      uid, fromSelected, hx0: hx, hy0: hy, v0: 0, q: 0, lo: 0, hi: 0, g: 1, dayPos0: this.dayPos.x,
      samples: [{ t: e.timeStamp, x, y }], timer: 0, atLimit: false,
    };
    if (fromTitles) this.g.uid = null;
    this.g.timer = window.setTimeout(() => this.onHold(), HOLD_MS);
    animator.holds++;
    animator.kick();
  }

  private onHold() {
    const g = this.g;
    if (g.kind !== "pending") return;
    if (g.uid !== null) {
      g.kind = "armed";
      this.select(g.uid, false);
      this.vis.get(g.uid)!.pop.set(0, 10);
      hap.thunk();
    } else if (g.y > this.L.P.y0 - 20 && g.y < this.L.P.y1 + 10) {
      // hold on the chart: a new point is born under the finger, already armed
      const C = this.chartRect();
      const sec = ((g.x - C.x0) / (C.x1 - C.x0)) * DAY_SECONDS;
      const uid = this.addPoint(clamp(sec, 0, DAY_SECONDS - TIME_STEP));
      if (uid === null) return;
      this.ripple(g.x, g.y);
      const v = this.vis.get(uid)!;
      g.uid = uid;
      g.kind = "armed";
      g.fromSelected = true;
      g.x0 = g.x; g.y0 = g.y;
      g.hx0 = this.xOf(v.time.target, C, 0);
      g.hy0 = this.yOf(v.temp.target, C);
    }
    animator.kick();
  }

  private onMove(e: PointerEvent) {
    const g = this.g;
    if (g.kind === "none" || e.pointerId !== g.id) return;
    const rect = this.$(".stage").getBoundingClientRect();
    g.x = e.clientX - rect.left;
    g.y = e.clientY - rect.top;
    g.samples.push({ t: e.timeStamp, x: g.x, y: g.y });
    if (g.samples.length > 8) g.samples.shift();
    const dx = g.x - g.x0, dy = g.y - g.y0;
    if (g.kind === "pending" || g.kind === "armed") {
      if (Math.hypot(dx, dy) < SLOP) { animator.kick(); return; }
      clearTimeout(g.timer);
      const horiz = Math.abs(dx) > Math.abs(dy);
      if (g.uid !== null) {
        const canVertical = g.kind === "armed" || g.fromSelected || g.type !== "touch";
        if (horiz) this.beginDrag("time");
        else if (canVertical) this.beginDrag("temp");
        else g.kind = "ignored"; // a vertical swipe on a point that isn't picked up: the page scrolls
      } else if (horiz) {
        g.kind = "swipe";
        g.dayPos0 = this.dayPos.x;
        this.select(null);
        this.dayPos.set(this.dayPos.x);
      } else g.kind = "ignored";
    }
    if (g.kind === "temp") {
      const raw = g.v0 - (dy / g.g) * 0.5;
      const cand = clamp(Math.round(raw * 2) / 2, g.lo, g.hi);
      if (cand !== g.q && Math.abs(raw - g.q) > 0.5 * THRESH) {
        g.q = cand;
        this.vis.get(g.uid!)!.temp.to(g.q);
        this.vis.get(g.uid!)!.pop.set(0, 6);
        hap.tick();
        this.refreshInspector();
      }
      const lim = raw > g.hi + 0.25 || raw < g.lo - 0.25;
      if (lim && !g.atLimit) hap.bump();
      g.atLimit = lim;
    } else if (g.kind === "time") {
      const raw = g.v0 + (dx / g.g) * TIME_STEP;
      const cand = clamp(Math.round(raw / TIME_STEP) * TIME_STEP, g.lo, g.hi);
      if (cand !== g.q && Math.abs(raw - g.q) > TIME_STEP * THRESH) {
        g.q = cand;
        this.vis.get(g.uid!)!.time.to(g.q);
        hap.tick();
        this.refreshInspector();
      }
      const lim = raw > g.hi + TIME_STEP / 2 || raw < g.lo - TIME_STEP / 2;
      if (lim && !g.atLimit) hap.bump();
      g.atLimit = lim;
    } else if (g.kind === "swipe") {
      const w = this.L.P.x1 - this.L.P.x0;
      this.dayPos.set(g.dayPos0 - dx / w);
    }
    animator.kick();
  }

  private beginDrag(kind: "temp" | "time") {
    const g = this.g;
    if (g.kind === "none" || g.uid === null) return;
    const v = this.vis.get(g.uid)!;
    const sp = this.work[this.active].find((s) => s.uid === g.uid)!;
    this.select(g.uid, false);
    const C = this.chartRect();
    // The soft pre-lock follow put the handle at hx0 + d·f; with f = 1 past SLOP, it is already
    // exactly under the finger, so the lock itself moves nothing.
    if (kind === "temp") {
      g.kind = "temp";
      g.v0 = g.q = sp.temp;
      g.lo = TEMP_MIN; g.hi = TEMP_MAX;
      const base = this.pxPerHalfDegree();
      g.g = Math.max(base, MIN_PX_PER_HALF_DEGREE);
      const K = g.g / base;
      this.ky.to(K);
      this.by.to(this.yOfNoZoom(sp.temp, C) * (1 - K));
      // the off-axis offset relaxes back to the line
      v.offX.set(g.x - g.x0).to(0);
    } else {
      g.kind = "time";
      g.v0 = g.q = sp.time;
      [g.lo, g.hi] = this.bounds(this.active, g.uid);
      const base = this.pxPerSlot();
      g.g = base * Math.max(this.zoomFor(sp), MIN_PX_PER_SLOT / base);
      this.updateZoom();
      v.offY.set(g.type === "touch" && !g.fromSelected ? 0 : g.y - g.y0).to(0);
    }
    hap.thunk();
  }

  private velocity(): [number, number] {
    const g = this.g;
    if (g.kind === "none" || g.samples.length < 2) return [0, 0];
    const a = g.samples[0], b = g.samples[g.samples.length - 1];
    const dt = (b.t - a.t) / 1000;
    if (dt <= 0) return [0, 0];
    return [(b.x - a.x) / dt, (b.y - a.y) / dt];
  }

  private onUp(e: PointerEvent, cancelled: boolean) {
    const g = this.g;
    if (g.kind === "none" || e.pointerId !== g.id) return;
    clearTimeout(g.timer);
    animator.holds = Math.max(0, animator.holds - 1);
    const [vx, vy] = this.velocity();
    const C = this.chartRect();
    if (g.kind === "pending" && !cancelled) {
      // a tap
      if (g.uid !== null) this.select(g.uid);
      else if (this.selected !== null) this.select(null);
    } else if ((g.kind === "pending" || g.kind === "armed") && g.uid !== null) {
      const v = this.vis.get(g.uid)!;
      const dx = g.x - g.x0, dy = g.y - g.y0, f = Math.min(1, Math.hypot(dx, dy) / SLOP);
      v.offX.set(dx * f).to(0);
      v.offY.set(g.kind === "armed" || g.fromSelected || g.type !== "touch" ? dy * f : 0).to(0);
    } else if (g.kind === "temp" || g.kind === "time") {
      const v = this.vis.get(g.uid!)!;
      const uid = g.uid!;
      const dx = g.x - g.x0, dy = g.y - g.y0;
      // where the handle is drawn right now, relative to where it will rest
      if (g.kind === "temp") {
        const shownY = g.hy0 + this.limitY(dy, g);
        const restY = this.yOf(cancelled ? g.v0 : g.q, C);
        v.offY.set(shownY - restY, vy).to(0);
      } else {
        const shownX = g.hx0 + this.limitX(dx, g);
        const restX = this.xOf(cancelled ? g.v0 : g.q, C, 0);
        v.offX.set(shownX - restX, vx).to(0);
      }
      const kind = g.kind, q = cancelled ? g.v0 : g.q;
      this.g = { kind: "none" };
      this.ky.to(1);
      this.by.to(0);
      const sp = this.work[this.active].find((s) => s.uid === uid)!;
      if (!cancelled && (kind === "temp" ? q !== sp.temp : q !== sp.time)) {
        this.commit((w) => {
          const s = w[this.active].find((x) => x.uid === uid)!;
          if (kind === "temp") s.temp = q; else s.time = q;
        }, kind === "temp" ? fmtTd(q) : `From ${formatTime(q)}`);
        this.updateAria(v);
      } else {
        this.syncVis(false);
        this.refreshInspector();
      }
      this.updateZoom();
      hap.thunk();
      animator.kick();
      return;
    } else if (g.kind === "swipe") {
      const w = this.L.P.x1 - this.L.P.x0;
      const proj = this.dayPos.x - (vx / w) * 0.18;
      let t = Math.round(proj);
      t = clamp(t, Math.round(g.dayPos0) - 1, Math.round(g.dayPos0) + 1);
      this.dayPos.to(t, -vx / w);
      if (cancelled) this.dayPos.to(Math.round(g.dayPos0));
      this.setActive(mod(Math.round(this.dayPos.target), 7));
      if (mod(Math.round(this.dayPos.target), 7) !== mod(Math.round(g.dayPos0), 7)) hap.tick();
    }
    this.g = { kind: "none" };
    animator.kick();
  }
  private yOfNoZoom(t: number, C: Rect) {
    const e = this.ep();
    const top = C.y0 + 14 * e, bot = C.y1 - 8 * e;
    return top + ((this.domHi.x - t) / (this.domHi.x - this.domLo.x)) * (bot - top);
  }
  private xOfNoZoom(sec: number, C: Rect) {
    return C.x0 + (sec / DAY_SECONDS) * (C.x1 - C.x0);
  }

  /** Horizontal zoom that puts the selected point's neighbours at least 52 px away. */
  private zoomFor(sp: SP) {
    const day = this.work[this.active];
    const i = day.findIndex((s) => s.uid === sp.uid);
    const P = this.L.P;
    const pps = (P.x1 - P.x0) / DAY_SECONDS;
    let gap = Infinity;
    if (i > 0) gap = Math.min(gap, (sp.time - day[i - 1].time) * pps);
    if (i >= 0 && i < day.length - 1) gap = Math.min(gap, (day[i + 1].time - sp.time) * pps);
    return clamp(52 / gap, 1, 3.2);
  }
  private updateZoom() {
    const sp = this.selectedSP();
    let K = 1, b = 0;
    if (sp && this.mode === "day") {
      K = this.zoomFor(sp);
      const g = this.g;
      if (g.kind === "time" && g.uid === sp.uid) K = Math.max(K, MIN_PX_PER_SLOT / this.pxPerSlot());
      // Keep the point where it is on screen (inside the plot) and spread its neighbours around it.
      const P = this.L.P;
      const u = this.xOfNoZoom(sp.time, P);
      const X = clamp(u * this.kx.target + this.bx.target, P.x0 + 24, P.x1 - 24);
      b = clamp(X - u * K, P.x1 * (1 - K), P.x0 * (1 - K));
    }
    this.kx.to(K);
    this.bx.to(b);
  }

  // ---------- keyboard ----------
  private onKey(e: KeyboardEvent) {
    const target = e.composedPath()[0] as HTMLElement;
    if (e.key === "Escape") {
      if (this.sheetS.target > 0) this.openSheet(false);
      else if (this.selected !== null) this.select(null);
      else this.closeDay();
      e.preventDefault();
      return;
    }
    if (!target.classList?.contains("h")) return;
    const big = e.shiftKey;
    const map: Record<string, () => void> = {
      ArrowUp: () => this.nudge("temp", 1),
      ArrowDown: () => this.nudge("temp", -1),
      ArrowRight: () => { for (let i = 0; i < (big ? 4 : 1); i++) this.nudge("time", 1); },
      ArrowLeft: () => { for (let i = 0; i < (big ? 4 : 1); i++) this.nudge("time", -1); },
      Delete: () => this.deleteSelected(),
      Backspace: () => this.deleteSelected(),
      Insert: () => this.addPoint(),
      PageUp: () => this.selectSibling(-1),
      PageDown: () => this.selectSibling(1),
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  }

  // ---------- sheet ----------
  private openSheet(open: boolean) {
    if (open) this.fillSheet();
    this.sheetS.to(open ? 1 : 0);
    if (open) queueMicrotask(() => (this.$(".done") as HTMLElement).focus({ preventScroll: true }));
    else if (this.sr.activeElement && this.$(".sheet").contains(this.sr.activeElement)) (this.$(".prevw") as HTMLElement).focus({ preventScroll: true });
    this.$(".sheet").toggleAttribute("inert", !open);
    animator.kick();
  }
  private fillSheet() {
    const p = preview(this.base, this.work);
    const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
    const baseW = weekFrom(this.base);
    const changed = changedDays(this.base, this.work);
    let days = "";
    for (let d = 0; d < 7; d++) {
      if (!changed[d]) continue;
      const strip = (w: Week, cls: string) => `<svg class="${cls}" viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">${stripSVG(daySegs(w, d), 240, 12, false, 1.2)}</svg>`;
      days += `<div class="ba"><span class="bd">${DAY_SHORT[d]}</span><div class="bs">${strip(baseW, "was")}${strip(this.work, "will")}</div></div>`;
    }
    this.$(".sheet .body").innerHTML =
      (p.error ? `<p>${esc(p.error)}</p>` : "") +
      (days ? `<div class="bal">Before, then after</div>${days}` : "") +
      `<ul>${p.changes.map((c) => `<li>${esc(c.text)}</li>`).join("") || "<li>No changes</li>"}</ul>` +
      `<details><summary>Request (${p.ops.length} op${p.ops.length === 1 ? "" : "s"})</summary><pre>${esc(JSON.stringify({ ops: p.ops }, null, 1))}</pre></details>`;
  }

  /** A soft ring that spreads from the finger where a point is born. */
  private ripple(x: number, y: number) {
    if (reducedMotion) return;
    const r = document.createElement("span");
    r.className = "ripple";
    r.style.left = `${x - 40}px`;
    r.style.top = `${y - 40}px`;
    this.$(".stage").appendChild(r);
    const a = r.animate?.([{ transform: "scale(.2)", opacity: 0.55 }, { transform: "scale(1)", opacity: 0 }], { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" });
    if (a) a.onfinish = () => r.remove(); else r.remove();
  }

  private announce(s: string) {
    const el = this.$(".sr");
    el.textContent = "";
    setTimeout(() => (el.textContent = s), 30);
  }
}

