// Editing for <nle-schedule-card>: gestures, the inspector's actions, keyboard, undo, and the
// preview sheet (which calls the integration's preview service; nothing here writes to the
// thermostat). Loaded on the first tap of a day, or when the browser is idle, and installed
// onto the card's prototype so the card's eager code stays small.
import { DAY_NAMES, DAY_SHORT, DAY_SECONDS, TIME_STEP, TEMP_MIN, TEMP_MAX, formatTime, type Schedule } from "./model.ts";
import { reducedMotion } from "./spring.ts";
import { type Week, type SP, weekFrom, cloneWeek, preview, changedDays, freeSlotNear, newUid } from "./work.ts";
import { SLOP, HOLD_MS, MIN_PX_PER_HALF_DEGREE, MIN_PX_PER_SLOT, THRESH, HIT_R, clamp, mod, fmtTd, daySegs, stripSVG } from "./ui.ts";
import * as hap from "./haptics.ts";
export { hap };
import type { NleScheduleCard } from "./card.ts";

type C = NleScheduleCard;

const methods: ThisType<C> & Partial<C> = {
  // ---------- gestures ----------
  onDown(e: PointerEvent, fromHandles: boolean, fromTitles = false) {
    if (this.mode !== "day" || this.g.kind !== "none") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const rect = this.$(".stage").getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    let uid: number | null = null;
    let hx = 0, hy = 0;
    const settled = Math.abs(this.dayPos.x - this.dayPos.target) < 0.02;
    if (!fromTitles && settled) {
      const C = this.chartRect();
      let best = HIT_R;
      for (const v of this.vis.values()) {
        if (v.ghost || v.day !== this.active) continue;
        const vx = this.xOf(v.time.x, C, 0) + v.offX.x, vy = this.yOf(v.temp.x, C) + v.offY.x;
        // the selected point is a little "bigger" to the finger
        const d = Math.hypot(vx - x, (vy - y) * 0.9) - (v.uid === this.selected ? 8 : 0);
        if (d < best) { best = d; uid = v.uid; hx = vx; hy = vy; }
      }
    }
    if (fromHandles && uid === null) return;
    const el = e.currentTarget as HTMLElement;
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const fromSelected = uid !== null && uid === this.selected;
    // A spring in flight under the finger stops dead where it is: the finger owns it now.
    if (uid !== null) {
      const v = this.vis.get(uid)!;
      v.offX.set(0); v.offY.set(0);
      hx = this.xOf(v.time.x, this.chartRect(), 0);
      hy = this.yOf(v.temp.x, this.chartRect());
    }
    this.g = {
      kind: "pending", id: e.pointerId, type: e.pointerType, x0: x, y0: y, x, y, t0: e.timeStamp,
      uid, fromSelected, hx0: hx, hy0: hy, v0: 0, q: 0, lo: 0, hi: 0, g: 1, dayPos0: this.dayPos.x,
      samples: [{ t: e.timeStamp, x, y }], timer: 0, atLimit: false,
    };
    if (fromTitles) this.g.uid = null;
    this.g.timer = window.setTimeout(() => this.onHold(), HOLD_MS);
    this.anim.holds++;
    this.anim.kick();
  },

  onMove(e: PointerEvent) {
    const g = this.g;
    if (g.kind === "none" || e.pointerId !== g.id) return;
    const rect = this.$(".stage").getBoundingClientRect();
    g.x = e.clientX - rect.left;
    g.y = e.clientY - rect.top;
    g.samples.push({ t: e.timeStamp, x: g.x, y: g.y });
    if (g.samples.length > 8) g.samples.shift();
    const dx = g.x - g.x0, dy = g.y - g.y0;
    if (g.kind === "pending" || g.kind === "armed") {
      if (Math.hypot(dx, dy) < SLOP) { this.anim.kick(); return; }
      clearTimeout(g.timer);
      const horiz = Math.abs(dx) > Math.abs(dy);
      if (g.uid !== null) {
        const canVertical = g.kind === "armed" || g.fromSelected || g.type !== "touch";
        if (horiz) this.beginDrag("time");
        else if (canVertical) this.beginDrag("temp");
        else g.kind = "ignored"; // a vertical swipe on a point that isn't picked up: the page scrolls
      } else if (horiz) {
        g.kind = "swipe";
        g.dayPos0 = this.dayPos.x;
        this.select(null);
        this.dayPos.set(this.dayPos.x);
      } else g.kind = "ignored";
    }
    if (g.kind === "temp") {
      const raw = g.v0 - (dy / g.g) * 0.5;
      const cand = clamp(Math.round(raw * 2) / 2, g.lo, g.hi);
      if (cand !== g.q && Math.abs(raw - g.q) > 0.5 * THRESH) {
        g.q = cand;
        this.vis.get(g.uid!)!.temp.to(g.q);
        this.vis.get(g.uid!)!.pop.set(0, 6);
        hap.tick();
        this.refreshInspector();
      }
      const lim = raw > g.hi + 0.25 || raw < g.lo - 0.25;
      if (lim && !g.atLimit) hap.bump();
      g.atLimit = lim;
    } else if (g.kind === "time") {
      const raw = g.v0 + (dx / g.g) * TIME_STEP;
      const cand = clamp(Math.round(raw / TIME_STEP) * TIME_STEP, g.lo, g.hi);
      if (cand !== g.q && Math.abs(raw - g.q) > TIME_STEP * THRESH) {
        g.q = cand;
        this.vis.get(g.uid!)!.time.to(g.q);
        hap.tick();
        this.refreshInspector();
      }
      const lim = raw > g.hi + TIME_STEP / 2 || raw < g.lo - TIME_STEP / 2;
      if (lim && !g.atLimit) hap.bump();
      g.atLimit = lim;
    } else if (g.kind === "swipe") {
      const w = this.L.P.x1 - this.L.P.x0;
      this.dayPos.set(g.dayPos0 - dx / w);
    }
    this.anim.kick();
  },

  onUp(e: PointerEvent, cancelled: boolean) {
    const g = this.g;
    if (g.kind === "none" || e.pointerId !== g.id) return;
    clearTimeout(g.timer);
    this.anim.holds = Math.max(0, this.anim.holds - 1);
    const [vx, vy] = this.velocity();
    const C = this.chartRect();
    if (g.kind === "pending" && !cancelled) {
      // a tap
      if (g.uid !== null) this.select(g.uid);
      else if (this.selected !== null) this.select(null);
    } else if ((g.kind === "pending" || g.kind === "armed") && g.uid !== null) {
      const v = this.vis.get(g.uid)!;
      const dx = g.x - g.x0, dy = g.y - g.y0, f = Math.min(1, Math.hypot(dx, dy) / SLOP);
      v.offX.set(dx * f).to(0);
      v.offY.set(g.kind === "armed" || g.fromSelected || g.type !== "touch" ? dy * f : 0).to(0);
    } else if (g.kind === "temp" || g.kind === "time") {
      const v = this.vis.get(g.uid!)!;
      const uid = g.uid!;
      const dx = g.x - g.x0, dy = g.y - g.y0;
      // where the handle is drawn right now, relative to where it will rest
      if (g.kind === "temp") {
        const shownY = g.hy0 + this.limitY(dy, g);
        const restY = this.yOf(cancelled ? g.v0 : g.q, C);
        v.offY.set(shownY - restY, vy).to(0);
      } else {
        const shownX = g.hx0 + this.limitX(dx, g);
        const restX = this.xOf(cancelled ? g.v0 : g.q, C, 0);
        v.offX.set(shownX - restX, vx).to(0);
      }
      const kind = g.kind, q = cancelled ? g.v0 : g.q;
      this.g = { kind: "none" };
      this.ky.to(1);
      this.by.to(0);
      const sp = this.work[this.active].find((s) => s.uid === uid)!;
      if (!cancelled && (kind === "temp" ? q !== sp.temp : q !== sp.time)) {
        this.commit((w) => {
          const s = w[this.active].find((x) => x.uid === uid)!;
          if (kind === "temp") s.temp = q; else s.time = q;
        }, kind === "temp" ? fmtTd(q) : `From ${formatTime(q)}`);
        this.updateAria(v);
      } else {
        this.syncVis(false);
        this.refreshInspector();
      }
      this.updateZoom();
      hap.thunk();
      this.anim.kick();
      return;
    } else if (g.kind === "swipe") {
      const w = this.L.P.x1 - this.L.P.x0;
      const proj = this.dayPos.x - (vx / w) * 0.18;
      let t = Math.round(proj);
      t = clamp(t, Math.round(g.dayPos0) - 1, Math.round(g.dayPos0) + 1);
      this.dayPos.to(t, -vx / w);
      if (cancelled) this.dayPos.to(Math.round(g.dayPos0));
      this.setActive(mod(Math.round(this.dayPos.target), 7));
      if (mod(Math.round(this.dayPos.target), 7) !== mod(Math.round(g.dayPos0), 7)) hap.tick();
    }
    this.g = { kind: "none" };
    this.anim.kick();
  },

  onHold() {
    const g = this.g;
    if (g.kind !== "pending") return;
    if (g.uid !== null) {
      g.kind = "armed";
      this.select(g.uid, false);
      this.vis.get(g.uid)!.pop.set(0, 10);
      hap.thunk();
    } else if (g.y > this.L.P.y0 - 20 && g.y < this.L.P.y1 + 10) {
      // hold on the chart: a new point is born under the finger, already armed
      const C = this.chartRect();
      const sec = ((g.x - C.x0) / (C.x1 - C.x0)) * DAY_SECONDS;
      const uid = this.addPoint(clamp(sec, 0, DAY_SECONDS - TIME_STEP));
      if (uid === null) return;
      this.ripple(g.x, g.y);
      const v = this.vis.get(uid)!;
      g.uid = uid;
      g.kind = "armed";
      g.fromSelected = true;
      g.x0 = g.x; g.y0 = g.y;
      g.hx0 = this.xOf(v.time.target, C, 0);
      g.hy0 = this.yOf(v.temp.target, C);
    }
    this.anim.kick();
  },

  beginDrag(kind: "temp" | "time") {
    const g = this.g;
    if (g.kind === "none" || g.uid === null) return;
    const v = this.vis.get(g.uid)!;
    const sp = this.work[this.active].find((s) => s.uid === g.uid)!;
    this.select(g.uid, false);
    const C = this.chartRect();
    // The soft pre-lock follow put the handle at hx0 + d·f; with f = 1 past SLOP, it is already
    // exactly under the finger, so the lock itself moves nothing.
    if (kind === "temp") {
      g.kind = "temp";
      g.v0 = g.q = sp.temp;
      g.lo = TEMP_MIN; g.hi = TEMP_MAX;
      const base = this.pxPerHalfDegree();
      g.g = Math.max(base, MIN_PX_PER_HALF_DEGREE);
      const K = g.g / base;
      this.ky.to(K);
      this.by.to(this.yOfNoZoom(sp.temp, C) * (1 - K));
      // the off-axis offset relaxes back to the line
      v.offX.set(g.x - g.x0).to(0);
    } else {
      g.kind = "time";
      g.v0 = g.q = sp.time;
      [g.lo, g.hi] = this.bounds(this.active, g.uid);
      const base = this.pxPerSlot();
      g.g = base * Math.max(this.zoomFor(sp), MIN_PX_PER_SLOT / base);
      this.updateZoom();
      v.offY.set(g.type === "touch" && !g.fromSelected ? 0 : g.y - g.y0).to(0);
    }
    hap.thunk();
  },

  velocity(): [number, number] {
    const g = this.g;
    if (g.kind === "none" || g.samples.length < 2) return [0, 0];
    const a = g.samples[0], b = g.samples[g.samples.length - 1];
    const dt = (b.t - a.t) / 1000;
    if (dt <= 0) return [0, 0];
    return [(b.x - a.x) / dt, (b.y - a.y) / dt];
  },

  nudge(what: "time" | "temp", dir: number) {
    const sp = this.selectedSP();
    if (!sp) return;
    if (what === "temp") {
      const t = clamp(sp.temp + dir * 0.5, TEMP_MIN, TEMP_MAX);
      if (t === sp.temp) return hap.bump();
      this.commit((w) => { w[this.active].find((s) => s.uid === sp.uid)!.temp = t; }, fmtTd(t));
    } else {
      const [lo, hi] = this.bounds(this.active, sp.uid);
      const t = clamp(sp.time + dir * TIME_STEP, lo, hi);
      if (t === sp.time) return hap.bump();
      this.commit((w) => { w[this.active].find((s) => s.uid === sp.uid)!.time = t; }, formatTime(t));
    }
    this.vis.get(sp.uid)?.pop.set(0, 8);
    hap.tick();
    this.updateAria(this.vis.get(sp.uid)!);
  },

  deleteSelected() {
    const sp = this.selectedSP();
    if (!sp) return;
    const day = this.work[this.active];
    const i = day.findIndex((s) => s.uid === sp.uid);
    this.commit((w) => { w[this.active] = w[this.active].filter((s) => s.uid !== sp.uid); }, `Deleted ${formatTime(sp.time)}`);
    hap.thunk();
    const rest = this.work[this.active];
    this.selected = rest.length ? rest[Math.min(i, rest.length - 1)].uid : null;
    this.refreshInspector();
    if (this.selected !== null) this.vis.get(this.selected)?.el?.focus({ preventScroll: true });
  },

  /** Add a point: after the selected one, else in the middle of the longest period. */
  addPoint(at?: number): number | null {
    const day = this.work[this.active];
    let t: number | null;
    if (at !== undefined) t = freeSlotNear(day, at);
    else {
      const sel = this.selectedSP();
      const segs = this.segments(this.active, false);
      let seg = segs[0];
      if (sel) seg = segs.find((s) => s.uid === sel.uid) ?? seg;
      else for (const s of segs) if (s.to - s.from > seg.to - seg.from) seg = s;
      t = freeSlotNear(day, (seg.from + seg.to) / 2);
    }
    if (t === null) { hap.bump(); return null; }
    const temp = this.tempAt(this.active, t) ?? 19;
    const sp: SP = { uid: newUid(), key: null, time: t, temp };
    this.commit((w) => { w[this.active].push({ ...sp }); }, `Added ${formatTime(t!)}, ${fmtTd(temp)}`);
    hap.thunk();
    this.selected = sp.uid;
    this.refreshInspector();
    this.updateAllAria();
    return sp.uid;
  },

  selectSibling(dir: number) {
    const day = this.work[this.active];
    if (!day.length) return;
    const i = day.findIndex((s) => s.uid === this.selected);
    const j = i < 0 ? 0 : clamp(i + dir, 0, day.length - 1);
    this.select(day[j].uid);
    this.vis.get(day[j].uid)?.el?.focus({ preventScroll: true });
  },

  commit(mut: (w: Week) => void, say?: string) {
    this.undoStack.push(cloneWeek(this.work));
    const w = cloneWeek(this.work);
    mut(w);
    for (const d of w) d.sort((a, b) => a.time - b.time);
    this.work = w;
    this.syncVis(false);
    this.fitDomain(false);
    this.refresh();
    if (say) this.announce(say);
  },

  undo() {
    const w = this.undoStack.pop();
    if (!w) return;
    this.work = w;
    if (this.selected !== null && !this.work[this.active].some((s) => s.uid === this.selected)) this.selected = null;
    this.syncVis(false);
    this.fitDomain(false);
    this.refresh();
    hap.thunk();
    this.announce("Undone");
  },

  discardAll() {
    if (!this.undoStack.length) return;
    this.undoStack.push(cloneWeek(this.work));
    // Restore stored values onto the same uids so everything animates back in place.
    const fresh = weekFrom(this.base);
    const byKey = new Map<string, number>();
    this.work.forEach((d, i) => d.forEach((s) => s.key !== null && byKey.set(`${i}:${s.key}`, s.uid)));
    fresh.forEach((d, i) => d.forEach((s) => { const u = byKey.get(`${i}:${s.key}`); if (u) s.uid = u; }));
    this.work = fresh;
    this.selected = null;
    this.syncVis(false);
    this.fitDomain(false);
    this.openSheet(false);
    this.refresh();
    this.announce("All changes discarded");
  },

  /** A soft ring that spreads from the finger where a point is born. */
  ripple(x: number, y: number) {
    if (reducedMotion) return;
    const r = document.createElement("span");
    r.className = "ripple";
    r.style.left = `${x - 40}px`;
    r.style.top = `${y - 40}px`;
    this.$(".stage").appendChild(r);
    const a = r.animate?.([{ transform: "scale(.2)", opacity: 0.55 }, { transform: "scale(1)", opacity: 0 }], { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" });
    if (a) a.onfinish = () => r.remove(); else r.remove();
  },

  fillSheet() {
    const p = preview(this.base, this.work);
    const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
    const baseW = weekFrom(this.base);
    const changed = changedDays(this.base, this.work);
    let days = "";
    for (let d = 0; d < 7; d++) {
      if (!changed[d]) continue;
      const strip = (w: Week, cls: string) => `<svg class="${cls}" viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">${stripSVG(daySegs(w, d), 240, 12, false, 1.2)}</svg>`;
      days += `<div class="ba"><span class="bd">${DAY_SHORT[d]}</span><div class="bs">${strip(baseW, "was")}${strip(this.work, "will")}</div></div>`;
    }
    const v = this.svc;
    let svc = "";
    if (!v) svc = `<details><summary>Changes (${p.ops.length} op${p.ops.length === 1 ? "" : "s"})</summary><pre>${esc(JSON.stringify({ changes: p.ops }, null, 1))}</pre></details>`;
    else if (v.state === "loading") svc = `<p class="st" role="status">Asking Home Assistant to prepare the request…</p>`;
    else if (v.state === "error") svc = `<p class="st err" role="alert">Preview failed: ${esc(v.msg ?? "")}</p>`;
    else if (v.res?.stale) svc = `<p class="st warn" role="status">The schedule on the thermostat changed since you started editing. Nothing was applied or sent.</p><p><button class="tb primary over">Start over from the latest schedule</button></p>`;
    else {
      const r = v.res ?? {};
      const server = [...((r.changed_entries as string[]) ?? [])].sort();
      const local = p.changes.map((c) => `${c.day}/${c.key}`).sort();
      const match = JSON.stringify(server) === JSON.stringify(local);
      let body = String(r.would_send?.body ?? "");
      try { body = JSON.stringify(JSON.parse(body), null, 1); } catch { /* keep raw */ }
      svc = `<p class="st ok" role="status">Preview only: nothing was sent to the thermostat.</p>` +
        `<p class="st ${match ? "ok" : "warn"}">${match
          ? `Every other entry is byte-identical to the current schedule (${server.length} entr${server.length === 1 ? "y" : "ies"} changed).`
          : `Check failed: the integration reports changes to ${esc(server.join(", ") || "nothing")}, but you edited ${esc(local.join(", "))}.`}</p>` +
        `<details><summary>Request that would be sent</summary><p class="st">${esc(`${r.would_send?.method} ${r.would_send?.path} · ${r.would_send_bytes} bytes · sha256 ${String(r.would_send_sha256).slice(0, 12)}…`)}</p><pre>${esc(body)}</pre></details>`;
    }
    this.$(".sheet .body").innerHTML =
      (p.error ? `<p class="st err">${esc(p.error)}</p>` : "") +
      (days ? `<div class="bal">Before, then after</div>${days}` : "") +
      `<ul>${p.changes.map((c) => `<li>${esc(c.text)}</li>`).join("") || "<li>No changes</li>"}</ul>` + svc;
  },

  async requestPreview() {
    const p = preview(this.base, this.work);
    const sensor = this.watched[0];
    const sha = (this.base as unknown as { sha256?: string }).sha256;
    const me: NonNullable<typeof this.svc> = { state: "loading" };
    this.svc = this._hass && sensor && p.ops.length && !p.error ? me : undefined;
    this.fillSheet();
    if (this.svc !== me) return;
    try {
      const resp = await this._hass!.callWS<{ response: Record<string, any> }>({
        type: "call_service",
        domain: "nle_schedule",
        service: "preview_set_schedule",
        service_data: { config_entry_id: sensor!.attributes.config_entry_id, changes: p.ops, ...(sha ? { base_sha256: sha } : {}) },
        return_response: true,
      });
      me.state = "done";
      me.res = resp.response;
    } catch (e) {
      me.state = "error";
      me.msg = (e as Error)?.message ?? String(e);
    }
    if (this.svc === me && this.sheetS.target > 0) this.fillSheet();
  },

  /** After a "stale" preview: drop the edits and load the device's current schedule. */
  startOver() {
    const s = this.latest ?? (this.watched[0]?.attributes as unknown as Schedule | undefined);
    this.openSheet(false);
    if (s?.days) this.schedule = s;
    this.refresh();
    this.announce("Reloaded the latest schedule; your edits were cleared");
  },

  // ---------- sheet ----------
  openSheet(open: boolean) {
    if (open) void this.requestPreview();
    this.sheetS.to(open ? 1 : 0);
    if (open) queueMicrotask(() => (this.$(".done") as HTMLElement).focus({ preventScroll: true }));
    else if (this.sr.activeElement && this.$(".sheet").contains(this.sr.activeElement)) (this.$(".prevw") as HTMLElement).focus({ preventScroll: true });
    this.$(".sheet").toggleAttribute("inert", !open);
    this.anim.kick();
  },

  // ---------- keyboard ----------
  onKey(e: KeyboardEvent) {
    // Keys inside the list editor dialog (also in this shadow root) are the dialog's.
    if (!e.composedPath().includes(this.$(".card"))) return;
    const target = e.composedPath()[0] as HTMLElement;
    if (e.key === "Escape") {
      if (this.sheetS.target > 0) this.openSheet(false);
      else if (this.selected !== null) this.select(null);
      else this.closeDay();
      e.preventDefault();
      return;
    }
    if (!target.classList?.contains("h")) return;
    const big = e.shiftKey;
    const map: Record<string, () => void> = {
      ArrowUp: () => this.nudge("temp", 1),
      ArrowDown: () => this.nudge("temp", -1),
      ArrowRight: () => { for (let i = 0; i < (big ? 4 : 1); i++) this.nudge("time", 1); },
      ArrowLeft: () => { for (let i = 0; i < (big ? 4 : 1); i++) this.nudge("time", -1); },
      Delete: () => this.deleteSelected(),
      Backspace: () => this.deleteSelected(),
      Insert: () => this.addPoint(),
      PageUp: () => this.selectSibling(-1),
      PageDown: () => this.selectSibling(1),
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  },

  // ---------- selection & edits ----------
  select(uid: number | null, haptic = true) {
    if (this.selected === uid) return;
    this.selected = uid;
    if (uid !== null) {
      const v = this.vis.get(uid);
      v?.pop.set(0, 8);
      if (haptic) hap.tick();
      const sp = this.selectedSP();
      if (sp) this.announce(`Selected ${formatTime(sp.time)}, ${fmtTd(sp.temp)}`);
    }
    this.refreshInspector();
    this.updateZoom();
    this.anim.kick();
  },
};

export function install(proto: C) {
  Object.assign(proto, methods);
}
