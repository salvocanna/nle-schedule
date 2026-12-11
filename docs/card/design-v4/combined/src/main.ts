// Demo harness: a stand-in for a Home Assistant dashboard. The card sits two shadow roots
// deep inside a grid column whose width you can change, with HA's theme variables.
import { HeatingCard } from "./card";
import sample from "../../sample-schedule.json";
import type { Schedule } from "../../../../../frontend/src/model";

customElements.define("heating-schedule-card", HeatingCard);

class Shell extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{display:block}</style><slot></slot>`;
  }
}
customElements.define("mock-hui-view", Shell);

const host = document.getElementById("col")!;
const slot = document.getElementById("cardslot")!;
const view = document.createElement("mock-hui-view");
const inner = view.shadowRoot!;
const wrap = document.createElement("div");
inner.appendChild(wrap);
const cardShell = document.createElement("div");
cardShell.attachShadow({ mode: "open" });
wrap.appendChild(cardShell);
const card = document.createElement("heating-schedule-card") as HeatingCard;
cardShell.shadowRoot!.appendChild(card);
slot.appendChild(view);

card.schedule = structuredClone(sample) as unknown as Schedule;
const params = new URLSearchParams(location.search);
const wm = params.get("now"); // e.g. ?now=0:07:10  (day:hh:mm) for reproducible tests
let weekMinute: number | undefined;
if (wm) {
  const [d, h, m] = wm.split(":").map(Number);
  weekMinute = d * 1440 + h * 60 + m;
}
const live = { room: 20.4, override: false, overrideUntil: "18:00", overrideTemp: 22, weekMinute };
card.liveContext = live;
(window as unknown as { card: HeatingCard }).card = card;

// controls
const w = document.getElementById("w") as HTMLInputElement;
const wl = document.getElementById("wl")!;
const setW = () => {
  const v = +w.value;
  host.style.width = v >= 1000 ? "100%" : `${v}px`;
  wl.textContent = v >= 1000 ? "full" : `${v}px`;
};
w.addEventListener("input", setW);
if (params.get("w")) w.value = params.get("w")!;
setW();
const theme = document.getElementById("theme") as HTMLButtonElement;
const setTheme = (dark: boolean) => {
  document.documentElement.classList.toggle("dark", dark);
  theme.textContent = dark ? "Light theme" : "Dark theme";
};
setTheme(params.get("theme") === "dark" || (!params.get("theme") && matchMedia("(prefers-color-scheme: dark)").matches));
theme.addEventListener("click", () => setTheme(!document.documentElement.classList.contains("dark")));
const ov = document.getElementById("ov") as HTMLButtonElement;
ov.addEventListener("click", () => {
  live.override = !live.override;
  ov.setAttribute("aria-pressed", String(live.override));
  card.liveContext = { ...live };
});
if (params.get("controls") === "0") document.getElementById("controls")!.style.display = "none";
