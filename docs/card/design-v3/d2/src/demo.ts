// Demo harness only: mock "hass", HA-like theme variables, and a fake preview service.
// The card is nested two shadow roots deep, as in HA's dashboard.
import "./card";
import type { LoupeScheduleCard } from "./card";
import sample from "../../sample-schedule.json";
import { applyOps, diff, type EditOp, type Schedule } from "../../../../../frontend/src/model";

const base = sample as unknown as Schedule;
const params = new URLSearchParams(location.search);

// Mock preview, standing in for the integration's preview service. Nothing is sent anywhere.
async function preview(ops: EditOp[]) {
  await new Promise((r) => setTimeout(r, 250));
  const after = applyOps(base, ops, { touched_at: 0, touched_by: 0, touched_tzo: 0 });
  const days = [...new Set(ops.map((o) => o.day))].sort();
  return {
    mock: "stand-in for the HA preview service; nothing was sent",
    service: "preview_schedule_edit",
    ops,
    summary: diff(base, after).map((c) => c.text),
    would_send: { method: "PUT", body: { days: Object.fromEntries(days.map((d) => [d, after.days[d]])) } },
  };
}

class MockDashboard extends HTMLElement {
  card!: LoupeScheduleCard;
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    const col = document.createElement("div");
    col.className = "col";
    root.innerHTML = `<style>.col{width:var(--col,100%);margin:0 auto;transition:width .4s}</style>`;
    root.append(col);
    this.card = document.createElement("loupe-schedule-card") as LoupeScheduleCard;
    col.append(this.card);
  }
}
customElements.define("mock-dashboard", MockDashboard);

const dash = document.querySelector("mock-dashboard") as MockDashboard;
const card = dash.card;
card.live = {
  weekday: Number(params.get("wd") ?? 2),
  seconds: Number(params.get("t") ?? 18 * 3600 + 40 * 60),
  room: 20.4,
  target: params.has("override") ? 23 : 21.5,
  override: params.has("override"),
};
card.preview = preview;
card.setSchedule(base);
if (params.get("w")) dash.style.setProperty("--col", params.get("w") + "px");
(window as unknown as { card: LoupeScheduleCard }).card = card;
