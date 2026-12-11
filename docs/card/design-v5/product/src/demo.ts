// Prototype page: the real card bundle with a mock Home Assistant (no network). The preview service
// is emulated with the card's own model; nothing exists to send anything to.
import sample from "../../../design-v4/sample-schedule.json";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";

const original = sample as unknown as Schedule;
const SHA = "a".repeat(64);
const q = new URLSearchParams(location.search);
const state = { admin: q.get("admin") !== "0", override: q.get("override") === "1", dark: q.get("theme") === "dark" || (!q.get("theme") && matchMedia("(prefers-color-scheme: dark)").matches) };

function hass() {
  return {
    user: { is_admin: state.admin },
    config: { time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    states: {
      "sensor.heating_schedule": { entity_id: "sensor.heating_schedule", state: "a", attributes: { ...original, config_entry_id: "demo", sha256: SHA } },
      "climate.heating": { entity_id: "climate.heating", state: "heat", attributes: { current_temperature: 20.4, temperature: state.override ? 23 : undefined, hvac_action: "idle" } },
    },
    async callWS(msg: any) {
      await new Promise((r) => setTimeout(r, 250));
      const d = msg.service_data;
      const after = applyOps(original, d.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
      const body = JSON.stringify({ schedule: after });
      return { response: { sent: false, stale: false, identical: false, changed_entries: diff(original, after).map((c) => `${c.day}/${c.key}`).sort(),
        would_send: { method: "PUT", path: "/thermostat/1/schedule", body }, would_send_bytes: body.length, would_send_sha256: "c".repeat(64) } };
    },
  };
}

await import("./nle-schedule-card.js" as string);
let card: any;
function mount() {
  document.documentElement.classList.toggle("dark", state.dark);
  card?.remove();
  card = document.createElement("nle-schedule-card");
  Object.assign(card, { layout: "grid", preview: false, editMode: false, isPanel: false });
  card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.heating_schedule", climate_entity: "climate.heating" });
  card.hass = hass();
  document.querySelector("#col")!.prepend(card);
  for (const [k, v] of Object.entries(state)) (document.getElementById(k) as HTMLInputElement).checked = v as boolean;
}
for (const k of Object.keys(state) as (keyof typeof state)[])
  document.getElementById(k)!.addEventListener("change", (e) => { state[k] = (e.target as HTMLInputElement).checked; mount(); });

// Stand-in for Home Assistant's more-info dialog, which a hold on the ring (or "Thermostat") opens.
const mi = document.getElementById("moreinfo") as HTMLDialogElement;
window.addEventListener("hass-more-info", (e: any) => { (mi.querySelector("code") as HTMLElement).textContent = e.detail.entityId; mi.showModal(); });
mi.addEventListener("click", (e) => { if (e.target === mi || (e.target as HTMLElement).closest("button")) mi.close(); });
mount();
