// Prototype harness: feeds the card the sample schedule, a fake live context and a mock preview service.
import "./card";
import sample from "../../sample-schedule.json";
import * as M from "../../../../../frontend/src/model";
import type { RisingRibbonsCard } from "./card";

const q = new URLSearchParams(location.search);
const card = document.querySelector("rising-ribbons-card") as RisingRibbonsCard;
const [d, h] = (q.get("now") ?? "0:7.25").split(":").map(Number);
card.original = structuredClone(sample) as M.Schedule;
card.title = "Living room";
card.live = {
  now: { weekday: d, seconds: Math.round(h * 3600), offset: 3600 },
  room: 20.4,
  target: q.get("override") ? 23 : undefined,
  override: !!q.get("override"),
};
card.previewer = async (ops) => {
  // Stand-in for the integration's preview service (return_response). Nothing leaves the page.
  await new Promise((r) => setTimeout(r, 350));
  return { service: "preview (mock)", data: { ops } };
};
card.requestUpdate();
(window as unknown as { card: unknown }).card = card;
