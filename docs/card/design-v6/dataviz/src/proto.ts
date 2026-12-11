// Phone prototype of the ring as a chart: the real card (frontend/src), the sample schedule,
// a mock Home Assistant. The room's history is SIMULATED (frontend/e2e/sim.ts); the preview service
// is emulated locally, so nothing leaves the page and nothing is ever sent to a thermostat.
import sample from "../../../design-v4/sample-schedule.json";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model.ts";
import { roomHistory } from "../../../../../frontend/e2e/sim.ts";

const q = new URLSearchParams(location.search);
// ?at=19:30 pretends it is that time today (the Date shim moves only wall-clock time)
const at = q.get("at")?.match(/^(\d\d?):(\d\d)$/);
if (at) {
  const R = Date, t = new R(); t.setHours(+at[1], +at[2], 0, 0);
  const off = t.getTime() - R.now();
  class D extends R {
    constructor(...a: any[]) { if (a.length) super(...(a as [])); else super(R.now() + off); }
    static now() { return R.now() + off; }
  }
  (globalThis as any).Date = D;
}
if (q.get("theme") === "dark" || (!q.get("theme") && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
const base = structuredClone(sample) as unknown as Schedule;
for (const d of Object.values(base.days)) for (const e of Object.values(d)) Object.assign(e, { touched_at: 1, touched_by: 1, touched_tzo: 0 });
const SHA = "a".repeat(64);
const noHist = q.get("hist") === "off";
const mid = (() => { const n = new Date(); n.setHours(0, 0, 0, 0); return n.getTime(); })();
const sim = roomHistory(mid, tz, undefined, base.days);
const room = (sim.at(-1)?.a.current_temperature as number) ?? 20;

const hass: any = {
  user: { is_admin: q.get("admin") !== "0" },
  config: { time_zone: tz },
  states: {
    "sensor.heating_schedule": { entity_id: "sensor.heating_schedule", state: "a", attributes: { ...base, week_start: "monday", config_entry_id: "entry1", sha256: SHA } },
    "climate.heating": { entity_id: "climate.heating", state: "heat", attributes: { current_temperature: room, hvac_action: sim.at(-1)?.a.hvac_action } },
  },
  async callWS(msg: any) {
    await new Promise((r) => setTimeout(r, 120));
    if (msg.type === "history/history_during_period") return noHist ? {} : { [msg.entity_ids[0]]: roomHistory(Date.parse(msg.start_time), tz, room, base.days) };
    // MOCK of nle_schedule.preview_set_schedule: computes what would be sent; sends nothing.
    const after = applyOps(base, msg.service_data.changes as EditOp[], { touched_at: 1, touched_by: 1, touched_tzo: 0 });
    const body = JSON.stringify({ schedule: after });
    return { response: { sent: false, stale: false, identical: false, changed_entries: diff(base, after).map((c) => `${c.day}/${c.key}`).sort(),
      would_send: { method: "PUT", path: "/thermostat/(mock)/schedule", body }, would_send_bytes: body.length, would_send_sha256: "c".repeat(64) } };
  },
};

await import("../../../../../frontend/src/card.ts");
const card: any = document.createElement("nle-schedule-card");
Object.assign(card, { layout: "grid", preview: false, editMode: false, isPanel: false });
card.setConfig({ type: "custom:nle-schedule-card", entity: "sensor.heating_schedule", climate_entity: "climate.heating", title: "Heating" });
card.hass = hass;
document.querySelector("#host")!.appendChild(card);
// nav: other times of day, history on/off, theme
const link = (k: string, v: string | null) => { const p = new URLSearchParams(location.search); if (v === null) p.delete(k); else p.set(k, v); return `?${p}`; };
document.querySelector("#nav")!.innerHTML =
  ["06:30", "08:00", "13:00", "19:30", "23:30"].map((t) => `<a href="${link("at", t)}">${t}</a>`).join("") + `<a href="${link("at", null)}">now</a>` +
  `<span></span><a href="${link("hist", noHist ? null : "off")}">${noHist ? "room line on" : "room line off"}</a>` +
  `<a href="${link("theme", document.documentElement.classList.contains("dark") ? "light" : "dark")}">theme</a>`;
