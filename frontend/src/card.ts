// <nle-schedule-card>: the week at a glance (a 24-hour ring for today, then one bar per day);
// tap a day and its bar grows into a chart you edit in place. Edits end in the integration's
// preview service: nothing here ever writes to the thermostat.
//
// This entry is deliberately tiny: it registers the element and keeps what Home Assistant gives
// it; the view (React + motion, app.tsx) loads as a chunk and mounts one React root in the
// card's shadow root. Its own members are #private: HA sets `hass`, `layout`, `preview`,
// `editMode` and `isPanel` on every card, and none of those names may be reused.
import type { CardConfig, Hass } from "./shared.ts";
import type { Ctl } from "./ctl.ts";

declare global {
  interface Window { customCards?: unknown[] }
}

export class NleScheduleCard extends HTMLElement {
  #sr = this.attachShadow({ mode: "open" });
  #config?: CardConfig;
  #hass?: Hass;
  #ctl?: Ctl;
  #loading?: Promise<Ctl>;

  setConfig(config: CardConfig) {
    if (!config?.entity) throw new Error("Set `entity` to the NLE Schedule sensor (sensor.*_schedule)");
    this.#config = config;
    this.#ctl?.setConfig(config);
  }
  set hass(hass: Hass) {
    this.#hass = hass;
    this.#ctl?.setHass(hass);
  }
  get hass() { return this.#hass as Hass; }

  connectedCallback() {
    this.#loading ??= import("./app.tsx").then(({ mount }) => {
      const host = document.createElement("div");
      this.#sr.appendChild(host);
      const { ctl } = mount(host, this.#sr);
      // replay what arrived while the view was loading
      if (this.#config) ctl.setConfig(this.#config);
      if (this.#hass) ctl.setHass(this.#hass);
      this.#ctl = ctl;
      return ctl;
    });
    this.#ctl?.attach();
  }
  disconnectedCallback() { this.#ctl?.detach(); }

  /** Test hook: resolves to the card's controller once the view has loaded. */
  inspect() { return this.#loading; }

  static getStubConfig(hass: Hass): Partial<CardConfig> {
    const sensor = Object.values(hass.states).find((s) => s.entity_id.startsWith("sensor.") && s.attributes?.days && s.attributes?.config_entry_id);
    const climate = Object.keys(hass.states).find((e) => e.startsWith("climate."));
    return { entity: sensor?.entity_id ?? "", ...(climate ? { climate_entity: climate } : {}) };
  }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
}

if (!customElements.get("nle-schedule-card")) customElements.define("nle-schedule-card", NleScheduleCard);
window.customCards = window.customCards ?? [];
if (!window.customCards.some((c) => (c as { type?: string }).type === "nle-schedule-card"))
  window.customCards.push({ type: "nle-schedule-card", name: "NLE heating schedule", description: "Heating schedule: the week at a glance, edit by dragging, preview what would be sent (nothing is sent yet)." });
