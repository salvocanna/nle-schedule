// "Unfold" — a weekly heating schedule card.
// Week = 7 heat-coloured columns. Tap a day: its column unfolds to full width, every coloured
// block morphs into a row whose fill shrinks into a warmth bar with a grabbable bubble.
// No dependencies besides the shared pure model. Motion = one rAF loop of tiny springs.
import {
  DAY_NAMES, DAY_SHORT, DAY_SECONDS, TIME_STEP, TEMP_MIN, TEMP_MAX,
  applyOps, copyDayOps, diff, displayTemp, entryTemp, formatTemp, formatTime, moveBounds,
  periods, snapTemp, EditError,
  type EditOp, type Period, type Schedule,
} from "../../../../../../frontend/src/model";

// ---------- tiny spring ----------
class Spring {
  x: number; v = 0; t: number;
  constructor(x: number, public k = 380, public c = 32, public eps = 0.002) { this.x = x; this.t = x; }
  snap(t = this.t) { this.t = t; this.x = t; this.v = 0; }
  /** returns true while still moving */
  step(dt: number): boolean {
    if (this.x === this.t && this.v === 0) return false;
    let r = dt;
    while (r > 0) {
      const h = Math.min(r, 1 / 240);
      const a = -this.k * (this.x - this.t) - this.c * this.v;
      this.v += a * h; this.x += this.v * h; r -= h;
    }
    if (Math.abs(this.x - this.t) < this.eps && Math.abs(this.v) < this.eps * 20) { this.x = this.t; this.v = 0; return false; }
    return true;
  }
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => clamp((t - 0.35) / 0.65, 0, 1); // controls appear late in the unfold

export interface Live { current?: number; target?: number; override?: boolean; weekday: number; seconds: number; }

interface RowV {
  id: string; el: HTMLElement; fill: HTMLElement; wl: HTMLElement; chip: HTMLButtonElement;
  bubble: HTMLButtonElement; more: HTMLButtonElement; panel: HTMLElement; ticks: HTMLElement;
  top: Spring; h: Spring; dying: boolean; p: Period; carry: boolean; dup: boolean; temp: number;
}
interface ColV { el: HTMLElement; rows: Map<string, RowV>; w: Spring; d: Spring; per: Period[]; now: HTMLElement; }

const VIS_LO = 10, VIS_HI = 28; // bar scale; values outside sit at the ends
const ROWMIN = 58, PANEL = 60, PX_PER_DEG = 44, PX_PER_STEP_T = 20;

const CSS = `
:host{display:block;--u-heat:var(--state-climate-heat-color,#ff8100);--u-cool:var(--state-climate-cool-color,#2b9af9);
--u-bg:var(--ha-card-background,var(--card-background-color,#fff));--u-fg:var(--primary-text-color,#212121);
--u-fg2:var(--secondary-text-color,#727272);--u-line:var(--divider-color,rgba(0,0,0,.12));--u-acc:var(--primary-color,#03a9f4);
--u-err:var(--error-color,#db4437);font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,system-ui,sans-serif))}
*{box-sizing:border-box}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--u-acc);outline-offset:2px}
.card{position:relative;background:var(--u-bg);color:var(--u-fg);border-radius:var(--ha-card-border-radius,12px);
border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--u-line));padding:12px;overflow:hidden;
box-shadow:var(--ha-card-box-shadow,none)}
.hd{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-height:40px}
.hd h2{margin:0;font-size:16px;font-weight:500;flex:1 1 auto}
.now-t{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}
.sub{color:var(--u-fg2);font-size:13px}
.pill{font-size:12px;padding:3px 8px;border-radius:99px;background:color-mix(in srgb,var(--u-heat) 18%,transparent);color:var(--u-fg)}
.chips{position:relative;height:44px;margin-top:6px}
.chip{position:absolute;top:0;height:44px;border-radius:10px;font-size:13px;color:var(--u-fg2);display:flex;flex-direction:column;
align-items:center;justify-content:center;line-height:1.1}
.chip[aria-current=date]{color:var(--u-fg);font-weight:600}
.chip[aria-current=date]::after{content:"";width:4px;height:4px;border-radius:2px;background:var(--u-acc);margin-top:3px}
.chip.sel{background:color-mix(in srgb,var(--u-fg) 8%,transparent);color:var(--u-fg)}
.chip.tgt{background:color-mix(in srgb,var(--u-acc) 22%,transparent);color:var(--u-fg)}
.chip:disabled{opacity:.35;cursor:default}
.tb{overflow:hidden;display:flex;align-items:center;gap:4px}
.tb .ttl{flex:1;font-weight:500;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.btn{min-height:44px;min-width:44px;padding:0 12px;border-radius:10px;font-size:14px}
.btn.q{background:color-mix(in srgb,var(--u-fg) 7%,transparent)}
.btn.p{background:var(--u-acc);color:var(--text-primary-color,#fff)}
.btn:disabled{opacity:.4;cursor:default}
.grid{position:relative;margin-top:4px;touch-action:pan-y}
.ruler{position:absolute;left:0;top:0;width:28px;height:100%;font-size:10px;color:var(--u-fg2);pointer-events:none}
.ruler span{position:absolute;left:0;transform:translateY(-50%);font-variant-numeric:tabular-nums}
.col{position:absolute;top:0;border-radius:10px;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}
.col.open{cursor:default}
.row{position:absolute;left:0;right:0;overflow:hidden}
.fill{position:absolute;left:0;top:1px;bottom:1px}
.wl{position:absolute;left:0;right:0;top:2px;text-align:center;font-size:11px;font-weight:600;pointer-events:none;
font-variant-numeric:tabular-nums;color:var(--u-fg)}
.ctl{position:absolute;z-index:2}
.ttl:focus{outline:none}
.tchip{left:4px;top:7px;width:66px;height:44px;border-radius:10px;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;
background:var(--u-bg);touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05}
.tchip small{font-size:10px;font-weight:400;color:var(--u-fg2)}
.bub{top:7px;width:60px;height:44px;margin-left:-30px;border-radius:22px;background:var(--u-bg);font-weight:700;font-size:15px;
font-variant-numeric:tabular-nums;touch-action:none;box-shadow:0 1px 3px rgba(0,0,0,.25);border:2px solid var(--tc)}
.bub[aria-disabled=true]{border-style:dashed;box-shadow:none;cursor:default}
.more{right:2px;top:7px;width:44px;height:44px;border-radius:22px;font-size:20px;line-height:44px;color:var(--u-fg2)}
.more[aria-expanded=true]{background:color-mix(in srgb,var(--u-fg) 8%,transparent)}
.panel{left:6px;right:6px;top:${ROWMIN}px;height:${PANEL - 8}px;display:flex;gap:6px;align-items:center}
.panel .btn{flex:1 1 0;padding:0 4px;background:var(--u-bg)}
.panel .del{color:var(--u-err)}
.ticks{position:absolute;top:0;height:100%;pointer-events:none;opacity:0}
.ticks i{position:absolute;bottom:4px;width:1px;height:6px;background:var(--u-fg);opacity:.45}
.ticks i.m{height:11px;opacity:.8}
.ticks b{position:absolute;bottom:14px;font-size:10px;font-weight:500;transform:translateX(-50%);color:var(--u-fg)}
.row.dup .fill{box-shadow:inset 4px 0 0 var(--u-err)}
.row.dup .tchip small{color:var(--u-err);font-weight:600}
.row.chg .fill{box-shadow:inset 0 0 0 2px var(--u-acc)}
.nowl{position:absolute;left:0;right:0;height:0;border-top:2px solid var(--u-fg);opacity:.7;pointer-events:none;z-index:1}
.nowl::before{content:"";position:absolute;left:-1px;top:-5px;width:8px;height:8px;border-radius:4px;background:var(--u-fg)}
.loupe{position:absolute;z-index:5;pointer-events:none;background:var(--u-fg);color:var(--u-bg);border-radius:14px;padding:6px 14px;
text-align:center;transform-origin:50% 100%;opacity:0;white-space:nowrap}
.loupe .v{font-size:26px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
.loupe .w{font-size:11px;opacity:.75}
.tray{overflow:hidden;margin:12px -12px -12px;padding:0 12px;background:color-mix(in srgb,var(--u-fg) 4%,var(--u-bg))}
.tbar{display:flex;align-items:center;gap:6px;height:56px}
.tbar .n{flex:1;font-size:14px}
.tbar .n b{display:inline-block;min-width:22px;height:22px;line-height:22px;border-radius:11px;background:var(--u-acc);color:var(--text-primary-color,#fff);text-align:center;font-size:12px;margin-right:6px}
.tlist{margin:0;padding:0 0 8px;list-style:none;font-size:13px;font-variant-numeric:tabular-nums}
.tlist li{padding:4px 0;border-top:1px solid var(--u-line)}
.tact{display:flex;gap:8px;padding-bottom:12px}
pre{margin:0 0 12px;max-height:220px;overflow:auto;font-size:11px;background:var(--u-bg);border:1px solid var(--u-line);border-radius:8px;padding:8px}
.toast{position:absolute;left:12px;right:12px;bottom:12px;z-index:6;background:var(--u-err);color:#fff;border-radius:10px;padding:10px 12px;font-size:13px;
opacity:0;pointer-events:none;transition:opacity .2s}
.toast.on{opacity:1}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;

/** cool → neutral → warm. Two legs through the theme's neutral avoid the muddy/magenta midpoint of a direct blue→orange mix. */
function tempColor(t: number) {
  if (t < 18.5) return `color-mix(in oklch,var(--u-cool) ${Math.round(clamp((18.5 - t) / 3, 0, 1) * 85 + 15)}%,var(--u-fg2))`;
  return `color-mix(in oklch,var(--u-heat) ${Math.round(clamp((t - 18.5) / 4, 0, 1) * 85 + 15)}%,var(--u-fg2))`;
}
const tint = (t: number) => `color-mix(in oklch,${tempColor(t)} 52%,var(--u-bg))`;
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e;
};
const dur = (s: number) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}` : `${m} min`; };

type Drag =
  | { kind: "temp"; row: RowV; day: string; key: string; pid: number; x0: number; v0: number; val: number; pan: number; edgeT: number; fx: number; fy: number; base: EditOp[]; anchor: number }
  | { kind: "time"; row: RowV; day: string; key: string; pid: number; y0: number; v0: number; val: number; s: number; fx: number; fy: number; base: EditOp[] };

export class UnfoldCard extends HTMLElement {
  // ---- data ----
  private base: Schedule | null = null;
  private ops: EditOp[] = [];
  private cur: Schedule | null = null;
  private live: Live | null = null;
  private config: { title?: string; preview_service?: string } = {};
  private _hass: any;
  previewFn: ((ops: EditOp[]) => Promise<unknown>) | null = null;
  // ---- ui state ----
  private mode: "week" | "day" = "week";
  private sel = 0;
  private expanded: string | null = null; // row id in sel day with action panel open
  private copying: Set<number> | null = null;
  private trayOpen = false;
  private previewText = "";
  private drag: Drag | null = null;
  // ---- dom ----
  private root!: ShadowRoot; private card!: HTMLElement; private grid!: HTMLElement; private ruler!: HTMLElement;
  private chipsEl!: HTMLElement; private chips: HTMLButtonElement[] = []; private tb!: HTMLElement; private hd!: HTMLElement;
  private tray!: HTMLElement; private trayInner!: HTMLElement; private loupe!: HTMLElement; private live$!: HTMLElement; private toastEl!: HTMLElement;
  private cols: ColV[] = [];
  // ---- motion ----
  private H = new Spring(240, 380, 32, 0.3);
  private TB = new Spring(0); private TR = new Spring(0, 380, 32, 0.3); private LP = new Spring(0, 600, 40); private Z = new Spring(0, 420, 38);
  private raf = 0; private last = 0; private W = 320;
  private reduce = matchMedia("(prefers-reduced-motion: reduce)");
  timeScale = 1; // for recording frame sequences

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    const st = h("style"); st.textContent = CSS; this.root.append(st);
    this.card = h("div", "card"); this.root.append(this.card);
    this.hd = h("div", "hd");
    this.chipsEl = h("div", "chips"); this.chipsEl.setAttribute("role", "toolbar"); this.chipsEl.setAttribute("aria-label", "Days");
    this.tb = h("div", "tb");
    this.grid = h("div", "grid"); this.ruler = h("div", "ruler"); this.ruler.setAttribute("aria-hidden", "true");
    for (const hr of [0, 6, 12, 18, 24]) { const s = h("span", "", String(hr).padStart(2, "0")); s.dataset.hr = String(hr); this.ruler.append(s); }
    this.grid.append(this.ruler);
    this.tray = h("div", "tray"); this.trayInner = h("div"); this.tray.append(this.trayInner);
    this.loupe = h("div", "loupe"); this.loupe.setAttribute("aria-hidden", "true");
    this.live$ = h("div", "sr"); this.live$.setAttribute("aria-live", "polite");
    this.toastEl = h("div", "toast"); this.toastEl.setAttribute("role", "alert");
    this.card.append(this.hd, this.chipsEl, this.tb, this.grid, this.tray, this.loupe, this.live$, this.toastEl);
    for (let c = 0; c < 7; c++) {
      const chip = h("button", "chip"); chip.dataset.c = String(c);
      chip.addEventListener("click", () => this.onChip(c));
      chip.addEventListener("keydown", (e) => this.chipKey(e, c));
      this.chips.push(chip); this.chipsEl.append(chip);
      const el = h("div", "col"); el.dataset.c = String(c);
      el.addEventListener("click", (e) => { if (this.mode === "week" || (this.mode === "day" && c !== this.sel)) { if (!(e.target as HTMLElement).closest("button")) this.open(c); } });
      const now = h("div", "nowl"); now.style.display = "none"; el.append(now);
      this.grid.append(el);
      this.cols.push({ el, rows: new Map(), w: new Spring(1, 380, 32, 0.001), d: new Spring(0, 300, 30, 0.001), per: [], now });
    }
    this.card.addEventListener("keydown", (e) => { if (e.key === "Escape" && this.mode === "day") { if (this.copying) { this.copying = null; this.render(); } else this.close(); } });
    new ResizeObserver(() => { this.W = this.grid.clientWidth || this.W; this.kick(); }).observe(this.grid);
  }

  // ---------- HA card API ----------
  setConfig(config: any) { this.config = config ?? {}; this.render(); }
  set hass(hass: any) {
    this._hass = hass;
    const st = hass?.states?.[hass?.__entity ?? ""];
    void st; // a real card reads schedule + live context from the integration here
  }
  get hass() { return this._hass; }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  set schedule(s: Schedule) { this.base = s; this.ops = []; this.render(); }
  set liveContext(l: Live) { this.live = l; this.render(); }
  get pendingOps() { return this.ops.slice(); }

  connectedCallback() { this.W = this.grid.clientWidth || 320; this.render(); }

  // ---------- state changes ----------
  private open(c: number) {
    if (this.copying) return;
    const was = this.mode;
    this.mode = "day"; this.sel = c; this.expanded = null;
    this.render();
    this.announce(`${DAY_NAMES[c]} opened. ${this.cols[c].per.length} periods.`);
    if (was === "week") requestAnimationFrame(() => (this.tb.querySelector(".ttl") as HTMLElement)?.focus());
  }
  private close() {
    const c = this.sel;
    this.mode = "week"; this.expanded = null; this.copying = null; this.render();
    this.chips[c].focus();
  }
  private onChip(c: number) {
    if (this.copying) {
      if (c === this.sel) return;
      this.copying.has(c) ? this.copying.delete(c) : this.copying.add(c);
      this.render(); return;
    }
    if (this.mode === "day" && c === this.sel) this.close(); else this.open(c);
  }
  private chipKey(e: KeyboardEvent, c: number) {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "Home" ? -c : e.key === "End" ? 6 - c : 0;
    if (d) { e.preventDefault(); this.chips[(c + d + 7) % 7].focus(); }
  }

  private commit(ops: EditOp[], msg?: string): boolean {
    if (!this.base) return false;
    try { this.cur = applyOps(this.base, ops, this.touch()); this.ops = ops; }
    catch (err) {
      if (err instanceof EditError) { this.toast(this.explain(err)); return false; }
      throw err;
    }
    this.render();
    if (msg) this.announce(msg);
    return true;
  }
  private explain(err: Error) {
    const m = /duplicate time (\d\d:\d\d)/.exec(err.message);
    return m ? `This day already has two setpoints at ${m[1]}. Delete one of them first (⋯ → Delete); then edits work again.` : err.message;
  }
  private touch() { return { touched_at: Math.floor(Date.now() / 1000), touched_by: 1, touched_tzo: 0 }; }
  private toast(m: string) {
    this.toastEl.textContent = m; this.toastEl.classList.add("on");
    clearTimeout((this as any)._tt); (this as any)._tt = setTimeout(() => this.toastEl.classList.remove("on"), 3200);
  }
  private announce(m: string) { this.live$.textContent = ""; setTimeout(() => (this.live$.textContent = m), 30); }

  // ---------- render (structure + text; positions are set by layout()) ----------
  private render() {
    if (!this.isConnected) return;
    if (this.base && !this.cur) this.cur = this.base;
    if (this.base) { try { this.cur = applyOps(this.base, this.ops, this.touch()); } catch { this.ops = []; this.cur = this.base; } }
    const s = this.cur;
    this.renderHeader();
    this.renderChips();
    this.renderToolbar();
    this.renderTray();
    if (s) for (let c = 0; c < 7; c++) this.renderCol(c, s);
    this.kick();
  }

  private renderHeader() {
    const L = this.live, s = this.cur;
    this.hd.textContent = "";
    this.hd.append(h("h2", "", this.config.title ?? "Heating schedule"));
    if (L?.current !== undefined) { const n = h("span", "now-t", formatTemp(L.current)); n.setAttribute("aria-label", `Room ${formatTemp(L.current)}`); this.hd.append(n); }
    if (L && s) {
      const nxt = this.nextChange(s, L);
      const txt = L.override ? `holding ${formatTemp(L.target)}` : `heating to ${formatTemp(L.target)}`;
      this.hd.append(h("span", "sub", nxt ? `${txt} · ${nxt}` : txt));
      if (L.override) this.hd.append(h("span", "pill", "Manual override"));
    }
  }
  private nextChange(s: Schedule, L: Live) {
    const ps = periods(s, L.weekday, 2);
    const p = ps.find((p) => p.start > L.seconds);
    if (!p) return "";
    const t = entryTemp(p.entry);
    const day = p.start >= DAY_SECONDS ? "tomorrow " : "";
    return `${formatTemp(t)} at ${day}${formatTime(p.start)}`;
  }

  private renderChips() {
    const s = this.cur;
    this.chips.forEach((chip, c) => {
      const today = this.live?.weekday === c;
      chip.textContent = "";
      chip.append(h("span", "", DAY_SHORT[c]));
      if (today) chip.setAttribute("aria-current", "date"); else chip.removeAttribute("aria-current");
      chip.classList.toggle("sel", this.mode === "day" && c === this.sel && !this.copying);
      chip.classList.toggle("tgt", !!this.copying?.has(c));
      chip.disabled = !!this.copying && c === this.sel;
      const n = s ? periods(s, c, 1).filter((p) => p.day === String(c)).length : 0;
      if (this.copying) { chip.setAttribute("aria-pressed", String(this.copying.has(c))); chip.setAttribute("aria-label", `Copy to ${DAY_NAMES[c]}`); }
      else {
        chip.removeAttribute("aria-pressed");
        chip.setAttribute("aria-label", `${DAY_NAMES[c]}${today ? ", today" : ""}, ${n} setpoints. ${this.mode === "day" && c === this.sel ? "Close" : "Open"}`);
        if (this.mode === "day" && c === this.sel) chip.setAttribute("aria-expanded", "true"); else chip.setAttribute("aria-expanded", "false");
      }
      chip.tabIndex = c === (this.mode === "day" ? this.sel : (this.live?.weekday ?? 0)) || !!this.copying ? 0 : -1;
    });
  }

  private renderToolbar() {
    this.tb.textContent = "";
    const day = this.mode === "day";
    this.tb.toggleAttribute("inert", !day);
    this.tb.setAttribute("aria-hidden", String(!day));
    if (this.copying) {
      const n = this.copying.size;
      const t = h("div", "ttl", `Copy ${DAY_SHORT[this.sel]} to… ${n ? `${n} day${n > 1 ? "s" : ""}` : "pick days above"}`);
      const ok = h("button", "btn p", "Apply"); ok.disabled = !n;
      ok.onclick = () => {
        const to = [...this.copying!].map(String);
        if (this.cur && this.commit([...this.ops, ...copyDayOps(this.cur, String(this.sel), to)], `Copied ${DAY_NAMES[this.sel]} to ${to.length} days`)) { this.copying = null; this.render(); }
      };
      const no = h("button", "btn q", "Cancel"); no.onclick = () => { this.copying = null; this.render(); };
      this.tb.append(t, no, ok); return;
    }
    const back = h("button", "btn q", "‹ Week"); back.onclick = () => this.close();
    const t = h("div", "ttl", DAY_NAMES[this.sel]); t.tabIndex = -1; t.setAttribute("role", "heading"); t.setAttribute("aria-level", "3");
    const cp = h("button", "btn q", "Copy to…"); cp.onclick = () => { this.copying = new Set(); this.render(); this.chips.find((c) => !c.disabled)?.focus(); };
    this.tb.append(back, t, cp);
  }

  private renderTray() {
    const n = this.ops.length;
    const tr = this.trayInner; tr.textContent = "";
    this.tray.toggleAttribute("inert", n === 0);
    if (!n) { this.trayOpen = false; this.previewText = ""; }
    const bar = h("div", "tbar");
    const net = this.base && this.cur ? diff(this.base, this.cur).length : 0;
    const lab = h("div", "n"); const b = h("b", "", String(net)); lab.append(b, document.createTextNode(net === 1 ? "change, not sent" : "changes, not sent"));
    const undo = h("button", "btn q", "Undo"); undo.onclick = () => { const op = this.ops.pop(); this.render(); if (op) this.announce(`Undid ${op.op.replace("_", " ")}`); };
    const rev = h("button", "btn q", this.trayOpen ? "Hide" : "Review"); rev.setAttribute("aria-expanded", String(this.trayOpen));
    rev.onclick = () => { this.trayOpen = !this.trayOpen; this.render(); };
    bar.append(lab, undo, rev); tr.append(bar);
    if (this.trayOpen && this.base && this.cur) {
      const ul = h("ul", "tlist");
      for (const ch of diff(this.base, this.cur)) ul.append(h("li", "", ch.text));
      const act = h("div", "tact");
      const dis = h("button", "btn q", "Discard all"); dis.onclick = () => { this.ops = []; this.trayOpen = false; this.render(); this.announce("All changes discarded"); };
      const pv = h("button", "btn p", "Preview request"); pv.onclick = () => this.preview();
      act.append(dis, pv); tr.append(ul, act);
      if (this.previewText) tr.append(h("pre", "", this.previewText));
    }
  }
  private async preview() {
    const ops = this.ops.slice();
    let res: unknown;
    try {
      if (this.previewFn) res = await this.previewFn(ops);
      else if (this._hass && this.config.preview_service) {
        const [d, s] = this.config.preview_service.split(".");
        res = await this._hass.callService(d, s, { ops }, undefined, false, true);
      } else res = { ops };
    } catch (e) { res = { error: String(e) }; }
    this.previewText = JSON.stringify(res, null, 2);
    this.render();
    this.announce("Preview ready. Nothing was sent to the thermostat.");
  }

  private renderCol(c: number, s: Schedule) {
    const col = this.cols[c];
    const day = String(c);
    const per = periods(s, c, 1);
    col.per = per;
    const open = this.mode === "day" && this.sel === c;
    col.el.classList.toggle("open", open);
    col.el.setAttribute("aria-hidden", String(!open));
    if (open) { col.el.setAttribute("role", "list"); col.el.setAttribute("aria-label", `${DAY_NAMES[c]} periods`); }
    else { col.el.removeAttribute("role"); }
    const seen = new Set<string>();
    const times = new Map<number, number>();
    for (const p of per) if (p.day === day) times.set(p.start, (times.get(p.start) ?? 0) + 1);
    per.forEach((p) => {
      const carry = p.day !== day;
      const id = carry ? "c" : p.key;
      seen.add(id);
      let r = col.rows.get(id);
      if (!r) { r = this.makeRow(c, id); col.rows.set(id, r); }
      if (r.dying) { r.dying = false; r.el.style.display = ""; }
      r.p = p; r.carry = carry; r.dup = !carry && (times.get(p.start) ?? 0) > 1;
      const t = entryTemp(p.entry) ?? TEMP_MIN; r.temp = t;
      const tc = tempColor(t);
      r.el.style.setProperty("--tc", tc);
      r.fill.style.background = tint(t);
      r.wl.textContent = formatTemp(t).replace("°", "");
      const st = formatTime(p.start), en = formatTime(p.end);
      r.chip.innerHTML = "";
      r.chip.append(document.createTextNode(carry ? "00:00" : st), h("small", "", carry ? `from ${DAY_SHORT[Number(p.day)]}` : dur(p.end - p.start)));
      r.bubble.textContent = formatTemp(t);
      const range = `${carry ? `from ${DAY_NAMES[Number(p.day)]} ${formatTime(Number(p.entry.time))}` : st} until ${p.end >= DAY_SECONDS ? "midnight" : en}`;
      r.el.setAttribute("aria-label", `${range}, ${formatTemp(t)}${r.dup ? ", duplicate time" : ""}`);
      r.chip.setAttribute("aria-valuetext", carry ? `carried over from ${DAY_NAMES[Number(p.day)]}` : `starts ${st}`);
      r.chip.setAttribute("aria-valuenow", String(p.start / 60));
      r.chip.setAttribute("aria-disabled", String(carry));
      r.chip.setAttribute("aria-label", "Start time");
      r.bubble.setAttribute("aria-valuetext", `${formatTemp(t)} from ${carry ? "midnight" : st}`);
      r.bubble.setAttribute("aria-valuenow", String(displayTemp(t)));
      r.bubble.setAttribute("aria-disabled", String(carry));
      r.bubble.setAttribute("aria-label", carry ? `Temperature, set on ${DAY_NAMES[Number(p.day)]}` : "Temperature");
      r.more.style.display = carry ? "none" : "";
      r.more.setAttribute("aria-expanded", String(this.expanded === id));
      r.panel.style.display = this.expanded === id ? "flex" : "none";
      r.el.classList.toggle("dup", r.dup);
      if (r.dup) (r.chip.lastChild as HTMLElement).textContent = "same time";
      // edited since load: ring in the week view, so the overview shows where your changes are
      const orig = this.base?.days[p.day]?.[p.key];
      r.el.classList.toggle("chg", !carry && orig !== p.entry);
    });
    for (const [id, r] of col.rows) if (!seen.has(id) && !r.dying) { r.dying = true; r.h.t = 0; r.el.setAttribute("aria-hidden", "true"); }
  }

  private makeRow(c: number, id: string): RowV {
    const el = h("div", "row"); el.setAttribute("role", "listitem");
    const fill = h("div", "fill"); const wl = h("div", "wl");
    const ticks = h("div", "ticks");
    const chip = h("button", "ctl tchip"); chip.setAttribute("role", "slider");
    chip.setAttribute("aria-valuemin", "0"); chip.setAttribute("aria-valuemax", "1425");
    const bubble = h("button", "ctl bub"); bubble.setAttribute("role", "slider");
    bubble.setAttribute("aria-valuemin", String(TEMP_MIN)); bubble.setAttribute("aria-valuemax", String(TEMP_MAX));
    const more = h("button", "ctl more", "⋯"); more.setAttribute("aria-label", "More actions");
    const panel = h("div", "ctl panel");
    const mk = (label: string, aria: string, f: () => void, cls = "") => { const b = h("button", `btn ${cls}`, label); b.setAttribute("aria-label", aria); b.onclick = f; panel.append(b); return b; };
    for (const x of [fill, wl, ticks]) x.setAttribute("aria-hidden", "true");
    el.append(fill, wl, ticks, chip, bubble, more, panel);
    const col = this.cols[c];
    const r: RowV = { id, el, fill, wl, chip, bubble, more, panel, ticks, top: new Spring(0, 520, 44, 0.3), h: new Spring(0, 520, 44, 0.3), dying: false, p: null as unknown as Period, carry: false, dup: false, temp: 20 };
    mk("−½°", "Half a degree cooler", () => this.stepTemp(c, r, -0.5));
    mk("+½°", "Half a degree warmer", () => this.stepTemp(c, r, 0.5));
    mk("Split", "Split this period in two", () => this.split(c, r));
    mk("Delete", "Delete this setpoint", () => this.del(c, r), "del");
    more.onclick = () => { this.expanded = this.expanded === r.id ? null : r.id; this.render(); };
    bubble.addEventListener("pointerdown", (e) => this.grabTemp(e, c, r));
    chip.addEventListener("pointerdown", (e) => this.grabTime(e, c, r));
    bubble.addEventListener("keydown", (e) => this.keyTemp(e, c, r));
    chip.addEventListener("keydown", (e) => this.keyTime(e, c, r));
    bubble.addEventListener("click", (e) => { if (r.carry) { e.stopPropagation(); this.open(Number(r.p.day)); } });
    chip.addEventListener("click", (e) => { if (r.carry) { e.stopPropagation(); this.open(Number(r.p.day)); } });
    col.el.append(el);
    // enter: grow from zero height when the column is already open (an added setpoint)
    r.h.snap(0);
    r.top.snap(-1);
    return r;
  }

  // ---------- edits ----------
  /** One op per setpoint and property: consecutive edits of the same thing coalesce; returning to the start value drops the op. */
  private setTempOps(base: EditOp[], r: RowV, v: number): EditOp[] {
    const last = base[base.length - 1];
    if (last?.op === "set_temp" && last.day === r.p.day && last.key === r.p.key) return this.setTempOps(base.slice(0, -1), r, v);
    const before = applyOps(this.base!, base, this.touch()).days[r.p.day][r.p.key];
    const t0 = entryTemp(before);
    if (t0 !== undefined && displayTemp(t0) === v) return base;
    return [...base, { op: "set_temp", day: r.p.day, key: r.p.key, temp: v }];
  }
  private moveOps(base: EditOp[], day: string, key: string, t: number): EditOp[] {
    const last = base[base.length - 1];
    if (last?.op === "move" && last.day === day && last.key === key) return this.moveOps(base.slice(0, -1), day, key, t);
    const before = applyOps(this.base!, base, this.touch()).days[day][key];
    if (before.time === t) return base;
    return [...base, { op: "move", day, key, time: t }];
  }
  private stepTemp(_c: number, r: RowV, d: number) {
    if (r.carry) return;
    const v = snapTemp(displayTemp(r.temp) + d);
    this.commit(this.setTempOps(this.ops, r, v), `${formatTemp(v)}`);
  }
  private split(c: number, r: RowV) {
    const p = r.p; const len = p.end - p.start;
    if (len < 2 * TIME_STEP) { this.toast("This period is too short to split"); return; }
    const time = Math.round((p.start + len / 2) / TIME_STEP) * TIME_STEP;
    const temp = snapTemp(displayTemp(r.temp) + 0.5);
    this.expanded = null;
    if (this.commit([...this.ops, { op: "add", day: String(c), time, temp }], `Added ${formatTemp(temp)} at ${formatTime(time)}`)) {
      const nr = [...this.cols[c].rows.values()].find((x) => !x.dying && !x.carry && x.p.start === time);
      if (nr) requestAnimationFrame(() => nr.bubble.focus());
    }
  }
  private del(c: number, r: RowV) {
    if (r.carry) return;
    this.expanded = null;
    const rows = this.cols[c].per;
    const i = rows.findIndex((p) => p.key === r.p.key && p.day === r.p.day);
    if (this.commit([...this.ops, { op: "delete", day: r.p.day, key: r.p.key }], `Deleted ${formatTime(r.p.start)} setpoint`)) {
      const prev = rows[i - 1] ?? rows[i + 1];
      const pr = prev && this.cols[c].rows.get(prev.day === String(c) ? prev.key : "c");
      requestAnimationFrame(() => (pr && !pr.dying ? pr.bubble : this.tb.querySelector(".ttl") as HTMLElement)?.focus());
    }
  }
  private keyTemp(e: KeyboardEvent, c: number, r: RowV) {
    if (r.carry) return;
    const m: Record<string, number> = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5, PageUp: 2, PageDown: -2 };
    if (e.key in m) { e.preventDefault(); this.stepTemp(c, r, m[e.key]); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); this.del(c, r); }
  }
  private keyTime(e: KeyboardEvent, c: number, r: RowV) {
    if (r.carry) return;
    const m: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 };
    if (e.key in m) {
      e.preventDefault();
      const [lo, hi] = moveBounds(this.cur!, r.p.day, r.p.key);
      const t = clamp(Number(r.p.entry.time) + m[e.key] * TIME_STEP, lo, hi);
      if (t !== r.p.entry.time) this.commit(this.moveOps(this.ops, r.p.day, r.p.key, t), `starts ${formatTime(t)}`);
    } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); this.del(c, r); }
    void c;
  }

  // ---------- touch / pointer ----------
  private grabTemp(e: PointerEvent, c: number, r: RowV) {
    if (r.carry || this.mode !== "day" || this.sel !== c || this.drag) return;
    e.preventDefault();
    r.bubble.setPointerCapture(e.pointerId);
    const v = displayTemp(r.temp);
    const anchor = parseFloat(r.bubble.style.left) || 0;
    this.drag = { kind: "temp", row: r, day: r.p.day, key: r.p.key, pid: e.pointerId, x0: e.clientX, v0: v, val: v, pan: 0, edgeT: 0, fx: e.clientX, fy: e.clientY, base: this.ops.slice(), anchor };
    this.Z.t = 1; this.LP.t = 1;
    const mv = (ev: PointerEvent) => { if (ev.pointerId !== e.pointerId || !this.drag) return; this.drag.fx = ev.clientX; this.drag.fy = ev.clientY; this.dragTemp(); };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      r.bubble.removeEventListener("pointermove", mv); r.bubble.removeEventListener("pointerup", up); r.bubble.removeEventListener("pointercancel", up);
      const d = this.drag; this.drag = null; this.Z.t = 0; this.LP.t = 0;
      if (d && d.val !== d.v0) this.announce(`${formatTemp(d.val)}`);
      this.kick();
    };
    r.bubble.addEventListener("pointermove", mv); r.bubble.addEventListener("pointerup", up); r.bubble.addEventListener("pointercancel", up);
    this.kick();
  }
  /** Continuous finger value with hysteresis: a step only flips once you are 0.08° past the midpoint. */
  private dragTemp() {
    const d = this.drag; if (!d || d.kind !== "temp") return;
    const tc = d.v0 + d.pan + (d.fx - d.x0) / PX_PER_DEG;
    const cand = snapTemp(tc);
    if (cand !== d.val && Math.abs(tc - d.val) > 0.25 + 0.08) {
      d.val = cand;
      const ops = this.setTempOps(d.base, d.row, cand);
      try { this.cur = applyOps(this.base!, ops, this.touch()); this.ops = ops; this.render(); navigator.vibrate?.(3); }
      catch (err) { if (err instanceof EditError) this.toast(this.explain(err)); }
    }
    this.kick();
  }
  private grabTime(e: PointerEvent, c: number, r: RowV) {
    if (r.carry || this.mode !== "day" || this.sel !== c || this.drag) return;
    e.preventDefault();
    r.chip.setPointerCapture(e.pointerId);
    const t = Number(r.p.entry.time);
    this.drag = { kind: "time", row: r, day: r.p.day, key: r.p.key, pid: e.pointerId, y0: e.clientY, v0: t, val: t, s: 0, fx: e.clientX, fy: e.clientY, base: this.ops.slice() };
    this.LP.t = 1;
    const mv = (ev: PointerEvent) => {
      const d = this.drag; if (ev.pointerId !== e.pointerId || !d || d.kind !== "time") return;
      d.fx = ev.clientX; d.fy = ev.clientY;
      const raw = (ev.clientY - d.y0) / PX_PER_STEP_T;
      if (Math.abs(raw - d.s) > 0.5 + 0.15) {
        const cur0 = applyOps(this.base!, d.base, this.touch());
        const [lo, hi] = moveBounds(cur0, d.day, d.key);
        const s = Math.round(raw);
        const val = clamp(d.v0 + s * TIME_STEP, lo, hi);
        d.s = (val - d.v0) / TIME_STEP;
        if (val !== d.val) {
          d.val = val;
          const ops = this.moveOps(d.base, d.day, d.key, val);
          try { this.cur = applyOps(this.base!, ops, this.touch()); this.ops = ops; this.render(); navigator.vibrate?.(3); }
          catch (err) { if (err instanceof EditError) this.toast(this.explain(err)); }
        }
      }
      this.kick();
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      r.chip.removeEventListener("pointermove", mv); r.chip.removeEventListener("pointerup", up); r.chip.removeEventListener("pointercancel", up);
      const d = this.drag; this.drag = null; this.LP.t = 0;
      if (d && d.val !== d.v0) this.announce(`starts ${formatTime(d.val)}`);
      this.kick();
    };
    r.chip.addEventListener("pointermove", mv); r.chip.addEventListener("pointerup", up); r.chip.addEventListener("pointercancel", up);
    this.kick();
  }

  // ---------- motion loop ----------
  private kick() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000) / this.timeScale; this.last = now;
    const moving = this.layout(this.reduce.matches ? 10 : dt, this.reduce.matches);
    if (moving || this.drag) this.raf = requestAnimationFrame((t) => { this.frame(t); });
    if (moving || this.drag) this.last = now;
  };

  /** Pure geometry from springs; returns true while anything is still moving. */
  private layout(dt: number, instant: boolean): boolean {
    let moving = false;
    const step = (s: Spring) => { if (instant) s.snap(); else if (s.step(dt)) moving = true; };
    const W = this.W, wide = W >= 620;
    const D0 = this.mode === "day";
    // targets
    this.cols.forEach((col, c) => {
      col.w.t = !D0 ? 1 : c === this.sel ? 1 : wide ? 0.16 : 0;
      col.d.t = D0 && c === this.sel ? 1 : 0;
      step(col.w); step(col.d);
    });
    const D = clamp(this.cols.reduce((a, c) => a + c.d.x, 0), 0, 1);
    const Hw = clamp(Math.round(W * 0.62), 220, 340);
    const RW = 30 * (1 - D);
    const avail = W - RW;
    const sumW = this.cols.reduce((a, c) => a + Math.max(0, c.w.x), 0) || 1;
    const gap = 3;
    // chips: equal widths over avail in week mode; over full width in day mode
    const chipW = (W - lerp(RW, 0, D)) / 7;
    this.chips.forEach((ch, c) => { ch.style.left = `${lerp(RW, 0, D) + c * chipW}px`; ch.style.width = `${chipW - 2}px`; });
    this.TB.t = D0 ? 1 : 0; step(this.TB);
    this.tb.style.height = `${this.TB.x * 52}px`; this.tb.style.opacity = String(this.TB.x);
    this.ruler.style.opacity = String(1 - D);
    for (const sp of this.ruler.children) (sp as HTMLElement).style.top = `${(Number((sp as HTMLElement).dataset.hr) / 24) * Hw}px`;
    let x = RW;
    let Ht = 0;
    this.cols.forEach((col, c) => {
      const cw = (Math.max(0, col.w.x) / sumW) * avail;
      const d = col.d.x;
      col.el.style.left = `${x}px`; col.el.style.width = `${Math.max(0, cw - gap)}px`;
      col.el.style.height = "100%";
      col.el.style.display = cw < 1 ? "none" : "";
      x += cw;
      const W1 = Math.max(0, cw - gap);
      // elastic day geometry
      const extra = Math.max(220, Hw);
      let ytop = 0;
      const dayGeo = new Map<string, [number, number]>();
      for (const p of col.per) {
        const id = p.day !== String(c) ? "c" : p.key;
        const hh = ROWMIN + ((p.end - p.start) / DAY_SECONDS) * extra + (this.mode === "day" && c === this.sel && this.expanded === id ? PANEL : 0);
        dayGeo.set(id, [ytop, hh]); ytop += hh;
      }
      const Hd = ytop;
      Ht += d * Hd;
      const morphing = col.d.x !== col.d.t || col.w.x !== col.w.t;
      const x0c = 4 + 66 + 8 + 30, x1c = W1 - 46 - 34;
      const zoomRow = this.drag?.kind === "temp" && this.drag.row;
      for (const [id, r] of col.rows) {
        let top: number, hh: number;
        if (r.dying) { top = r.top.t; hh = 0; }
        else {
          const g = dayGeo.get(id)!;
          const wt = (r.p.start / DAY_SECONDS) * Hw, wh = ((r.p.end - r.p.start) / DAY_SECONDS) * Hw;
          top = lerp(wt, g[0], d); hh = lerp(wh, g[1], d);
        }
        r.top.t = top; r.h.t = hh;
        if (r.top.x < 0) { r.top.snap(top + hh / 2); r.h.snap(0); } // new row: grow from its middle
        if (morphing || instant || (d === 0 && !r.dying)) { r.top.snap(); r.h.snap(); }
        else { if (r.top.step(dt)) moving = true; if (r.h.step(dt)) moving = true; }
        if (r.dying && r.h.x < 0.5) { r.el.remove(); col.rows.delete(id); continue; }
        r.el.style.top = `${r.top.x}px`; r.el.style.height = `${Math.max(0, r.h.x)}px`;
        // bubble position: normal scale, or the magnified scale while it is being dragged
        const f = clamp((displayTemp(r.temp) - VIS_LO) / (VIS_HI - VIS_LO), 0, 1);
        let bx = x0c + f * (x1c - x0c);
        const z = r === zoomRow ? this.Z.x : 0;
        if (r === zoomRow && this.drag?.kind === "temp") {
          const dr = this.drag;
          const zx = dr.anchor + (displayTemp(r.temp) - dr.v0 - dr.pan) * PX_PER_DEG;
          const rub = (dr.fx - dr.x0 - (displayTemp(r.temp) - dr.v0 - dr.pan) * PX_PER_DEG) * 0.25;
          bx = lerp(bx, zx + rub, z);
          // edge pan: hold the finger at either edge of the card for 0.4 s and the magnified scale keeps scrolling
          const rect = col.el.getBoundingClientRect();
          const fxl = dr.fx - rect.left;
          const edge = fxl > W1 - 14 ? 1 : fxl < 14 ? -1 : 0;
          if (!edge) dr.edgeT = 0; else if (dt > 0) { dr.edgeT += dt; if (dr.edgeT > 0.4) { dr.pan += edge * 1.2 * dt; this.dragTemp(); } }
          this.drawTicks(r, dr, 10, W1 - 10, z);
        } else if (r.ticks.style.opacity !== "0") { r.ticks.style.opacity = String(Math.max(0, z)); }
        r.fill.style.width = `${lerp(W1, bx, d)}px`;
        r.fill.style.borderRadius = `${lerp(1, 10, d)}px`;
        r.fill.style.opacity = r.carry ? String(lerp(1, 0.55, d)) : "1";
        const ctl = ease(d);
        r.bubble.style.left = `${bx}px`;
        const scale = r === zoomRow ? 1 + 0.12 * this.LP.x : 1;
        r.bubble.style.transform = `scale(${scale * lerp(0.6, 1, ctl)})`;
        const side = ctl * (1 - 0.85 * z);
        for (const el of [r.chip, r.bubble, r.more]) { el.style.opacity = String(el === r.bubble ? ctl : side); el.style.visibility = ctl < 0.02 ? "hidden" : ""; }
        r.panel.style.opacity = String(ctl);
        r.wl.style.opacity = String((r.h.x > 17 && W1 > 30 ? 1 : 0) * (1 - Math.min(1, d * 3)));
        r.el.style.borderTop = d > 0.5 ? "1px solid var(--u-line)" : "";
      }
      // now line
      const L = this.live;
      if (L && L.weekday === c) {
        const p = col.per.find((p) => p.start <= L.seconds && L.seconds < p.end);
        const r = p && col.rows.get(p.day !== String(c) ? "c" : p.key);
        if (r && p) { col.now.style.display = ""; col.now.style.top = `${r.top.x + ((L.seconds - p.start) / (p.end - p.start)) * r.h.x}px`; }
      } else col.now.style.display = "none";
    });
    const Htarget = Hw * (1 - D) + Ht;
    this.H.t = D0 ? Htarget : Hw; if (this.cols.some((c) => c.d.x !== c.d.t)) this.H.snap(Htarget);
    step(this.H);
    this.grid.style.height = `${this.H.x}px`;
    // tray
    const trayH = this.ops.length ? this.trayInner.scrollHeight : 0;
    this.TR.t = trayH; step(this.TR);
    this.tray.style.height = `${this.TR.x}px`;
    // loupe
    step(this.LP); step(this.Z);
    this.drawLoupe();
    return moving;
  }

  private drawTicks(r: RowV, dr: Extract<Drag, { kind: "temp" }>, x0c: number, x1c: number, z: number) {
    const t = r.ticks;
    t.style.opacity = String(z); t.style.left = "0"; t.style.width = "100%";
    const lo = dr.v0 + dr.pan + (x0c - 20 - dr.anchor) / PX_PER_DEG, hi = dr.v0 + dr.pan + (x1c + 20 - dr.anchor) / PX_PER_DEG;
    let html = "";
    for (let v = Math.ceil(lo * 2) / 2; v <= hi; v += 0.5) {
      if (v < TEMP_MIN || v > TEMP_MAX) continue;
      const px = dr.anchor + (v - dr.v0 - dr.pan) * PX_PER_DEG;
      const major = Number.isInteger(v);
      html += `<i class="${major ? "m" : ""}" style="left:${px}px"></i>`;
      if (major) html += `<b style="left:${px}px">${v}</b>`;
    }
    t.innerHTML = html;
  }

  private drawLoupe() {
    const lp = this.loupe, a = this.LP.x;
    lp.style.opacity = String(clamp(a, 0, 1));
    if (a < 0.01 && !this.drag) return;
    const d = this.drag;
    if (d) {
      const cr = this.card.getBoundingClientRect();
      let v = "", w = "";
      if (d.kind === "temp") { v = formatTemp(d.val); w = d.val === d.v0 ? "slide slowly · release to keep" : `was ${formatTemp(d.v0)}`; }
      else { v = formatTime(d.val); const dm = (d.val - d.v0) / 60; w = dm ? `${dm > 0 ? "+" : "−"}${dur(Math.abs(dm) * 60)}` : "slide up or down"; }
      lp.innerHTML = `<div class="v">${v}</div><div class="w">${w}</div>`;
      const lw = lp.offsetWidth;
      const lx = clamp(d.fx - cr.left - lw / 2, 4, cr.width - lw - 4);
      const ly = d.kind === "temp" ? d.fy - cr.top - 120 : d.fy - cr.top - 110;
      lp.style.left = `${lx}px`; lp.style.top = `${Math.max(4, ly)}px`;
    }
    lp.style.transform = this.reduce.matches ? "none" : `scale(${lerp(0.7, 1, clamp(a, 0, 1))}) translateY(${(1 - a) * 12}px)`;
  }
}

if (!customElements.get("unfold-schedule-card")) customElements.define("unfold-schedule-card", UnfoldCard);
(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({ type: "unfold-schedule-card", name: "Unfold schedule", description: "Weekly heating schedule that unfolds into a day editor" });
