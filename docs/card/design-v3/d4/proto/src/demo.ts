import "./card";
import sample from "../../../sample-schedule.json";
const card = document.querySelector("unfold-schedule-card") as any;
const q = new URLSearchParams(location.search);
card.setConfig({ title: "Living room" });
card.schedule = sample;
// Fixed "now" for reproducible screenshots: Wednesday 18:40 in the home's zone.
card.liveContext = { current: 20.4, target: 21.5, override: q.has("override"), weekday: 2, seconds: 18 * 3600 + 40 * 60 };
// Stand-in for the HA preview service: echoes what the integration would send. Nothing is sent anywhere.
card.previewFn = async (ops: unknown[]) => ({ service: "preview_schedule", dry_run: true, ops_applied: ops.length, request: { method: "POST", path: "/api/thermostat/<device>/schedule", body: { ops } } });
(window as any).card = card;
const w = document.getElementById("w") as HTMLInputElement;
const wrap = document.getElementById("wrap")!;
if (q.get("w")) { wrap.style.width = q.get("w") + "px"; w.value = q.get("w")!; }
w.oninput = () => (wrap.style.width = w.value + "px");
