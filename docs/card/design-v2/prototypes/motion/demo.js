// Motion prototype: a vanilla custom element with a shadow root (same constraints as the Lit
// card: shadow DOM, native <dialog> in the top layer, HA theme variables). Demonstrates
//   1. container transform: glance day block -> editor (and back, to whichever day you end on)
//   2. layout animation: setpoint add / delete (+undo) / reorder, and direction-aware day switch
// Sample data is invented; nothing here talks to anything.
import { springTo, flip, ghostOut, current, SPRINGS, reduced } from "./spring.js";

const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TODAY = 2; // Wednesday
let uid = 0;
const sp = (h, m, temp) => ({ id: ++uid, t: h * 60 + m, temp });
const weekday = () => [sp(6, 30, 21), sp(8, 15, 18.5), sp(12, 0, 19.5), sp(13, 30, 18.5), sp(17, 0, 21.5), sp(22, 30, 17)];
const weekend = () => [sp(8, 0, 21), sp(11, 0, 20), sp(16, 30, 21.5), sp(23, 0, 17)];
const week = [weekday(), weekday(), weekday(), weekday(), weekday(), weekend(), weekend()];
week[4].splice(2, 2); // Friday: fewer changes

const hhmm = (t) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
const deg = (x) => `${Math.round(x * 2) / 2}°`;
const color = (temp) => `hsl(${200 - ((Math.min(23, Math.max(16, temp)) - 16) / 7) * 175} 72% 70%)`;
const sorted = (d) => week[d].slice().sort((a, b) => a.t - b.t);
const carry = (d) => sorted((d + 6) % 7).at(-1)?.temp ?? 18;

function ribbon(d, big) {
  const s = sorted(d), segs = [];
  let start = 0, temp = carry(d);
  for (const p of [...s, { t: 1440 }]) {
    if (p.t > start) segs.push([start, p.t, temp]);
    start = p.t; temp = p.temp;
  }
  return segs.map(([a, b, t]) => `<span class="seg" style="flex-basis:${((b - a) / 1440) * 100}%;background:${color(t)}"><b>${(b - a) / 1440 > (big ? 0.11 : 0.14) ? deg(t) : ""}</b></span>`).join("");
}

const css = `
:host { display:block; --accent: var(--primary-color, #03a9f4); --muted: var(--secondary-text-color, #666); --line: var(--divider-color, rgba(127,127,127,.25));
  --bg: var(--card-background-color, #fff); color: var(--primary-text-color, #1a1a1a); font: 16px/1.3 system-ui, -apple-system, Roboto, sans-serif; }
* { box-sizing: border-box; }
button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.num { font-variant-numeric: tabular-nums; }
.btn { min-height: 44px; min-width: 44px; padding: 0 16px; border-radius: 22px; border: 1px solid var(--line); background: transparent;
  display: inline-flex; align-items: center; justify-content: center; transition: transform 160ms cubic-bezier(.2,.8,.2,1), background-color 150ms; }
.btn:active { transform: scale(.95); }
.btn.primary { background: var(--accent); color: #fff; border-color: transparent; }
.card { background: var(--bg); border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
header { padding: 16px 16px 8px; } .muted { color: var(--muted); font-size: .9rem; }
.big { font-size: 2.2rem; font-weight: 700; } .big span { font-size: 1rem; font-weight: 400; }
ul.days { list-style: none; margin: 0; padding: 0; position: relative; }
li.day { position: relative; background: var(--bg); border-top: 1px solid var(--line); }
.row { width: 100%; border: 0; background: none; text-align: left; padding: 12px 16px; display: grid; grid-template-columns: 1fr auto 20px; gap: 6px 8px; align-items: center;
  transition: transform 160ms cubic-bezier(.2,.8,.2,1); }
.row:active { transform: scale(.985); }
.name { font-weight: 600; font-size: 1.05rem; } .summary { color: var(--muted); font-size: .85rem; }
.chev { color: var(--muted); display: inline-block; text-align: center; }
.ribbon { grid-column: 1 / -1; display: flex; height: 28px; border-radius: 9px; overflow: hidden; gap: 1px; transform-origin: 0 0; }
.seg { display: flex; align-items: center; justify-content: center; min-width: 0; font-size: .78rem; font-weight: 600; color: #1a1a1a; }
.seg b { font-weight: 600; }
.expand { padding: 0 16px 14px; }
.expand[hidden] { display: none; }
.expand ol { margin: 4px 0 10px; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; font-size: .95rem; }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; }

dialog.editor { border: 0; padding: 0; margin: auto; color: inherit; background: var(--bg); overflow: hidden;
  width: min(560px, 100vw - 48px); max-width: none; height: min(760px, 100dvh - 48px); max-height: none; border-radius: 22px; }
dialog.editor[open] { display: flex; }
dialog.editor::backdrop { background: rgba(0,0,0,.45); }
@media (max-width: 600px) { dialog.editor { width: 100vw; height: 100dvh; border-radius: 0; } }
.content { display: flex; flex-direction: column; gap: 12px; padding: 16px; width: 100%; min-height: 0; position: relative; }
.top { display: flex; align-items: center; justify-content: space-between; }
h2 { margin: 0; font-size: 1.35rem; } h2:focus { outline: none; }
.pills { position: relative; display: flex; justify-content: space-between; }
.pill { position: relative; z-index: 1; border: 0; background: none; min-width: 44px; height: 44px; border-radius: 22px; font-size: .95rem; transition: color 200ms; }
.pill[aria-selected=true] { color: #fff; font-weight: 600; }
.ind { transform-origin: 0 0; position: absolute; top: 0; left: 0; height: 44px; border-radius: 22px; background: var(--accent); }
.content > .ribbon { height: 44px; border-radius: 12px; flex: none; position: relative; z-index: 4; }
.content > .ribbon .seg { font-size: .85rem; }
.listwrap { position: relative; flex: 1; min-height: 0; overflow: auto; overflow-x: hidden; margin: 0 -16px; padding: 0 16px; }
ol.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; position: relative; }
ol.list > li { display: flex; align-items: center; gap: 4px; padding: 6px; border-radius: 14px; background: color-mix(in srgb, var(--muted) 9%, var(--bg)); position: relative; }
ol.list > li.lift { z-index: 2; box-shadow: 0 8px 24px rgba(0,0,0,.18); }
.ib { width: 44px; height: 44px; border: 0; background: none; border-radius: 22px; font-size: 1.2rem; }
.ib:active { background: color-mix(in srgb, var(--accent) 15%, transparent); }
.time { width: 64px; text-align: center; font-weight: 600; font-size: 1.1rem; }
.chip { position: relative; overflow: hidden; width: 70px; height: 40px; border-radius: 10px; display: grid; place-items: center; font-weight: 700; color: #1a1a1a; transition: background-color 220ms; }
.chip span { grid-area: 1 / 1; }
.del { margin-left: auto; }
.add { border-style: dashed; width: 100%; }
.foot { display: flex; gap: 8px; } .foot .primary { flex: 1; }
.toast { position: absolute; left: 16px; right: 16px; bottom: 76px; padding: 10px 10px 10px 16px; border-radius: 14px; background: #222; color: #fff;
  display: flex; align-items: center; justify-content: space-between; z-index: 5; }
.toast[hidden] { display: none; }
.toast .btn { border-color: rgba(255,255,255,.3); color: #8fd3ff; }
`;

class DemoCard extends HTMLElement {
  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    this.expanded = null;
    this.day = TODAY;
    this.rows = new Map(); // setpoint id -> <li> (keyed, so FLIP can track identity)
  }
  connectedCallback() { this.render(); }

  // ---------------- glance card ----------------
  dayHTML(i) {
    const d = (TODAY + i) % 7, s = sorted(d), temps = s.map((p) => p.temp);
    const name = i === 0 ? "Today" : i === 1 ? "Tomorrow" : NAMES[d];
    return `<li class="day" data-day="${d}">
      <button class="row" aria-expanded="false" aria-controls="x${d}"><span class="name">${name}</span>
        <span class="summary num">${s.length} changes · ${deg(Math.min(...temps))}–${deg(Math.max(...temps))}</span><span class="chev" aria-hidden="true">›</span>
        <span class="ribbon" aria-hidden="true">${ribbon(d)}</span></button>
      <div class="expand" id="x${d}" hidden><ol class="num">${s.map((p) => `<li><span class="dot" style="background:${color(p.temp)}"></span>${hhmm(p.t)} · ${deg(p.temp)}</li>`).join("")}</ol>
        <button class="btn edit" aria-haspopup="dialog">Edit ${i === 0 ? "today" : NAMES[d]}</button></div></li>`;
  }
  render() {
    this.root.innerHTML = `<style>${css}</style>
      <div class="card"><header><div class="muted">Heating schedule</div><div class="big num">19.5° <span>until 17:00, then <b>21.5°</b></span></div></header>
        <ul class="days">${Array.from({ length: 7 }, (_, i) => this.dayHTML(i)).join("")}</ul></div>
      <dialog class="editor" aria-labelledby="ttl"><div class="content">
        <div class="top"><h2 id="ttl" tabindex="-1"></h2><button class="btn close" aria-label="Close">✕</button></div>
        <div class="pills" role="tablist" aria-label="Day"><span class="ind" aria-hidden="true"></span>
          ${[0, 1, 2, 3, 4, 5, 6].map((k) => { const d = (TODAY + k) % 7; return `<button class="pill" role="tab" data-day="${d}">${NAMES[d].slice(0, 3)}</button>`; }).join("")}</div>
        <div class="ribbon" aria-hidden="true"></div>
        <div class="listwrap"><ol class="list num"></ol></div>
        <button class="btn add">+ Add setpoint</button>
        <div class="foot"><button class="btn primary">Review changes</button></div>
        <div class="toast" role="status" hidden><span></span><button class="btn undo">Undo</button></div>
      </div></dialog>`;
    const $ = (s) => this.root.querySelector(s);
    this.dlg = $("dialog"); this.content = $(".content"); this.list = $("ol.list");
    $("ul.days").addEventListener("click", (e) => {
      const li = e.target.closest("li.day");
      if (e.target.closest(".edit")) this.open(li);
      else if (e.target.closest(".row")) this.toggle(li);
    });
    $(".close").onclick = () => this.close();
    this.dlg.addEventListener("cancel", (e) => { e.preventDefault(); this.close(); });
    $(".pills").onclick = (e) => { const b = e.target.closest(".pill"); if (b) this.switchDay(+b.dataset.day); };
    $(".add").onclick = () => this.add();
    $(".undo").onclick = () => this.undo();
    this.list.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-op]"); if (!b) return;
      const id = +b.closest("li").dataset.id, op = b.dataset.op;
      if (op === "del") this.remove(id); else if (op[0] === "t") this.retime(id, op === "t+" ? 15 : -15); else this.retemp(id, op === "c+" ? 0.5 : -0.5);
    });
  }
  li(d) { return this.root.querySelector(`li.day[data-day="${d}"]`); }

  // Transition 0 (bonus): expand a day in place. Following rows slide down over the revealed
  // content (they are opaque), so it reads as a drawer opening, not a height tween.
  async toggle(li) {
    const ul = this.root.querySelector("ul.days"), ex = li.querySelector(".expand"), chev = li.querySelector(".chev");
    const opening = ex.hidden;
    const prev = this.expanded && this.expanded !== li ? this.expanded : null;
    await flip(ul, "li.day", () => {
      if (prev) this.collapseNow(prev);
      if (opening) { ex.hidden = false; this.expanded = li; } else this.collapseNow(li);
    }, { spring: SPRINGS.container });
    li.querySelector(".row").setAttribute("aria-expanded", String(opening));
    springTo(chev, "rot", [opening ? 0 : 90], [opening ? 90 : 0], (v) => ({ rotate: `${v[0]}deg` }), { spring: SPRINGS.snappy, keep: true });
    if (opening) springTo(ex, "in", [0, -10], [1, 0], (v) => ({ opacity: v[0], translate: `0 ${v[1]}px` }), { spring: SPRINGS.container, delay: 40 });
  }
  collapseNow(li) {
    const ex = li.querySelector(".expand");
    ghostOut(ex, (p) => ({ opacity: 1 - p }), { host: li, spring: SPRINGS.soft }); // stays under the rows sliding up
    ex.hidden = true;
    if (this.expanded === li) this.expanded = null;
    li.querySelector(".row").setAttribute("aria-expanded", "false");
    springTo(li.querySelector(".chev"), "rot", [90], [0], (v) => ({ rotate: `${v[0]}deg` }), { spring: SPRINGS.snappy, keep: true });
  }

  // ---------------- Transition 1: container transform ----------------
  // The dialog is laid out at its final size; we animate its clip-path from the day block's
  // rect, move its content with the clip's top-left edge, and FLIP the ribbon (the shared
  // element) from the card ribbon to the editor ribbon. All on one spring, so they stay glued.
  geometry(li) {
    const r0 = li.getBoundingClientRect(), r1 = this.dlg.getBoundingClientRect();
    const R = parseFloat(getComputedStyle(this.dlg).borderTopLeftRadius) || 0;
    return { clip: [r0.top - r1.top, r1.right - r0.right, r1.bottom - r0.bottom, r0.left - r1.left, 16], R, off: [r0.left - r1.left, r0.top - r1.top] };
  }
  ribbonDelta(li, off) {
    const a = li.querySelector(".ribbon").getBoundingClientRect(), rib = this.content.querySelector(":scope > .ribbon");
    const c = current(this.content, "move")?.value ?? [0, 0], f = current(rib, "flip")?.value;
    const b = rib.getBoundingClientRect(); // remove in-flight transforms to get the layout rect
    const sx = f ? f[2] : 1, sy = f ? f[3] : 1;
    const bl = b.left - c[0] - (f ? f[0] : 0), bt = b.top - c[1] - (f ? f[1] : 0), bw = b.width / sx, bh = b.height / sy;
    return [a.left - bl - off[0], a.top - bt - off[1], a.width / bw, a.height / bh];
  }
  animateShell(li, closing) {
    const g = this.geometry(li), rib = this.content.querySelector(":scope > .ribbon");
    const S = { spring: SPRINGS.container };
    const clipF = (v) => ({ clipPath: `inset(${v[0]}px ${v[1]}px ${v[2]}px ${v[3]}px round ${v[4]}px)` });
    const ribF = (v) => ({ translate: `${v[0]}px ${v[1]}px`, scale: `${v[2]} ${v[3]}` });
    const flat = [0, 0, 0, 0, g.R], rd = this.ribbonDelta(li, g.off);
    if (!closing) {
      springTo(this.dlg, "clip", g.clip, flat, clipF, S);
      springTo(this.content, "move", g.off, [0, 0], (v) => ({ translate: `${v[0]}px ${v[1]}px` }), S);
      springTo(rib, "flip", rd, [0, 0, 1, 1], ribF, S);
      springTo(this.dlg, "bd", [0], [1], (v) => ({ opacity: v[0] }), { spring: SPRINGS.soft, pseudo: "::backdrop" });
    } else {
      springTo(this.dlg, "clip", flat, g.clip, clipF, { ...S, done: () => this.finishClose(li) });
      springTo(this.content, "move", [0, 0], g.off, (v) => ({ translate: `${v[0]}px ${v[1]}px` }), S);
      springTo(rib, "flip", [0, 0, 1, 1], rd, ribF, S);
      springTo(this.dlg, "bd", [1], [0], (v) => ({ opacity: v[0] }), { spring: SPRINGS.soft, pseudo: "::backdrop" });
    }
  }
  // Everything except title + ribbon fades/rises in with a short stagger; leaves all at once, faster.
  staggerables() { return [this.content.querySelector(".pills"), ...[...this.list.children].slice(0, 8), ...this.content.querySelectorAll(".add, .foot")]; }

  open(li) {
    this.src = li;
    const fresh = !this.dlg.open;
    if (fresh) { this.day = +li.dataset.day; this.dlg.showModal(); this.paintEditor(); }
    this.closing = false;
    this.content.querySelector("h2").focus({ preventScroll: true }); // focus moves now, not after the animation
    li.style.visibility = "hidden";
    if (reduced()) { springTo(this.dlg, "fade", [0], [1], (v) => ({ opacity: v[0] })); return; }
    this.animateShell(li, false);
    const x = this.xfade(li); // the glance row fades out inside the growing container
    springTo(x, "x", [1], [0], (v) => ({ opacity: v[0] }), { spring: SPRINGS.snappy, keep: true, done: () => x.remove() });
    this.staggerables().forEach((el, i) =>
      springTo(el, "in", [0, 14], [1, 0], (v) => ({ opacity: v[0], translate: `0 ${v[1]}px` }), { spring: SPRINGS.container, delay: fresh ? 70 + i * 24 : 0 }));
    const title = this.content.querySelector(".top");
    springTo(title, "in", [0, 0], [1, 0], (v) => ({ opacity: v[0] }), { spring: SPRINGS.soft, delay: fresh ? 30 : 0 });
  }
  close() {
    if (!this.dlg.open || this.closing) return;
    this.closing = true;
    // Spatial truth: return to the row of the day you are looking at now, not where you came from.
    const target = this.li(this.day);
    this.refreshRow(this.day);
    if (this.src !== target) { this.src.style.visibility = ""; target.style.visibility = "hidden"; this.src = target; }
    if (reduced()) { springTo(this.dlg, "fade", [1], [0], (v) => ({ opacity: v[0] }), { done: () => this.finishClose(target) }); return; }
    this.animateShell(target, true);
    const x = this.xfade(target); // ...and fades back in as it lands, so the hand-off to the real row is invisible
    springTo(x, "x", [0], [1], (v) => ({ opacity: v[0] }), { spring: SPRINGS.soft, keep: true, delay: 110 });
    for (const el of [this.content.querySelector(".top"), ...this.staggerables()])
      springTo(el, "in", [1, 0], [0, 0], (v) => ({ opacity: v[0], translate: `0 ${v[1] ?? 0}px` }), { spring: SPRINGS.snappy, keep: true });
  }
  xfade(li) {
    this.content.querySelector(".xfade")?.remove();
    const x = li.cloneNode(true);
    x.classList.add("xfade"); x.inert = true; x.setAttribute("aria-hidden", "true"); x.style.visibility = "";
    Object.assign(x.style, { position: "absolute", left: 0, top: 0, width: li.offsetWidth + "px", margin: 0, pointerEvents: "none", zIndex: 3 });
    x.querySelector(".ribbon").style.visibility = "hidden"; // the ribbon is the shared element, it travels on its own
    this.content.appendChild(x);
    return x;
  }
  finishClose(li) {
    if (!this.closing) return;
    this.content.querySelector(".xfade")?.remove();
    this.dlg.close();
    li.style.visibility = "";
    this.closing = false;
    li.querySelector(".row").focus({ preventScroll: true });
  }
  refreshRow(d) {
    const li = this.li(d), i = (d - TODAY + 7) % 7, tmp = document.createElement("template");
    tmp.innerHTML = this.dayHTML(i);
    const fresh = tmp.content.firstElementChild;
    li.querySelector(".ribbon").innerHTML = fresh.querySelector(".ribbon").innerHTML;
    li.querySelector(".summary").textContent = fresh.querySelector(".summary").textContent;
    li.querySelector(".expand ol").innerHTML = fresh.querySelector(".expand ol").innerHTML;
  }

  // ---------------- Transition 2: layout (FLIP) ----------------
  paintEditor(indicator = true) {
    this.content.querySelector("h2").textContent = `Edit ${NAMES[this.day]}`;
    this.content.querySelector(":scope > .ribbon").innerHTML = ribbon(this.day, true);
    for (const b of this.content.querySelectorAll(".pill")) b.setAttribute("aria-selected", String(+b.dataset.day === this.day));
    this.list.textContent = ""; this.rows.clear();
    this.syncList();
    if (indicator) this.moveIndicator(false);
  }
  rowHTML(p) {
    return `<button class="ib" data-op="t-" aria-label="Earlier">−</button><span class="time">${hhmm(p.t)}</span><button class="ib" data-op="t+" aria-label="Later">+</button>
      <button class="ib" data-op="c-" aria-label="Cooler">−</button><span class="chip" style="background:${color(p.temp)}"><span>${deg(p.temp)}</span></span><button class="ib" data-op="c+" aria-label="Warmer">+</button>
      <button class="ib del" data-op="del" aria-label="Delete ${hhmm(p.t)}">🗑</button>`;
  }
  // Keyed reconcile: the same setpoint keeps the same <li>, so FLIP can follow it.
  syncList() {
    const s = sorted(this.day), keep = new Set(s.map((p) => p.id));
    for (const [id, li] of this.rows) if (!keep.has(id)) {
      ghostOut(li, (p) => ({ opacity: 1 - p, scale: `${1 - 0.06 * p}`, translate: `${-28 * p}px 0` }), { host: this.list });
      li.remove(); this.rows.delete(id);
    }
    for (const p of s) {
      let li = this.rows.get(p.id);
      if (!li) { li = document.createElement("li"); li.dataset.id = p.id; li.innerHTML = this.rowHTML(p); this.rows.set(p.id, li); }
      li.querySelector(".time").textContent = hhmm(p.t);
      li.querySelector(".chip").style.background = color(p.temp);
      this.list.appendChild(li); // re-appending in order moves the node, preserving identity
    }
    this.content.querySelector(":scope > .ribbon").innerHTML = ribbon(this.day, true);
  }
  async mutate(fn) {
    const entered = await flip(this.content, "ol.list > li:not([data-ghost]), .add", () => { fn(); this.syncList(); });
    for (const el of entered)
      springTo(el, "in", [0, 0.94], [1, 1], (v) => ({ opacity: v[0], scale: `${v[1]}` }), { spring: SPRINGS.snappy, delay: 60 });
  }
  find(id) { return week[this.day].find((p) => p.id === id); }
  retime(id, dm) {
    const p = this.find(id), li = this.rows.get(id);
    const before = sorted(this.day).indexOf(p);
    this.mutate(() => { p.t = Math.max(0, Math.min(1425, p.t + dm)); });
    if (sorted(this.day).indexOf(p) !== before) { // it overtook a neighbour: lift it while it travels
      li.classList.add("lift");
      clearTimeout(li._lift); li._lift = setTimeout(() => li.classList.remove("lift"), 420);
    }
  }
  retemp(id, dt) {
    const p = this.find(id), chip = this.rows.get(id).querySelector(".chip");
    p.temp = Math.max(5, Math.min(30, p.temp + dt));
    // Odometer roll: old value leaves in the direction of change, new one arrives from the other side.
    const old = chip.querySelector("span:last-child"), nu = document.createElement("span"), dir = dt > 0 ? -1 : 1;
    nu.textContent = deg(p.temp); chip.appendChild(nu);
    springTo(old, "roll", [0], [1], (v) => ({ translate: `0 ${dir * 100 * v[0]}%`, opacity: 1 - v[0] }), { spring: SPRINGS.snappy, keep: true, done: () => old.remove() });
    springTo(nu, "roll", [0], [1], (v) => ({ translate: `0 ${-dir * 100 * (1 - v[0])}%`, opacity: v[0] }), { spring: SPRINGS.snappy });
    this.syncList();
  }
  remove(id) {
    const arr = week[this.day], idx = arr.findIndex((p) => p.id === id);
    this.lastRemoved = { day: this.day, p: arr[idx], idx };
    this.mutate(() => arr.splice(idx, 1));
    this.toast(`Deleted ${hhmm(this.lastRemoved.p.t)} · ${deg(this.lastRemoved.p.temp)}`);
  }
  undo() {
    const r = this.lastRemoved; if (!r) return;
    this.lastRemoved = null; this.hideToast();
    if (r.day !== this.day) this.switchDay(r.day);
    this.mutate(() => week[r.day].splice(r.idx, 0, r.p));
  }
  add() {
    const s = sorted(this.day), t = s.length ? Math.min(1425, s.at(-1).t + 60) : 720;
    this.mutate(() => week[this.day].push(sp(Math.floor(t / 60), t % 60, 20)));
  }
  toast(text) {
    const el = this.content.querySelector(".toast");
    el.querySelector("span").textContent = text;
    const wasHidden = el.hidden; el.hidden = false;
    if (wasHidden) springTo(el, "y", [1], [0], (v) => ({ translate: `0 ${v[0] * 120}%`, opacity: 1 - v[0] }), { spring: SPRINGS.layout });
    clearTimeout(this._t); this._t = setTimeout(() => this.hideToast(), 5000);
  }
  hideToast() {
    const el = this.content.querySelector(".toast");
    if (el.hidden) return;
    springTo(el, "y", [0], [1], (v) => ({ translate: `0 ${v[0] * 120}%`, opacity: 1 - v[0] }), { spring: SPRINGS.snappy, keep: true, done: () => (el.hidden = true) });
  }

  // Day switch: direction-aware. Old list slides out toward where it now "is" in the week,
  // new list arrives from the other side; the pill indicator glides (layoutId-style).
  switchDay(d) {
    if (d === this.day) return;
    const dir = Math.sign(((d - TODAY + 7) % 7) - ((this.day - TODAY + 7) % 7));
    const old = this.list.cloneNode(true), wrap = this.content.querySelector(".listwrap");
    Object.assign(old.style, { position: "absolute", left: "16px", right: "16px", top: this.list.offsetTop + "px", pointerEvents: "none" });
    old.setAttribute("aria-hidden", "true");
    wrap.appendChild(old);
    // Exits don't need to be interruptible: a short ease-in tween that is gone by the time the
    // new content is legible (Material "shared axis X"). Enters/moves are springs.
    if (reduced()) old.remove();
    else old.animate([{ translate: "0 0", opacity: 1 }, { translate: `${-dir * 32}px 0`, opacity: 0 }], { duration: 110, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).finished.then(() => old.remove());
    this.day = d;
    flip(this.content, ".add", () => this.paintEditor(false), { spring: SPRINGS.layout });
    springTo(this.list, "slide", [dir * 40, 0], [0, 1], (v) => ({ translate: `${v[0]}px 0`, opacity: v[1] }), { spring: SPRINGS.layout, fresh: true, delay: 50 });
    this.moveIndicator(true);
  }
  moveIndicator(animate) {
    const ind = this.content.querySelector(".ind"), b = this.content.querySelector(`.pill[data-day="${this.day}"]`);
    const to = [b.offsetLeft, b.offsetWidth], c = current(ind, "glide")?.value ?? [0, 1];
    const l0 = ind.style.left ? parseFloat(ind.style.left) : to[0], w0 = ind.style.width ? parseFloat(ind.style.width) : to[1];
    const from = [l0 + c[0] - to[0], (w0 * c[1]) / to[1]]; // visual position, re-based on the new layout
    ind.style.left = to[0] + "px"; ind.style.width = to[1] + "px";
    // Animate translate + scaleX (compositor) rather than left/width (layout).
    if (animate) springTo(ind, "glide", from, [0, 1], (v) => ({ translate: `${v[0]}px 0`, scale: `${v[1]} 1` }), { spring: SPRINGS.layout, keepFrom: true });
  }
}
customElements.define("demo-card", DemoCard);
