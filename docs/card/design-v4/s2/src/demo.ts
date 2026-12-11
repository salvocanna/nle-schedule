// Demo page: an HA-like dashboard column hosting the card, with theme and width controls.
import sample from "../../sample-schedule.json";
import "./card";
import type { HeatingScheduleCard } from "./card";
import { loop } from "./motion";
import { hapticLog } from "./haptics";

const q = new URLSearchParams(location.search);
const card = document.querySelector("heating-schedule-card-s2") as HeatingScheduleCard;
card.setSchedule(JSON.parse(JSON.stringify(sample)));
if (q.has("now")) {
  const [wd, hh, mm] = q.get("now")!.split(/[,:]/).map(Number);
  card.setNow(() => ({ weekday: wd, seconds: hh * 3600 + mm * 60 }));
}
card.setLive({ roomTemp: 20.4, override: q.has("override") ? { temp: 22, until: 18 * 3600 } : null });

const html = document.documentElement;
const setTheme = (dark: boolean) => html.classList.toggle("dark", dark);
const mq = matchMedia("(prefers-color-scheme: dark)");
setTheme(q.get("theme") ? q.get("theme") === "dark" : mq.matches);
document.getElementById("theme")!.addEventListener("click", () => setTheme(!html.classList.contains("dark")));
const col = document.getElementById("col")!;
const w = document.getElementById("w") as HTMLSelectElement;
if (q.get("w")) w.value = q.get("w")!;
const applyW = () => (col.style.maxWidth = w.value === "auto" ? "" : `${w.value}px`);
w.addEventListener("change", applyW);
applyW();
(window as unknown as { __s2: unknown }).__s2 = { card, loop, hapticLog };
