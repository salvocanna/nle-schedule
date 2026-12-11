// Prototype page: the real card (frontend/src) with a fake Home Assistant, the sample schedule
// and the preview service emulated locally. No network requests; nothing is sent anywhere.
import sample from "../../../design-v4/sample-schedule.json";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";
import "../../../../../frontend/src/card.ts";

const original = sample as unknown as Schedule;
const q = new URLSearchParams(location.search);
const SHA = "a".repeat(64);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function makeHass(admin: boolean): any {
  return {
    user: { is_admin: admin },
    config: { time_zone: tz },
    states: {
      "sensor.heating_schedule": { entity_id: "sensor.heating_schedule", state: "x", attributes: { ...original, week_start: "monday", config_entry_id: "demo", sha256: SHA } },
      "climate.heating": { entity_id: "climate.heating", state: "heat", attributes: { current_temperature: 20.4, hvac_action: "heating" } },
    },
    async callWS(msg: any) {
      await new Promise((r) => setTimeout(r, 250));
      const d = msg.service_data;
      const after = applyOps(original, d.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
      const body = JSON.stringify({ schedule: after });
      return { response: { sent: false, stale: false, identical: false, changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(), would_send: { method: "PUT", path: "/thermostat/schedule", body }, would_send_bytes: body.length, would_send_sha256: "c".repeat(64) } };
    },
  };
}

const admin = q.get("admin") !== "0";
if (q.get("theme") === "dark" || (!q.get("theme") && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");
const card: any = document.createElement("nle-schedule-card");
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.heating_schedule", climate_entity: "climate.heating" });
card.hass = makeHass(admin);
document.querySelector("#host")!.appendChild(card);
(document.querySelector("#ro") as HTMLInputElement).checked = !admin;
document.querySelector("#ro")!.addEventListener("change", (e) => { const u = new URL(location.href); u.searchParams.set("admin", (e.target as HTMLInputElement).checked ? "0" : "1"); location.href = u.href; });
document.querySelector("#dk")!.addEventListener("change", (e) => document.documentElement.classList.toggle("dark", (e.target as HTMLInputElement).checked));
(document.querySelector("#dk") as HTMLInputElement).checked = document.documentElement.classList.contains("dark");
