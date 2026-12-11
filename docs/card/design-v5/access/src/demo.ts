// Prototype page: the real card (frontend/src) with the invented sample schedule and a fake Home
// Assistant. The preview service is emulated locally with the card's own model; nothing leaves the page.
import "../../../../../frontend/src/card.ts";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";
import sample from "../../../design-v4/sample-schedule.json";

const original = sample as unknown as Schedule;
const SHA = "a".repeat(64);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
let admin = true;
const hass = () => ({
  user: { is_admin: admin },
  config: { time_zone: tz },
  states: {
    "sensor.heating_schedule": { entity_id: "sensor.heating_schedule", state: "x", attributes: { ...original, week_start: "monday", config_entry_id: "demo", sha256: SHA } },
    "climate.heating": { entity_id: "climate.heating", state: "heat", attributes: { current_temperature: 20.4, hvac_action: "idle" } },
  },
  async callWS(msg: any) {
    await new Promise((r) => setTimeout(r, 150));
    const after = applyOps(original, msg.service_data.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
    const body = JSON.stringify({ schedule: after });
    return { response: { sent: false, stale: false, identical: false,
      changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(),
      would_send: { method: "PUT", path: "/thermostat/1/schedule", body }, would_send_bytes: body.length, would_send_sha256: "c".repeat(64) } };
  },
});

const card: any = document.createElement("nle-schedule-card");
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.heating_schedule", climate_entity: "climate.heating" });
card.hass = hass();
document.querySelector("#host")!.appendChild(card);

const ro = document.querySelector<HTMLInputElement>("#ro")!;
ro.addEventListener("change", () => { admin = !ro.checked; card.hass = hass(); });
const dark = document.querySelector<HTMLInputElement>("#dark")!;
dark.checked = matchMedia("(prefers-color-scheme: dark)").matches;
const theme = () => document.documentElement.classList.toggle("dark", dark.checked);
dark.addEventListener("change", theme);
theme();
