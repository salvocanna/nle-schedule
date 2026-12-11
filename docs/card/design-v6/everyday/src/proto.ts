// Phone prototype: the real card (frontend/src) with a mock Home Assistant and the invented sample
// schedule. No network: the preview service is emulated locally, and "Right now" ends in a mock.
import sample from "../../../design-v4/sample-schedule.json";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";
import "../../../../../frontend/src/card.ts";

const original = sample as unknown as Schedule;
const SHA = "a".repeat(64);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const q = (s: string) => document.querySelector(s) as HTMLInputElement;

function hassFor(): any {
  const admin = q("#admin").checked, override = q("#ovr").checked;
  return {
    user: { is_admin: admin },
    config: { time_zone: tz },
    states: {
      "sensor.demo_schedule": { entity_id: "sensor.demo_schedule", state: "aaaaaaaaaaaa", attributes: { ...original, week_start: "monday", config_entry_id: "demo", sha256: SHA } },
      "climate.demo": { entity_id: "climate.demo", state: "heat", attributes: { current_temperature: 19.6, temperature: override ? 22.5 : undefined } },
    },
    async callWS(msg: any) {
      await new Promise((r) => setTimeout(r, 250));
      const d = msg.service_data;
      const after = applyOps(original, d.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
      const body = JSON.stringify({ schedule: after });
      return { response: { sent: false, stale: false, identical: false, changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(),
        would_send: { method: "PUT", path: "/thermostat/demo/schedule", body }, would_send_bytes: body.length, would_send_sha256: "c".repeat(64) } };
    },
  };
}

let card: any;
function mount() {
  card?.remove();
  card = document.createElement("nle-schedule-card");
  card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.demo_schedule", climate_entity: "climate.demo" });
  card.hass = hassFor();
  document.querySelector("#host")!.appendChild(card);
}
for (const id of ["#admin", "#ovr"]) q(id).addEventListener("change", mount);
q("#dark").addEventListener("change", () => document.documentElement.classList.toggle("dark", q("#dark").checked));
mount();
