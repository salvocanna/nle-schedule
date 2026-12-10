// "Ribbons & Ladder": a weekly heating schedule card.
// Week = seven temperature ribbons. Tap a day: its ribbon unfolds into a vertical ladder,
// one rung per period, where each rung has two handles of its own: a time pill (drag
// up/down) and a temperature bubble (drag sideways). Both move in detents, never faster
// than one step per 14 px of finger travel.
import { LitElement, html, css, nothing, svg, unsafeCSS } from "lit";
import * as M from "../../../../../../frontend/src/model";
import { measure, flip, growHeight, enter, reducedMotion, SNAPPY } from "./motion";

interface Item {
  id: string; day: number; key?: string;
  time: number; temp: number;
  time0?: number; temp0?: number;
  isNew?: boolean; deleted?: boolean;
}
interface Period { id: string; item: Item; start: number; end: number; carried: boolean }
export interface Live { room?: number; target?: number; override?: boolean; weekday: number; seconds: number }
interface HassLike { callService?: (d: string, s: string, data: unknown, target?: unknown, notify?: boolean, ret?: boolean) => Promise<any> }

const STEP_PX_TEMP = 14; // minimum finger travel per 0.5 °C
const STEP_PX_TIME = 12; // finger travel per 15 min
const DEAD = 6; // px before a press becomes a drag

/** Diverging ramp around a mild 18 °C: blue below, amber to red above, near-neutral in between. */
export const tempColor = (t: number) => {
  const f = Math.max(-1, Math.min(1, (t - 18) / 4.5)), a = Math.abs(f);
  const h = f < 0 ? 240 : 75 - 45 * f;
  return `oklch(${(0.8 - 0.08 * a).toFixed(3)} ${(0.035 + 0.14 * a).toFixed(3)} ${h.toFixed(0)})`;
};
const fmtRoom = (t: number) => `${t.toFixed(1)}°`;
const fmtT = (t: number) => M.formatTemp(t);
const fmtH = (s: number) => M.formatTime(s);
const durText = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? (m ? `${h} h ${m}` : `${h} h`) : `${m} min`;
};

export class ScheduleRibbons extends LitElement {
  static properties = {
    schedule: { attribute: false }, live: { attribute: false }, hass: { attribute: false },
    _items: { state: true }, _open: { state: true }, _sel: { state: true }, _drag: { state: true },
    _tray: { state: true }, _preview: { state: true }, _busy: { state: true }, _say: { state: true },
  };
  schedule?: M.Schedule;
  live?: Live;
  hass?: HassLike;
  _items: Item[] = [];
  _open: number | null = null;
  _sel: string | null = null;
  _drag: { id: string; kind: "temp" | "time" } | null = null;
  _tray = false;
  _preview: string | null = null;
  _busy = false;
  _say = "";
  private _base?: M.Schedule;
  private _seq = 0;
  private _dragged = false;
  private tap(id: string) {
    if (this._dragged) { this._dragged = false; return; }
    this.select(id);
  }

  willUpdate(ch: Map<string, unknown>) {
    if (ch.has("schedule") && this.schedule && this.schedule !== this._base) {
      this._base = this.schedule;
      const items: Item[] = [];
      for (let d = 0; d < 7; d++)
        for (const sp of M.setpoints(this.schedule, String(d))) {
          const t = M.entryTemp(sp.entry) ?? 0;
          items.push({ id: `${d}.${sp.key}`, day: d, key: sp.key, time: sp.entry.time, temp: t, time0: sp.entry.time, temp0: t });
        }
      this._items = items;
    }
  }

  // ---------- derived ----------
  private live_(d: number) {
    return this._items.filter((i) => i.day === d && !i.deleted).sort((a, b) => a.time - b.time || (a.key ?? "").localeCompare(b.key ?? ""));
  }
  private periods(d: number): Period[] {
    const own = this.live_(d);
    let prev: Item | undefined;
    for (let k = 1; k <= 7 && !prev; k++) { const l = this.live_((d - k + 7) % 7); prev = l[l.length - 1]; }
    if (!prev && own.length) prev = own[own.length - 1];
    const out: Period[] = [];
    if (prev && (!own.length || own[0].time > 0)) out.push({ id: `${d}|c`, item: prev, start: 0, end: own[0]?.time ?? M.DAY_SECONDS, carried: true });
    own.forEach((it, i) => out.push({ id: `${d}|${it.id}`, item: it, start: it.time, end: own[i + 1]?.time ?? M.DAY_SECONDS, carried: false }));
    return out;
  }
  private domain(): [number, number] {
    const ts = this._items.filter((i) => !i.deleted).map((i) => M.displayTemp(i.temp));
    let lo = Math.floor(Math.min(...ts)) - 1, hi = Math.ceil(Math.max(...ts)) + 1;
    if (hi - lo < 6) { const c = (hi + lo) / 2; lo = Math.floor(c - 3); hi = lo + 6; }
    return [Math.max(M.TEMP_MIN, lo), Math.min(M.TEMP_MAX, hi)];
  }
  private conflicts(d: number): Item[][] {
    const by = new Map<number, Item[]>();
    for (const it of this.live_(d)) by.set(it.time, [...(by.get(it.time) ?? []), it]);
    return [...by.values()].filter((g) => g.length > 1);
  }
  private changed(it: Item) {
    return it.isNew || it.deleted || it.time !== it.time0 || M.displayTemp(it.temp) !== M.displayTemp(it.temp0!) || it.temp !== it.temp0;
  }
  /** The edit as the four model operations, ordered so each is valid when applied. */
  ops(): M.EditOp[] {
    const ops: M.EditOp[] = [];
    for (let d = 0; d < 7; d++) {
      const day = String(d), mine = this._items.filter((i) => i.day === d);
      for (const i of mine) if (i.deleted && i.key) ops.push({ op: "delete", day, key: i.key });
      const moves = mine.filter((i) => !i.deleted && i.key && i.time !== i.time0);
      moves.filter((i) => i.time > i.time0!).sort((a, b) => b.time0! - a.time0!).forEach((i) => ops.push({ op: "move", day, key: i.key!, time: i.time }));
      moves.filter((i) => i.time < i.time0!).sort((a, b) => a.time0! - b.time0!).forEach((i) => ops.push({ op: "move", day, key: i.key!, time: i.time }));
      for (const i of mine) if (!i.deleted && i.key && i.temp !== i.temp0) ops.push({ op: "set_temp", day, key: i.key, temp: i.temp });
      for (const i of mine) if (!i.deleted && i.isNew) ops.push({ op: "add", day, time: i.time, temp: i.temp });
    }
    return ops;
  }
  /** Human list of changes, from the items (model.diff pairs a delete and a later add that reuse a key). */
  private changes(): { kind: string; text: string }[] {
    return this._items.filter((i) => this.changed(i)).sort((a, b) => a.day - b.day || (a.time0 ?? a.time) - (b.time0 ?? b.time)).map((i) => {
      const d = M.DAY_SHORT[i.day];
      if (i.isNew) return { kind: "added", text: `${d} ${fmtH(i.time)} ${fmtT(i.temp)}, new` };
      if (i.deleted) return { kind: "removed", text: `${d} ${fmtH(i.time0!)} ${fmtT(i.temp0!)}, removed` };
      const parts = [i.time !== i.time0 ? `${fmtH(i.time0!)} → ${fmtH(i.time)}` : fmtH(i.time)];
      if (i.temp !== i.temp0) parts.push(`${fmtT(i.temp0!)} → ${fmtT(i.temp)}`);
      return { kind: "changed", text: `${d} ${parts.join(", ")}` };
    });
  }
  /** Validate by applying the ops with the shared model, exactly as the integration would. */
  private result(): { changes: { kind: string; text: string }[]; error?: string } {
    const ops = this.ops();
    if (!ops.length || !this._base) return { changes: [] };
    try {
      M.applyOps(this._base, ops, { touched_at: 0, touched_by: 0, touched_tzo: 0 });
      return { changes: this.changes() };
    } catch (e) {
      return { changes: this.changes(), error: (e as Error).message };
    }
  }

  // ---------- edits ----------
  private patch(id: string, p: Partial<Item>) {
    this._items = this._items.map((i) => (i.id === id ? { ...i, ...p } : i));
    this._preview = null;
  }
  private bounds(it: Item): [number, number] {
    const l = this.live_(it.day).filter((i) => i.id !== it.id);
    const before = l.filter((i) => i.time < it.time || (i.time === it.time && i.id < it.id)).pop();
    const after = l.find((i) => i.time > it.time || (i.time === it.time && i.id > it.id));
    return [before ? before.time + M.TIME_STEP : 0, after ? after.time - M.TIME_STEP : M.DAY_SECONDS - M.TIME_STEP];
  }
  private setTemp(it: Item, t: number) {
    const v = M.snapTemp(t);
    if (v === M.displayTemp(it.temp)) return;
    // Back on the original displayed value: restore the raw stored float, so no op is emitted.
    this.patch(it.id, { temp: it.temp0 !== undefined && v === M.displayTemp(it.temp0) ? it.temp0 : v });
    this.tick();
    this.announce(it.id);
  }
  private setTime(it: Item, s: number) {
    const [lo, hi] = this.bounds(it);
    const v = Math.min(hi, Math.max(lo, M.snapTime(s)));
    if (v === it.time) return;
    this.patch(it.id, { time: v });
    this.tick();
    this.announce(it.id);
  }
  private tick() { try { navigator.vibrate?.(4); } catch { /* iOS */ } }
  private announce(id: string) {
    const it = this._items.find((i) => i.id === id);
    if (it) this._say = `${M.DAY_NAMES[it.day]}, from ${fmtH(it.time)}, ${fmtT(it.temp)}`;
  }
  private async remove(it: Item) {
    const row = this.renderRoot.querySelector<HTMLElement>(`[data-row="${it.id}"]`);
    if (row && !reducedMotion())
      await row.animate([{ height: `${row.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" }).finished;
    if (it.isNew) this._items = this._items.filter((i) => i.id !== it.id);
    else this.patch(it.id, { deleted: true });
    this._sel = null;
    this._say = `Removed the ${fmtH(it.time)} setpoint`;
  }
  private async split(p: Period) {
    const mid = M.snapTime((p.start + p.end) / 2);
    if (mid <= p.start || mid >= p.end) return;
    const it: Item = { id: `n${++this._seq}`, day: this._open!, time: mid, temp: M.displayTemp(p.item.temp), isNew: true };
    this._items = [...this._items, it];
    this._sel = it.id;
    this._preview = null;
    await this.updateComplete;
    const row = this.renderRoot.querySelector<HTMLElement>(`[data-row="${it.id}"]`);
    if (row) { growHeight(row, 0, SNAPPY); enter(row.querySelectorAll(".time,.bubble")); }
    this._say = `Added a setpoint at ${fmtH(mid)}, ${fmtT(it.temp)}. Adjust it below.`;
  }
  private keep(group: Item[], winner: Item) {
    for (const i of group) if (i !== winner) this.patch(i.id, { deleted: true });
    this._say = `Kept ${fmtT(winner.temp)} at ${fmtH(winner.time)}`;
  }
  private discard() {
    this._items = this._items.filter((i) => !i.isNew).map((i) => ({ ...i, time: i.time0!, temp: i.temp0!, deleted: false }));
    this._tray = false; this._preview = null; this._sel = null;
  }

  // ---------- open / select with motion ----------
  private async toggleDay(d: number) {
    const was = this._open, next = was === d ? null : d;
    const touched = [was, next].filter((x): x is number => x !== null);
    const root = this.renderRoot;
    const rects = measure(root);
    const hs = new Map(touched.map((x) => [x, root.querySelector<HTMLElement>(`[data-day="${x}"]`)!.getBoundingClientRect().height]));
    this._open = next; this._sel = null;
    await this.updateComplete;
    for (const x of touched) {
      const sec = root.querySelector<HTMLElement>(`[data-day="${x}"]`)!;
      growHeight(sec, hs.get(x)!);
      flip(sec, rects, { stagger: 22 });
    }
    if (next !== null) {
      const sec = root.querySelector<HTMLElement>(`[data-day="${next}"]`)!;
      enter(sec.querySelectorAll(".time,.bubble,.dur"), 28);
      sec.querySelector(".head")?.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
    }
  }
  private async select(id: string | null) {
    const prev = this._sel;
    this._sel = prev === id ? null : id;
    if (!this._sel) return;
    await this.updateComplete;
    const lens = this.renderRoot.querySelector<HTMLElement>(".lens");
    if (lens) { growHeight(lens, 0, SNAPPY); enter(lens.querySelectorAll(".ctl"), 24, "translateY(-6px)"); }
  }

  // ---------- drag ----------
  private press(e: PointerEvent, it: Item, kind: "temp" | "time") {
    if (e.button !== 0) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const track = el.closest(".row")?.querySelector<HTMLElement>(".track");
    const [lo, hi] = this.domain();
    const pxPerStep = track ? Math.max(STEP_PX_TEMP, (track.clientWidth * 0.82) / ((hi - lo) / M.TEMP_STEP)) : STEP_PX_TEMP;
    const x0 = e.clientX, y0 = e.clientY, t0 = M.displayTemp(it.temp), s0 = it.time;
    let dragging = false;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!dragging) {
        if (Math.hypot(dx, dy) < DEAD) return;
        dragging = true;
        this._drag = { id: it.id, kind };
      }
      const cur = this._items.find((i) => i.id === it.id)!;
      if (kind === "temp") this.setTemp(cur, t0 + Math.round(dx / pxPerStep) * M.TEMP_STEP);
      else this.setTime(cur, s0 + Math.round(dy / STEP_PX_TIME) * M.TIME_STEP);
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      this._drag = null;
      this._dragged = dragging; // the click that follows selects only if this was a tap

    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }
  private key(e: KeyboardEvent, it: Item, kind: "temp" | "time") {
    const k = e.key;
    let used = true;
    if (kind === "temp") {
      const t = M.displayTemp(it.temp);
      if (k === "ArrowRight" || k === "ArrowUp") this.setTemp(it, t + M.TEMP_STEP);
      else if (k === "ArrowLeft" || k === "ArrowDown") this.setTemp(it, t - M.TEMP_STEP);
      else if (k === "PageUp") this.setTemp(it, t + 1);
      else if (k === "PageDown") this.setTemp(it, t - 1);
      else used = false;
    } else {
      if (k === "ArrowDown" || k === "ArrowRight") this.setTime(it, it.time + M.TIME_STEP);
      else if (k === "ArrowUp" || k === "ArrowLeft") this.setTime(it, it.time - M.TIME_STEP);
      else if (k === "PageDown") this.setTime(it, it.time + 3600);
      else if (k === "PageUp") this.setTime(it, it.time - 3600);
      else used = false;
    }
    if (k === "Delete" || k === "Backspace") { this.remove(it); used = true; }
    if (used) e.preventDefault();
  }

  private async previewRequest() {
    const ops = this.ops();
    this._busy = true;
    try {
      const r = await this.hass?.callService?.("nle_schedule", "preview_edit", { ops }, undefined, false, true);
      this._preview = JSON.stringify(r?.response ?? r ?? { ops }, null, 2);
    } catch (e) {
      this._preview = `Preview failed: ${(e as Error).message}`;
    }
    this._busy = false;
    await this.updateComplete;
    const pre = this.renderRoot.querySelector<HTMLElement>(".preview");
    if (pre) growHeight(pre, 0);
  }

  // ---------- render ----------
  render() {
    if (!this._items.length) return html`<div class="card"><p class="muted">No schedule.</p></div>`;
    const res = this.result();
    const n = this._items.filter((i) => this.changed(i)).length;
    return html`<div class="card">
      ${this.renderHeader()}
      <div class="week">
        <div class="head axis" aria-hidden="true"><span class="dname"></span><span class="ticks">${[0, 6, 12, 18, 24].map((h) => html`<span style="left:${(h / 24) * 100}%">${String(h).padStart(2, "0")}</span>`)}</span><span class="slot"></span><span class="chev"></span></div>
        ${[0, 1, 2, 3, 4, 5, 6].map((d) => this.renderDay(d))}
      </div>
      ${n || this._tray ? this.renderTray(n, res) : nothing}
      <div class="sr" aria-live="polite">${this._say}</div>
    </div>`;
  }

  private renderHeader() {
    const l = this.live;
    const sched = l ? this.periods(l.weekday).find((p) => p.start <= l.seconds && l.seconds < p.end) : undefined;
    return html`<header>
      <div class="title">Heating<span class="muted"> · week</span></div>
      ${l ? html`<div class="now">
        <span class="room" title="Room temperature">${l.room !== undefined ? fmtRoom(l.room) : "–"}</span>
        <span class="tgt">${l.override
          ? html`<span class="chip warn" title="Someone changed the temperature against the schedule">Manual ${fmtT(l.target!)} · schedule says ${sched ? fmtT(sched.item.temp) : "–"}</span>`
          : html`heating to <b>${fmtT(l.target ?? sched?.item.temp ?? NaN)}</b>${sched ? html` until ${fmtH(sched.end % M.DAY_SECONDS)}` : nothing}`}</span>
      </div>` : nothing}
    </header>`;
  }

  private renderDay(d: number) {
    const open = this._open === d;
    const ps = this.periods(d);
    const conf = this.conflicts(d);
    const dirty = this._items.some((i) => i.day === d && this.changed(i));
    const temps = ps.map((p) => M.displayTemp(p.item.temp));
    const today = this.live?.weekday === d;
    return html`<section class="day ${open ? "open" : ""} ${today ? "today" : ""}" data-day=${d}>
      <button class="head" aria-expanded=${open} aria-controls="lad${d}" @click=${() => this.toggleDay(d)}
        aria-label="${M.DAY_NAMES[d]}, ${ps.filter((p) => !p.carried).length} setpoints, ${fmtT(Math.min(...temps))} to ${fmtT(Math.max(...temps))}${conf.length ? ", needs attention" : ""}${dirty ? ", edited" : ""}">
        <span class="dname">${open ? M.DAY_NAMES[d] : M.DAY_SHORT[d]}${dirty ? html`<i class="dot" aria-hidden="true"></i>` : nothing}</span>
        ${open
          ? html`<span class="range muted">${fmtT(Math.min(...temps))} – ${fmtT(Math.max(...temps))}</span>`
          : html`<span class="ribbon" aria-hidden="true">
              ${ps.map((p) => html`<span class="seg" data-flip=${p.id} style="left:${(p.start / M.DAY_SECONDS) * 100}%;width:${((p.end - p.start) / M.DAY_SECONDS) * 100}%;background:${tempColor(M.displayTemp(p.item.temp))}"></span>`)}
              ${today && this.live ? html`<span class="needle" style="left:${(this.live.seconds / M.DAY_SECONDS) * 100}%"></span>` : nothing}
            </span>`}
        <span class="slot" aria-hidden="true">${conf.length ? html`<span class="chip warn">!</span>` : nothing}</span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`}</svg>
      </button>
      ${open ? this.renderLadder(d, ps, conf) : nothing}
    </section>`;
  }

  private renderLadder(d: number, ps: Period[], conf: Item[][]) {
    const [lo, hi] = this.domain();
    const pct = (t: number) => 14 + ((M.displayTemp(t) - lo) / (hi - lo)) * 80;
    const sel = ps.find((p) => !p.carried && p.item.id === this._sel);
    const l = this.live;
    return html`<div class="ladder ${sel ? "has-lens" : ""}" id="lad${d}" role="group" aria-label="${M.DAY_NAMES[d]} setpoints">
      ${conf.map((g) => html`<div class="conflict" role="alert">
        <p><b>${g.length} setpoints share ${fmtH(g[0].time)}.</b> The thermostat can only follow one. Which should stay?</p>
        <div class="btns">${g.map((it) => html`<button class="pill" @click=${() => this.keep(g, it)} style="--c:${tempColor(M.displayTemp(it.temp))}">Keep ${fmtT(it.temp)}</button>`)}</div>
      </div>`)}
      <div class="rows">
      ${ps.map((p, idx) => {
        const it = p.item, dur = p.end - p.start, isSel = it.id === this._sel && !p.carried;
        const dragging = this._drag?.id === it.id && !p.carried ? this._drag.kind : null;
        const nowHere = l && l.weekday === d && p.start <= l.seconds && l.seconds < p.end;
        const h = p.carried ? 44 : Math.round(52 + Math.min(8, dur / 3600) * 6);
        const t = M.displayTemp(it.temp);
        const edited = !p.carried && this.changed(it);
        return html`<div class="row ${p.carried ? "carried" : ""} ${isSel ? "sel" : ""} ${dragging ? `drag-${dragging}` : ""}" data-row=${p.carried ? `c${d}` : it.id} style="--h:${h}px">
          ${p.carried
            ? html`<span class="time static" title="Carried over from the previous day">00:00</span>`
            : html`<button class="time" role="slider" aria-label="Start time" aria-valuemin=${this.bounds(it)[0]} aria-valuemax=${this.bounds(it)[1]}
                aria-valuenow=${it.time} aria-valuetext="from ${fmtH(it.time)}" aria-keyshortcuts="ArrowUp ArrowDown PageUp PageDown Delete"
                @pointerdown=${(e: PointerEvent) => this.press(e, it, "time")} @click=${() => this.tap(it.id)} @keydown=${(e: KeyboardEvent) => this.key(e, it, "time")}>
                ${dragging === "time" ? html`<span class="call tcall" aria-hidden="true">${fmtH(it.time)}<small>${durText(dur)} at ${fmtT(t)}</small></span>` : nothing}<svg viewBox="0 0 8 14" aria-hidden="true">${svg`<path d="M4 1v12M1 4l3-3 3 3M1 10l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.3"/>`}</svg>${fmtH(it.time)}</button>`}
          <div class="track" @click=${(e: Event) => { if (!p.carried && e.target === e.currentTarget) this.select(it.id); }}>
            <div class="bar ${edited ? "edited" : ""}" data-flip=${p.id} style="width:${pct(it.temp)}%;background:${tempColor(t)}">
              ${edited && !it.isNew && it.temp0 !== undefined ? html`<i class="ghost" style="width:${(pct(it.temp0) / pct(it.temp)) * 100}%"></i>` : nothing}
            </div>
            ${p.carried
              ? html`<span class="bubble static" style="left:${pct(it.temp)}%">${fmtT(t)}</span>`
              : html`<button class="bubble" role="slider" style="left:${pct(it.temp)}%;--c:${tempColor(t)}" aria-label="Temperature from ${fmtH(it.time)}"
                  aria-valuemin=${M.TEMP_MIN} aria-valuemax=${M.TEMP_MAX} aria-valuenow=${t} aria-valuetext="${fmtT(t)}C" aria-expanded=${isSel}
                  @pointerdown=${(e: PointerEvent) => this.press(e, it, "temp")} @click=${() => this.tap(it.id)} @keydown=${(e: KeyboardEvent) => this.key(e, it, "temp")}>
                  ${dragging === "temp" ? html`<span class="call" aria-hidden="true">${fmtT(t)}<small>from ${fmtH(it.time)}</small></span>` : nothing}
                  <span class="val">${fmtT(t)}</span></button>`}
            <span class="dur muted">${p.carried ? `from ${M.DAY_SHORT[(d + 6) % 7]}` : `until ${fmtH(p.end % M.DAY_SECONDS)}`} · ${durText(dur)}</span>
            ${nowHere ? html`<span class="nowtag" style="top:${((l!.seconds - p.start) / dur) * 100}%">now${l!.room !== undefined ? ` · ${fmtRoom(l!.room)} in room` : ""}</span>` : nothing}
          </div>
        </div>
        ${isSel ? this.renderLens(p, idx) : nothing}`;
      })}
      </div>
      <p class="hint muted">Drag a bubble sideways for temperature, a time up or down. Tap either for buttons.</p>
    </div>`;
  }

  private renderLens(p: Period, idx: number) {
    const it = p.item, t = M.displayTemp(it.temp), [blo, bhi] = this.bounds(it);
    const canSplit = M.snapTime((p.start + p.end) / 2) > p.start && M.snapTime((p.start + p.end) / 2) < p.end;
    return html`<div class="lens" style="--r:${idx + 1}" role="region" aria-label="Setpoint at ${fmtH(it.time)}" @keydown=${(e: KeyboardEvent) => e.key === "Escape" && this.select(null)}>
      <div class="ctl stepper"><span class="lbl">Temperature</span>
        <button class="sq" aria-label="Cooler" ?disabled=${t <= M.TEMP_MIN} @click=${() => this.setTemp(it, t - M.TEMP_STEP)}>−</button>
        <output style="color:${tempColor(t)}">${fmtT(t)}</output>
        <button class="sq" aria-label="Warmer" ?disabled=${t >= M.TEMP_MAX} @click=${() => this.setTemp(it, t + M.TEMP_STEP)}>+</button>
        ${it.temp0 !== undefined && it.temp0 !== M.displayTemp(it.temp0) && it.temp === it.temp0 ? html`<span class="raw muted">stored ${it.temp0}</span>` : nothing}
      </div>
      <div class="ctl stepper"><span class="lbl">Starts</span>
        <button class="sq" aria-label="15 minutes earlier" ?disabled=${it.time <= blo} @click=${() => this.setTime(it, it.time - M.TIME_STEP)}>−</button>
        <output>${fmtH(it.time)}</output>
        <button class="sq" aria-label="15 minutes later" ?disabled=${it.time >= bhi} @click=${() => this.setTime(it, it.time + M.TIME_STEP)}>+</button>
      </div>
      <div class="ctl acts">
        <button class="pill" ?disabled=${!canSplit} @click=${() => this.split(p)}>Split</button>
        ${it.isNew || it.time !== it.time0 || it.temp !== it.temp0
          ? html`<button class="pill" @click=${() => (it.isNew ? this.remove(it) : this.patch(it.id, { time: it.time0!, temp: it.temp0! }))}>Undo</button>` : nothing}
        <button class="pill danger" @click=${() => this.remove(it)}>Delete</button>
        <button class="pill quiet" @click=${() => this.select(null)}>Done</button>
      </div>
    </div>`;
  }

  private renderTray(n: number, res: { changes: { kind: string; text: string }[]; error?: string }) {
    return html`<div class="tray ${this._tray ? "up" : ""}">
      <button class="trayhead" aria-expanded=${this._tray} @click=${async () => {
        const el = this.renderRoot.querySelector<HTMLElement>(".tray"), h = el?.offsetHeight ?? 0;
        this._tray = !this._tray; await this.updateComplete; if (el) growHeight(el, h);
      }}>
        <span class="count">${n}</span> ${n === 1 ? "change" : "changes"} not sent
        ${res.error ? html`<span class="chip warn">needs a fix</span>` : nothing}
        <span class="muted grow">${this._tray ? "Hide" : "Review"}</span>
      </button>
      ${this._tray ? html`<div class="traybody">
        ${res.error ? html`<p class="err">${res.error.includes("duplicate") ? "A day has two setpoints at the same time. Open it and choose which to keep." : res.error}</p>` : nothing}
        <ul>${res.changes.map((c) => html`<li class=${c.kind}>${c.text}</li>`)}</ul>
        <div class="btns">
          <button class="pill quiet" @click=${() => this.discard()}>Discard all</button>
          <button class="pill primary" ?disabled=${!!res.error || !n || this._busy} @click=${() => this.previewRequest()}>${this._busy ? "Preparing…" : "Preview request"}</button>
        </div>
        ${this._preview ? html`<div class="preview"><p class="muted">Nothing has been sent to the thermostat. This is the request it would receive:</p><pre>${this._preview}</pre></div>` : nothing}
      </div>` : nothing}
    </div>`;
  }

  static styles = css`
    :host { display: block; container-type: inline-size; --spring: ${unsafeCSS(SNAPPY.easing)};
      --fg: var(--primary-text-color, #1c1c1c); --fg2: var(--secondary-text-color, #6b6b6b);
      --bg: var(--ha-card-background, var(--card-background-color, #fff)); --line: var(--divider-color, rgba(0,0,0,.12));
      --acc: var(--primary-color, #03a9f4); --warn: var(--warning-color, #ff9800); --err: var(--error-color, #db4437);
      --r: var(--ha-card-border-radius, 12px); font: 14px/1.35 var(--paper-font-body1_-_font-family, system-ui, sans-serif); color: var(--fg); }
    * { box-sizing: border-box; }
    button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
    button:focus-visible, .head:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
    .card { background: var(--bg); border-radius: var(--r); box-shadow: var(--ha-card-box-shadow, none); border: 1px solid var(--ha-card-border-color, var(--line)); overflow: clip; }
    .muted { color: var(--fg2); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 14px 16px 8px; flex-wrap: wrap; }
    .title { font-size: 16px; font-weight: 600; }
    .now { display: flex; align-items: baseline; gap: 8px; }
    .room { font-size: 26px; font-weight: 300; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
    .tgt { color: var(--fg2); font-size: 13px; }
    .tgt b { color: var(--fg); font-weight: 600; }
    .chip { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 99px; font-size: 12px; font-weight: 600; }
    .chip.warn { background: color-mix(in srgb, var(--warn) 22%, transparent); color: color-mix(in srgb, var(--warn) 70%, var(--fg)); }
    .week { padding: 0 8px 8px; }
    .day { border-radius: calc(var(--r) - 4px); }
    .day.open { background: color-mix(in srgb, var(--fg) 4%, transparent); margin: 4px 0; }
    .head { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0 8px; text-align: left; border-radius: inherit; }
    .dname { width: 36px; flex: none; font-weight: 600; font-size: 13px; position: relative; }
    .day.today .dname { color: var(--acc); }
    .open .dname { width: auto; font-size: 15px; }
    .dot { position: absolute; top: -1px; right: -2px; width: 6px; height: 6px; border-radius: 50%; background: var(--acc); }
    .open .dot { position: static; display: inline-block; margin-left: 6px; vertical-align: middle; }
    .range { flex: 1; font-size: 13px; }
    .ribbon { position: relative; flex: 1; height: 22px; border-radius: 6px; overflow: hidden; background: var(--line); }
    .ribbon::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent calc(25% - .5px), color-mix(in srgb, var(--bg) 55%, transparent) 0 calc(25% + .5px), transparent 0 calc(50% - .5px), color-mix(in srgb, var(--bg) 55%, transparent) 0 calc(50% + .5px), transparent 0 calc(75% - .5px), color-mix(in srgb, var(--bg) 55%, transparent) 0 calc(75% + .5px), transparent 0); pointer-events: none; }
    .seg { position: absolute; top: 0; bottom: 0; border-right: 1px solid var(--bg); }
    .needle { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--fg); box-shadow: 0 0 0 1px var(--bg); }
    .slot { width: 22px; flex: none; display: grid; place-items: center; }
    .slot .chip { padding: 0; width: 22px; height: 22px; justify-content: center; }
    .axis { min-height: 18px; pointer-events: none; }
    .ticks { position: relative; flex: 1; height: 14px; font-size: 10px; color: var(--fg2); }
    .ticks span { position: absolute; transform: translateX(-50%); }
    .ticks span:first-child { transform: none; } .ticks span:last-child { transform: translateX(-100%); }
    .chev { width: 20px; height: 20px; flex: none; color: var(--fg2); transition: transform .3s var(--spring); }
    .open .chev { transform: rotate(180deg); }
    .ladder { padding: 0 8px 10px; }
    .rows { display: flex; flex-direction: column; }
    .row { display: flex; align-items: stretch; height: var(--h); transition: height .32s var(--spring); position: relative; }
    .row + .row { border-top: 1px dashed var(--line); }
    .time { flex: none; width: 76px; display: flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums; font-weight: 600; touch-action: none; user-select: none; min-height: 44px; padding: 0 4px; border-radius: 10px; align-self: flex-start; }
    .time svg { width: 8px; height: 14px; color: var(--fg2); }
    .time.static { color: var(--fg2); font-weight: 400; padding-left: 18px; }
    .drag-time .time { background: color-mix(in srgb, var(--acc) 16%, transparent); }
    .track { position: relative; flex: 1; min-width: 0; }
    .bar { position: absolute; left: 0; top: 7px; height: 30px; border-radius: 4px 15px 15px 4px; transition: width .22s var(--spring), background-color .3s; opacity: .9; }
    .carried .bar { opacity: .35; top: 9px; height: 26px; }
    .bar .ghost { position: absolute; inset: 0 auto 0 0; border-right: 2px dotted var(--fg); opacity: .45; border-radius: inherit; }
    .bubble { position: absolute; top: 0; width: 44px; height: 44px; margin-left: -30px; display: grid; place-items: center; touch-action: none; user-select: none; -webkit-user-select: none; }
    .bubble .val { min-width: 38px; height: 30px; padding: 0 6px; border-radius: 15px; display: grid; place-items: center; background: var(--bg); color: var(--fg);
      font-weight: 700; font-size: 13px; font-variant-numeric: tabular-nums; box-shadow: 0 0 0 2px var(--c), 0 1px 4px rgba(0,0,0,.18); transition: transform .25s var(--spring), box-shadow .2s; }
    .bubble.static { margin-left: -30px; font-size: 12px; color: var(--fg2); }
    .bubble:focus-visible { outline: none; }
    .bubble:focus-visible .val { outline: 2px solid var(--acc); outline-offset: 3px; }
    .sel .bubble .val { box-shadow: 0 0 0 3px var(--c), 0 0 0 6px color-mix(in srgb, var(--c) 30%, transparent); }
    .drag-temp .bubble .val { transform: scale(1.18); }
    .call { position: absolute; bottom: 48px; left: 50%; transform: translateX(-50%); background: var(--fg); color: var(--bg); padding: 6px 10px; border-radius: 10px;
      font-size: 22px; font-weight: 700; white-space: nowrap; display: grid; justify-items: center; line-height: 1.1; pointer-events: none; z-index: 3;
      animation: pop .22s var(--spring); }
    .time { position: relative; }
    .tcall { bottom: auto; top: 50%; left: 100%; transform: translate(6px, -50%); animation: none; }
    .call small { font-size: 11px; font-weight: 500; opacity: .8; }
    @keyframes pop { from { opacity: 0; transform: translateX(-50%) scale(.6); } }
    .dur { position: absolute; left: 0; bottom: 3px; font-size: 11px; pointer-events: none; padding-left: 2px; }
    .carried .dur { display: none; }
    .bubble { z-index: 2; }
    .nowtag { z-index: 1; background: var(--bg); padding: 0 6px; border-radius: 8px; position: absolute; right: 0; transform: translateY(-50%); font-size: 11px; font-weight: 600; color: var(--acc); pointer-events: none; }
    .nowtag::before { content: ""; position: absolute; right: 100%; top: 50%; width: 24px; height: 0; border-top: 2px solid var(--acc); margin-right: 4px; }
    .lens { display: grid; gap: 8px; padding: 10px; margin: 2px 0 8px 76px; border-radius: 12px; background: var(--bg); box-shadow: 0 2px 12px rgba(0,0,0,.14); border: 1px solid var(--line); overflow: hidden; }
    .stepper { display: grid; grid-template-columns: 1fr 44px 72px 44px; align-items: center; gap: 4px; }
    .stepper .raw { grid-column: 1 / -1; font-size: 11px; text-align: right; }
    .lbl { font-size: 12px; color: var(--fg2); }
    output { text-align: center; font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .sq { height: 44px; border-radius: 12px; font-size: 22px; background: color-mix(in srgb, var(--fg) 7%, transparent); }
    .sq:active { transform: scale(.94); }
    button:disabled { opacity: .35; cursor: default; }
    .acts, .btns { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill { min-height: 44px; padding: 0 14px; border-radius: 22px; background: color-mix(in srgb, var(--c, var(--fg)) 12%, transparent); font-weight: 600; }
    .pill.danger { color: var(--err); }
    .pill.quiet { background: none; }
    .pill.primary { background: var(--acc); color: var(--text-primary-color, #fff); }
    .conflict { margin: 4px 0 8px; padding: 10px 12px; border-radius: 12px; background: color-mix(in srgb, var(--warn) 14%, transparent); }
    .conflict p { margin: 0 0 8px; }
    .hint { font-size: 12px; margin: 8px 4px 0; }
    .tray { position: sticky; bottom: 0; border-top: 1px solid var(--line); background: var(--bg); }
    .trayhead { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; padding: 0 16px; font-weight: 600; }
    .count { min-width: 24px; height: 24px; border-radius: 12px; background: var(--acc); color: var(--text-primary-color, #fff); display: grid; place-items: center; font-size: 13px; animation: bump .3s var(--spring); }
    @keyframes bump { 40% { transform: scale(1.3); } }
    .grow { margin-left: auto; font-weight: 500; }
    .traybody { padding: 0 16px 14px; }
    .traybody ul { margin: 0 0 10px; padding: 0; list-style: none; font-variant-numeric: tabular-nums; }
    .traybody li { padding: 4px 0; border-bottom: 1px solid var(--line); }
    .traybody li.added::before { content: "+ "; color: var(--acc); } .traybody li.removed { color: var(--err); }
    .err { color: var(--err); margin: 0 0 8px; }
    .preview pre { max-height: 240px; overflow: auto; font-size: 11px; background: color-mix(in srgb, var(--fg) 6%, transparent); padding: 10px; border-radius: 8px; margin: 6px 0 0; }
    .preview p { margin: 10px 0 0; font-size: 12px; }
    @container (max-width: 380px) {
      .lens { margin-left: 0; }
      .stepper { grid-template-columns: 1fr 44px 64px 44px; }
      .time { width: 70px; }
    }
    @container (min-width: 620px) {
      .ladder.has-lens .rows { display: grid; grid-template-columns: 1fr 300px; column-gap: 16px; }
      .ladder.has-lens .row { grid-column: 1; }
      .ladder.has-lens .lens { grid-column: 2; grid-row: var(--r) / span 5; align-self: start; margin: 0; }
      .time { width: 92px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before { transition: none !important; animation: none !important; }
    }
  `;
}
customElements.define("schedule-ribbons-card", ScheduleRibbons);
