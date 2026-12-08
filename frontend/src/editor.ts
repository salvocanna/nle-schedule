// <nle-schedule-editor>: lazily loaded. A native <dialog> with a list editor (default) and a
// vertical timeline (touch drag as an extra). "Review changes" only previews: the integration
// applies the ops to a fresh raw GET and returns the PUT it *would* send. Nothing is sent.
import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import {
  DAY_SECONDS, DAY_SHORT, DAY_NAMES, EditError, TIME_STEP, TEMP_STEP, applyOps, copyDayOps, diff, displayTemp,
  entryTemp, formatTemp, formatTime, isSetpoint, label, moveBounds, periods, setpoints, snapTemp, zonedNow,
  type EditOp, type Entry, type Schedule, type Touch,
} from "./model.ts";
import { announce, baseStyles, reducedMotion, tempColor, type Hass } from "./shared.ts";

const PX_PER_HOUR = 64;
const DRAG_MIN_GAP = 2700; // neighbours closer than 45 min: no drag handle, edit via the sheet

interface OpenOpts {
  hass: Hass;
  sensorEntity: string;
  climateEntity?: string;
  day: number | null;
  opener: HTMLElement | null;
  tz: string;
}

type Review =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "done"; result: any; localKeys: string[]; changes: ReturnType<typeof diff> };

export class NleScheduleEditor extends LitElement {
  static properties = {
    _original: { state: true },
    _groups: { state: true },
    _redo: { state: true },
    _day: { state: true },
    _view: { state: true },
    _sheetKey: { state: true },
    _error: { state: true },
    _review: { state: true },
    _copyOpen: { state: true },
    _copyTargets: { state: true },
    _deviceChanged: { state: true },
  };

  declare _original?: Schedule;
  declare _groups: EditOp[][];
  declare _redo: EditOp[][];
  declare _day: string;
  declare _view: "list" | "timeline";
  declare _sheetKey: string | null;
  declare _error: string;
  declare _review: Review | null;
  declare _copyOpen: boolean;
  declare _copyTargets: string[];
  declare _deviceChanged: boolean;

  private _hass?: Hass;
  private _opts?: OpenOpts;
  private _baseSha?: string;
  private _entryId?: string;
  private _rects = new Map<string, DOMRect>();

  constructor() {
    super();
    this._groups = [];
    this._redo = [];
    this._day = "0";
    this._view = "list";
    this._sheetKey = null;
    this._error = "";
    this._review = null;
    this._copyOpen = false;
    this._copyTargets = [];
    this._deviceChanged = false;
  }

  // ---------- lifecycle ----------

  open(opts: OpenOpts) {
    this._opts = opts;
    this._hass = opts.hass;
    this._loadFromSensor();
    const today = zonedNow(new Date(), opts.tz).weekday;
    this._day = String(opts.day ?? today);
    this._error = "";
    this._review = null;
    this.updateComplete.then(() => {
      const dlg = this._dlg("main");
      if (!dlg.open) dlg.showModal();
      this.renderRoot.querySelector<HTMLElement>("#ttl")?.focus();
      this._scrollTimeline();
    });
  }

  updateHass(hass: Hass) {
    this._hass = hass;
    const sha = hass.states[this._opts?.sensorEntity ?? ""]?.attributes?.sha256;
    if (this._baseSha && sha && sha !== this._baseSha) {
      if (!this._groups.length) this._loadFromSensor(); // nothing to lose: just follow the device
      else this._deviceChanged = true;
    }
  }

  private _loadFromSensor() {
    const a = this._hass!.states[this._opts!.sensorEntity]?.attributes ?? {};
    this._original = { ver: a.ver, name: a.name, schedule_mode: a.schedule_mode, days: a.days ?? {} };
    this._baseSha = a.sha256;
    this._entryId = a.config_entry_id;
    this._groups = [];
    this._redo = [];
    this._deviceChanged = false;
  }

  private _dlg(name: string) { return this.renderRoot.querySelector<HTMLDialogElement>(`dialog[data-name=${name}]`)!; }

  private _touch(): Touch {
    return { touched_at: Math.floor(Date.now() / 1000), touched_by: 1, touched_tzo: zonedNow(new Date(), this._opts?.tz ?? "UTC").offset };
  }

  private get _ops(): EditOp[] { return this._groups.flat(); }

  private get _current(): Schedule {
    // Ops were validated when added, so re-applying cannot fail.
    return applyOps(this._original!, this._ops, this._touch());
  }

  // ---------- edits ----------

  private _do(group: EditOp[], say: string): boolean {
    try {
      applyOps(this._current, group, this._touch());
    } catch (e) {
      this._error = e instanceof EditError ? e.message : String(e);
      return false;
    }
    this._error = "";
    this._groups = [...this._groups, group];
    this._redo = [];
    announce(this.renderRoot as ShadowRoot, say);
    return true;
  }

  private _undo() {
    if (!this._groups.length) return;
    this._redo = [...this._redo, this._groups.at(-1)!];
    this._groups = this._groups.slice(0, -1);
    this._error = "";
    announce(this.renderRoot as ShadowRoot, "Undone");
  }

  private _redoOne() {
    if (!this._redo.length) return;
    this._groups = [...this._groups, this._redo.at(-1)!];
    this._redo = this._redo.slice(0, -1);
    announce(this.renderRoot as ShadowRoot, "Redone");
  }

  private _discard() {
    if (this._groups.length && !confirm("Discard all changes?")) return;
    this._groups = [];
    this._redo = [];
    this._error = "";
    announce(this.renderRoot as ShadowRoot, "All changes discarded");
  }

  private _stepTemp(key: string, dir: 1 | -1) {
    const e = this._current.days[this._day][key];
    const t = entryTemp(e);
    if (t === undefined) return;
    const next = snapTemp(displayTemp(t) + dir * TEMP_STEP);
    if (next === t) return;
    this._do([{ op: "set_temp", day: this._day, key, temp: next }], `${formatTime(e.time)} set to ${formatTemp(next).replace("°", " degrees")}`);
  }

  private _stepTime(key: string, delta: number) {
    const e = this._current.days[this._day][key];
    const [lo, hi] = moveBounds(this._current, this._day, key);
    const t = Math.min(hi, Math.max(lo, e.time + delta));
    if (t === e.time) {
      this._error = `Can't move past ${delta < 0 ? formatTime(lo - TIME_STEP) : formatTime(hi + TIME_STEP)}: another setpoint is there.`;
      return;
    }
    this._do([{ op: "move", day: this._day, key, time: t }], `${formatTime(e.time)} moved to ${formatTime(t)}`);
  }

  private _delete(key: string) {
    const e = this._current.days[this._day][key];
    const rows = setpoints(this._current, this._day);
    const idx = rows.findIndex((r) => r.key === key);
    if (this._do([{ op: "delete", day: this._day, key }], `${formatTime(e.time)} setpoint deleted`)) {
      this._sheetKey = null;
      this.updateComplete.then(() => {
        const nextKey = rows[idx + 1]?.key ?? rows[idx - 1]?.key;
        const target = nextKey ? this.renderRoot.querySelector<HTMLElement>(`[data-row="${nextKey}"] [role=spinbutton]`) : this.renderRoot.querySelector<HTMLElement>("#add");
        target?.focus();
      });
    }
  }

  private _add() {
    const sps = setpoints(this._current, this._day);
    const times = [0, ...sps.map((s) => s.entry.time), DAY_SECONDS];
    let best = 0, at = 6 * 3600;
    for (let i = 0; i < times.length - 1; i++) {
      const gap = times[i + 1] - times[i];
      if (gap > best) { best = gap; at = times[i] + Math.floor(gap / 2 / TIME_STEP) * TIME_STEP; }
    }
    if (sps.some((s) => s.entry.time === at)) at += TIME_STEP;
    const before = [...sps].reverse().find((s) => s.entry.time < at);
    const temp = before ? displayTemp(entryTemp(before.entry) ?? 20) : 20;
    if (this._do([{ op: "add", day: this._day, time: at, temp }], `Setpoint added at ${formatTime(at)}`)) {
      this.updateComplete.then(() => {
        const key = setpoints(this._current, this._day).find((s) => s.entry.time === at)?.key;
        this.renderRoot.querySelector<HTMLElement>(`[data-row="${key}"] [role=spinbutton]`)?.focus();
      });
    }
  }

  private _applyCopy() {
    const targets = this._copyTargets.filter((d) => d !== this._day);
    if (!targets.length) return;
    const ops = copyDayOps(this._current, this._day, targets);
    if (this._do(ops, `${DAY_NAMES[+this._day]} copied to ${targets.map((d) => DAY_NAMES[+d]).join(", ")}`)) {
      this._copyOpen = false;
      this._copyTargets = [];
    }
  }

  private _close() {
    if (this._groups.length && !confirm("Close and discard your unsaved changes?")) return;
    this._groups = [];
    this._redo = [];
    this._dlg("main").close();
    this._opts?.opener?.focus();
  }

  // ---------- review (preview only) ----------

  private async _reviewChanges() {
    const changes = diff(this._original!, this._current);
    const localKeys = changes.map((c) => `${c.day}/${c.key}`).sort();
    this._review = { state: "loading" };
    await this.updateComplete;
    this._dlg("review").showModal();
    this.renderRoot.querySelector<HTMLElement>("#review-ttl")?.focus();
    try {
      const resp = await this._hass!.callWS<{ response: any }>({
        type: "call_service",
        domain: "nle_schedule",
        service: "preview_set_schedule",
        service_data: { config_entry_id: this._entryId, changes: this._ops, ...(this._baseSha ? { base_sha256: this._baseSha } : {}) },
        return_response: true,
      });
      this._review = { state: "done", result: resp.response, localKeys, changes };
    } catch (e: any) {
      this._review = { state: "error", message: e?.message ?? String(e) };
    }
  }

  private _startOver() {
    this._loadFromSensor();
    this._dlg("review").close();
    announce(this.renderRoot as ShadowRoot, "Reloaded the latest schedule; your edits were cleared");
  }

  // ---------- timeline drag (transform-only while moving; commit on release) ----------

  private _drag?: { key: string; el: HTMLElement; bubble: HTMLElement; y0: number; t0: number; lo: number; hi: number; t: number; id: number };

  private _onHandleDown(e: PointerEvent, key: string) {
    const el = (e.currentTarget as HTMLElement).closest<HTMLElement>(".block")!;
    const [lo, hi] = moveBounds(this._current, this._day, key);
    const t0 = this._current.days[this._day][key].time;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
    const bubble = el.querySelector<HTMLElement>(".bubble")!;
    this._drag = { key, el, bubble, y0: e.clientY, t0, lo, hi, t: t0, id: e.pointerId };
    el.classList.add("dragging");
  }

  private _onHandleMove(e: PointerEvent) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    const raw = d.t0 + ((e.clientY - d.y0) / PX_PER_HOUR) * 3600;
    const t = Math.min(d.hi, Math.max(d.lo, Math.round(raw / TIME_STEP) * TIME_STEP));
    if (t === d.t) return;
    d.t = t;
    d.el.style.transform = `translateY(${((t - d.t0) / 3600) * PX_PER_HOUR}px)`;
    d.bubble.textContent = formatTime(t);
  }

  private _onHandleUp(e: PointerEvent, cancel = false) {
    const d = this._drag;
    if (!d || e.pointerId !== d.id) return;
    this._drag = undefined;
    d.el.classList.remove("dragging");
    d.el.style.transform = "";
    if (!cancel && d.t !== d.t0) this._do([{ op: "move", day: this._day, key: d.key, time: d.t }], `${formatTime(d.t0)} moved to ${formatTime(d.t)}`);
  }

  private _scrollTimeline() {
    const sc = this.renderRoot.querySelector<HTMLElement>(".tl-scroll");
    if (!sc) return;
    const today = zonedNow(new Date(), this._opts?.tz ?? "UTC");
    const focusS = String(today.weekday) === this._day ? Math.max(0, today.seconds - 3600) : 6 * 3600;
    sc.scrollTop = (focusS / 3600) * PX_PER_HOUR;
  }

  // ---------- keyboard on spinbuttons ----------

  private _spinKeys(e: KeyboardEvent, kind: "time" | "temp", key: string) {
    const map: Record<string, number> = kind === "time"
      ? { ArrowUp: TIME_STEP, ArrowDown: -TIME_STEP, PageUp: 3600, PageDown: -3600 }
      : { ArrowUp: 1, ArrowDown: -1, PageUp: 2, PageDown: -2 };
    if (kind === "time" && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      const [lo, hi] = moveBounds(this._current, this._day, key);
      const cur = this._current.days[this._day][key].time;
      const t = e.key === "Home" ? lo : hi;
      if (t !== cur) this._do([{ op: "move", day: this._day, key, time: t }], `${formatTime(cur)} moved to ${formatTime(t)}`);
      return;
    }
    const v = map[e.key];
    if (v === undefined) return;
    e.preventDefault();
    if (kind === "time") this._stepTime(key, v);
    else for (let i = 0; i < Math.abs(v); i++) this._stepTemp(key, v > 0 ? 1 : -1);
  }

  // ---------- FLIP for list rows that change order ----------

  protected willUpdate(_c: PropertyValues) {
    if (reducedMotion() || !this.hasUpdated) return;
    this._rects.clear();
    this.renderRoot.querySelectorAll<HTMLElement>(".list [data-row]").forEach((el) => this._rects.set(el.dataset.row!, el.getBoundingClientRect()));
  }

  protected updated(c: PropertyValues) {
    if (c.has("_day") || c.has("_view")) this._scrollTimeline();
    if (!this._rects.size) return;
    this.renderRoot.querySelectorAll<HTMLElement>(".list [data-row]").forEach((el) => {
      const before = this._rects.get(el.dataset.row!);
      if (!before) {
        el.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
        return;
      }
      const dy = before.top - el.getBoundingClientRect().top;
      if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(0.2,0.8,0.2,1)" });
    });
    this._rects.clear();
  }

  // ---------- render ----------

  render() {
    if (!this._original) return html`<dialog data-name="main"></dialog>`;
    const cur = this._current;
    const today = zonedNow(new Date(), this._opts?.tz ?? "UTC").weekday;
    const order = Array.from({ length: 7 }, (_, i) => String((today + i) % 7));
    const dayIdx = +this._day;
    const n = this._groups.length;
    const changedCount = diff(this._original, cur).length;
    return html`
      <dialog data-name="main" aria-labelledby="ttl" @cancel=${(e: Event) => { e.preventDefault(); this._close(); }}>
        <div class="sheet">
          <header class="top">
            <h2 id="ttl" tabindex="-1">Edit ${DAY_NAMES[dayIdx]}</h2>
            <button class="btn icon" aria-label="Close editor" @click=${this._close}>✕</button>
          </header>
          ${this._deviceChanged ? html`<p class="warn" role="status">The schedule changed on the thermostat while you were editing. Your review will be checked against the latest version.</p>` : nothing}
          <nav class="days" aria-label="Day">
            <button class="btn icon" aria-label="Previous day" @click=${() => (this._day = String((dayIdx + 6) % 7))}>‹</button>
            <div class="chips">
              ${order.map((d) => html`<button class="chip ${d === this._day ? "on" : ""}" aria-pressed=${d === this._day} aria-label=${DAY_NAMES[+d]} @click=${() => (this._day = d)}>
                ${DAY_SHORT[+d]}${cur.days[d] !== this._original!.days[d] ? html`<span class="edited-dot" aria-hidden="true"></span>` : nothing}
              </button>`)}
            </div>
            <button class="btn icon" aria-label="Next day" @click=${() => (this._day = String((dayIdx + 1) % 7))}>›</button>
          </nav>
          <div class="toolbar">
            <button class="btn icon" aria-label="Undo" ?disabled=${!n} @click=${this._undo}>↶</button>
            <button class="btn icon" aria-label="Redo" ?disabled=${!this._redo.length} @click=${this._redoOne}>↷</button>
            <div class="seg" role="group" aria-label="View">
              <button class="segbtn ${this._view === "list" ? "on" : ""}" aria-pressed=${this._view === "list"} @click=${() => (this._view = "list")}>List</button>
              <button class="segbtn ${this._view === "timeline" ? "on" : ""}" aria-pressed=${this._view === "timeline"} @click=${() => (this._view = "timeline")}>Timeline</button>
            </div>
            <button class="btn" @click=${() => { this._copyTargets = []; this._copyOpen = !this._copyOpen; }} aria-expanded=${this._copyOpen}>Copy…</button>
          </div>
          ${this._copyOpen ? this._renderCopy() : nothing}
          <div class="panes" data-view=${this._view}>
            ${this._renderList(cur)}
            ${this._renderTimeline(cur)}
          </div>
          <p class="err" role="alert">${this._error}</p>
          <footer>
            <button class="btn" id="add" @click=${this._add}>＋ Add setpoint</button>
            <span class="spacer"></span>
            <button class="btn" ?disabled=${!n} @click=${this._discard}>Discard</button>
            <button class="btn primary" ?disabled=${!changedCount} @click=${this._reviewChanges}>Review changes${changedCount ? ` (${changedCount})` : ""}</button>
          </footer>
          <div class="sr-only" aria-live="polite" data-live></div>
        </div>
        ${this._renderEntrySheet(cur)}
        ${this._renderReview()}
      </dialog>
    `;
  }

  private _renderCopy() {
    return html`<fieldset class="copy">
      <legend>Copy ${DAY_NAMES[+this._day]}'s setpoints to</legend>
      <div class="copy-days">
        ${DAY_NAMES.map((name, i) => String(i) === this._day ? nothing : html`<label class="check">
          <input type="checkbox" .checked=${this._copyTargets.includes(String(i))}
            @change=${(e: Event) => {
              const on = (e.target as HTMLInputElement).checked;
              this._copyTargets = on ? [...this._copyTargets, String(i)] : this._copyTargets.filter((d) => d !== String(i));
            }} />${name}</label>`)}
      </div>
      <div class="copy-actions">
        <button class="btn" @click=${() => (this._copyOpen = false)}>Cancel</button>
        <button class="btn primary" ?disabled=${!this._copyTargets.length} @click=${this._applyCopy}>Copy</button>
      </div>
    </fieldset>`;
  }

  private _renderList(cur: Schedule) {
    const day = cur.days[this._day] ?? {};
    const carry = periods(cur, +this._day, 1)[0];
    const sps = setpoints(cur, this._day);
    return html`<section class="list" aria-label="Setpoints for ${DAY_NAMES[+this._day]}">
      ${carry && (!sps.length || sps[0].entry.time > 0) ? html`<div class="carry num">00:00 · ${label(carry.entry)} <span>carried over from the day before</span></div>` : nothing}
      <ol>
        ${repeat(sps, (s) => s.key, (s) => this._renderRow(s.key, s.entry, day))}
      </ol>
      ${!sps.length ? html`<p class="empty">No setpoints on this day.</p>` : nothing}
    </section>`;
  }

  private _renderRow(key: string, e: Entry, day: Record<string, Entry>) {
    const [lo, hi] = moveBounds(this._current, this._day, key);
    const t = entryTemp(e);
    const edited = this._original!.days[this._day]?.[key] !== day[key];
    const timeText = formatTime(e.time);
    const tempText = t === undefined ? "" : `${formatTemp(t).replace("°", "")} degrees`;
    return html`<li class="row ${edited ? "edited" : ""}" data-row=${key}>
      <div class="ctl time" role="group" aria-label="Time of ${timeText} setpoint">
        <button class="btn icon" aria-label="15 minutes earlier" ?disabled=${e.time <= lo} @click=${() => this._stepTime(key, -TIME_STEP)}>−</button>
        <span class="val num" role="spinbutton" tabindex="0" aria-label="Time" aria-valuemin=${lo} aria-valuemax=${hi} aria-valuenow=${e.time}
          aria-valuetext=${timeText} @keydown=${(ev: KeyboardEvent) => this._spinKeys(ev, "time", key)}>${timeText}</span>
        <button class="btn icon" aria-label="15 minutes later" ?disabled=${e.time >= hi} @click=${() => this._stepTime(key, TIME_STEP)}>+</button>
      </div>
      <div class="ctl temp" role="group" aria-label="Temperature at ${timeText}">
        <button class="btn icon" aria-label="Half a degree cooler" ?disabled=${e.type === "RANGE"} @click=${() => this._stepTemp(key, -1)}>−</button>
        <span class="val num tempval" role="spinbutton" tabindex="0" aria-label="Temperature" aria-valuemin="9" aria-valuemax="32"
          aria-valuenow=${t ?? 0} aria-valuetext=${tempText} title=${t !== undefined ? `Stored: ${t}` : ""}
          style="--sw:${tempColor(t)}" @keydown=${(ev: KeyboardEvent) => this._spinKeys(ev, "temp", key)}>${label(e)}</span>
        <button class="btn icon" aria-label="Half a degree warmer" ?disabled=${e.type === "RANGE"} @click=${() => this._stepTemp(key, 1)}>+</button>
      </div>
      <button class="btn icon del" aria-label="Delete ${timeText} setpoint" @click=${() => this._delete(key)}>🗑</button>
    </li>`;
  }

  private _renderTimeline(cur: Schedule) {
    const ps = periods(cur, +this._day, 1);
    const sps = setpoints(cur, this._day);
    const gaps = new Map<string, boolean>();
    sps.forEach((s, i) => {
      const prev = i > 0 ? sps[i - 1].entry.time : -Infinity;
      const next = i < sps.length - 1 ? sps[i + 1].entry.time : Infinity;
      gaps.set(s.key, s.entry.time - prev >= DRAG_MIN_GAP && next - s.entry.time >= DRAG_MIN_GAP);
    });
    return html`<section class="timeline" aria-label="Timeline for ${DAY_NAMES[+this._day]}">
      <div class="tl-scroll">
        <div class="track" style="height:${24 * PX_PER_HOUR}px">
          ${Array.from({ length: 24 }, (_, h) => html`<div class="hour num" style="top:${h * PX_PER_HOUR}px" aria-hidden="true">${String(h).padStart(2, "0")}</div>`)}
          ${ps.map((p) => {
            const own = p.day === this._day && isSetpoint(cur.days[this._day]?.[p.key]) && p.start === p.entry.time;
            const top = (p.start / 3600) * PX_PER_HOUR;
            const h = Math.max(((p.end - p.start) / 3600) * PX_PER_HOUR, 4);
            const edited = own && this._original!.days[this._day]?.[p.key] !== cur.days[this._day][p.key];
            return html`<div class="block ${edited ? "edited" : ""}" style="top:${top}px;height:${h}px;--c:${tempColor(entryTemp(p.entry))}">
              <button class="block-btn num" ?disabled=${!own}
                aria-label=${own ? `${formatTime(p.start)}, ${label(p.entry)}. Edit` : `Carried over: ${label(p.entry)}`}
                @click=${() => { if (own) { this._sheetKey = p.key; this.updateComplete.then(() => this._dlg("entry").showModal()); } }}>
                <span class="b-time">${formatTime(p.start)}</span><span class="b-temp">${label(p.entry)}</span>
              </button>
              ${own && gaps.get(p.key) ? html`<div class="handle" aria-hidden="true"
                @pointerdown=${(e: PointerEvent) => this._onHandleDown(e, p.key)}
                @pointermove=${this._onHandleMove}
                @pointerup=${(e: PointerEvent) => this._onHandleUp(e)}
                @pointercancel=${(e: PointerEvent) => this._onHandleUp(e, true)}
                @lostpointercapture=${(e: PointerEvent) => this._onHandleUp(e, true)}><span class="grip"></span><span class="bubble num"></span></div>` : nothing}
            </div>`;
          })}
        </div>
      </div>
    </section>`;
  }

  private _renderEntrySheet(cur: Schedule) {
    const key = this._sheetKey;
    const e = key ? cur.days[this._day]?.[key] : undefined;
    return html`<dialog data-name="entry" class="entry" aria-labelledby="entry-ttl"
      @close=${() => { const k = this._sheetKey; this._sheetKey = null; if (k) this.renderRoot.querySelector<HTMLElement>(`.block-btn[aria-label^="${e ? formatTime(e.time) : ""}"]`)?.focus(); }}>
      ${e && key ? html`<h3 id="entry-ttl">${DAY_NAMES[+this._day]} · ${formatTime(e.time)}</h3>
        <ol class="list single">${this._renderRow(key, e, cur.days[this._day])}</ol>
        <p class="err" role="alert">${this._error}</p>
        <div class="entry-actions"><button class="btn primary" @click=${() => this._dlg("entry").close()}>Done</button></div>` : nothing}
    </dialog>`;
  }

  private _renderReview() {
    const r = this._review;
    let body: unknown = nothing;
    if (r?.state === "loading") body = html`<p role="status">Asking Home Assistant to prepare the request…</p>`;
    else if (r?.state === "error") body = html`<p class="err" role="alert">Preview failed: ${r.message}</p>`;
    else if (r?.state === "done") {
      const res = r.result ?? {};
      if (res.stale) {
        body = html`<p class="warn" role="status">The schedule on the thermostat changed since you started editing. Nothing was applied or sent.</p>
          <div class="entry-actions"><button class="btn primary" @click=${this._startOver}>Start over from the latest schedule</button></div>`;
      } else {
        const server = [...(res.changed_entries ?? [])].sort();
        const match = JSON.stringify(server) === JSON.stringify(r.localKeys);
        let pretty = res.would_send?.body ?? "";
        try { pretty = JSON.stringify(JSON.parse(pretty), null, 1); } catch { /* keep raw */ }
        body = html`
          <p class="ok" role="status"><strong>Preview only: nothing was sent to the thermostat.</strong> Writing is not enabled in this version.</p>
          <h4>${r.changes.length} change${r.changes.length === 1 ? "" : "s"}</h4>
          <ol class="diff num">${r.changes.map((c) => html`<li class=${c.kind}>${c.text}</li>`)}</ol>
          <p class=${match ? "ok small" : "warn small"}>${match
            ? `Every other entry is byte-identical to the current schedule (${server.length} entr${server.length === 1 ? "y" : "ies"} changed).`
            : `Check failed: the integration reports changes to ${server.join(", ") || "nothing"}, but you edited ${r.localKeys.join(", ")}.`}</p>
          <details>
            <summary>Request that would be sent</summary>
            <p class="small num">${res.would_send?.method} ${res.would_send?.path} · ${res.would_send_bytes} bytes · sha256 ${String(res.would_send_sha256).slice(0, 12)}…</p>
            <pre>${pretty}</pre>
          </details>`;
      }
    }
    return html`<dialog data-name="review" class="review" aria-labelledby="review-ttl">
      <h3 id="review-ttl" tabindex="-1">Review changes</h3>
      ${body}
      <div class="entry-actions"><button class="btn" @click=${() => this._dlg("review").close()}>Back to editing</button></div>
    </dialog>`;
  }

  static styles = [
    baseStyles,
    css`
      dialog {
        box-sizing: border-box; border: 0; padding: 0; color: inherit;
        background: var(--card-background-color, var(--ha-card-background, #fff));
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3);
      }
      dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
      dialog[data-name="main"] {
        width: min(720px, 100vw - 32px); max-width: none; max-height: min(92dvh, 960px); border-radius: 20px;
        animation: pop 220ms var(--nle-ease);
      }
      dialog[data-name="main"][open] { display: flex; }
      @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(0.98); } }
      @keyframes rise { from { transform: translateY(100%); } }
      .sheet { display: flex; flex-direction: column; min-height: 0; width: 100%; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); gap: 10px; box-sizing: border-box; }
      .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      h2 { margin: 0; font-size: 1.25rem; }
      h2:focus { outline: none; }
      .days { display: flex; align-items: center; gap: 4px; }
      .chips { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; flex: 1; justify-content: space-between; }
      .chip {
        position: relative; min-width: 44px; min-height: 44px; padding: 0 6px; border-radius: 22px; border: 1px solid transparent; background: none;
        transition: background-color 150ms, color 150ms;
      }
      .chip.on { background: var(--nle-accent); color: var(--text-primary-color, #fff); }
      .edited-dot { position: absolute; top: 6px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: var(--warning-color, #ffa600); }
      .toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .seg { display: inline-flex; border: 1px solid var(--nle-line); border-radius: 22px; overflow: hidden; }
      .segbtn { min-height: 42px; padding: 0 14px; border: 0; background: none; }
      .segbtn.on { background: color-mix(in srgb, var(--nle-accent) 18%, transparent); font-weight: 600; }
      .copy { border: 1px solid var(--nle-line); border-radius: 12px; margin: 0; padding: 8px 12px; }
      .copy-days { display: flex; flex-wrap: wrap; gap: 0 12px; }
      .check { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
      .check input { width: 20px; height: 20px; }
      .copy-actions, .entry-actions { display: flex; justify-content: flex-end; gap: 8px; }
      .panes { flex: 1; min-height: 0; display: grid; gap: 12px; overflow: hidden; }
      .panes[data-view="list"] .timeline, .panes[data-view="timeline"] .list { display: none; }
      .list { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
      .list ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
      .carry, .empty { color: var(--nle-muted); padding: 6px 4px; font-size: 0.9rem; }
      .carry span { font-size: 0.8rem; }
      .row {
        display: grid; grid-template-columns: auto auto 1fr; grid-template-areas: "time temp del"; align-items: center; gap: 6px 10px;
        padding: 6px 8px; border-radius: 14px; background: color-mix(in srgb, var(--primary-text-color, #000) 4%, transparent);
        transition: box-shadow 200ms;
      }
      .row.edited { box-shadow: inset 3px 0 0 var(--warning-color, #ffa600); }
      .ctl { display: inline-flex; align-items: center; }
      .ctl.time { grid-area: time; }
      .ctl.temp { grid-area: temp; }
      .del { grid-area: del; justify-self: end; border-color: transparent; }
      .val { min-width: 58px; text-align: center; font-weight: 600; font-size: 1.05rem; padding: 10px 2px; border-radius: 8px; }
      .tempval { background: var(--sw); color: #1d1d1f; margin: 0 2px; }
      .ctl .btn.icon { border-color: transparent; font-size: 1.2rem; }
      .timeline { min-height: 0; display: flex; }
      .tl-scroll { flex: 1; overflow-y: auto; overscroll-behavior: contain; max-height: 60dvh; border-radius: 12px; touch-action: pan-y; }
      .track { position: relative; margin-left: 40px; }
      .hour { position: absolute; left: -40px; width: 34px; text-align: right; font-size: 0.75rem; color: var(--nle-muted); transform: translateY(-50%); }
      .hour::after { content: ""; position: absolute; left: 40px; width: 2000px; top: 50%; border-top: 1px solid var(--nle-line); }
      .block { position: absolute; left: 0; right: 0; background: var(--c); border-radius: 8px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.6); color: #1d1d1f; will-change: auto; }
      .block.edited { outline: 2px solid var(--warning-color, #ffa600); outline-offset: -2px; }
      .block.dragging { z-index: 2; box-shadow: 0 8px 24px rgba(0,0,0,0.25); will-change: transform; }
      .block-btn { position: absolute; inset: 0; width: 100%; border: 0; background: none; display: flex; align-items: flex-start; gap: 10px; padding: 6px 10px; color: inherit; text-align: left; overflow: hidden; }
      .block-btn:disabled { cursor: default; opacity: 0.85; }
      .b-time { font-size: 0.8rem; }
      .b-temp { font-weight: 700; }
      .handle { position: absolute; top: -22px; right: 8px; width: 88px; height: 44px; touch-action: none; cursor: ns-resize; display: flex; align-items: center; justify-content: center; }
      .grip { width: 36px; height: 6px; border-radius: 3px; background: rgba(0,0,0,0.55); box-shadow: 0 0 0 2px rgba(255,255,255,0.8); }
      .bubble { position: absolute; right: 96px; padding: 2px 8px; border-radius: 10px; background: var(--primary-text-color, #000); color: var(--card-background-color, #fff); font-size: 0.8rem; opacity: 0; transition: opacity 120ms; pointer-events: none; }
      .dragging .bubble { opacity: 1; }
      .err { margin: 0; min-height: 1.2em; color: var(--error-color, #db4437); font-size: 0.9rem; }
      .err:empty { min-height: 0; }
      .warn { margin: 0; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent); }
      .ok { margin: 0; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--success-color, #43a047) 15%, transparent); }
      .small { font-size: 0.85rem; }
      footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .spacer { flex: 1; }
      dialog.entry, dialog.review {
        width: min(520px, 100vw - 24px); max-width: none; border-radius: 20px; padding: 16px; animation: pop 200ms var(--nle-ease);
      }
      dialog.review { max-height: 85dvh; overflow: auto; }
      .single { margin: 0 0 8px; }
      .diff { padding-left: 1.2em; }
      .review p.small { overflow-wrap: anywhere; }
      pre { max-height: 40dvh; overflow: auto; font-size: 0.75rem; background: color-mix(in srgb, var(--primary-text-color, #000) 6%, transparent); padding: 8px; border-radius: 8px; white-space: pre-wrap; word-break: break-all; }
      h3, h4 { margin: 0 0 8px; }
      h3:focus { outline: none; }
      /* Phone: full-screen editor, bottom sheets. */
      @media (max-width: 599px) {
        .days > .btn.icon { display: none; }
        .chips { gap: 2px; }
        .chips .chip { flex: 1; }
        .segbtn { padding: 0 10px; }
        .ctl .btn.icon { width: 36px; min-width: 36px; }
        .val { min-width: 52px; }
        .row { gap: 6px; padding: 6px 4px; }
        #add { order: -1; flex-basis: 100%; border-style: dashed; }
        footer .spacer { display: none; }
        footer .btn.primary { flex: 1; }
        dialog[data-name="main"] { width: 100vw; height: 100dvh; max-height: none; border-radius: 0; margin: 0; animation-name: rise; }
        dialog.entry, dialog.review { margin: auto 0 0; width: 100vw; border-radius: 20px 20px 0 0; animation-name: rise; padding-bottom: calc(16px + env(safe-area-inset-bottom)); }
        .tl-scroll { max-height: none; }
        .chips .chip { min-width: 0; padding: 0 2px; font-size: 0.85rem; }
      }
      @media (max-width: 359px) {
        .row { grid-template-columns: auto 1fr; grid-template-areas: "time del" "temp temp"; }
        .sheet { padding-left: 10px; padding-right: 10px; }
      }
      /* Wide: list and timeline side by side, no toggle. */
      @media (min-width: 768px) {
        dialog[data-name="main"] { width: min(980px, 100vw - 48px); }
        .panes { grid-template-columns: 1.1fr 1fr; }
        .panes[data-view] .timeline, .panes[data-view] .list { display: flex; flex-direction: column; }
        .seg { display: none; }
        .tl-scroll { max-height: 62dvh; }
      }
    `,
  ];
}

if (!customElements.get("nle-schedule-editor")) customElements.define("nle-schedule-editor", NleScheduleEditor);
