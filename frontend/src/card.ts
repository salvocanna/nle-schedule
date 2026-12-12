// <nle-schedule-card>: the week at a glance (a 24-hour ring for today, then one bar per day);
// tap a day and its bar grows into a chart you edit in place. Edits become model.ts EditOps and
// end in the integration's preview service: nothing here ever writes to the thermostat.
// The list editor (editor.ts) is still there behind "Edit", as a lazily loaded chunk.
// One rAF loop renders everything from springs + state; the DOM is built once and only
// transforms, opacity and SVG path data change per frame.
import { DAY_NAMES, DAY_SHORT, DAY_SECONDS, TIME_STEP, TEMP_MIN, TEMP_MAX, formatTime, zonedNow, type Schedule } from "./model.ts";
import type { CardConfig, Hass, HassEntity } from "./shared.ts";
import { Spring, Animator, setReducedMotion, reducedMotion } from "./spring.ts";
import { type Week, type SP, weekFrom, cloneWeek, carryIn, preview, changedDays, freeSlotNear, newUid } from "./work.ts";

declare global {
  interface Window { customCards?: unknown[] }
}
import { css } from "./styles.ts";
import { SLOP, MIN_PX_PER_SLOT, THRESH, lerp, clamp, lerpRect, mod, fmtT, fmtTd, rubber, tempColor, ICON, backOut, svgEl, daySegs, stripSVG, type Live, type Rect, type Vis, type Gesture } from "./ui.ts";


let editLoaded = false;
let motionMQ: MediaQueryList | undefined;
let editP: Promise<void> | undefined;
let hapM: typeof import("./haptics.ts") | undefined;
let ringP: Promise<void> | undefined;
let ringLoaded = false;

export class NleScheduleCard extends HTMLElement {
  // ---------- editing (edit.ts, loaded on first use or when idle) ----------
  get edit() { return editLoaded; }
  loadEdit() {
    editP ??= import("./edit.ts").then((m) => { m.install(NleScheduleCard.prototype); hapM = m.hap; editLoaded = true; });
    return editP.then(() => hapM!.mountHaptics(this.sr));
  }
  declare onDown: (e: PointerEvent, fromHandles: boolean, fromTitles?: boolean) => void;
  declare onMove: (e: PointerEvent) => void;
  declare onUp: (e: PointerEvent, cancelled: boolean) => void;
  declare onHold: () => void;
  declare beginDrag: (kind: "temp" | "time") => void;
  declare velocity: () => [number, number];
  declare nudge: (what: "time" | "temp", dir: number) => void;
  declare deleteSelected: () => void;
  declare addPoint: (at?: number) => number | null;
  declare selectSibling: (dir: number) => void;
  declare commit: (mut: (w: Week) => void, say?: string) => void;
  declare undo: () => void;
  declare discardAll: () => void;
  declare ripple: (x: number, y: number) => void;
  declare fillSheet: () => void;
  declare requestPreview: () => Promise<void>;
  declare startOver: () => void;
  declare openSheet: (open: boolean) => void;
  declare onKey: (e: KeyboardEvent) => void;
  declare select: (uid: number | null, haptic?: boolean) => void;

  // ---------- the ring as a control (ring.ts, loaded when idle or on first touch) ----------
  rg?: import("./ring.ts").RingState;
  /** Seconds since midnight now (home time zone), refreshed with the header. */
  nowSec = 0;
  loadRing() {
    return (ringP ??= import("./ring.ts").then((m) => { m.install(NleScheduleCard.prototype); ringLoaded = true; }));
  }
  /** Run a ring handler now if it is loaded, else as soon as it is. */
  ring(fn: (c: this) => void) {
    if (ringLoaded) fn(this);
    else void this.loadRing().then(() => fn(this));
  }
  declare ringInit: () => import("./ring.ts").RingState;
  declare ringEvent: (e: Event) => void;
  declare ringDown: (e: PointerEvent) => void;
  declare ringMove: (e: PointerEvent) => void;
  declare ringUp: (e: PointerEvent, cancelled: boolean) => void;
  declare ringArm: (x: number, y: number) => void;
  declare ringFollow: (x: number, y: number, t: number) => void;
  declare ringEnd: (fling: boolean) => void;
  declare ringClick: () => void;
  declare ringTap: () => void;
  declare ringHint: () => void;
  declare ringKey: (e: KeyboardEvent) => void;
  declare ringBlur: () => void;
  declare ringShow: (say?: boolean) => void;
  declare ringFrame: () => void;
  declare ringQuant: () => void;
  declare ringAria: () => void;
  declare ringPeriod: (sec: number) => { day: number; sp: SP; carry: boolean; from: number; to: number; seg: number } | null;
  declare ringHeatArm: (y: number) => boolean;
  declare zoomOpen: (grip: "time" | "heat", fx: number, fy: number) => void;
  declare zoomFrame: () => void;
  declare ringHeatQuant: () => void;
  declare ringHeatShow: (after: boolean) => void;
  declare ringHeatEnd: (keep: boolean) => void;
  declare ringHeatSet: (t: number, sec: number) => void;

  base!: Schedule;
  work!: Week;
  undoStack: Week[] = [];
  live: Live = {};
  anim = new Animator();
  sr = this.attachShadow({ mode: "open" });
  // ui state
  mode: "week" | "day" = "week";
  active = 0; // day shown in day mode
  selected: number | null = null;
  vis = new Map<number, Vis>();
  g: Gesture = { kind: "none" };
  W = 300;
  L!: ReturnType<NleScheduleCard["computeLayout"]>;
  // springs
  morph = new Spring(0, { k: 260, zeta: 0.88, eps: 0.0005 }, this.anim);
  morphOff = new Spring(0, { k: 260, zeta: 0.9, eps: 0.05 }, this.anim);
  dayPos = new Spring(0, { k: 300, zeta: 0.92, eps: 0.0005 }, this.anim);
  selS = new Spring(0, { k: 420, zeta: 0.9 }, this.anim);
  sheetS = new Spring(0, { k: 380, zeta: 0.84, eps: 0.0005 }, this.anim);
  kx = new Spring(1, { k: 360, zeta: 0.95 }, this.anim);
  ky = new Spring(1, { k: 360, zeta: 0.95 }, this.anim);
  domLo = new Spring(15, { k: 200, zeta: 1, eps: 0.005 }, this.anim);
  domHi = new Spring(23, { k: 200, zeta: 1, eps: 0.005 }, this.anim);
  ghostA = new Spring(0, { k: 300, zeta: 1 }, this.anim);
  ghostDay = -1;
  tipS = new Spring(0, { k: 500, zeta: 0.85 }, this.anim);
  guideS = new Spring(0, { k: 420, zeta: 1 }, this.anim);
  lastCount = 0;
  rowDir = Array.from({ length: 7 }, () => new Spring(0, { k: 260, zeta: 0.9 }, this.anim));
  // chart zoom: screen = unzoomed * k + b (k and b are springs, so zoom/pan retarget smoothly)
  bx = new Spring(0, { k: 360, zeta: 0.95, eps: 0.05 }, this.anim);
  by = new Spring(0, { k: 360, zeta: 0.95, eps: 0.05 }, this.anim);
  // dom
  $ = <T extends Element = HTMLElement>(s: string) => this.sr.querySelector(s) as unknown as T;
  rows: HTMLButtonElement[] = [];
  slots: { g: SVGGElement; ag: SVGGElement; areas: SVGPathElement[]; fills: SVGStopElement[][]; line: SVGPathElement; halo: SVGPathElement; now: SVGLineElement; nowDot: SVGCircleElement; grad: SVGLinearGradientElement; stops: SVGStopElement[] }[] = [];
  axisSpans: HTMLSpanElement[] = [];
  titleSpans: HTMLSpanElement[] = [];
  nowTimer = 0;
  dirtyStatic = true;
  /** Test hook: called at the end of every rendered frame. */
  onFrame?: (info: { t: number; finger: { x: number; y: number } | null; handle: { x: number; y: number } | null; kind: string; uid: number | null; q: number | null }) => void;

  constructor() {
    super();
    this.anim.track(this.morph, this.morphOff, this.dayPos, this.selS, this.sheetS, this.kx, this.ky, this.bx, this.by, this.domLo, this.domHi, this.ghostA, this.tipS, this.guideS, ...this.rowDir);
  }

  // ---------- public API ----------
  set schedule(s: Schedule) {
    this.base = s;
    this.baseWeek = weekFrom(s);
    this.work = cloneWeek(this.baseWeek);
    this.latest = undefined;
    this.selected = null;
    this.undoStack = [];
    this.syncVis(true);
    this.fitDomain(true);
    if (this.isConnected) this.refresh();
  }
  set liveContext(l: Live) {
    this.live = l;
    if (this.isConnected) this.refreshHeader();
  }

  // ---------- Home Assistant ----------
  config?: CardConfig;
  _hass?: Hass;
  watched: (HassEntity | undefined)[] = [];
  baseWeek: Week = [];
  baseHash?: string;
  /** A newer schedule from the device that arrived while edits were pending. */
  latest?: Schedule;
  msg = "";
  canEdit = true;
  editor?: HTMLElement & { open: (o: object) => void; updateHass?: (h: Hass) => void };

  setConfig(config: CardConfig) {
    if (!config?.entity) throw new Error("Set `entity` to the NLE Schedule sensor (sensor.*_schedule)");
    this.config = config;
    if (this._hass) this.hass = this._hass;
    if (this.sr.firstChild) this.$("h2").textContent = config.title ?? "Heating";
  }

  /** HA pushes `hass` on every state change anywhere; only react when a watched entity changed. */
  set hass(hass: Hass) {
    const prev = this._hass;
    this._hass = hass;
    if (!this.config) return;
    const next = [hass.states[this.config.entity], this.config.climate_entity ? hass.states[this.config.climate_entity] : undefined];
    const admin = !!hass.user?.is_admin;
    if (prev && next.every((x, i) => x === this.watched[i]) && admin === this.canEdit) return;
    this.watched = next;
    this.canEdit = admin;
    this.editor?.updateHass?.(hass);
    const [sensor, climate] = next;
    const a = climate?.attributes ?? {};
    const num = (v: unknown) => (typeof v === "number" ? v : undefined);
    this.live = { room: num(a.current_temperature), target: num(a.temperature), action: typeof a.hvac_action === "string" ? a.hvac_action : undefined, tz: hass.config?.time_zone };
    this.msg = !sensor ? `Entity ${this.config.entity} not found.` : !sensor.attributes?.days ? "No schedule yet." : "";
    if (sensor?.attributes?.days) {
      const hash = (sensor.attributes.sha256 as string | undefined) ?? sensor.state;
      if (hash !== this.baseHash) {
        this.baseHash = hash;
        const s = sensor.attributes as unknown as Schedule;
        // Never pull the rug from under pending edits or a finger: the preview will report "stale".
        if (this.base && (this.dirty() || this.g.kind !== "none")) this.latest = s;
        else this.schedule = s;
      }
    }
    if (this.isConnected) this.refresh();
  }
  get hass() { return this._hass as Hass; }

  static getStubConfig(hass: Hass): Partial<CardConfig> {
    const sensor = Object.values(hass.states).find((s) => s.entity_id.startsWith("sensor.") && s.attributes?.days && s.attributes?.config_entry_id);
    const climate = Object.keys(hass.states).find((e) => e.startsWith("climate."));
    return { entity: sensor?.entity_id ?? "", ...(climate ? { climate_entity: climate } : {}) };
  }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  dirty() {
    return !!this.base && changedDays(this.base, this.work).some(Boolean);
  }

  /** The list editor dialog (editor.ts), loaded on first use. */
  async openListEditor() {
    if (!this.canEdit || !this._hass || !this.config || this.dirty()) return;
    await import("./editor.ts");
    if (!this.editor) {
      this.editor = document.createElement("nle-schedule-editor") as NonNullable<NleScheduleCard["editor"]>;
      this.sr.appendChild(this.editor);
    }
    this.editor.open({ hass: this._hass, sensorEntity: this.config.entity, climateEntity: this.config.climate_entity, day: this.mode === "day" ? this.active : null, opener: this.$(".list"), tz: this.live.tz });
  }

  connectedCallback() {
    if (!this.sr.firstChild) this.build();
    // HA re-attaches cards when views change: one shared listener, one timer per attachment.
    if (!motionMQ) {
      motionMQ = matchMedia("(prefers-reduced-motion: reduce)");
      motionMQ.addEventListener?.("change", (e) => setReducedMotion(e.matches));
    }
    setReducedMotion(motionMQ.matches);
    clearInterval(this.nowTimer);
    this.nowTimer = window.setInterval(() => this.refreshHeader(), 30000);
    this.refresh();
    // Paint the chart once, invisibly, soon after load, so the first real open doesn't pay for it.
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
    idle(() => {
      void this.loadRing().then(() => this.ringInit());
      if (this.canEdit) void this.loadEdit();
      if (this.mode !== "week" || this.morph.x > 0) return;
      this.warming = 3;
      const tick = () => { this.anim.kick(); if (this.warming > 0) requestAnimationFrame(tick); };
      tick();
    });
  }
  disconnectedCallback() {
    clearInterval(this.nowTimer);
  }

  // ---------- build ----------
  build() {
    this.sr.innerHTML = `<style>${css}</style>
<div class="card">
  <header class="hero" role="status">
    <div class="dial" role="button" tabindex="0" aria-label="Today"><span class="glow"></span>
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="track" r="38" cx="50" cy="50"/><g class="arcs"></g>
        <g class="ringnow"><circle class="nh" r="6.5"/><circle class="nd" r="4.5"/></g></svg>
      <div class="roomt" aria-hidden="true"><b></b><span>inside</span></div></div>
    <div class="htxt"><h2></h2>
      <div class="mode"><span class="ico"></span><span class="mt"></span></div>
      <div class="tgt"><b></b><span class="until"></span></div></div>
  </header>
  <p class="msg" role="status"></p>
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
        <div class="r2"><button class="tb add0">${ICON.plus}Add point</button><button class="tb list" aria-label="Edit as a list" aria-haspopup="dialog">${ICON.edit}List</button></div>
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
    this.$("h2").textContent = this.config?.title ?? "Heating";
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
    on(".tminus", () => this.edit && this.nudge("time", -1));
    on(".tplus", () => this.edit && this.nudge("time", 1));
    on(".cminus", () => this.edit && this.nudge("temp", -1));
    on(".cplus", () => this.edit && this.nudge("temp", 1));
    on(".del", () => this.edit && this.deleteSelected());
    on(".add", () => this.edit && this.addPoint());
    on(".add0", () => this.edit && this.addPoint());
    on(".pp", () => this.edit && this.selectSibling(-1));
    on(".np", () => this.edit && this.selectSibling(1));
    on(".undo", () => this.edit && this.undo());
    on(".prevw", () => this.edit && this.openSheet(true));
    on(".done", () => this.edit && this.openSheet(false));
    on(".scrim", () => this.edit && this.openSheet(false));
    on(".discard", () => this.edit && this.discardAll());
    on(".list", () => this.openListEditor());
    // the ring
    const dial = this.$(".dial");
    // (ring.ts adds the rest of its listeners when it loads)
    // A press that lands before ring.ts has loaded only loads it (replaying it late could arm a hold).
    for (const t of ["pointerdown", "click", "keydown"]) dial.addEventListener(t, (e) => ringLoaded || t != "pointerdown" ? this.ring((c) => c.ringEvent(e)) : this.loadRing());
    this.$(".sheet .body").addEventListener("click", (e) => (e.target as HTMLElement).closest(".over") && this.startOver());

    // gestures
    const hit = this.$(".hit");
    const handles = this.$(".handles");
    for (const el of [hit, handles]) {
      el.addEventListener("pointerdown", (e) => this.edit && this.onDown(e as PointerEvent, el === handles));
      el.addEventListener("pointermove", (e) => this.edit && this.onMove(e as PointerEvent));
      el.addEventListener("pointerup", (e) => this.edit && this.onUp(e as PointerEvent, false));
      el.addEventListener("pointercancel", (e) => this.edit && this.onUp(e as PointerEvent, true));
      el.addEventListener("lostpointercapture", (e) => this.edit && this.onUp(e as PointerEvent, true));
      // Once a drag owns the finger, stop the browser from scrolling (needed for hold-then-drag).
      el.addEventListener("touchmove", (e) => {
        if (this.g.kind === "armed" || this.g.kind === "temp" || this.g.kind === "time" || this.g.kind === "swipe") e.preventDefault();
      }, { passive: false });
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    // Horizontal swipe on the day title also changes day.
    const titlesEl = this.$(".titles");
    titlesEl.addEventListener("pointerdown", (e) => this.edit && this.onDown(e as PointerEvent, false, true));
    titlesEl.addEventListener("pointermove", (e) => this.edit && this.onMove(e as PointerEvent));
    titlesEl.addEventListener("pointerup", (e) => this.edit && this.onUp(e as PointerEvent, false));
    titlesEl.addEventListener("pointercancel", (e) => this.edit && this.onUp(e as PointerEvent, true));
    this.sr.addEventListener("keydown", (e) => this.edit && this.onKey(e as KeyboardEvent));

    new ResizeObserver(() => {
      const w = this.$(".stage").clientWidth;
      if (w && Math.abs(w - this.W) > 0.5) {
        this.W = w;
        this.relayout();
      }
    }).observe(this.$(".stage"));
    this.W = this.$(".stage").clientWidth || 300;
    this.anim.render = (dt, now) => this.frame(dt, now);
  }

  // ---------- layout (computed once per width) ----------
  // Not `layout`: HA sets `card.layout = "grid"` on cards in sections views.
  computeLayout() {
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
  stripRect(d: number): Rect {
    const L = this.L;
    const cy = d * L.rowH + L.rowH / 2;
    return { x0: L.stripX0, y0: cy - L.stripH / 2, x1: L.stripX1, y1: cy + L.stripH / 2 };
  }
  relayout() {
    this.L = this.computeLayout();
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
  refresh() {
    if (!this.sr.firstChild) return;
    const card = this.$(".card");
    card.classList.toggle("empty", !!this.msg || !this.base);
    card.classList.toggle("ro", !this.canEdit);
    this.$(".msg").textContent = this.msg;
    const ed = this.$(".list") as HTMLButtonElement;
    ed.disabled = this.dirty();
    ed.title = ed.disabled ? "Preview or discard changes first" : "Edit as a list";
    if (!this.base || this.msg) return;
    if (!this.canEdit && this.mode === "day") this.closeDay();
    if (!this.L) {
      this.relayout();
      return;
    }
    this.renderStrips();
    this.refreshHeader();
    this.refreshBar();
    this.refreshInspector();
    this.anim.kick();
  }

  nowWeekMinute() {
    if (this.live.weekMinute !== undefined) return this.live.weekMinute;
    if (this.live.tz) {
      const z = zonedNow(new Date(), this.live.tz);
      return z.weekday * 1440 + Math.floor(z.seconds / 60);
    }
    const d = new Date();
    return ((d.getDay() + 6) % 7) * 1440 + d.getHours() * 60 + d.getMinutes();
  }
  tempAt(day: number, sec: number, w = this.work) {
    if (!w.length) return undefined;
    let t = carryIn(w, day);
    for (const sp of w[day]) if (sp.time <= sec) t = sp.temp;
    return t;
  }

  /** Frames left of an invisible first paint of the chart (WebKit pays a one-time cost on the first open). */
  warming = 0;
  heroFirst = true;
  heroMode = "";
  refreshHeader() {
    if (!this.base || !this.sr.firstChild) return;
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
    this.nowSec = sec;
    if (!this.rg) this.$(".ringnow").setAttribute("transform", `translate(${(50 + R * Math.sin(ang)).toFixed(2)} ${(50 - R * Math.cos(ang)).toFixed(2)})`);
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
    if (ov) { until = this.live.overrideUntil ?? ""; next = stored !== undefined ? `schedule ${fmtT(stored)}°` : ""; }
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
    this.$(".until").textContent = ov ? [until && `until ${until}`, next].filter(Boolean).join(" · ") : `${until ? `until ${until}` : ""}${next ? ` · then ${next}` : ""}`;
    this.$(".hero").setAttribute("aria-label", `Room ${room !== undefined ? room.toFixed(1) : "unknown"} degrees. ${mode}${target !== undefined ? ` to ${tgt}` : ""}${until ? `, until ${until}` : ""}.`);
    if (this.heroFirst && !reducedMotion) {
      // arcs sweep in clockwise, with the same overshoot as the points popping onto a chart
      g.animate([{ opacity: 0, transform: "rotate(-60deg) scale(.86)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.9,.25,1.18)" });
    }
    this.heroFirst = false;
    this.rows.forEach((r, d) => r.classList.toggle("today", d === day));
    this.anim.kick();
  }

  renderStrips() {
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
      this.rows[d].setAttribute("aria-label", `${DAY_NAMES[d]}, ${n} setpoint${n === 1 ? "" : "s"}${changed[d] ? ", changed" : ""}.${this.canEdit ? " Open to edit." : ""}`);
      this.rows[d].setAttribute("aria-disabled", String(!this.canEdit));
    }
  }

  refreshBar() {
    const p = preview(this.base, this.work);
    const n = p.changes.length;
    this.$(".count").innerHTML = n ? `<b>${n}</b> change${n === 1 ? "" : "s"}<small>not sent yet</small>` : `All saved<small>tap a day to edit</small>`;
    if (n !== this.lastCount && !reducedMotion) this.$(".count").animate?.([{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.3,1.6,.5,1)" });
    this.$(".bar").classList.toggle("dirty", n > 0);
    this.lastCount = n;
    (this.$(".undo") as HTMLButtonElement).disabled = !this.undoStack.length;
    (this.$(".prevw") as HTMLButtonElement).disabled = !n;
    if (this.sheetS.target > 0) this.edit && this.fillSheet();
  }

  refreshInspector() {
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
  selectedSP(): SP | undefined {
    if (this.selected === null || this.mode !== "day") return undefined;
    return this.work[this.active].find((s) => s.uid === this.selected);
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
            temp: new Spring(sp.temp, { k: 520, zeta: 0.82, eps: 0.002 }, this.anim),
            time: new Spring(sp.time, { k: 520, zeta: 0.9, eps: 1 }, this.anim),
            scale: new Spring(instant ? 1 : 0, { k: 420, zeta: 0.7 }, this.anim),
            pop: new Spring(0, { k: 700, zeta: 0.5 }, this.anim),
            offX: new Spring(0, { k: 420, zeta: 0.78, eps: 0.05 }, this.anim),
            offY: new Spring(0, { k: 420, zeta: 0.78, eps: 0.05 }, this.anim),
            ghost: false,
          };
          this.anim.track(v.temp, v.time, v.scale, v.pop, v.offX, v.offY);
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

  // ---------- geometry ----------
  /** Current chart rect: morphs from the day's strip in the week list to the plot. */
  chartRect(): Rect {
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
  ep() {
    return reducedMotion ? 1 : clamp((this.morph.x - 0.15) / 0.85, 0, 1);
  }
  xOf(sec: number, C: Rect, ox: number) {
    const x = C.x0 + ox + (sec / DAY_SECONDS) * (C.x1 - C.x0);
    return x * this.kx.x + this.bx.x;
  }
  yOf(t: number, C: Rect) {
    const e = this.ep();
    const top = C.y0 + 14 * e, bot = C.y1 - 8 * e;
    const y = top + ((this.domHi.x - t) / (this.domHi.x - this.domLo.x)) * (bot - top);
    return y * this.ky.x + this.by.x;
  }
  pxPerHalfDegree() {
    const P = this.L.P;
    return ((P.y1 - P.y0 - 22) / (this.domHi.target - this.domLo.target)) * 0.5;
  }
  pxPerSlot() {
    const P = this.L.P;
    return ((P.x1 - P.x0) / DAY_SECONDS) * TIME_STEP;
  }

  // ---------- the frame ----------
  frame(_dt: number, now: number) {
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
    insp.inert = !inDay; // the week view has no inspector to tab into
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

  limitY(dy: number, g: Extract<Gesture, { id: number }>) {
    // finger offset, rubber-banded past the 9 / 32 °C limits
    const toHi = -((g.hi - g.v0) / 0.5) * g.g; // px (negative: up)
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

  drawDay(slot: (typeof this.slots)[number], day: number, C: Rect, ox: number, ep: number) {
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

  makeHandle(v: Vis) {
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
      if (this.mode === "day" && v.day === this.active && this.selected !== v.uid) this.edit && this.select(v.uid, false);
    });
    this.$(".handles").appendChild(el);
    v.el = el;
    v.dotEl = dot;
    this.updateAria(v);
  }
  updateAria(v: Vis) {
    const sp = this.work[v.day]?.find((s) => s.uid === v.uid);
    if (!v.el || !sp) return;
    v.el.setAttribute("aria-valuenow", String(sp.temp));
    v.el.setAttribute("aria-valuetext", `From ${formatTime(sp.time)}, ${fmtTd(sp.temp)}`);
    v.el.setAttribute("aria-label", `${DAY_NAMES[v.day]} setpoint. Up and down change temperature, left and right change time, Delete removes.`);
    v.el.tabIndex = this.mode === "day" && v.day === this.active ? 0 : -1;
  }
  updateAllAria() {
    for (const v of this.vis.values()) if (!v.ghost) this.updateAria(v);
  }

  // ---------- navigation ----------
  openDay(d: number) {
    if (!this.canEdit || (this.mode === "day" && this.active === d)) return;
    void this.loadEdit();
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
    hapM?.thunk();
    this.refreshInspector();
    this.anim.kick();
    this.updateAllAria();
    this.announce(`${DAY_NAMES[d]} opened`);
    // keep focus inside the day view for keyboard users
    queueMicrotask(() => (this.$(".back") as HTMLElement).focus({ preventScroll: true }));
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
    this.kx.to(1);
    this.bx.to(0);
    this.ky.to(1);
    this.by.to(0);
    this.morph.to(0);
    this.refreshInspector();
    this.anim.kick();
    this.updateAllAria();
    this.announce("Week");
    queueMicrotask(() => this.rows[this.active].focus({ preventScroll: true }));
  }
  stepDay(dir: number) {
    if (this.mode !== "day") return;
    this.selected = null;
    const t = Math.round(this.dayPos.target) + dir;
    this.dayPos.to(t);
    this.setActive(mod(t, 7));
    hapM?.tick();
  }
  setActive(d: number) {
    if (d === this.active) return;
    this.active = d;
    this.selected = null;
    this.rowDir.forEach((s, i) => s.set(Math.sign(i - d)));
    this.refreshInspector();
    this.anim.kick();
    this.updateAllAria();
  }







  yOfNoZoom(t: number, C: Rect) {
    const e = this.ep();
    const top = C.y0 + 14 * e, bot = C.y1 - 8 * e;
    return top + ((this.domHi.x - t) / (this.domHi.x - this.domLo.x)) * (bot - top);
  }
  xOfNoZoom(sec: number, C: Rect) {
    return C.x0 + (sec / DAY_SECONDS) * (C.x1 - C.x0);
  }

  /** Horizontal zoom that puts the selected point's neighbours at least 52 px away. */
  zoomFor(sp: SP) {
    const day = this.work[this.active];
    const i = day.findIndex((s) => s.uid === sp.uid);
    const P = this.L.P;
    const pps = (P.x1 - P.x0) / DAY_SECONDS;
    let gap = Infinity;
    if (i > 0) gap = Math.min(gap, (sp.time - day[i - 1].time) * pps);
    if (i >= 0 && i < day.length - 1) gap = Math.min(gap, (day[i + 1].time - sp.time) * pps);
    return clamp(52 / gap, 1, 3.2);
  }
  updateZoom() {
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



  /** The integration's preview service: validates the edits on the server and returns what it would send. Never writes. */
  svc?: { state: "loading" | "done" | "error"; res?: Record<string, any>; msg?: string };


  announce(s: string) {
    const el = this.$(".sr");
    el.textContent = "";
    setTimeout(() => (el.textContent = s), 30);
  }
}


if (!customElements.get("nle-schedule-card")) customElements.define("nle-schedule-card", NleScheduleCard);
window.customCards = window.customCards ?? [];
if (!window.customCards.some((c) => (c as { type?: string }).type === "nle-schedule-card"))
  window.customCards.push({ type: "nle-schedule-card", name: "NLE heating schedule", description: "Heating schedule: the week at a glance, edit by dragging, preview what would be sent (nothing is sent yet)." });
