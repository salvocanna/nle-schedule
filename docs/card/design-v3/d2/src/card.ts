// "Loupe" — prototype of a weekly heating schedule card.
// The week is seven heat ribbons. Tap a day and it unfolds into a live curve; grab a dot
// and it swells into a bubble; drag sideways and the hours around it magnify under your
// finger. Everything you change is a list of EditOps; the end of the road is a preview.

import { LitElement, html, svg, css, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import {
  DAY_NAMES,
  DAY_SECONDS,
  DAY_SHORT,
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
  snapTemp,
  validateDay,
  EditError,
  type EditOp,
  type Schedule,
  type Touch,
} from "../../../../../frontend/src/model";
import { Springs, reducedMotion } from "./springs";

export interface Live {
  weekday: number; // 0 = Monday
  seconds: number;
  room?: number;
  target?: number;
  override?: boolean;
}
export type PreviewFn = (ops: EditOp[]) => Promise<unknown>;

const TOUCH: Touch = { touched_at: 0, touched_by: 0, touched_tzo: 0 }; // stamped server-side in the real card
const GEAR_TOUCH = 26; // px of finger travel per 0.5 °C on touch: deliberately slow
const GEAR_MOUSE = 14;
const HYST = 0.65; // a step changes only once you are 65 % into the next one
const ZOOM_PX_PER_STEP = 18; // when moving time, 15 min = 18 px whatever the card width

// Heat ramp: cool blue -> pale -> amber -> red. Interpolated in sRGB, fine for 5 stops.
const RAMP: [number, number[]][] = [
  [12, [58, 123, 213]],
  [17, [122, 167, 217]],
  [19, [232, 176, 75]],
  [21, [240, 138, 60]],
  [24, [224, 83, 58]],
];
export function heat(t: number): string {
  if (t <= RAMP[0][0]) return `rgb(${RAMP[0][1]})`;
  for (let i = 1; i < RAMP.length; i++) {
    const [b, cb] = RAMP[i];
    const [a, ca] = RAMP[i - 1];
    if (t <= b) {
      const f = (t - a) / (b - a);
      return `rgb(${ca.map((x, j) => Math.round(x + (cb[j] - x) * f))})`;
    }
  }
  return `rgb(${RAMP[RAMP.length - 1][1]})`;
}

const keyOf = (day: string | number, key: string) => `${day}:${key}`;
const tempOf = (e: { temp?: number }) => displayTemp(entryTemp(e as never) ?? 0);
const spoken = (t: number) => `${displayTemp(t)} degrees`;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Drag {
  pid: number;
  id: string;
  day: string;
  key: string;
  x0: number;
  y0: number;
  t0: number;
  temp0: number;
  gear: number;
  axis: "time" | "temp" | null;
  step: number;
  at: number;
  op: EditOp | null;
}

export class LoupeScheduleCard extends LitElement {
  // ---- inputs (the real card reads these from hass) ----
  base: Schedule = { days: {} };
  live: Live = { weekday: 0, seconds: 0 };
  preview: PreviewFn = async () => ({});

  // ---- state ----
  private ops: EditOp[] = [];
  private marks: number[] = []; // ops.length before each user action, so Undo reverts a whole copy
  private working: Schedule = { days: {} };
  private open: number | null = null;
  private sel: string | null = null; // "day:key"
  private ghost: { time: number; temp: number } | null = null;
  private drag: Drag | null = null;
  private copyTo: Set<number> | null = null;
  private sheet = false;
  private previewOut: string | null = null;
  private error: string | null = null;
  private width = 400;
  private said = "";
  private dying = new Map<string, { time: number; temp: number }>();
  private sp = new Springs(() => this.frame());
  private ro = new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (w !== this.width) {
      this.width = w;
      this.requestUpdate();
    }
  });

  connectedCallback() {
    super.connectedCallback();
    this.ro.observe(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.ro.disconnect();
  }

  setSchedule(s: Schedule) {
    this.base = s;
    this.ops = [];
    this.marks = [];
    this.recompute();
  }

  // ---------- model plumbing ----------

  private recompute() {
    this.working = applyOps(this.base, this.ops, TOUCH);
    this.sync();
    this.requestUpdate();
  }

  /** What the editor shows: working schedule plus the in-flight drag. */
  private view(): Schedule {
    if (this.drag?.op) {
      try {
        return applyOp(this.working, this.drag.op, TOUCH);
      } catch {
        /* fall through */
      }
    }
    return this.working;
  }

  private push(op: EditOp): boolean {
    try {
      applyOp(this.working, op, TOUCH);
    } catch (e) {
      const m = e instanceof EditError ? e.message : String(e);
      const dup = /duplicate time (\d\d:\d\d)/.exec(m);
      this.flash(dup ? `${DAY_NAMES[Number(op.day)]} has two setpoints at ${dup[1]}. Tap the doubled dot and keep one first.` : m);
      return false;
    }
    const last = this.ops[this.ops.length - 1];
    // Coalesce repeated nudges of the same property of the same setpoint into one op.
    if (last && op.op !== "add" && last.op === op.op && op.op !== "delete" && last.day === op.day && "key" in last && last.key === op.key)
      this.ops[this.ops.length - 1] = op;
    else {
      this.marks.push(this.ops.length);
      this.ops.push(op);
    }
    this.previewOut = null;
    this.recompute();
    return true;
  }

  private flash(msg: string) {
    this.error = msg;
    this.say(msg);
    this.requestUpdate();
    clearTimeout((this as unknown as { _ft: number })._ft);
    (this as unknown as { _ft: number })._ft = window.setTimeout(() => {
      this.error = null;
      this.requestUpdate();
    }, 3200);
  }

  private say(s: string) {
    // Alternate a zero-width char so identical messages are re-announced.
    this.said = this.said.endsWith("​") ? s : s + "​";
  }

  // ---------- springs ----------

  private frame() {
    for (const [id] of this.dying) if (this.sp.settled(`T${id}`) && this.sp.settled(`O${id}`)) this.dying.delete(id);
    this.requestUpdate();
  }

  /** Point every spring of the open day at its target. */
  private sync() {
    if (this.open === null) return;
    const s = this.view();
    const d = String(this.open);
    const temps: number[] = [];
    for (const day of Object.keys(s.days)) for (const p of setpoints(s, day)) temps.push(tempOf(p.entry));
    let lo = Math.floor(Math.min(...temps)) - 1;
    let hi = Math.ceil(Math.max(...temps)) + 1;
    if (hi - lo < 6) hi = lo + 6;
    this.sp.to("ylo", clamp(lo, TEMP_MIN, TEMP_MAX), undefined, 200, 26);
    this.sp.to("yhi", clamp(hi, TEMP_MIN, TEMP_MAX), undefined, 200, 26);
    const pts = setpoints(s, d);
    pts.forEach((p, i) => {
      const id = keyOf(d, p.key);
      // A brand-new dot grows out of the line it was added on.
      const prev = i > 0 ? tempOf(pts[i - 1].entry) : tempOf(p.entry);
      this.sp.to(`T${id}`, tempOf(p.entry), prev);
      this.sp.to(`X${id}`, p.entry.time, p.entry.time, 420, 34, 0.0005);
    });
  }

  // ---------- opening / switching days ----------

  private openDay(d: number | null, from?: number) {
    const prevOpen = this.open;
    this.open = d;
    this.sel = null;
    this.ghost = null;
    this.copyTo = null;
    if (d !== null) {
      if (prevOpen === null) this.sp.to("unfold", 1, 0, 170, 17, 0.001);
      // Switching days: the new day's curve morphs out of the old one, dot by dot.
      if (prevOpen !== null && from !== undefined) {
        const old = setpoints(this.working, String(prevOpen));
        setpoints(this.working, String(d)).forEach((p, i) => {
          const o = old[Math.min(i, old.length - 1)];
          const id = keyOf(d, p.key);
          if (o) {
            this.sp.drop(`T${id}`);
            this.sp.drop(`X${id}`);
            this.sp.to(`T${id}`, tempOf(p.entry), tempOf(o.entry));
            this.sp.to(`X${id}`, p.entry.time, o.entry.time, 300, 30, 0.0005);
          }
        });
      }
      this.sp.to("vx0", 0);
      this.sp.to("vx1", DAY_SECONDS);
      this.sync();
      this.say(`${DAY_NAMES[d]} opened. ${setpoints(this.working, String(d)).length} setpoints.`);
    } else {
      this.sp.jump("unfold", 0);
    }
    this.requestUpdate();
  }

  // ---------- geometry ----------

  private get compact() {
    return this.width < 460;
  }
  private get chartH() {
    return this.width < 460 ? 210 : this.width < 800 ? 250 : 290;
  }
  private plot() {
    const L = 34,
      R = 14,
      T = 44,
      B = 24;
    const W = Math.max(200, this.width - 24);
    const H = this.chartH;
    const vx0 = this.sp.val("vx0", 0),
      vx1 = this.sp.val("vx1", DAY_SECONDS);
    const ylo = this.sp.val("ylo", 14),
      yhi = this.sp.val("yhi", 24);
    const u = this.sp.val("unfold", 1);
    const mid = T + (H - T - B) / 2;
    const x = (t: number) => L + ((t - vx0) / (vx1 - vx0)) * (W - L - R);
    const y = (c: number) => mid + (T + ((yhi - c) / (yhi - ylo)) * (H - T - B) - mid) * u;
    const tAt = (px: number) => vx0 + ((px - L) / (W - L - R)) * (vx1 - vx0);
    return { L, R, T, B, W, H, x, y, tAt, vx0, vx1, ylo, yhi, plotW: W - L - R };
  }

  // ---------- pointer: dots ----------

  private down(e: PointerEvent, day: string, key: string) {
    if (e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const entry = this.working.days[day][key];
    this.ghost = null;
    this.drag = {
      pid: e.pointerId,
      id: keyOf(day, key),
      day,
      key,
      x0: e.clientX,
      y0: e.clientY,
      t0: entry.time,
      temp0: tempOf(entry),
      gear: e.pointerType === "mouse" ? GEAR_MOUSE : GEAR_TOUCH,
      axis: null,
      step: 0,
      at: performance.now(),
      op: null,
    };
    el.focus({ preventScroll: true });
    this.requestUpdate();
  }

  private move(e: PointerEvent) {
    const g = this.drag;
    if (!g || e.pointerId !== g.pid) return;
    const dx = e.clientX - g.x0,
      dy = e.clientY - g.y0;
    if (!g.axis) {
      if (Math.hypot(dx, dy) < 9) return;
      g.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "time" : "temp";
      if (g.axis === "time") this.zoomAround(g.t0);
      this.sel = g.id;
      this.ghost = null;
    }
    const p = this.plot();
    const pxPerStep = g.axis === "temp" ? g.gear : (p.plotW * TIME_STEP) / (this.sp.target("vx1", DAY_SECONDS) - this.sp.target("vx0", 0));
    const raw = g.axis === "temp" ? -dy / pxPerStep : dx / pxPerStep;
    let step = g.step;
    while (raw > step + HYST) step++;
    while (raw < step - HYST) step--;
    if (step === g.step && g.op) return;
    let op: EditOp | null = null;
    if (g.axis === "temp") {
      const t = snapTemp(g.temp0 + step * 0.5);
      step = (t - g.temp0) / 0.5; // clamp at 9 / 32
      if (t !== g.temp0) op = { op: "set_temp", day: g.day, key: g.key, temp: t };
      if (step !== g.step) this.say(spoken(t));
    } else {
      const [lo, hi] = moveBounds(this.working, g.day, g.key);
      const t = clamp(g.t0 + step * TIME_STEP, lo, hi);
      step = (t - g.t0) / TIME_STEP;
      if (t !== g.t0) op = { op: "move", day: g.day, key: g.key, time: t };
      if (step !== g.step) this.say(formatTime(t));
      this.followZoom(t);
    }
    if (step !== g.step) navigator.vibrate?.(4);
    g.step = step;
    g.op = op;
    this.sync();
    this.requestUpdate();
  }

  private up(e: PointerEvent, cancel = false) {
    const g = this.drag;
    if (!g || e.pointerId !== g.pid) return;
    e.stopPropagation();
    this.drag = null;
    this.zoomOut();
    if (!g.axis && !cancel) {
      this.sel = this.sel === g.id ? null : g.id;
    } else if (g.op && !cancel) {
      this.sel = g.id;
      this.push(g.op);
      return;
    }
    this.sync();
    this.requestUpdate();
  }

  private zoomAround(t: number) {
    const p = this.plot();
    if (p.plotW / 96 >= ZOOM_PX_PER_STEP) return; // already roomy: no zoom on wide cards
    const span = (p.plotW / ZOOM_PX_PER_STEP) * TIME_STEP;
    const x0 = clamp(t - span / 2, 0, DAY_SECONDS - span);
    this.sp.to("vx0", x0, undefined, 260, 30);
    this.sp.to("vx1", x0 + span, undefined, 260, 30);
  }
  private followZoom(t: number) {
    const x0 = this.sp.target("vx0", 0),
      x1 = this.sp.target("vx1", DAY_SECONDS);
    const span = x1 - x0,
      pad = span * 0.18;
    let nx0 = x0;
    if (t < x0 + pad) nx0 = t - pad;
    else if (t > x1 - pad) nx0 = t + pad - span;
    nx0 = clamp(nx0, 0, DAY_SECONDS - span);
    if (nx0 !== x0) {
      this.sp.to("vx0", nx0, undefined, 260, 30);
      this.sp.to("vx1", nx0 + span, undefined, 260, 30);
    }
  }
  private zoomOut() {
    this.sp.to("vx0", 0, undefined, 240, 28);
    this.sp.to("vx1", DAY_SECONDS, undefined, 240, 28);
  }

  // ---------- pointer: chart background (tap = place a new dot, swipe = change day) ----------

  private bg?: { x: number; y: number; id: number; t: number };
  private bgDown(e: PointerEvent) {
    if (e.button > 0) return;
    this.bg = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() };
  }
  private bgUp(e: PointerEvent) {
    const b = this.bg;
    this.bg = undefined;
    if (!b || b.id !== e.pointerId || this.open === null) return;
    const dx = e.clientX - b.x,
      dy = e.clientY - b.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) {
      this.openDay((this.open + (dx < 0 ? 1 : 6)) % 7, this.open);
      return;
    }
    if (Math.hypot(dx, dy) > 10) return;
    const p = this.plot();
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const px = e.clientX - box.left;
    if (px < p.L || px > p.W - p.R) return;
    const time = clamp(Math.round(p.tAt(px) / TIME_STEP) * TIME_STEP, 0, DAY_SECONDS - TIME_STEP);
    const d = String(this.open);
    const hit = setpoints(this.working, d).find((s) => s.entry.time === time);
    if (hit) {
      this.sel = keyOf(d, hit.key);
      this.ghost = null;
    } else {
      this.sel = null;
      this.ghost = { time, temp: this.tempAt(this.open, time) };
      this.say(`New setpoint at ${formatTime(time)}, ${spoken(this.ghost.temp)}. Press Add to keep it.`);
    }
    this.requestUpdate();
  }

  /** Keyboard / no-precision way to add: a ghost in the middle of the day's longest period. */
  private ghostInLongest(day: number) {
    const ps = periods(this.working, day, 1);
    const best = ps.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a), ps[0]);
    const time = clamp(Math.round((best.start + best.end) / 2 / 3600) * 3600, 0, DAY_SECONDS - TIME_STEP);
    this.sel = null;
    this.ghost = { time, temp: tempOf(best.entry) };
    this.say(`New setpoint at ${formatTime(time)}, ${spoken(this.ghost.temp)}. Adjust it, then press Add.`);
    this.requestUpdate();
  }

  private tempAt(day: number, time: number) {
    const per = periods(this.working, day, 1).find((q) => q.start <= time && q.end > time);
    return per ? tempOf(per.entry) : 19;
  }

  // ---------- commands (buttons + keyboard share these) ----------

  private selected() {
    if (!this.sel) return null;
    const [day, key] = this.sel.split(":");
    const entry = this.working.days[day]?.[key];
    return entry ? { day, key, entry } : null;
  }

  private nudgeTemp(delta: number) {
    if (this.ghost) {
      this.ghost = { ...this.ghost, temp: snapTemp(this.ghost.temp + delta) };
      this.say(spoken(this.ghost.temp));
      this.requestUpdate();
      return;
    }
    const s = this.selected();
    if (!s) return;
    const t = snapTemp(tempOf(s.entry) + delta);
    if (this.push({ op: "set_temp", day: s.day, key: s.key, temp: t })) this.say(spoken(t));
  }
  private nudgeTime(delta: number) {
    if (this.ghost) {
      const time = clamp(this.ghost.time + delta, 0, DAY_SECONDS - TIME_STEP);
      this.ghost = { ...this.ghost, time };
      this.say(formatTime(time));
      this.requestUpdate();
      return;
    }
    const s = this.selected();
    if (!s) return;
    const [lo, hi] = moveBounds(this.working, s.day, s.key);
    const time = clamp(s.entry.time + delta, lo, hi);
    if (time === s.entry.time) return this.flash(`Can't pass the neighbouring setpoint (${formatTime(lo)}–${formatTime(hi)}).`);
    if (this.push({ op: "move", day: s.day, key: s.key, time })) this.say(formatTime(time));
  }
  private removeSp(day?: string, key?: string) {
    const s = day && key ? { day, key, entry: this.working.days[day][key] } : this.selected();
    if (!s) return;
    const id = keyOf(s.day, s.key);
    const pts = setpoints(this.working, s.day);
    const i = pts.findIndex((p) => p.key === s.key);
    const prevTemp = i > 0 ? tempOf(pts[i - 1].entry) : this.tempAt(Number(s.day), 0);
    if (!this.push({ op: "delete", day: s.day, key: s.key })) return;
    // The removed step sinks back into the line before it, then fades.
    this.dying.set(id, { time: s.entry.time, temp: tempOf(s.entry) });
    this.sp.to(`T${id}`, prevTemp, tempOf(s.entry));
    this.sp.to(`O${id}`, 0, 1, 200, 28, 0.01);
    if (this.sel === id) this.sel = null;
    this.say(`Removed ${formatTime(s.entry.time)}.`);
    this.requestUpdate();
  }
  private addGhost() {
    if (!this.ghost || this.open === null) return;
    const d = String(this.open);
    const day = this.working.days[d];
    const nums = Object.keys(day).map(Number).filter(Number.isFinite);
    const key = String(nums.length ? Math.max(...nums) + 1 : 0); // same rule as model.ts nextKey
    const { time, temp } = this.ghost;
    if (this.push({ op: "add", day: d, time, temp })) {
      this.ghost = null;
      this.sel = keyOf(d, key);
      this.say(`Added ${formatTime(time)}, ${spoken(temp)}.`);
    }
  }
  private undo() {
    this.ops.length = this.marks.pop() ?? 0;
    this.previewOut = null;
    this.recompute();
    this.say("Undone.");
  }
  private discard() {
    this.ops = [];
    this.marks = [];
    this.sheet = false;
    this.previewOut = null;
    this.recompute();
  }
  private applyCopy() {
    if (this.open === null || !this.copyTo?.size) return;
    // Delete doubled entries first: model.ts validates the whole day after every op,
    // so a day with two setpoints at one time refuses any other op until one is gone.
    const rank = (o: EditOp) => {
      if (o.op !== "delete") return 2;
      const t = this.working.days[o.day][o.key].time;
      return setpoints(this.working, o.day).filter((q) => q.entry.time === t).length > 1 ? 0 : 1;
    };
    const ops = copyDayOps(this.working, String(this.open), [...this.copyTo].map(String)).sort(
      (a, b) => Number(a.day) - Number(b.day) || rank(a) - rank(b),
    );
    try {
      applyOps(this.working, ops, TOUCH);
    } catch (e) {
      return this.flash(String((e as Error).message));
    }
    this.marks.push(this.ops.length);
    this.ops.push(...ops);
    const n = this.copyTo.size;
    this.copyTo = null;
    this.recompute();
    this.say(`Copied to ${n} day${n > 1 ? "s" : ""}.`);
  }
  private async runPreview() {
    this.previewOut = "…";
    this.requestUpdate();
    try {
      this.previewOut = JSON.stringify(await this.preview(this.ops), null, 2);
    } catch (e) {
      this.previewOut = `Preview failed: ${(e as Error).message}`;
    }
    this.requestUpdate();
  }

  private dotKey(e: KeyboardEvent, day: string, key: string) {
    const id = keyOf(day, key);
    this.sel = id;
    this.ghost = null;
    const big = e.shiftKey ? 4 : 1;
    const map: Record<string, () => void> = {
      ArrowUp: () => this.nudgeTemp(0.5),
      ArrowDown: () => this.nudgeTemp(-0.5),
      ArrowRight: () => this.nudgeTime(TIME_STEP * big),
      ArrowLeft: () => this.nudgeTime(-TIME_STEP * big),
      Delete: () => this.removeSp(),
      Backspace: () => this.removeSp(),
      Escape: () => {
        this.sel = null;
        this.requestUpdate();
      },
    };
    if (map[e.key]) {
      e.preventDefault();
      map[e.key]();
    }
  }

  /** Hold a +/- button and it keeps stepping, slowly. */
  private hold(fn: () => void) {
    return {
      down: (e: PointerEvent) => {
        if (e.button > 0) return;
        e.preventDefault();
        fn();
        let delay = 480;
        const tick = () => {
          fn();
          delay = Math.max(160, delay * 0.8);
          this._hold = window.setTimeout(tick, delay);
        };
        this._hold = window.setTimeout(tick, delay);
      },
      stop: () => clearTimeout(this._hold),
      key: (e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          fn();
        }
      },
    };
  }
  private _hold = 0;

  // ---------- render ----------

  private changedDays() {
    return new Set(this.ops.map((o) => Number(o.day)));
  }

  private conflict(d: number) {
    return validateDay(this.working.days[String(d)] ?? {}).length > 0;
  }

  render() {
    const changed = this.changedDays();
    const today = this.live.weekday;
    const style = `--chart-h:${this.chartH}px`;
    return html`
      <div class="card ${this.compact ? "compact" : ""} ${this.open !== null ? "is-open" : ""}" style=${style}>
        ${this.renderHeader()}
        <div class="week" role="list">
          ${[0, 1, 2, 3, 4, 5, 6].map((d) => this.renderRow(d, d === today, changed.has(d)))}
        </div>
        ${this.renderInspector()} ${this.renderReview()}
        <div class="sr" aria-live="polite">${this.said}</div>
        <div class="toast ${this.error ? "show" : ""}" role="status">${this.error ?? ""}</div>
      </div>
    `;
  }

  private renderHeader() {
    const { room, target, override, weekday, seconds } = this.live;
    const ps = periods(this.working, weekday, 2);
    const cur = ps.find((p) => p.start <= seconds && p.end > seconds);
    const next = ps.find((p) => p.start > seconds);
    const sched = cur ? tempOf(cur.entry) : undefined;
    return html`
      <header>
        <div class="now">
          <span class="big">${room !== undefined ? `${room.toFixed(1)}°` : "–"}</span>
          <span class="lbl">in the room</span>
        </div>
        <div class="goal ${override ? "ovr" : ""}">
          <span class="chip" style="--c:${heat(target ?? sched ?? 19)}">
            ${override ? "Held at" : "Heating to"} <b>${formatTemp(target ?? sched)}</b>
          </span>
          <span class="lbl">
            ${override
              ? html`Manual override · schedule says ${formatTemp(sched)}`
              : next
                ? html`then ${formatTemp(tempOf(next.entry))} at ${formatTime(next.start)}`
                : nothing}
          </span>
        </div>
      </header>
    `;
  }

  private renderRow(d: number, isToday: boolean, changed: boolean) {
    const isOpen = this.open === d;
    const ps = periods(this.working, d, 1);
    const stripW = this.width - 24 - 52;
    const h = this.open === null ? 44 : isOpen ? 44 + this.chartH : 14;
    const bad = this.conflict(d);
    return html`
      <div class="row ${isOpen ? "open" : ""} ${this.open !== null && !isOpen ? "mini" : ""}" style="height:${h}px" role="listitem">
        <button
          class="rowbtn"
          aria-expanded=${isOpen}
          aria-label="${DAY_NAMES[d]}${changed ? ", edited" : ""}${bad ? ", has a conflict" : ""}. ${ps
            .filter((p) => p.day === String(d))
            .map((p) => `${formatTime(p.start)} ${formatTemp(entryTemp(p.entry))}`)
            .join(", ")}"
          tabindex=${this.open !== null && !isOpen ? -1 : 0}
          @click=${() => this.openDay(isOpen ? null : d, this.open ?? undefined)}
        >
          <span class="dl">${this.compact ? DAY_SHORT[d] : DAY_SHORT[d]}${changed ? html`<i class="dot"></i>` : nothing}${bad
            ? html`<i class="warn">!</i>`
            : nothing}</span>
          <span class="strip">
            ${ps.map((p) => {
              const t = tempOf(p.entry);
              const w = ((p.end - p.start) / DAY_SECONDS) * stripW;
              return html`<span class="blk" style="flex-grow:${p.end - p.start};background:${heat(t)}"
                >${w > 34 && this.open === null ? formatTemp(t) : ""}</span
              >`;
            })}
            ${isToday ? html`<span class="nowline" style="left:${(this.live.seconds / DAY_SECONDS) * 100}%"></span>` : nothing}
          </span>
        </button>
        ${isOpen ? this.renderEditor(d) : nothing}
      </div>
    `;
  }

  private renderEditor(d: number) {
    const p = this.plot();
    const day = String(d);
    const view = this.view();
    const pts = setpoints(view, day);
    const carry = periods(view, d, 1)[0];
    // Steps: [time, temp, id]. The first runs from midnight with yesterday's last setpoint.
    const steps: { t: number; c: number; id: string; dying?: boolean }[] = [];
    if (carry && carry.day !== day) steps.push({ t: 0, c: tempOf(carry.entry), id: "carry" });
    for (const s of pts) {
      const id = keyOf(day, s.key);
      steps.push({ t: this.sp.val(`X${id}`, s.entry.time), c: this.sp.val(`T${id}`, tempOf(s.entry)), id });
    }
    for (const [id, g] of this.dying) if (id.startsWith(day + ":")) steps.push({ t: g.time, c: this.sp.val(`T${id}`, g.temp), id, dying: true });
    steps.sort((a, b) => a.t - b.t);
    if (!steps.length || steps[0].t > 0) {
      const last = steps[steps.length - 1];
      if (last) steps.unshift({ t: 0, c: last.c, id: "carry" });
    }
    const pathPts: string[] = [];
    steps.forEach((s, i) => {
      const x0 = p.x(Math.max(s.t, p.vx0 - 3600)),
        x1 = p.x(Math.min(i + 1 < steps.length ? steps[i + 1].t : DAY_SECONDS, p.vx1 + 3600));
      const yy = p.y(s.c);
      pathPts.push(`${i ? "L" : "M"}${x0.toFixed(1)},${yy.toFixed(1)}L${x1.toFixed(1)},${yy.toFixed(1)}`);
    });
    const line = pathPts.join("");
    const bottom = p.H - p.B;
    const area = `${line}L${p.x(Math.min(DAY_SECONDS, p.vx1 + 3600)).toFixed(1)},${bottom}L${p.x(Math.max(0, p.vx0 - 3600)).toFixed(1)},${bottom}Z`;
    const stops = steps.flatMap((s, i) => {
      const a = clamp(p.x(s.t) / p.W, 0, 1),
        b = clamp(p.x(i + 1 < steps.length ? steps[i + 1].t : DAY_SECONDS) / p.W, 0, 1);
      const col = heat(s.c);
      return [svg`<stop offset=${a} stop-color=${col}></stop>`, svg`<stop offset=${b} stop-color=${col}></stop>`];
    });
    const span = p.vx1 - p.vx0;
    const tickEvery = span <= 4 * 3600 ? 1800 : span <= 8 * 3600 ? 3600 : p.plotW < 320 ? 6 * 3600 : 3 * 3600;
    const ticks: number[] = [];
    for (let t = Math.ceil(p.vx0 / tickEvery) * tickEvery; t <= p.vx1; t += tickEvery) ticks.push(t);
    const yt: number[] = [];
    for (let c = Math.ceil(p.ylo); c <= p.yhi; c += p.yhi - p.ylo > 9 ? 3 : 2) yt.push(c);
    const g = this.drag;
    const isToday = d === this.live.weekday;
    const fade = this.sp.val("unfold", 1);

    return html`
      <div class="editor" style="opacity:${Math.min(1, fade * 1.6)}">
        <div class="ehead">
          <button class="icon" aria-label="Previous day" @click=${() => this.openDay((d + 6) % 7, d)}>‹</button>
          <h3>${DAY_NAMES[d]}</h3>
          <button class="icon" aria-label="Next day" @click=${() => this.openDay((d + 1) % 7, d)}>›</button>
          <span class="grow"></span>
          <button class="icon" aria-label="Close ${DAY_NAMES[d]}" @click=${() => this.openDay(null)}>✕</button>
        </div>
        <div
          class="plot"
          style="height:${p.H}px"
          @pointerdown=${this.bgDown}
          @pointerup=${this.bgUp}
          @pointercancel=${() => (this.bg = undefined)}
        >
          <svg width=${p.W} height=${p.H} aria-hidden="true">
            <defs>
              <linearGradient id="g${d}" x1="0" x2=${p.W} y1="0" y2="0" gradientUnits="userSpaceOnUse">${stops}</linearGradient>
              <clipPath id="c${d}"><rect x=${p.L} y="0" width=${p.plotW} height=${p.H}></rect></clipPath>
            </defs>
            ${ticks.map(
              (t) => svg`<line class="grid" x1=${p.x(t)} x2=${p.x(t)} y1=${p.T - 6} y2=${bottom}></line>
                <text class="tick" x=${p.x(t)} y=${p.H - 6} text-anchor=${t - p.vx0 < span * 0.03 ? "start" : p.vx1 - t < span * 0.03 ? "end" : "middle"}>${t >= DAY_SECONDS ? "24:00" : formatTime(t)}</text>`,
            )}
            ${yt.map(
              (c) => svg`<line class="grid h" x1=${p.L} x2=${p.W - p.R} y1=${p.y(c)} y2=${p.y(c)}></line>
                <text class="tick" x=${p.L - 6} y=${p.y(c) + 4} text-anchor="end">${c}°</text>`,
            )}
            <g clip-path="url(#c${d})"><path d=${area} fill="url(#g${d})" class="area"></path>
            <path d=${line} stroke="url(#g${d})" class="line"></path></g>
            ${isToday && this.live.seconds >= p.vx0 && this.live.seconds <= p.vx1
              ? svg`<line class="now" x1=${p.x(this.live.seconds)} x2=${p.x(this.live.seconds)} y1=${p.T - 10} y2=${bottom}></line>
                 <text class="nowt" x=${p.x(this.live.seconds) + 4} y=${p.T - 2}>now</text>`
              : nothing}
            ${this.ghost
              ? svg`<line class="ghostl" x1=${p.x(this.ghost.time)} x2=${p.x(this.ghost.time)} y1=${p.y(this.ghost.temp)} y2=${bottom}></line>`
              : nothing}
          </svg>
          ${repeat(
            steps.filter((s) => s.id !== "carry"),
            (s) => s.id,
            (s) => this.renderDot(s, p, day, g),
          )}
          ${this.ghost ? html`<div class="dot ghost" style="left:${p.x(this.ghost.time)}px;top:${p.y(this.ghost.temp)}px"><span></span></div>` : nothing}
        </div>
      </div>
    `;
  }

  private renderDot(s: { t: number; c: number; id: string; dying?: boolean }, p: ReturnType<LoupeScheduleCard["plot"]>, day: string, g: Drag | null) {
    const key = s.id.split(":")[1];
    const entry = this.working.days[day]?.[key];
    if (s.dying || !entry)
      return html`<div class="dot dying" style="left:${p.x(s.t)}px;top:${p.y(s.c)}px;--c:${heat(s.c)};opacity:${this.sp.val(`O${s.id}`, 0)}"><span></span></div>`;
    const dragging = g?.id === s.id;
    const shownTemp = dragging && g.op?.op === "set_temp" ? g.op.temp : tempOf(entry);
    const shownTime = dragging && g.op?.op === "move" ? g.op.time : entry.time;
    const twin = setpoints(this.working, day).filter((q) => q.entry.time === entry.time).length > 1;
    const cls = ["dot", this.sel === s.id ? "sel" : "", dragging ? "drag" : "", dragging && g.axis ? `ax-${g.axis}` : "", twin ? "twin" : ""].join(" ");
    return html`<button
      class=${cls}
      style="left:${p.x(s.t)}px;top:${p.y(s.c)}px;--c:${heat(shownTemp)}"
      role="slider"
      aria-roledescription="setpoint"
      aria-label="${formatTime(shownTime)}"
      aria-valuemin=${TEMP_MIN}
      aria-valuemax=${TEMP_MAX}
      aria-valuenow=${shownTemp}
      aria-valuetext="From ${formatTime(shownTime)}, ${spoken(shownTemp)}. Up and down change temperature, left and right move the time, Delete removes it."
      @pointerdown=${(e: PointerEvent) => this.down(e, day, key)}
      @pointermove=${this.move}
      @pointerup=${this.up}
      @pointercancel=${(e: PointerEvent) => this.up(e, true)}
      @lostpointercapture=${(e: PointerEvent) => this.up(e, true)}
      @keydown=${(e: KeyboardEvent) => this.dotKey(e, day, key)}
      @focus=${() => {
        if (this.sel !== s.id && !this.drag) {
          this.sel = s.id;
          this.ghost = null;
          this.requestUpdate();
        }
      }}
    >
      <span></span>
      <em class="bubble" aria-hidden="true"
        ><b>${formatTemp(shownTemp)}</b><small>${formatTime(shownTime)}</small></em
      >
    </button>`;
  }

  private renderInspector() {
    const open = this.open !== null;
    const s = this.selected();
    const d = this.open ?? 0;
    const twins = s ? setpoints(this.working, s.day).filter((q) => q.entry.time === s.entry.time) : [];
    const minus = this.hold(() => this.nudgeTemp(-0.5));
    const plus = this.hold(() => this.nudgeTemp(0.5));
    const earlier = this.hold(() => this.nudgeTime(-TIME_STEP));
    const later = this.hold(() => this.nudgeTime(TIME_STEP));
    const stepper = (temp: number, time: number) => html`
      <div class="steppers">
        <div class="stp" role="group" aria-label="Time">
          <button class="icon" aria-label="15 minutes earlier" @pointerdown=${earlier.down} @pointerup=${earlier.stop} @pointerleave=${earlier.stop} @pointercancel=${earlier.stop} @keydown=${earlier.key}>−</button>
          <span class="val">${formatTime(time)}</span>
          <button class="icon" aria-label="15 minutes later" @pointerdown=${later.down} @pointerup=${later.stop} @pointerleave=${later.stop} @pointercancel=${later.stop} @keydown=${later.key}>+</button>
        </div>
        <div class="stp temp" role="group" aria-label="Temperature" style="--c:${heat(temp)}">
          <button class="icon" aria-label="Half a degree cooler" @pointerdown=${minus.down} @pointerup=${minus.stop} @pointerleave=${minus.stop} @pointercancel=${minus.stop} @keydown=${minus.key}>−</button>
          <span class="val">${formatTemp(temp)}</span>
          <button class="icon" aria-label="Half a degree warmer" @pointerdown=${plus.down} @pointerup=${plus.stop} @pointerleave=${plus.stop} @pointercancel=${plus.stop} @keydown=${plus.key}>+</button>
        </div>
      </div>
    `;
    let body;
    if (this.ghost) {
      body = html`<p class="hint">New setpoint</p>
        ${stepper(this.ghost.temp, this.ghost.time)}
        <div class="acts">
          <button class="pill" @click=${() => ((this.ghost = null), this.requestUpdate())}>Cancel</button>
          <button class="pill primary" @click=${this.addGhost}>Add</button>
        </div>`;
    } else if (s && twins.length > 1) {
      body = html`<p class="hint warnp">
          ${twins.length} setpoints share ${formatTime(s.entry.time)} on ${DAY_NAMES[Number(s.day)]}. Keep one to edit this day.
        </p>
        <div class="acts">
          ${twins.map(
            (t) =>
              html`<button class="pill" style="--c:${heat(tempOf(t.entry))}" @click=${() => {
                for (const o of twins) if (o.key !== t.key) this.removeSp(o.day, o.key);
                this.sel = keyOf(t.day, t.key);
              }}>Keep ${formatTemp(entryTemp(t.entry))}</button>`,
          )}
        </div>`;
    } else if (s) {
      body = html`${stepper(tempOf(s.entry), s.entry.time)}
        <div class="acts">
          <button class="pill danger" @click=${() => this.removeSp()}>Delete</button>
          <button class="pill" @click=${() => ((this.sel = null), this.requestUpdate())}>Done</button>
        </div>`;
    } else if (this.copyTo) {
      body = html`<p class="hint">Copy ${DAY_NAMES[d]} to…</p>
        <div class="days" role="group" aria-label="Target days">
          ${DAY_SHORT.map((n, i) =>
            i === d
              ? nothing
              : html`<button
                  class="pill ${this.copyTo!.has(i) ? "on" : ""}"
                  aria-pressed=${this.copyTo!.has(i)}
                  @click=${() => {
                    this.copyTo!.has(i) ? this.copyTo!.delete(i) : this.copyTo!.add(i);
                    this.requestUpdate();
                  }}
                >${n}</button>`,
          )}
        </div>
        <div class="acts">
          <button class="pill" @click=${() => ((this.copyTo = null), this.requestUpdate())}>Cancel</button>
          <button class="pill primary" ?disabled=${!this.copyTo.size} @click=${this.applyCopy}>Copy</button>
        </div>`;
    } else {
      body = html`<p class="hint">
          Hold a dot and slide: up and down for temperature, sideways for time. Tap the chart to add one. Swipe to change day.
        </p>
        <div class="acts">
          <button class="pill" @click=${() => ((this.copyTo = new Set()), this.requestUpdate())}>Copy day to…</button>
          <button class="pill" @click=${() => this.ghostInLongest(d)}>Add setpoint</button>
        </div>`;
    }
    return html`<div class="fold ${open ? "in" : ""}"><div class="inspector">${open ? body : nothing}</div></div>`;
  }

  private renderReview() {
    const n = this.ops.length;
    const changes = n ? diff(this.base, this.working) : [];
    return html`
      <div class="fold ${n ? "in" : ""}">
        <div class="review ${this.sheet ? "sheet" : ""}">
          <div class="bar">
            <span class="count">${changes.length} change${changes.length === 1 ? "" : "s"}</span>
            <span class="grow"></span>
            <button class="pill" @click=${this.undo} ?disabled=${!n}>Undo</button>
            <button class="pill primary" aria-expanded=${this.sheet} @click=${() => ((this.sheet = !this.sheet), this.requestUpdate())}>
              ${this.sheet ? "Hide" : "Review"}
            </button>
          </div>
          <div class="fold ${this.sheet ? "in" : ""}">
            <div class="sheetbody">
              <ul>
                ${changes.map((c) => html`<li class=${c.kind}>${c.text}</li>`)}
              </ul>
              <p class="hint">Nothing is sent to the thermostat. This shows the request it would receive.</p>
              <div class="acts">
                <button class="pill danger" @click=${this.discard}>Discard all</button>
                <button class="pill primary" @click=${this.runPreview}>Preview request</button>
              </div>
              ${this.previewOut ? html`<pre tabindex="0" aria-label="Preview of the request">${this.previewOut}</pre>` : nothing}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  static styles = css`
    :host {
      display: block;
      --r: var(--ha-card-border-radius, 12px);
      --fg: var(--primary-text-color, #1c1c1c);
      --fg2: var(--secondary-text-color, #6b6b6b);
      --bg: var(--ha-card-background, var(--card-background-color, #fff));
      --line: var(--divider-color, rgba(127, 127, 127, 0.25));
      --acc: var(--primary-color, #03a9f4);
      --ease: cubic-bezier(0.22, 1.25, 0.36, 1); /* slight overshoot: the "Flash" pop */
      --ms: var(--motion-scale, 1);
      --dur: calc(var(--ms) * 460ms);
      font-family: var(--paper-font-body1_-_font-family, system-ui, sans-serif);
      color: var(--fg);
    }
    .card {
      background: var(--bg);
      border-radius: var(--r);
      box-shadow: var(--ha-card-box-shadow, none);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--line));
      padding: 12px;
      position: relative;
      overflow: hidden;
      -webkit-tap-highlight-color: transparent;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: 0;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--acc);
      outline-offset: 2px;
    }
    header {
      display: flex;
      align-items: flex-end;
      gap: 16px;
      padding: 4px 4px 12px;
      flex-wrap: wrap;
    }
    .now .big {
      font-size: 34px;
      font-weight: 300;
      letter-spacing: -1px;
      line-height: 1;
      display: block;
    }
    .lbl {
      font-size: 12px;
      color: var(--fg2);
      display: block;
      margin-top: 4px;
    }
    .goal {
      margin-left: auto;
      text-align: right;
    }
    .compact .goal {
      margin-left: 0;
      text-align: left;
    }
    .chip {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 13px;
      background: color-mix(in srgb, var(--c) 22%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 55%, transparent);
    }
    .ovr .chip {
      animation: breathe calc(var(--ms) * 2.4s) ease-in-out infinite;
    }
    @keyframes breathe {
      50% {
        box-shadow: inset 0 0 0 2px var(--c);
      }
    }
    .week {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .row {
      position: relative;
      transition: height var(--dur) var(--ease);
      overflow: hidden;
      border-radius: 10px;
    }
    .rowbtn {
      display: flex;
      align-items: stretch;
      width: 100%;
      height: 44px;
      padding: 0;
      gap: 8px;
      text-align: left;
      transition: height var(--dur) var(--ease);
    }
    .mini .rowbtn {
      height: 14px;
    }
    .dl {
      width: 44px;
      flex: none;
      font-size: 13px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 4px;
      color: var(--fg2);
      transition: opacity var(--dur);
    }
    .mini .dl {
      font-size: 10px;
    }
    i.dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--acc);
    }
    i.warn {
      font-style: normal;
      font-size: 11px;
      color: var(--error-color, #db4437);
      font-weight: 700;
    }
    .strip {
      flex: 1;
      display: flex;
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      transition: opacity var(--dur), transform var(--dur) var(--ease);
    }
    .open .dl {
      opacity: 0;
    }
    .open .strip {
      opacity: 0;
      transform: scaleY(0.2);
    }
    .blk {
      height: 100%;
      min-width: 0;
      flex-basis: 0;
      font-size: 11px;
      font-weight: 600;
      color: rgba(0, 0, 0, 0.62);
      display: flex;
      align-items: center;
      padding-left: 5px;
      overflow: hidden;
      white-space: nowrap;
      transition: flex-grow var(--dur) var(--ease), background-color var(--dur);
      box-shadow: inset -1px 0 0 var(--bg);
    }
    .nowline {
      position: absolute;
      top: -2px;
      bottom: -2px;
      width: 2px;
      margin-left: -1px;
      background: var(--fg);
      border-radius: 1px;
    }
    .rowbtn:hover .strip {
      filter: brightness(1.06);
    }
    .open .rowbtn {
      position: absolute;
      inset: 0 0 auto 0;
      pointer-events: none;
    }
    .editor {
      position: absolute;
      inset: 0;
    }
    .ehead {
      display: flex;
      align-items: center;
      height: 44px;
    }
    .ehead h3 {
      margin: 0 4px;
      font-size: 16px;
      font-weight: 500;
    }
    .grow {
      flex: 1;
    }
    .icon {
      min-width: 44px;
      height: 44px;
      border-radius: 22px;
      font-size: 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .icon:active {
      background: color-mix(in srgb, var(--fg) 10%, transparent);
    }
    .plot {
      position: relative;
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
    }
    svg {
      display: block;
      overflow: visible;
    }
    .grid {
      stroke: var(--line);
      stroke-width: 1;
    }
    .grid.h {
      stroke-dasharray: 2 4;
    }
    .tick {
      fill: var(--fg2);
      font-size: 10px;
      font-variant-numeric: tabular-nums;
    }
    .area {
      opacity: 0.28;
    }
    .line {
      fill: none;
      stroke-width: 3;
      stroke-linejoin: round;
    }
    .now {
      stroke: var(--fg);
      stroke-width: 1.5;
      stroke-dasharray: 3 3;
    }
    .nowt {
      fill: var(--fg);
      font-size: 10px;
    }
    .ghostl {
      stroke: var(--fg2);
      stroke-dasharray: 2 3;
    }
    /* Setpoint dots: 44 px hit area, small visual, swell into a bubble when held. */
    .plot .dot {
      position: absolute;
      width: 44px;
      height: 44px;
      margin: -22px 0 0 -22px;
      padding: 0;
      touch-action: none;
      display: grid;
      place-items: center;
      z-index: 1;
    }
    .plot .dot > span {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--c, var(--fg2));
      box-shadow: 0 0 0 3px var(--bg), 0 1px 4px 3px rgba(0, 0, 0, 0.18);
      transition: transform var(--dur) var(--ease), background-color calc(var(--dur) / 2);
    }
    .plot .dot.sel > span {
      transform: scale(1.35);
      box-shadow: 0 0 0 3px var(--bg), 0 0 0 5px var(--c);
    }
    .plot .dot:focus-visible {
      outline: none;
    }
    .plot .dot:focus-visible > span {
      outline: 2px solid var(--acc);
      outline-offset: 5px;
    }
    .plot .dot.drag {
      z-index: 3;
    }
    .plot .dot.drag > span {
      transform: scale(1.9);
    }
    .plot .dot.twin > span {
      box-shadow: 0 0 0 3px var(--bg), 4px -4px 0 0 var(--c), 4px -4px 0 3px var(--bg);
    }
    .plot .dot.ghost > span {
      background: transparent;
      box-shadow: 0 0 0 2px var(--fg2);
      animation: pop calc(var(--ms) * 380ms) var(--ease);
    }
    .plot .dot.dying {
      pointer-events: none;
    }
    @keyframes pop {
      from {
        transform: scale(0);
      }
    }
    .bubble {
      position: absolute;
      bottom: 40px;
      left: 50%;
      font-style: normal;
      background: var(--c);
      color: #fff;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      border-radius: 16px;
      padding: 6px 12px 5px;
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1.05;
      pointer-events: none;
      transform: translateX(-50%) translateY(12px) scale(0.3);
      transform-origin: 50% 100%;
      opacity: 0;
      transition: transform var(--dur) var(--ease), opacity calc(var(--dur) / 2), background-color calc(var(--dur) / 2);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
      white-space: nowrap;
    }
    .bubble b {
      font-size: 22px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .bubble small {
      font-size: 11px;
      opacity: 0.9;
      font-variant-numeric: tabular-nums;
    }
    .dot.drag .bubble {
      opacity: 1;
      transform: translateX(-50%) translateY(-8px) scale(1);
    }
    .dot.sel:not(.drag) .bubble {
      opacity: 1;
      transform: translateX(-50%) translateY(2px) scale(0.62);
    }
    .dot.ax-time .bubble small,
    .dot.ax-temp .bubble b {
      text-decoration: underline 2px;
      text-underline-offset: 3px;
    }
    /* Generic fold: grid 0fr -> 1fr animates to the content's natural height. */
    .fold {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows var(--dur) var(--ease), opacity var(--dur);
      opacity: 0;
    }
    .fold.in {
      grid-template-rows: 1fr;
      opacity: 1;
    }
    .fold > * {
      overflow: hidden;
      min-height: 0;
    }
    .inspector {
      padding: 0 2px;
    }
    .hint {
      font-size: 13px;
      color: var(--fg2);
      margin: 10px 2px 6px;
    }
    .warnp {
      color: var(--error-color, #db4437);
    }
    .steppers {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }
    .stp {
      display: flex;
      align-items: center;
      border-radius: 24px;
      background: color-mix(in srgb, var(--fg) 6%, transparent);
      flex: 1 1 160px;
      justify-content: space-between;
    }
    .stp.temp {
      background: color-mix(in srgb, var(--c) 22%, transparent);
    }
    .val {
      font-size: 20px;
      font-variant-numeric: tabular-nums;
      min-width: 64px;
      text-align: center;
    }
    .acts,
    .days {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
      padding: 10px 0 4px;
    }
    .days {
      justify-content: flex-start;
    }
    .pill {
      min-height: 44px;
      min-width: 44px;
      padding: 0 16px;
      border-radius: 22px;
      box-shadow: inset 0 0 0 1px var(--line);
      transition: background-color calc(var(--dur) / 2), transform calc(var(--dur) / 2) var(--ease);
    }
    .pill:active {
      transform: scale(0.95);
    }
    .pill[disabled] {
      opacity: 0.4;
    }
    .pill.primary,
    .pill.on {
      background: var(--acc);
      color: var(--text-primary-color, #fff);
      box-shadow: none;
    }
    .pill.danger {
      color: var(--error-color, #db4437);
    }
    .review {
      margin-top: 10px;
      border-top: 1px solid var(--line);
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
    }
    .count {
      font-size: 14px;
      font-weight: 500;
    }
    .sheetbody ul {
      margin: 8px 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .sheetbody li {
      padding: 4px 0;
    }
    .sheetbody li.added {
      color: var(--success-color, #43a047);
    }
    .sheetbody li.removed {
      color: var(--error-color, #db4437);
    }
    pre {
      font-size: 11px;
      max-height: 220px;
      overflow: auto;
      background: color-mix(in srgb, var(--fg) 6%, transparent);
      border-radius: 8px;
      padding: 8px;
      margin: 6px 0 0;
    }
    .toast {
      position: absolute;
      left: 12px;
      right: 12px;
      top: 12px;
      padding: 10px 14px;
      border-radius: 10px;
      background: var(--error-color, #db4437);
      color: #fff;
      font-size: 13px;
      transform: translateY(calc(-100% - 24px));
      visibility: hidden;
      transition: transform var(--dur) var(--ease), visibility 0s var(--dur);
      z-index: 5;
    }
    .toast.show {
      transform: none;
      visibility: visible;
      transition: transform var(--dur) var(--ease);
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        transition-duration: 0s !important;
        animation-duration: 0s !important;
        animation-iteration-count: 1 !important;
      }
    }
  `;
}

customElements.define("loupe-schedule-card", LoupeScheduleCard);
void reducedMotion;
