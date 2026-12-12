// Prototype page: the real card (frontend/src) with the invented sample schedule and a mock Home
// Assistant. The preview service is emulated with the card's own model; nothing leaves the page.
import sample from "../../../design-v4/sample-schedule.json";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";
import "../../../../../frontend/src/card.ts";

const original = sample as unknown as Schedule;
const q = new URLSearchParams(location.search);
const SHA = "a".repeat(64);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const calls: unknown[] = ((window as any).__calls = []);

const climate = (o: Record<string, unknown> = {}) => ({ entity_id: "climate.heating", state: "heat", attributes: { current_temperature: 20.4, hvac_action: "idle", ...o } });
const hass: any = {
  user: { is_admin: q.get("admin") !== "0" },
  config: { time_zone: tz },
  states: {
    "sensor.heating_schedule": { entity_id: "sensor.heating_schedule", state: "a", attributes: { ...original, config_entry_id: "demo", sha256: SHA } },
    "climate.heating": climate(),
  },
  async callWS(msg: any) {
    calls.push(msg);
    await new Promise((r) => setTimeout(r, 180));
    const after = applyOps(original, msg.service_data.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
    const body = JSON.stringify({ schedule: after });
    return { response: {
      sent: false, stale: false, identical: false, mock: true,
      changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(),
      would_send: { method: "PUT", path: "/thermostat/<id>/schedule", body },
      would_send_bytes: body.length, would_send_sha256: "c".repeat(64),
    } };
  },
};

const card: any = document.createElement("nle-schedule-card");
Object.assign(card, { layout: "grid", preview: false, editMode: false, isPanel: false });
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.heating_schedule", climate_entity: "climate.heating", title: "Heating" });
card.hass = hass;
document.querySelector("#host")!.appendChild(card);
// For the measurements: the card's controller (its state and animated values).
(window as any).__card = await card.inspect();
(window as any).__ready = true;
