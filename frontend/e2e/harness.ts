// Mock Home Assistant for the e2e run: real bundle, fake hass. The preview service is emulated
// with the same model the card uses (the Python side has its own tests).
import { fixture } from "../test/fixture.ts";
import { applyOps, diff, type EditOp } from "../src/model.ts";

const original = fixture();
if (new URLSearchParams(location.search).get("theme") === "dark") document.documentElement.classList.add("dark");
const params = new URLSearchParams(location.search);
const calls: any[] = ((window as any).__calls = []);
const SHA = "a".repeat(64);

const hass: any = {
  user: { is_admin: params.get("admin") !== "0" },
  config: { time_zone: "Europe/London" },
  states: {
    "sensor.thermostat_schedule": {
      entity_id: "sensor.thermostat_schedule", state: "aaaaaaaaaaaa",
      attributes: { ...original, day_keys: { "0": "monday", "1": "tuesday", "2": "wednesday", "3": "thursday", "4": "friday", "5": "saturday", "6": "sunday" }, display_order: ["0", "1", "2", "3", "4", "5", "6"], config_entry_id: "entry1", sha256: SHA },
    },
    "climate.thermostat": { entity_id: "climate.thermostat", state: "heat", attributes: { current_temperature: 20.4, temperature: params.get("override") ? 23 : undefined } },
  },
  async callWS(msg: any) {
    calls.push(msg);
    await new Promise((r) => setTimeout(r, 150));
    const d = msg.service_data;
    if (params.get("stale") || d.base_sha256 !== SHA) return { response: { sent: false, stale: true, current_sha256: "b".repeat(64) } };
    const after = applyOps(original, d.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
    const body = JSON.stringify({ schedule: after });
    return { response: {
      sent: false, stale: false, identical: false,
      changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(),
      would_send: { method: "PUT", path: "/thermostat/1111/schedule", body },
      would_send_bytes: body.length, would_send_sha256: "c".repeat(64),
    } };
  },
};

await import(/* @vite-ignore */ "/custom_components/nle_schedule/frontend/nle-schedule-card.js" as any);
const card: any = document.createElement("nle-schedule-card");
// Properties HA's sections view sets on every card, so a name clash fails here.
Object.assign(card, { layout: "grid", preview: false, editMode: false, isPanel: false });
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.thermostat_schedule", climate_entity: "climate.thermostat" });
card.hass = hass;
document.querySelector("#host")!.appendChild(card);
// The checks probe the card's controller (state and animated values), not the element.
(window as any).__ctl = await card.inspect();
(window as any).__ready = true;
