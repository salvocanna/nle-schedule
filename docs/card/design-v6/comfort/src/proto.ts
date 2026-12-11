// Prototype page for a phone: the real card (frontend/src) with a mock Home Assistant.
// Invented data: docs/card/design-v4/sample-schedule.json and a synthetic week of room history.
// Nothing is sent anywhere: the preview service is emulated in the page with the card's own model.
import sample from "../../../design-v4/sample-schedule.json";
import { applyOps, diff, zonedNow, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";
import { synthHistory } from "../../../../../frontend/e2e/history.ts";

const params = new URLSearchParams(location.search);
// ?at=HH:MM: pretend it is that time today (the clock keeps running from there)
const at = params.get("at");
if (at && /^\d\d:\d\d$/.test(at)) {
  const [h, m] = at.split(":").map(Number);
  const d = new Date(); d.setHours(h, m, 0, 0);
  const off = d.getTime() - Date.now(), R = Date;
  class D extends R {
    constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(R.now() + off); }
    static now() { return R.now() + off; }
  }
  (globalThis as { Date: DateConstructor }).Date = D as DateConstructor;
}
if (params.get("theme") === "dark" || (!params.get("theme") && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const original = sample as unknown as Schedule;
const SHA = "a".repeat(64);
const z = zonedNow(new Date(), tz);
const hist = synthHistory(original, Date.now(), z.weekday * 1440 + Math.floor(z.seconds / 60));
const last = hist[hist.length - 1].a;

const hass = {
  user: { is_admin: params.get("admin") !== "0" },
  config: { time_zone: tz },
  states: {
    "sensor.heating_schedule": { entity_id: "sensor.heating_schedule", state: "aaaaaaaaaaaa", attributes: { ...original, week_start: "monday", config_entry_id: "entry1", sha256: SHA } },
    "climate.heating": { entity_id: "climate.heating", state: "heat", attributes: { current_temperature: last.current_temperature, temperature: last.temperature, hvac_action: last.hvac_action } },
  },
  async callWS(msg: any) {
    if (msg.type === "history/history_during_period") return { "climate.heating": hist };
    await new Promise((r) => setTimeout(r, 150));
    const d = msg.service_data;
    if (d.base_sha256 !== SHA) return { response: { sent: false, stale: true, current_sha256: "b".repeat(64) } };
    const after = applyOps(original, d.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
    const body = JSON.stringify({ schedule: after });
    return { response: { sent: false, stale: false, identical: false, changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(),
      would_send: { method: "PUT", path: "/thermostat/0000/schedule", body }, would_send_bytes: body.length, would_send_sha256: "c".repeat(64) } };
  },
};

await import("../../../../../frontend/src/card.ts");
const card: any = document.createElement("nle-schedule-card");
Object.assign(card, { layout: "grid", preview: false, editMode: false, isPanel: false });
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.heating_schedule", climate_entity: "climate.heating" });
card.hass = hass;
document.querySelector("#host")!.appendChild(card);
for (const a of document.querySelectorAll<HTMLAnchorElement>("nav a")) if ((a.search || "?") === (at ? `?at=${at}` : "?")) a.setAttribute("aria-current", "page");
(window as any).__ready = true;
