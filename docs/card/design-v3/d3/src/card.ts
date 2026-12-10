// "Rising ribbons": a week of colour bands that rise into an editable step chart.
// Prototype for design-v3/d3. Lit 3, no other runtime dependency; motion is ./springs.ts.
import { LitElement, html, svg, css, nothing, type TemplateResult } from "lit";
import * as M from "../../../../../frontend/src/model";
import { Springs } from "./springs";

type EditOp = M.EditOp;
type Schedule = M.Schedule;

export interface Live {
  now: M.ZonedNow;
  room?: number;
  target?: number;
  override?: boolean;
}

interface Item {
  id: string; // setpoint key, or "carry" for the period carried over from the previous day
  key?: string;
  t: number;
  v: number;
  a: number;
  dying: boolean;
  edited: boolean;
  clash: boolean;
  fan: number; // horizontal fan-out offset for setpoints sharing a time
}

interface Gesture {
  pid: number;
  day: number;
  key?: string;
  x0: number;
  y0: number;
  t0: number;
  v0: number;
  grab: number; // px between finger and bubble centre, kept during a time drag
  axis?: "t" | "v";
  k: number;
  crowd: boolean;
  touch: boolean;
  x: number;
  y: number;
}

const DAY = M.DAY_SECONDS;
const ROW = 44; // collapsed row = the 44 px touch target
const AXIS = 24;
const TOOLBAR = 60;
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const tempOf = (e: M.Entry) => M.displayTemp(M.entryTemp(e) ?? 20);
const fmtT = (v: number) => (Number.isInteger(v) ? `${v}°` : `${v.toFixed(1)}°`);

/** Temperature in force at `sec` on `day` (wrapping back over previous days). */
function tempAt(s: Schedule, day: number, sec: number): number {
  for (let k = 0; k < 8; k++) {
    const d = (((day - k) % 7) + 7) % 7;
    const sps = M.setpoints(s, String(d)).filter((x) => k > 0 || x.entry.time <= sec);
    if (sps.length) return tempOf(sps[sps.length - 1].entry);
  }
  return 20;
}

function clashKeys(s: Schedule, day: number): Set<string> {
  const seen = new Map<number, string[]>();
  for (const sp of M.setpoints(s, String(day))) seen.set(sp.entry.time, [...(seen.get(sp.entry.time) ?? []), sp.key]);
  return new Set([...seen.values()].filter((k) => k.length > 1).flat());
}

export class RisingRibbonsCard extends LitElement {
  // ---- inputs ----
  original: Schedule = { days: {} };
  live?: Live;
  title = "Heating";
  /** Produces the would-be request. In HA this calls the integration's preview service. */
  previewer: (ops: EditOp[], after: Schedule) => Promise<unknown> = async (ops) => ({ ops });

  // ---- state ----
  private ops: EditOp[] = [];
  private draft: EditOp | null = null;
  private open: number | null = null;
  private sel: { day: number; key: string } | null = null;
  private ghost: { day: number; time: number; temp: number } | null = null;
  private copyMode = false;
  private copyTo = new Set<number>();
  private g: Gesture | null = null;
  private lensOn = false;
  private trayOpen = false;
  private preview: { state: "idle" | "busy" | "done"; body?: string } = { state: "idle" };
  private armDiscard = false;
  private msg = "";
  private announce = "";
  private width = 360;
  private known = new Map<number, Set<string>>();
  private prevView: Schedule | null = null;
  private dying = new Map<string, { day: number; t: number; v: number }>();
  private sp = new Springs(() => this.requestUpdate());
  private ro = new ResizeObserver((e) => {
    const w = Math.round(e[0].contentRect.width);
    if (w && w !== this.width) {
      this.width = w;
      this.requestUpdate();
    }
  });
  private mq = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- HA card contract ----
  setConfig(c: { title?: string }) {
    if (c?.title) this.title = c.title;
  }
  getCardSize() {
    return 6;
  }

  connectedCallback() {
    super.connectedCallback();
    this.ro.observe(this);
    this.sp.reduced = this.mq.matches;
    this.mq.addEventListener("change", this.onMq);
    const slow = Number(new URLSearchParams(location.search).get("slow"));
    if (slow > 0) this.sp.slow = slow;
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.ro.disconnect();
    this.mq.removeEventListener("change", this.onMq);
  }
  private onMq = () => {
    this.sp.reduced = this.mq.matches;
    this.requestUpdate();
  };

  // ---- model ----
  private touchStamp(): M.Touch {
    return { touched_at: Math.floor(Date.now() / 1000), touched_by: 0, touched_tzo: this.live?.now.offset ?? 0 };
  }
  private _wKey: EditOp[] | null = null;
  private _w: Schedule = { days: {} };
  private get working(): Schedule {
    if (this._wKey !== this.ops) {
      this._w = M.applyOps(this.original, this.ops, this.touchStamp());
      this._wKey = this.ops;
    }
    return this._w;
  }
  private get view(): Schedule {
    if (!this.draft) return this.working;
    try {
      return M.applyOp(this.working, this.draft, this.touchStamp());
    } catch {
      return this.working;
    }
  }
  private tryOp(op: EditOp): boolean {
    try {
      M.applyOp(this.working, op, this.touchStamp());
      return true;
    } catch (e) {
      this.say((e as Error).message, true);
      return false;
    }
  }
  private commit(op: EditOp) {
    if (!this.tryOp(op)) return;
    const last = this.ops[this.ops.length - 1];
    const same = last && last.op === op.op && last.op !== "add" && last.op !== "delete" && last.day === op.day && "key" in last && "key" in op && last.key === op.key;
    this.ops = same ? [...this.ops.slice(0, -1), op] : [...this.ops, op];
    this.armDiscard = false;
    this.preview = { state: "idle" };
  }
  private say(text: string, error = false) {
    this.announce = text;
    this.msg = error ? text : "";
    if (error) setTimeout(() => ((this.msg = ""), this.requestUpdate()), 3200);
    this.requestUpdate();
  }

  // ---- layout ----
  private get cw() {
    return Math.max(160, this.width - 24 - 52);
  }
  private get chartH() {
    return Math.round(clamp(this.cw * 0.5, 190, 300));
  }
  private get narrow() {
    return this.width < 440;
  }
  private get podH() {
    return this.narrow ? 124 : 68;
  }
  private zoom(day: number): [number, number] {
    return this.open === day ? [this.sp.get("z0", 0), this.sp.get("z1", DAY)] : [0, DAY];
  }
  private pxPerStep(day: number) {
    const [a, b] = this.zoom(day);
    return (this.cw / (b - a)) * M.TIME_STEP;
  }
  private domain(): [number, number] {
    let lo = 99,
      hi = -99;
    for (let d = 0; d < 7; d++)
      for (const s of M.setpoints(this.view, String(d))) {
        const t = tempOf(s.entry);
        lo = Math.min(lo, t);
        hi = Math.max(hi, t);
      }
    if (lo > hi) [lo, hi] = [16, 22];
    return [Math.max(M.TEMP_MIN, Math.floor(lo) - 1), Math.min(M.TEMP_MAX, Math.ceil(hi) + 1)];
  }

  /** Sync every spring with the schedule in view; return animated items for a day. */
  private items(day: number, first: boolean): Item[] {
    const v = this.view;
    const d = String(day);
    const ids = new Set<string>();
    const orig = this.original.days?.[d] ?? {};
    const clash = clashKeys(v, day);
    const out: Item[] = [];
    const byTime = new Map<number, number>();
    const sps = M.setpoints(v, d);
    for (const s of sps) byTime.set(s.entry.time, (byTime.get(s.entry.time) ?? 0) + 1);
    const seenAt = new Map<number, number>();
    const known = this.known.get(day);
    const quick = { k: 900, c: 55 };
    for (const s of sps) {
      ids.add(s.key);
      const id = `${day}.${s.key}`;
      const isNew = !first && known && !known.has(s.key);
      const from = isNew && this.prevView ? tempAt(this.prevView, day, s.entry.time) : undefined;
      this.sp.to(`t${id}`, s.entry.time, { ...quick, eps: 2 });
      this.sp.to(`v${id}`, tempOf(s.entry), { ...quick, eps: 0.004 }, from);
      this.sp.to(`a${id}`, 1, { k: 300, c: 22 }, isNew ? 0 : undefined);
      const n = byTime.get(s.entry.time)!;
      const i = seenAt.get(s.entry.time) ?? 0;
      seenAt.set(s.entry.time, i + 1);
      out.push({
        id: s.key,
        key: s.key,
        t: this.sp.get(`t${id}`),
        v: this.sp.get(`v${id}`),
        a: this.sp.get(`a${id}`),
        dying: false,
        edited: orig[s.key] !== s.entry,
        clash: clash.has(s.key),
        fan: n > 1 ? (i - (n - 1) / 2) * 34 : 0,
      });
    }
    // Setpoints that disappeared (delete, undo, copy) melt into the period before them.
    if (known && !first)
      for (const k of known)
        if (!ids.has(k) && !this.dying.has(`${day}.${k}`)) {
          const id = `${day}.${k}`;
          const t = this.sp.get(`t${id}`);
          this.dying.set(id, { day, t, v: this.sp.get(`v${id}`) });
          this.sp.to(`v${id}`, tempAt(v, day, t));
          this.sp.to(`a${id}`, 0, { k: 300, c: 30, eps: 0.01 });
        }
    for (const [id, dd] of this.dying) {
      if (dd.day !== day) continue;
      const k = id.split(".")[1];
      if (ids.has(k)) {
        this.dying.delete(id);
        continue;
      }
      if (this.sp.get(`a${id}`) <= 0.01) {
        this.dying.delete(id);
        for (const p of "tva") this.sp.delete(`${p}${id}`);
        continue;
      }
      out.push({ id: `x${k}`, t: this.sp.get(`t${id}`), v: this.sp.get(`v${id}`), a: this.sp.get(`a${id}`), dying: true, edited: false, clash: false, fan: 0 });
    }
    this.known.set(day, ids);
    out.sort((a, b) => a.t - b.t || a.fan - b.fan);
    const carryT = tempAt(v, (day + 6) % 7, DAY);
    this.sp.to(`c${day}`, carryT, quick);
    out.unshift({ id: "carry", t: 0, v: this.sp.get(`c${day}`), a: 1, dying: false, edited: false, clash: false, fan: 0 });
    return out;
  }

  // ---- gestures ----
  private plotXY(e: PointerEvent, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  private bubblePos(day: number, it: Item, lohi: [number, number]) {
    const [z0, z1] = this.zoom(day);
    const x = ((it.t - z0) / (z1 - z0)) * this.cw + it.fan;
    return { x, y: this.Y(it.v, lohi, this.chartH) };
  }
  private Y(v: number, [lo, hi]: [number, number], H: number) {
    const top = 34,
      bot = H - 14;
    return top + ((hi - v) / (hi - lo)) * (bot - top);
  }
  private lastItems = new Map<number, Item[]>();
  private lohi: [number, number] = [16, 22];

  private nearest(day: number, x: number, y: number) {
    const its = (this.lastItems.get(day) ?? []).filter((i) => i.key && !i.dying);
    let best: Item | undefined,
      bd = 1e9,
      crowd = 0;
    for (const it of its) {
      const p = this.bubblePos(day, it, this.lohi);
      const d = Math.hypot(p.x - x, (p.y - y) * 0.8);
      if (Math.abs(p.x - x) < 30) crowd++;
      if (d < bd) (bd = d), (best = it);
    }
    return { it: bd <= 30 ? best : undefined, crowd: crowd >= 2 };
  }

  private onDown(e: PointerEvent, day: number) {
    if (this.open !== day || this.g) return;
    const el = e.currentTarget as HTMLElement;
    const { x, y } = this.plotXY(e, el);
    const { it, crowd } = this.nearest(day, x, y);
    const touch = e.pointerType !== "mouse";
    if (it) {
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
      const entry = this.working.days[String(day)][it.key!];
      const pos = this.bubblePos(day, it, this.lohi);
      this.g = { pid: e.pointerId, day, key: it.key, x0: x, y0: y, t0: entry.time, v0: tempOf(entry), grab: pos.x - it.fan - x, k: 0, crowd, touch, x, y };
    } else this.g = { pid: e.pointerId, day, x0: x, y0: y, t0: 0, v0: 0, grab: 0, k: 0, crowd, touch, x, y };
  }

  private onMove(e: PointerEvent) {
    const g = this.g;
    if (!g || e.pointerId !== g.pid || !g.key) return;
    const { x, y } = this.plotXY(e, e.currentTarget as HTMLElement);
    g.x = x;
    g.y = y;
    const dx = x - g.x0,
      dy = y - g.y0;
    const slop = g.touch ? 9 : 4;
    if (!g.axis) {
      if (Math.hypot(dx, dy) < slop) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "t" : "v";
      this.sp.to("ro", 1, { k: 500, c: 30 }, 0);
      if (g.axis === "t" && this.pxPerStep(g.day) < 12) this.lens(g.day, g.t0, g.x0 + g.grab);
      this.ghost = null;
    }
    const d = String(g.day);
    if (g.axis === "v") {
      // Detents: one 0.5 °C step per `gain` px, with hysteresis so a resting finger never flickers.
      const gain = g.touch ? 22 : 14;
      const raw = (g.y0 - y) / gain;
      const H = 0.2;
      let k = g.k;
      while (raw > k + 0.5 + H) k++;
      while (raw < k - 0.5 - H) k--;
      const temp = clamp(g.v0 + k * M.TEMP_STEP, M.TEMP_MIN, M.TEMP_MAX);
      k = (temp - g.v0) / M.TEMP_STEP;
      if (k !== g.k) navigator.vibrate?.(4);
      g.k = k;
      this.draft = k === 0 ? null : { op: "set_temp", day: d, key: g.key, temp };
    } else {
      const [z0, z1] = this.zoom(g.day);
      const [lo, hi] = M.moveBounds(this.working, d, g.key);
      const t = clamp(M.snapTime(z0 + ((x + g.grab) / this.cw) * (z1 - z0)), lo, hi);
      if (t !== (this.draft && this.draft.op === "move" ? this.draft.time : g.t0)) navigator.vibrate?.(4);
      this.draft = t === g.t0 ? null : { op: "move", day: d, key: g.key, time: t };
    }
    if (this.draft && !this.tryOp(this.draft)) this.draft = null;
    this.requestUpdate();
  }

  private onUp(e: PointerEvent, cancel = false) {
    const g = this.g;
    if (!g || e.pointerId !== g.pid) return;
    this.g = null;
    this.sp.to("ro", 0, { k: 500, c: 40 });
    if (cancel) {
      this.draft = null;
      if (this.lensOn && !this.sel) this.unlens();
      return this.requestUpdate();
    }
    if (g.key && g.axis) {
      if (this.draft) {
        const op = this.draft;
        this.draft = null;
        this.commit(op);
        this.say(op.op === "set_temp" ? `${fmtT(op.temp)}` : `Moved to ${M.formatTime((op as { time: number }).time)}`);
      }
      if (this.lensOn && !this.sel) this.unlens();
      return this.requestUpdate();
    }
    const moved = Math.hypot(g.x - g.x0, g.y - g.y0) > 10;
    if (moved) return;
    // Taps. Crowded spot on a narrow card: magnify first, choose second.
    if (g.crowd && this.pxPerStep(g.day) < 12) {
      const [z0, z1] = this.zoom(g.day);
      this.lens(g.day, z0 + (g.x0 / this.cw) * (z1 - z0), g.x0);
      this.say("Zoomed in. Tap a setpoint.");
      return;
    }
    if (g.key) return this.select(g.day, g.key);
    const [z0, z1] = this.zoom(g.day);
    const time = M.snapTime(z0 + (g.x0 / this.cw) * (z1 - z0));
    this.sel = null;
    this.ghost = { day: g.day, time, temp: tempAt(this.working, g.day, time) };
    this.sp.to(`q${g.day}`, 1, { k: 260, c: 28 });
    this.sp.to("ga", 1, { k: 400, c: 22 }, 0);
    this.say(`New setpoint at ${M.formatTime(time)}. Adjust, then Add.`);
    this.requestUpdate();
  }

  private lens(day: number, anchorT: number, anchorX: number) {
    const W = (this.cw / 18) * M.TIME_STEP;
    if (W >= DAY) return;
    const z0 = clamp(anchorT - (anchorX / this.cw) * W, 0, DAY - W);
    this.sp.to("z0", z0, { k: 260, c: 30, eps: 2 });
    this.sp.to("z1", z0 + W, { k: 260, c: 30, eps: 2 });
    this.lensOn = true;
  }
  private unlens() {
    this.sp.to("z0", 0, { k: 220, c: 30, eps: 2 });
    this.sp.to("z1", DAY, { k: 220, c: 30, eps: 2 });
    this.lensOn = false;
  }

  private select(day: number, key: string) {
    this.sel = { day, key };
    this.ghost = null;
    this.sp.to(`q${day}`, 1, { k: 260, c: 28 });
    const e = this.working.days[String(day)][key];
    if (this.narrow && this.pxPerStep(day) < 12) {
      const [z0, z1] = this.zoom(day);
      this.lens(day, e.time, ((e.time - z0) / (z1 - z0)) * this.cw);
    }
    this.say(`${M.DAY_NAMES[day]} ${M.formatTime(e.time)}, ${fmtT(tempOf(e))}`);
    this.requestUpdate();
    this.updateComplete.then(() => (this.renderRoot.querySelector(".pod button") as HTMLElement | null)?.focus({ preventScroll: true }));
  }
  private closePod(day: number) {
    const key = this.sel?.key;
    this.sel = null;
    this.ghost = null;
    this.sp.to(`q${day}`, 0, { k: 300, c: 34 });
    if (this.lensOn) this.unlens();
    this.requestUpdate();
    if (key) this.updateComplete.then(() => (this.renderRoot.querySelector(`.bub[data-key="${key}"]`) as HTMLElement | null)?.focus({ preventScroll: true }));
  }

  private toggleDay(day: number) {
    const opening = this.open !== day;
    if (this.open !== null) this.closePod(this.open);
    this.open = opening ? day : null;
    this.copyMode = false;
    this.sp.jump("z0", 0);
    this.sp.jump("z1", DAY);
    this.sp.to("z0", 0);
    this.sp.to("z1", DAY);
    this.lensOn = false;
    this.say(opening ? `${M.DAY_NAMES[day]} open. Tap a setpoint to edit or an empty spot to add one.` : `${M.DAY_NAMES[day]} closed`);
    this.requestUpdate();
  }

  // ---- keyboard on a bubble ----
  private onKey(e: KeyboardEvent, day: number, key: string) {
    const d = String(day);
    const entry = this.working.days[d]?.[key];
    if (!entry) return;
    let op: EditOp | null = null;
    const big = e.shiftKey;
    switch (e.key) {
      case "ArrowUp":
      case "ArrowDown": {
        const t = clamp(tempOf(entry) + (e.key === "ArrowUp" ? 1 : -1) * (big ? 1 : M.TEMP_STEP), M.TEMP_MIN, M.TEMP_MAX);
        op = { op: "set_temp", day: d, key, temp: t };
        break;
      }
      case "ArrowLeft":
      case "ArrowRight": {
        const [lo, hi] = M.moveBounds(this.working, d, key);
        const t = clamp(entry.time + (e.key === "ArrowRight" ? 1 : -1) * (big ? 3600 : M.TIME_STEP), lo, hi);
        if (t !== entry.time) op = { op: "move", day: d, key, time: t };
        break;
      }
      case "Delete":
      case "Backspace":
        op = { op: "delete", day: d, key };
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        return this.select(day, key);
      case "Escape":
        return this.closePod(day);
      default:
        return;
    }
    e.preventDefault();
    if (op) {
      this.commit(op);
      const n = this.working.days[d]?.[key];
      this.say(n ? `${M.formatTime(n.time)}, ${fmtT(tempOf(n))}` : "Setpoint deleted");
    }
  }

  // ---- pod actions ----
  private nudge(dt: number, dv: number) {
    if (this.ghost) {
      const gh = this.ghost;
      this.ghost = { ...gh, time: clamp(gh.time + dt, 0, DAY - M.TIME_STEP), temp: clamp(gh.temp + dv, M.TEMP_MIN, M.TEMP_MAX) };
      this.say(`${M.formatTime(this.ghost.time)}, ${fmtT(this.ghost.temp)}`);
      return;
    }
    if (!this.sel) return;
    const d = String(this.sel.day);
    const e = this.working.days[d][this.sel.key];
    if (dv) this.commit({ op: "set_temp", day: d, key: this.sel.key, temp: clamp(tempOf(e) + dv, M.TEMP_MIN, M.TEMP_MAX) });
    if (dt) {
      const [lo, hi] = M.moveBounds(this.working, d, this.sel.key);
      const t = clamp(e.time + dt, lo, hi);
      if (t !== e.time) this.commit({ op: "move", day: d, key: this.sel.key, time: t });
      else this.say(`Can't pass the neighbouring setpoint`, true);
    }
    const n = this.working.days[d][this.sel.key];
    this.say(`${M.formatTime(n.time)}, ${fmtT(tempOf(n))}`);
  }
  private addGhost() {
    const gh = this.ghost!;
    const op: EditOp = { op: "add", day: String(gh.day), time: gh.time, temp: gh.temp };
    if (!this.tryOp(op)) return;
    this.commit(op);
    const key = M.setpoints(this.working, String(gh.day)).find((s) => s.entry.time === gh.time)?.key;
    this.ghost = null;
    this.say(`Added ${M.formatTime(gh.time)} at ${fmtT(gh.temp)}`);
    if (key) this.select(gh.day, key);
  }
  private remove(day: number, key: string) {
    this.commit({ op: "delete", day: String(day), key });
    this.say("Setpoint deleted");
    this.closePod(day);
  }
  private applyCopy(from: number) {
    const ops = M.copyDayOps(this.working, String(from), [...this.copyTo].map(String));
    try {
      M.applyOps(this.working, ops, this.touchStamp());
    } catch (e) {
      return this.say((e as Error).message, true);
    }
    this.ops = [...this.ops, ...ops];
    this.say(`Copied ${M.DAY_NAMES[from]} to ${[...this.copyTo].map((d) => M.DAY_SHORT[d]).join(", ")}`);
    this.copyMode = false;
    this.copyTo = new Set();
    this.preview = { state: "idle" };
  }
  private undo() {
    this.ops = this.ops.slice(0, -1);
    this.sel = null;
    this.ghost = null;
    this.preview = { state: "idle" };
    this.say("Undone");
  }
  private discard() {
    if (!this.armDiscard) {
      this.armDiscard = true;
      return this.requestUpdate();
    }
    this.ops = [];
    this.armDiscard = false;
    this.trayOpen = false;
    this.sel = null;
    this.preview = { state: "idle" };
    this.say("All changes discarded");
  }
  private async runPreview() {
    this.preview = { state: "busy" };
    this.requestUpdate();
    const res = await this.previewer(this.ops, this.working);
    // One op per line: readable on a phone, still valid JSON.
    const body = JSON.stringify(res, (k, v) => (k === "ops" ? "§OPS§" : v), 2).replace('"§OPS§"', "[\n" + this.ops.map((o) => "    " + JSON.stringify(o)).join(",\n") + "\n  ]");
    this.preview = { state: "done", body };
    this.say("Preview ready");
  }

  // ---- render ----
  protected render() {
    const first = !this.prevView;
    const lohi = this.domain();
    this.sp.to("lo", lohi[0], { eps: 0.01 });
    this.sp.to("hi", lohi[1], { eps: 0.01 });
    this.lohi = [this.sp.get("lo"), this.sp.get("hi")];
    const rows = [0, 1, 2, 3, 4, 5, 6].map((d) => {
      this.sp.to(`p${d}`, this.open === d ? 1 : 0, { k: 240, c: 28 });
      if (this.open !== d) this.sp.to(`q${d}`, 0);
      const its = this.items(d, first);
      this.lastItems.set(d, its);
      return this.row(d, its);
    });
    this.prevView = this.view;
    const changes = M.diff(this.original, this.working);
    this.sp.to("tray", changes.length ? 1 : 0, { k: 320, c: 30 });
    return html`
      <ha-card>
        ${this.header()}
        ${this.msg ? html`<div class="toast" role="status">${this.msg}</div>` : nothing}
        <div class="week" role="list" aria-label="Weekly schedule">${rows}</div>
        ${this.tray(changes)}
        <div class="sr" aria-live="polite">${this.announce}</div>
      </ha-card>
    `;
  }

  private header() {
    const l = this.live;
    if (!l) return html`<div class="head"><h2>${this.title}</h2></div>`;
    const { weekday, seconds } = l.now;
    const per = M.periods(this.working, weekday, 1).find((p) => p.start <= seconds && seconds < p.end);
    const next = M.periods(this.working, weekday, 2).find((p) => p.start > seconds);
    const sched = per ? tempOf(per.entry) : undefined;
    return html`<div class="head">
      <div>
        <h2>${this.title}</h2>
        <div class="sub">
          ${l.override
            ? html`<span class="chip warn" title="Someone changed the temperature on the device or in an app">Manual ${fmtT(l.target ?? 0)}</span>
                <span>schedule says ${sched !== undefined ? fmtT(sched) : "–"}${next ? html`, resumes ${M.formatTime(next.start)}` : nothing}</span>`
            : html`<span>Heating to <b>${sched !== undefined ? fmtT(sched) : "–"}</b></span>${next
                  ? html`<span> · ${fmtT(tempOf(next.entry))} at ${M.formatTime(next.start % DAY)}</span>`
                  : nothing}`}
        </div>
      </div>
      ${l.room !== undefined ? html`<div class="room" aria-label="Room temperature ${l.room} degrees"><span>${l.room.toFixed(1)}</span><small>°C now</small></div>` : nothing}
    </div>`;
  }

  /** One warm hue, intensity = temperature: theme-native in light and dark, no muddy midpoint. */
  private color(v: number, min = 18) {
    const [lo, hi] = this.lohi;
    const p = clamp((v - lo) / (hi - lo), 0, 1);
    return `color-mix(in srgb, var(--rr-warm) ${Math.round(min + (100 - min) * p)}%, var(--rr-tint))`;
  }

  private row(day: number, its: Item[]): TemplateResult {
    const p = this.sp.get(`p${day}`);
    const q = this.sp.get(`q${day}`);
    const open = this.open === day;
    const H = this.chartH;
    const plotH = lerp(ROW, H, p);
    const cw = this.cw;
    const [z0, z1] = this.zoom(day);
    const X = (t: number) => ((t - z0) / (z1 - z0)) * cw;
    const ribTop = 10,
      ribBot = ROW - 10;
    const top = (v: number) => lerp(ribTop, this.Y(v, this.lohi, H), p);
    const bot = lerp(ribBot, H, p);
    const today = this.live?.now.weekday === day;
    const rects: TemplateResult[] = [];
    let path = "";
    for (let i = 0; i < its.length; i++) {
      const it = its[i];
      const x0 = Math.max(0, X(it.t));
      const x1 = Math.min(cw, i + 1 < its.length ? X(its[i + 1].t) : X(DAY));
      if (x1 <= x0) continue;
      const y = top(it.v);
      rects.push(svg`<rect x=${x0} y=${y} width=${x1 - x0 + 0.5} height=${Math.max(0, bot - y)} fill=${this.color(it.v)} opacity=${lerp(1, 0.6, p)}/>`);
      path += `${path ? "L" : "M"}${x0},${y}L${x1},${y}`;
      if (p < 0.5 && x1 - x0 > 34 && this.width >= 420 && !it.dying)
        rects.push(svg`<text x=${(x0 + x1) / 2} y=${ROW / 2 + 4} class="bandtxt" opacity=${1 - p * 2}>${Math.round(it.v * 2) / 2}</text>`);
    }
    // The original line, dashed, once a day has been edited.
    let orig: TemplateResult | typeof nothing = nothing;
    if (p > 0.05 && this.working.days[String(day)] !== this.original.days[String(day)]) {
      const segs = M.periods(this.original, day, 1);
      let d = "";
      for (const s of segs) {
        const y = this.Y(tempOf(s.entry), this.lohi, H);
        d += `M${clamp(X(s.start), 0, cw)},${y}L${clamp(X(s.end), 0, cw)},${y}`;
      }
      orig = svg`<path d=${d} class="orig" opacity=${p}/>`;
    }
    const nowX = today ? X(this.live!.now.seconds) : -1;
    const ticks: TemplateResult[] = [];
    if (p > 0.02) {
      const span = (z1 - z0) / 3600;
      const step = [1, 2, 3, 6].find((h) => (cw / span) * h >= 46) ?? 6;
      for (let h = Math.ceil(z0 / 3600 / step) * step; h * 3600 <= z1; h += step) {
        const x = X(h * 3600);
        ticks.push(svg`<line x1=${x} x2=${x} y1=${28} y2=${H} class="grid" opacity=${p}/>`);
      }
    }
    const bubbles =
      p > 0.05
        ? its
            .filter((i) => i.key || i.dying)
            .map((it) => {
              const { x, y } = this.bubblePos(day, it, this.lohi);
              const yy = lerp(ROW / 2, y, p);
              if (x < -30 || x > cw + 30) return nothing;
              const selected = this.sel?.day === day && this.sel.key === it.key;
              const dragging = this.g?.key === it.key && this.g.day === day && !!this.g.axis;
              const e = it.key ? this.view.days[String(day)][it.key] : undefined;
              const label = e ? `${M.formatTime(e.time)}, ${fmtT(tempOf(e))}${it.clash ? ", clashes with another setpoint at the same time" : ""}${it.edited ? ", changed" : ""}` : "";
              return html`<button
                class="bub ${selected ? "sel" : ""} ${dragging ? "drag" : ""} ${it.edited ? "edited" : ""} ${it.clash ? "clash" : ""}"
                data-key=${it.key ?? ""}
                tabindex=${open && it.key ? 0 : -1}
                aria-hidden=${it.dying ? "true" : "false"}
                aria-label=${label}
                aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Delete Enter"
                style="transform:translate(${x - 22}px,${yy - 22}px) scale(${lerp(0.4, 1, p) * it.a});opacity:${Math.min(1, p * 1.6) * it.a};--c:${this.color(it.v, 45)}"
                @keydown=${(ev: KeyboardEvent) => it.key && this.onKey(ev, day, it.key)}
              >
                <span>${fmtT(Math.round(it.v * 2) / 2)}</span>
              </button>`;
            })
        : nothing;
    let ghost: TemplateResult | typeof nothing = nothing;
    if (this.ghost?.day === day && p > 0.5) {
      const ga = this.sp.get("ga");
      const gx = X(this.ghost.time),
        gy = this.Y(this.ghost.temp, this.lohi, H);
      ghost = html`<div class="ghostline" style="transform:translateX(${gx}px);opacity:${ga}"></div>
        <div class="bub ghost" style="transform:translate(${gx - 22}px,${gy - 22}px) scale(${ga})"><span>+${fmtT(this.ghost.temp)}</span></div>`;
    }
    // Floating read-out above the finger: the finger hides the bubble, this doesn't.
    let readout: TemplateResult | typeof nothing = nothing;
    const ro = this.sp.get("ro");
    if (this.g?.day === day && this.g.key && ro > 0.01) {
      const e = this.view.days[String(day)][this.g.key];
      const t = this.g.axis === "t";
      const bx = X(e.time);
      readout = html`<div class="readout" style="transform:translate(${clamp(bx, 40, cw - 40) - 50}px, ${Math.max(-6, this.Y(tempOf(e), this.lohi, H) - 96)}px) scale(${ro});opacity:${ro}">
        <b>${t ? M.formatTime(e.time) : fmtT(tempOf(e))}</b><small>${t ? fmtT(tempOf(e)) : M.formatTime(e.time)}</small>
      </div>`;
    }
    const podContent = open && (this.sel || this.ghost) ? this.pod(day, X) : nothing;
    const belowH = p * (AXIS + TOOLBAR) + q * this.podH;
    const zoomed = open && (z0 > 1 || z1 < DAY - 1);
    return html`<div class="row ${open ? "open" : ""} ${today ? "today" : ""}" role="listitem" style="--p:${p}">
      <button class="day" aria-expanded=${open} aria-controls="plot${day}" @click=${() => this.toggleDay(day)}>
        <span>${M.DAY_SHORT[day]}</span>${today ? html`<i class="dot" aria-label="today"></i>` : nothing}
      </button>
      <div class="main">
        <div
          id="plot${day}"
          class="plot"
          style="height:${plotH}px"
          @click=${() => !open && this.toggleDay(day)}
          @pointerdown=${(e: PointerEvent) => this.onDown(e, day)}
          @pointermove=${(e: PointerEvent) => this.onMove(e)}
          @pointerup=${(e: PointerEvent) => this.onUp(e)}
          @pointercancel=${(e: PointerEvent) => this.onUp(e, true)}
          @lostpointercapture=${(e: PointerEvent) => this.g?.key && this.onUp(e, true)}
        >
          <svg width=${cw} height=${plotH} aria-hidden="true">
            <defs><clipPath id="clip${day}"><rect x="0" y=${lerp(ribTop, 0, p)} width=${cw} height=${plotH} rx=${lerp(7, 10, p)}/></clipPath></defs>
            <g clip-path="url(#clip${day})">
              ${ticks}${rects}
              <path d=${path} class="step" opacity=${p}/>
              ${orig}
            </g>
            ${today ? svg`<line x1=${nowX} x2=${nowX} y1=${lerp(4, 22, p)} y2=${lerp(ROW - 4, H, p)} class="now"/>` : nothing}
            ${today && p > 0.3 ? svg`<text x=${nowX} y=${16} class="nowtxt" opacity=${p}>now</text>` : nothing}
          </svg>
          ${bubbles}${ghost}${readout}
          ${zoomed && p > 0.9
            ? html`<button class="mini zoomout" @pointerdown=${(e: Event) => e.stopPropagation()} @click=${() => (this.unlens(), this.requestUpdate())}>⤢ 24 h</button>`
            : nothing}
        </div>
        ${p > 0.01
          ? html`<div class="below" style="height:${belowH}px">
              <svg class="axis" width=${cw} height=${AXIS} aria-hidden="true" style="opacity:${p}">
                ${this.axisLabels(z0, z1, X)}
              </svg>
              <div class="podwrap" style="height:${q * this.podH}px;opacity:${q}">${podContent}</div>
              <div class="toolbar" style="opacity:${p}">${open ? this.toolbar(day) : nothing}</div>
            </div>`
          : nothing}
      </div>
    </div>`;
  }

  private axisLabels(z0: number, z1: number, X: (t: number) => number) {
    const span = (z1 - z0) / 3600;
    const step = [1, 2, 3, 6].find((h) => (this.cw / span) * h >= 46) ?? 6;
    const out: TemplateResult[] = [];
    for (let h = Math.ceil(z0 / 3600 / step) * step; h * 3600 <= z1; h += step) {
      const x = X(h * 3600);
      if (x < 12 || x > this.cw - 12) continue;
      out.push(svg`<text x=${x} y="15">${String(h % 24).padStart(2, "0")}</text>`);
    }
    return out;
  }

  private pod(day: number, X: (t: number) => number) {
    const d = String(day);
    const gh = this.ghost;
    const e = this.sel ? this.working.days[d]?.[this.sel.key] : undefined;
    if (!gh && !e) return nothing;
    const time = gh ? gh.time : e!.time;
    const temp = gh ? gh.temp : tempOf(e!);
    const caret = clamp(X(time), 14, this.cw - 14);
    const clash = e && clashKeys(this.working, day).has(this.sel!.key);
    if (clash) {
      const twins = M.setpoints(this.working, d).filter((s) => s.entry.time === e!.time);
      return html`<div class="pod" role="group" aria-label="Clashing setpoints" style="--caret:${caret}px">
        <p>Two setpoints start at ${M.formatTime(e!.time)}; the thermostat can only honour one. Keep:</p>
        <div class="btns">
          ${twins.map(
            (t) => html`<button class="pill" @click=${() => {
              for (const o of twins) if (o.key !== t.key) this.remove(day, o.key);
            }}>${fmtT(tempOf(t.entry))}</button>`,
          )}
          <button class="icon" aria-label="Close" @click=${() => this.closePod(day)}>✕</button>
        </div>
      </div>`;
    }
    const until = gh ? undefined : M.periods(this.working, day, 1).find((p) => p.key === this.sel!.key && p.day === d);
    return html`<div class="pod ${gh ? "new" : ""} ${this.narrow ? "narrow" : ""}" role="group" aria-label=${gh ? "New setpoint" : `Setpoint ${M.formatTime(time)}`} style="--caret:${caret}px">
      <div class="stepper" role="group" aria-label="Temperature">
        <button class="icon" aria-label="Cooler by half a degree" @click=${() => this.nudge(0, -M.TEMP_STEP)}>−</button>
        <output aria-live="off">${fmtT(temp)}</output>
        <button class="icon" aria-label="Warmer by half a degree" @click=${() => this.nudge(0, M.TEMP_STEP)}>+</button>
      </div>
      <div class="stepper" role="group" aria-label="Start time">
        <button class="icon" aria-label="15 minutes earlier" @click=${() => this.nudge(-M.TIME_STEP, 0)}>‹</button>
        <output>${M.formatTime(time)}${until ? html`<small>–${M.formatTime(until.end)}</small>` : nothing}</output>
        <button class="icon" aria-label="15 minutes later" @click=${() => this.nudge(M.TIME_STEP, 0)}>›</button>
      </div>
      <div class="btns">
        ${gh
          ? html`<button class="pill primary" @click=${() => this.addGhost()}>Add</button>`
          : html`<button class="icon danger" aria-label="Delete this setpoint" @click=${() => this.remove(day, this.sel!.key)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z" fill="currentColor"/></svg>
            </button>`}
        <button class="icon" aria-label=${gh ? "Cancel" : "Done"} @click=${() => this.closePod(day)}>${gh ? "✕" : "✓"}</button>
      </div>
    </div>`;
  }

  private toolbar(day: number) {
    if (this.copyMode)
      return html`<div class="copy" role="group" aria-label="Copy ${M.DAY_NAMES[day]} to">
        <span class="lbl">Copy to</span>
        <div class="chips">
          ${M.DAY_SHORT.map((n, i) =>
            i === day
              ? nothing
              : html`<button class="chip ${this.copyTo.has(i) ? "on" : ""}" aria-pressed=${this.copyTo.has(i)} @click=${() => {
                  this.copyTo.has(i) ? this.copyTo.delete(i) : this.copyTo.add(i);
                  this.requestUpdate();
                }}>${n}</button>`,
          )}
        </div>
        <button class="pill primary" ?disabled=${!this.copyTo.size} @click=${() => this.applyCopy(day)}>Copy</button>
        <button class="icon" aria-label="Cancel copy" @click=${() => ((this.copyMode = false), this.requestUpdate())}>✕</button>
      </div>`;
    return html`<div class="tools">
      <button class="icon" aria-label="Previous day, ${M.DAY_NAMES[(day + 6) % 7]}" @click=${() => this.toggleDay((day + 6) % 7)}>‹</button>
      ${this.narrow ? nothing : html`<span class="dname">${M.DAY_NAMES[day]}</span>`}
      <button class="icon" aria-label="Next day, ${M.DAY_NAMES[(day + 1) % 7]}" @click=${() => this.toggleDay((day + 1) % 7)}>›</button>
      <span class="grow"></span>
      <button class="pill" @click=${() => ((this.copyMode = true), this.requestUpdate())}>Copy day…</button>
    </div>`;
  }

  private tray(changes: M.Change[]) {
    const t = this.sp.get("tray");
    if (t < 0.01 && !changes.length) return nothing;
    return html`<div class="tray" style="transform:translateY(${(1 - t) * 24}px);opacity:${t}">
      <div class="bar">
        <button class="pill ghostbtn" aria-expanded=${this.trayOpen} @click=${() => ((this.trayOpen = !this.trayOpen), this.requestUpdate())}>
          <b>${changes.length}</b> change${changes.length === 1 ? "" : "s"} <span class="chev ${this.trayOpen ? "up" : ""}">⌄</span>
        </button>
        <span class="grow"></span>
        <button class="icon" aria-label="Undo" ?disabled=${!this.ops.length} @click=${() => this.undo()}>↶</button>
        <button class="pill primary" @click=${() => ((this.trayOpen = true), this.runPreview())}>Preview</button>
      </div>
      <div class="fold ${this.trayOpen ? "on" : ""}">
        <div>
          <ul>
            ${changes.map((c) => html`<li class=${c.kind}>${c.text}</li>`)}
          </ul>
          <div class="trayrow">
            <button class="pill ${this.armDiscard ? "danger" : ""}" @click=${() => this.discard()}>${this.armDiscard ? "Tap again to discard" : "Discard all"}</button>
          </div>
          ${this.preview.state !== "idle"
            ? html`<div class="preview">
                <div class="ptitle">Would-be request <small>(preview only — nothing is sent to the thermostat)</small></div>
                ${this.preview.state === "busy" ? html`<div class="busy">Asking Home Assistant…</div>` : html`<pre>${this.preview.body}</pre>`}
              </div>`
            : nothing}
        </div>
      </div>
    </div>`;
  }

  static styles = css`
    :host {
      display: block;
      --rr-warm: var(--state-climate-heat-color, #ff8100);
      --rr-cool: var(--state-climate-cool-color, #2b9af9);
      --rr-fg: var(--primary-text-color, #212121);
      --rr-fg2: var(--secondary-text-color, #727272);
      --rr-bg: var(--card-background-color, var(--ha-card-background, #fff));
      --rr-line: var(--divider-color, rgba(0, 0, 0, 0.12));
      --rr-accent: var(--primary-color, #03a9f4);
      --rr-err: var(--error-color, #db4437);
      --rr-tint: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
      color: var(--rr-fg);
      font-family: var(--paper-font-body1_-_font-family, inherit);
      -webkit-tap-highlight-color: transparent;
    }
    ha-card {
      display: block;
      background: var(--rr-bg);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--rr-line));
      padding: 12px 12px 4px;
      overflow: clip;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
      padding: 4px 4px 12px;
    }
    h2 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 500;
    }
    .sub {
      color: var(--rr-fg2);
      font-size: 0.9rem;
      margin-top: 2px;
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      align-items: center;
    }
    .sub b {
      color: var(--rr-fg);
      font-weight: 600;
    }
    .room {
      text-align: right;
      line-height: 1;
    }
    .room span {
      font-size: 2rem;
      font-weight: 300;
    }
    .room small {
      display: block;
      color: var(--rr-fg2);
      font-size: 0.75rem;
    }
    .chip {
      border-radius: 99px;
      padding: 2px 10px;
      font-size: 0.8rem;
      background: color-mix(in srgb, var(--rr-fg) 8%, transparent);
    }
    .chip.warn {
      background: color-mix(in srgb, var(--rr-warm) 22%, transparent);
      color: var(--rr-fg);
      font-weight: 600;
    }
    .row {
      display: flex;
      gap: 8px;
      margin-bottom: 4px;
    }
    .day {
      flex: 0 0 44px;
      height: 44px;
      border: 0;
      background: none;
      color: var(--rr-fg2);
      font: inherit;
      font-size: 0.85rem;
      border-radius: 8px;
      cursor: pointer;
      position: relative;
      padding: 0;
    }
    .row.today .day {
      color: var(--rr-fg);
      font-weight: 700;
    }
    .row.open .day {
      color: var(--rr-accent);
      font-weight: 700;
    }
    .dot {
      position: absolute;
      left: 50%;
      bottom: 6px;
      width: 4px;
      height: 4px;
      margin-left: -2px;
      border-radius: 50%;
      background: var(--rr-accent);
    }
    .main {
      flex: 1;
      min-width: 0;
    }
    .plot {
      position: relative;
      cursor: pointer;
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
    }
    .row.open .plot {
      cursor: crosshair;
    }
    .plot > svg {
      display: block;
      overflow: visible;
    }
    .bandtxt {
      font-size: 11px;
      text-anchor: middle;
      fill: var(--rr-fg);
      font-weight: 600;
      pointer-events: none;
    }
    .step {
      fill: none;
      stroke: var(--rr-fg);
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .orig {
      fill: none;
      stroke: var(--rr-fg2);
      stroke-width: 1.5;
      stroke-dasharray: 4 4;
    }
    .grid {
      stroke: var(--rr-line);
    }
    .now {
      stroke: var(--rr-accent);
      stroke-width: 2;
    }
    .nowtxt {
      fill: var(--rr-accent);
      font-size: 10px;
      text-anchor: middle;
      font-weight: 700;
    }
    .axis {
      display: block;
    }
    .axis text {
      fill: var(--rr-fg2);
      font-size: 11px;
      text-anchor: middle;
      font-variant-numeric: tabular-nums;
    }
    .bub {
      position: absolute;
      left: 0;
      top: 0;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      background: none;
      display: grid;
      place-items: center;
      touch-action: none;
      cursor: grab;
      font: inherit;
      color: var(--rr-fg);
      will-change: transform;
      outline: none;
    }
    .bub span {
      min-width: 38px;
      height: 26px;
      padding: 0 5px;
      box-sizing: border-box;
      border-radius: 13px;
      display: grid;
      place-items: center;
      font-size: 12.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      background: var(--rr-bg);
      border: 2.5px solid var(--c);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      transition: transform 0.18s cubic-bezier(0.3, 1.5, 0.5, 1), box-shadow 0.18s;
    }
    .bub.edited span::after {
      content: "";
      position: absolute;
      margin: -24px 0 0 34px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--rr-accent);
      border: 1.5px solid var(--rr-bg);
    }
    .bub.clash span {
      border-style: dashed;
      border-color: var(--rr-err);
    }
    .bub.sel span,
    .bub:focus-visible span {
      background: var(--c);
      color: #fff;
      text-shadow: 0 0 2px rgba(0, 0, 0, 0.4);
    }
    .bub:focus-visible span {
      outline: 3px solid var(--rr-accent);
      outline-offset: 2px;
    }
    .bub.drag span {
      transform: scale(1.25);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3);
      cursor: grabbing;
    }
    .bub.ghost {
      pointer-events: none;
    }
    .bub.ghost span {
      border-style: dashed;
      border-color: var(--rr-accent);
      color: var(--rr-accent);
    }
    .ghostline {
      position: absolute;
      top: 28px;
      bottom: 0;
      left: 0;
      border-left: 2px dashed var(--rr-accent);
      pointer-events: none;
    }
    .readout {
      position: absolute;
      left: 0;
      top: 0;
      width: 100px;
      height: 56px;
      border-radius: 16px;
      background: var(--rr-fg);
      color: var(--rr-bg);
      display: grid;
      place-content: center;
      text-align: center;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
      transform-origin: 50% 100%;
      z-index: 3;
    }
    .readout b {
      font-size: 1.35rem;
      font-variant-numeric: tabular-nums;
    }
    .readout small {
      font-size: 0.72rem;
      opacity: 0.75;
    }
    .below {
      overflow: hidden;
    }
    .podwrap {
      overflow: hidden;
    }
    .pod {
      position: relative;
      margin: 8px 0 4px;
      padding: 8px;
      border-radius: 14px;
      background: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      align-items: center;
      box-sizing: border-box;
    }
    .pod::before {
      content: "";
      position: absolute;
      top: -6px;
      left: calc(var(--caret) - 6px);
      border: 6px solid transparent;
      border-top: 0;
      border-bottom-color: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
    }
    .pod.narrow {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 4px;
    }
    .pod.narrow .btns {
      grid-column: 2;
      grid-row: 1 / span 2;
      flex-direction: column;
      justify-self: end;
    }
    .pod p {
      margin: 0 4px;
      font-size: 0.85rem;
      flex: 1 1 100%;
    }
    .stepper {
      display: flex;
      align-items: center;
    }
    .stepper output {
      min-width: 64px;
      text-align: center;
      font-size: 1.15rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      display: flex;
      flex-direction: column;
      line-height: 1.1;
    }
    .stepper output small {
      font-size: 0.7rem;
      color: var(--rr-fg2);
      font-weight: 400;
    }
    .btns {
      display: flex;
      gap: 4px;
      margin-left: auto;
      align-items: center;
    }
    button.icon,
    button.pill {
      min-width: 44px;
      height: 44px;
      border-radius: 22px;
      border: 0;
      font: inherit;
      font-size: 1.15rem;
      color: var(--rr-fg);
      background: color-mix(in srgb, var(--rr-fg) 8%, transparent);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    button.pill {
      white-space: nowrap;
      padding: 0 16px;
      font-size: 0.92rem;
      font-weight: 500;
    }
    button.primary {
      background: var(--rr-accent);
      color: var(--text-primary-color, #fff);
    }
    button.danger {
      color: var(--rr-err);
    }
    button.pill.danger {
      background: var(--rr-err);
      color: #fff;
    }
    button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    button:focus-visible {
      outline: 3px solid var(--rr-accent);
      outline-offset: 2px;
    }
    .mini.zoomout {
      position: absolute;
      right: 0;
      top: 0;
      height: 32px;
      padding: 0 10px;
      border-radius: 16px;
      border: 0;
      font: inherit;
      font-size: 0.8rem;
      background: var(--rr-fg);
      color: var(--rr-bg);
      cursor: pointer;
      z-index: 2;
    }
    .mini.zoomout::after {
      content: "";
      position: absolute;
      inset: -6px;
    }
    .tools,
    .copy {
      display: flex;
      align-items: center;
      gap: 6px;
      height: ${TOOLBAR}px;
      box-sizing: border-box;
      padding: 8px 0;
    }
    .dname {
      font-weight: 600;
      min-width: 6.5em;
      text-align: center;
    }
    .grow {
      flex: 1;
    }
    .copy .lbl {
      font-size: 0.85rem;
      color: var(--rr-fg2);
      white-space: nowrap;
    }
    .chips {
      display: flex;
      gap: 4px;
      overflow-x: auto;
      flex: 1;
      scrollbar-width: none;
    }
    .copy .chip {
      height: 44px;
      min-width: 44px;
      padding: 0 8px;
      border: 0;
      font: inherit;
      color: var(--rr-fg);
      cursor: pointer;
    }
    .copy .chip.on {
      background: var(--rr-accent);
      color: var(--text-primary-color, #fff);
    }
    .tray {
      position: sticky;
      bottom: 0;
      margin: 8px -12px 0;
      padding: 4px 12px 8px;
      background: var(--rr-bg);
      border-top: 1px solid var(--rr-line);
      z-index: 4;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ghostbtn {
      background: none !important;
    }
    .chev {
      display: inline-block;
      transition: transform 0.25s;
    }
    .chev.up {
      transform: rotate(180deg);
    }
    .fold {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 0.32s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    .fold.on {
      grid-template-rows: 1fr;
    }
    .fold > div {
      overflow: hidden;
    }
    .fold ul {
      list-style: none;
      margin: 4px 0;
      padding: 0;
      font-size: 0.88rem;
      font-variant-numeric: tabular-nums;
    }
    .fold li {
      padding: 6px 4px;
      border-bottom: 1px solid var(--rr-line);
    }
    .fold li.added::before {
      content: "＋ ";
      color: var(--rr-accent);
    }
    .fold li.removed::before {
      content: "－ ";
      color: var(--rr-err);
    }
    .fold li.changed::before {
      content: "● ";
      color: var(--rr-warm);
    }
    .trayrow {
      display: flex;
      justify-content: flex-end;
      padding: 6px 0;
    }
    .preview {
      border-radius: 12px;
      background: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
      padding: 8px 10px;
      margin-bottom: 6px;
    }
    .ptitle {
      font-weight: 600;
      font-size: 0.85rem;
    }
    .ptitle small {
      font-weight: 400;
      color: var(--rr-fg2);
    }
    pre {
      white-space: pre-wrap;
      word-break: break-word;
      margin: 6px 0 0;
      font-size: 11px;
      max-height: 220px;
      overflow: auto;
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .toast {
      color: var(--rr-err);
      font-size: 0.85rem;
      padding: 0 4px 8px;
    }
    @media (prefers-reduced-motion: reduce) {
      .fold,
      .chev,
      .bub span {
        transition: none;
      }
    }
  `;

}

customElements.define("rising-ribbons-card", RisingRibbonsCard);
