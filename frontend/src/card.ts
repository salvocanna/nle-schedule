// <nle-schedule-card>: the always-loaded glance card. The editor is a separate lazy chunk.
import { LitElement, html, css, nothing } from "lit";
import {
  DAY_NAMES, DAY_SECONDS, displayTemp, formatTemp, formatTime, periods, setpoints, entryTemp, label, zonedNow,
  type Period, type Schedule,
} from "./model.ts";
import { baseStyles, dayPeriods, periodTemp, tempColor, type CardConfig, type Hass, type HassEntity } from "./shared.ts";

declare global {
  interface Window { customCards?: unknown[] }
}

const RIBBON_MIN_WIDTH = 320;
const STACK_WIDTH = 520; // below this the ribbon gets its own full-width line

export class NleScheduleCard extends LitElement {
  static properties = {
    _config: { state: true },
    _expanded: { state: true },
    _width: { state: true },
    _tick: { state: true },
  };

  declare _config: CardConfig;
  declare _expanded: number | null;
  declare _width: number;
  declare _tick: number;

  private _hass?: Hass;
  private _watched: (HassEntity | undefined)[] = [];
  private _schedule?: Schedule;
  private _scheduleHash?: string;
  private _ro?: ResizeObserver;
  private _timer?: number;

  constructor() {
    super();
    this._expanded = null;
    this._width = 0;
    this._tick = 0;
  }

  setConfig(config: CardConfig) {
    if (!config?.entity) throw new Error("Set `entity` to the NLE Schedule sensor (sensor.*_schedule)");
    this._config = config;
  }

  /** Re-render only when a watched entity (or admin status) actually changes; `hass` is pushed for every state change in HA. */
  set hass(hass: Hass) {
    const prev = this._hass;
    this._hass = hass;
    const next = [hass.states[this._config?.entity], this._config?.climate_entity ? hass.states[this._config.climate_entity] : undefined];
    const changed = !prev || next.some((s, i) => s !== this._watched[i]) || prev.user?.is_admin !== hass.user?.is_admin;
    this._watched = next;
    if (changed) {
      const sensor = next[0];
      const hash = sensor?.attributes?.sha256 ?? sensor?.state;
      if (hash !== this._scheduleHash) {
        this._scheduleHash = hash;
        this._schedule = sensor?.attributes?.days ? (sensor.attributes as unknown as Schedule) : undefined;
      }
      this.requestUpdate();
      this._editor?.updateHass?.(hass);
    }
  }
  get hass() { return this._hass as Hass; }

  static getStubConfig(hass: Hass): Partial<CardConfig> {
    const sensor = Object.values(hass.states).find((s) => s.entity_id.startsWith("sensor.") && s.attributes?.days && s.attributes?.config_entry_id);
    const climate = Object.keys(hass.states).find((e) => e.startsWith("climate."));
    return { entity: sensor?.entity_id ?? "", ...(climate ? { climate_entity: climate } : {}) };
  }

  getCardSize() { return 5; }
  getGridOptions() { return { columns: 12, min_columns: 4, rows: "auto" }; }

  connectedCallback() {
    super.connectedCallback();
    this._ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width / 20) * 20; // re-render on 20 px buckets, not every pixel
      if (w !== this._width) this._width = w;
    });
    this._ro.observe(this);
    // "Now" moves; once a minute is plenty.
    this._timer = window.setInterval(() => (this._tick = (this._tick + 1) % 1e9), 60_000);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._ro?.disconnect();
    clearInterval(this._timer);
  }

  /** Approximate ribbon width for deciding which segments get a label (matches the CSS grid below). */
  private get _ribbonWidth() {
    const w = this._width;
    if (w < STACK_WIDTH) return w - 32;
    return w - 32 - (w >= 700 ? 110 + 150 : 84 + 130) - 16 - 30;
  }

  private get _tz() { return this._hass?.config?.time_zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone; }

  render() {
    const sensor = this._watched[0];
    if (!this._config) return nothing;
    if (!sensor) return html`<ha-card><div class="empty">Entity ${this._config.entity} not found.</div></ha-card>`;
    if (!this._schedule) return html`<ha-card><div class="empty">No schedule yet.</div></ha-card>`;

    const now = zonedNow(new Date(), this._tz);
    const all = periods(this._schedule, now.weekday, 8);
    const cur = all.find((p) => p.start <= now.seconds && now.seconds < p.end);
    const nxt = cur ? all[all.indexOf(cur) + 1] : undefined;
    const climate = this._watched[1];
    const liveTarget = typeof climate?.attributes?.temperature === "number" ? (climate.attributes.temperature as number) : undefined;
    const schedTemp = cur ? periodTemp(cur) : undefined;
    const override = liveTarget !== undefined && schedTemp !== undefined && displayTemp(schedTemp) !== liveTarget;
    const canEdit = !!this._hass?.user?.is_admin;
    const showRibbon = this._width === 0 || this._width >= RIBBON_MIN_WIDTH;

    return html`
      <ha-card>
        <header>
          <div class="titles">
            <h2>${this._config.title ?? this._schedule.name ?? "Heating schedule"}</h2>
            <p class="now num" aria-live="off">
              ${cur ? html`<strong class="big">${label(cur.entry)}</strong>
                <span>until ${this._whenLabel(nxt?.start, now.seconds)}${nxt ? html`, then <strong>${label(nxt.entry)}</strong>` : nothing}</span>` : "No setpoints"}
            </p>
            ${override ? html`<p class="badge" role="note"><span aria-hidden="true">✋</span> Override: ${formatTemp(liveTarget)} now (schedule says ${formatTemp(schedTemp)})</p>` : nothing}
          </div>
          ${canEdit ? html`<button class="btn" @click=${() => this._openEditor(null)} aria-haspopup="dialog">Edit</button>` : nothing}
        </header>
        <ul class="days">
          ${Array.from({ length: 7 }, (_, i) => this._renderDay(i, now.weekday, now.seconds, all, showRibbon, canEdit))}
        </ul>
      </ha-card>
    `;
  }

  private _whenLabel(start: number | undefined, nowS: number) {
    if (start === undefined) return "later";
    const day = Math.floor(start / DAY_SECONDS);
    const t = formatTime(start % DAY_SECONDS);
    return day === 0 ? t : day === 1 ? `tomorrow ${t}` : `${DAY_NAMES[(Math.floor(nowS / DAY_SECONDS) + day) % 7]} ${t}`;
  }

  private _renderDay(i: number, today: number, nowS: number, all: Period[], showRibbon: boolean, canEdit: boolean) {
    const dayKey = String((today + i) % 7);
    const name = i === 0 ? "Today" : i === 1 ? "Tomorrow" : DAY_NAMES[(today + i) % 7];
    const sps = setpoints(this._schedule!, dayKey);
    const temps = sps.map((s) => entryTemp(s.entry)).filter((t): t is number => t !== undefined).map(displayTemp);
    const range = temps.length ? `${Math.min(...temps)}–${Math.max(...temps)}°` : "no changes";
    const summary = `${sps.length} change${sps.length === 1 ? "" : "s"} · ${range}`;
    const segs = dayPeriods(all, i);
    const open = this._expanded === i;
    const listId = `day-${i}`;
    return html`
      <li class="day ${open ? "open" : ""}">
        <button class="row" aria-expanded=${open} aria-controls=${listId} @click=${() => (this._expanded = open ? null : i)}>
          <span class="name">${name}</span>
          ${showRibbon ? html`<span class="ribbon" aria-hidden="true">
            ${segs.map((p) => {
              const w = ((p.end - p.start) / DAY_SECONDS) * 100;
              const px = (w / 100) * this._ribbonWidth;
              return html`<span class="seg" style="flex-basis:${w}%;background:${tempColor(periodTemp(p))}">${px >= 40 ? label(p.entry) : ""}</span>`;
            })}
            ${i === 0 ? html`<span class="nowline" style="left:${(nowS / DAY_SECONDS) * 100}%"></span>` : nothing}
          </span>` : nothing}
          <span class="summary num">${summary}</span>
          <span class="chev" aria-hidden="true">›</span>
        </button>
        <div class="expand" id=${listId}>
          <div class="inner">
            <ol class="sps num">
              ${sps.map((s) => html`<li><span class="dot" style="background:${tempColor(entryTemp(s.entry))}"></span>${formatTime(s.entry.time)} · ${label(s.entry)}</li>`)}
            </ol>
            ${canEdit ? html`<button class="btn small" @click=${() => this._openEditor(Number(dayKey))} aria-haspopup="dialog">Edit ${name.toLowerCase() === "today" ? "today" : name}</button>` : nothing}
          </div>
        </div>
      </li>
    `;
  }

  private _editor?: HTMLElement & { open(opts: unknown): void; updateHass?(h: Hass): void };

  private async _openEditor(day: number | null) {
    const opener = (this.shadowRoot?.activeElement as HTMLElement) ?? null;
    await import("./editor.ts");
    if (!this._editor) {
      this._editor = document.createElement("nle-schedule-editor") as any;
      this.shadowRoot!.appendChild(this._editor!);
    }
    this._editor!.open({
      hass: this._hass,
      sensorEntity: this._config.entity,
      climateEntity: this._config.climate_entity,
      day,
      opener,
      tz: this._tz,
    });
  }

  static styles = [
    baseStyles,
    css`
      :host { display: block; container-type: inline-size; }
      ha-card { padding: 16px 0 8px; overflow: hidden; }
      .empty { padding: 0 16px 8px; color: var(--nle-muted); }
      header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 0 16px 8px; }
      h2 { margin: 0; font-size: 0.95rem; font-weight: 500; color: var(--nle-muted); }
      .now { margin: 4px 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; }
      .big { font-size: 1.75rem; font-weight: 600; line-height: 1.1; }
      .badge {
        margin: 8px 0 0; display: inline-flex; gap: 6px; padding: 4px 10px; border-radius: 12px; font-size: 0.85rem;
        background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent);
      }
      .days { list-style: none; margin: 0; padding: 0; }
      .day + .day { border-top: 1px solid var(--nle-line); }
      .row {
        width: 100%; min-height: 52px; padding: 6px 16px; border: 0; background: none; text-align: left;
        display: grid; grid-template-columns: 84px 1fr 130px 16px; align-items: center; gap: 10px;
        transition: background-color 150ms;
      }
      .row:hover { background: color-mix(in srgb, var(--nle-accent) 6%, transparent); }
      .name { font-weight: 500; }
      .ribbon {
        position: relative; display: flex; height: 28px; border-radius: 8px; overflow: hidden; min-width: 0;
      }
      .seg {
        display: flex; align-items: center; justify-content: center; min-width: 0; overflow: hidden;
        font-size: 0.72rem; font-weight: 600; color: #1d1d1f; white-space: nowrap;
        box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.55);
      }
      .nowline { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--primary-text-color, #000); border-radius: 1px; }
      .summary { color: var(--nle-muted); font-size: 0.85rem; white-space: nowrap; }
      .chev { color: var(--nle-muted); transition: transform 200ms var(--nle-ease); font-size: 1.2rem; }
      .open .chev { transform: rotate(90deg); }
      .expand { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 220ms var(--nle-ease); }
      .open .expand { grid-template-rows: 1fr; }
      .inner { overflow: hidden; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px; padding: 0 16px; }
      .open .inner { padding-bottom: 12px; }
      .sps { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; }
      .sps li { display: inline-flex; align-items: center; gap: 6px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; }
      .btn.small { min-height: 44px; font-size: 0.9rem; }
      /* Narrow: drop the ribbon, keep text. */
      @container (max-width: ${STACK_WIDTH - 1}px) {
        .row { grid-template-columns: 1fr auto 16px; grid-template-areas: "name summary chev" "ribbon ribbon ribbon"; padding-top: 10px; padding-bottom: 10px; gap: 6px 10px; }
        .name { grid-area: name; } .summary { grid-area: summary; } .chev { grid-area: chev; } .ribbon { grid-area: ribbon; }
      }
      @container (max-width: ${RIBBON_MIN_WIDTH - 1}px) {
        .ribbon { display: none; }
      }
      @container (min-width: 700px) {
        .row { grid-template-columns: 110px 1fr 150px 16px; }
        .ribbon { height: 32px; }
      }
    `,
  ];
}

if (!customElements.get("nle-schedule-card")) {
  customElements.define("nle-schedule-card", NleScheduleCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "nle-schedule-card",
    name: "NLE heating schedule",
    description: "Upcoming thermostat schedule with an editor (previews changes; nothing is sent yet).",
    preview: true,
  });
}
