// Editing on the day chart: its gestures, the inspector's actions, keys, and the preview (which
// calls the integration's preview service; nothing here writes to the thermostat). Loaded on the
// first tap of a day, or when the browser is idle.
//
// The pointer handling stays hand-written rather than motion's pan/drag: one press must decide
// between selecting, holding to arm or add, dragging a point along one axis (time or heat, with
// steps that ignore a trembling finger) and swiping to another day, and must leave a vertical
// swipe to the page unless the point was already picked up.
import { DAY_SECONDS, TIME_STEP, TEMP_MIN, TEMP_MAX, formatTime, type Schedule } from "./model.ts";
import { type SP, weekFrom, cloneWeek, preview, freeSlotNear, newUid } from "./work.ts";
import { SLOP, HOLD_MS, MIN_PX_PER_HALF_DEGREE, THRESH, HIT_R, clamp, mod, fmtTd } from "./ui.ts";
import type { Ctl } from "./ctl.ts";
import * as hap from "./haptics.ts";
export { hap };
export const mountHaptics = hap.mountHaptics;

// ---------- gestures ----------
export function onDown(c: Ctl, e: PointerEvent, el: HTMLElement, fromHandles: boolean, fromTitles: boolean) {
  if (c.mode !== "day" || c.g.kind !== "none") return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const rect = (c.el.stage as HTMLElement).getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  let uid: number | null = null;
  let hx = 0, hy = 0;
  const settled = Math.abs(c.dayPos.x - c.dayPos.target) < 0.02;
  if (!fromTitles && settled) {
    const C = c.chartRect();
    let best = HIT_R;
    for (const v of c.vis.values()) {
      if (v.ghost || v.day !== c.active) continue;
      const vx = c.xOf(v.time.x, C, 0) + v.offX.x, vy = c.yOf(v.temp.x, C) + v.offY.x;
      // the selected point is a little "bigger" to the finger
      const d = Math.hypot(vx - x, (vy - y) * 0.9) - (v.uid === c.selected ? 8 : 0);
      if (d < best) { best = d; uid = v.uid; }
    }
  }
  if (fromHandles && uid === null) return;
  try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  const fromSelected = uid !== null && uid === c.selected;
  // A spring in flight under the finger stops dead where it is: the finger owns it now.
  if (uid !== null) {
    const v = c.vis.get(uid)!;
    v.offX.set(0); v.offY.set(0);
    hx = c.xOf(v.time.x, c.chartRect(), 0);
    hy = c.yOf(v.temp.x, c.chartRect());
  }
  c.g = {
    kind: "pending", id: e.pointerId, type: e.pointerType, x0: x, y0: y, x, y, t0: e.timeStamp,
    uid: fromTitles ? null : uid, fromSelected, hx0: hx, hy0: hy, v0: 0, q: 0, lo: 0, hi: 0, g: 1, dayPos0: c.dayPos.x,
    samples: [{ t: e.timeStamp, x, y }], timer: 0, atLimit: false,
  };
  c.g.timer = window.setTimeout(() => onHold(c), HOLD_MS);
  c.holds++;
  c.kick();
}

export function onMove(c: Ctl, e: PointerEvent) {
  const g = c.g;
  if (g.kind === "none" || e.pointerId !== g.id) return;
  const rect = (c.el.stage as HTMLElement).getBoundingClientRect();
  g.x = e.clientX - rect.left;
  g.y = e.clientY - rect.top;
  g.samples.push({ t: e.timeStamp, x: g.x, y: g.y });
  if (g.samples.length > 8) g.samples.shift();
  const dx = g.x - g.x0, dy = g.y - g.y0;
  if (g.kind === "pending" || g.kind === "armed") {
    if (Math.hypot(dx, dy) < SLOP) { c.kick(); return; }
    clearTimeout(g.timer);
    const horiz = Math.abs(dx) > Math.abs(dy);
    if (g.uid !== null) {
      const canVertical = g.kind === "armed" || g.fromSelected || g.type !== "touch";
      if (horiz) beginDrag(c, "time");
      else if (canVertical) beginDrag(c, "temp");
      else g.kind = "ignored"; // a vertical swipe on a point that isn't picked up: the page scrolls
    } else if (horiz) {
      g.kind = "swipe";
      g.dayPos0 = c.dayPos.x;
      c.select(null);
      c.dayPos.set(c.dayPos.x);
    } else g.kind = "ignored";
  }
  if (g.kind === "temp") {
    const raw = g.v0 - (dy / g.g) * 0.5;
    const cand = clamp(Math.round(raw * 2) / 2, g.lo, g.hi);
    // a step changes only well past the half-way point, so a resting finger never flickers
    if (cand !== g.q && Math.abs(raw - g.q) > 0.5 * THRESH) {
      g.q = cand;
      const v = c.vis.get(g.uid!)!;
      v.temp.to(g.q);
      v.pop.set(0, 6).to(0);
      hap.tick();
      c.main.bump();
    }
    const lim = raw > g.hi + 0.25 || raw < g.lo - 0.25;
    if (lim && !g.atLimit) hap.bump();
    g.atLimit = lim;
  } else if (g.kind === "time") {
    const raw = g.v0 + (dx / g.g) * TIME_STEP;
    const cand = clamp(Math.round(raw / TIME_STEP) * TIME_STEP, g.lo, g.hi);
    if (cand !== g.q && Math.abs(raw - g.q) > TIME_STEP * THRESH) {
      g.q = cand;
      c.vis.get(g.uid!)!.time.to(g.q);
      hap.tick();
      c.main.bump();
    }
    const lim = raw > g.hi + TIME_STEP / 2 || raw < g.lo - TIME_STEP / 2;
    if (lim && !g.atLimit) hap.bump();
    g.atLimit = lim;
  } else if (g.kind === "swipe") {
    const w = c.geo.P.x1 - c.geo.P.x0;
    c.dayPos.set(g.dayPos0 - dx / w);
  }
  c.kick();
}

export function onUp(c: Ctl, e: PointerEvent, cancelled: boolean) {
  const g = c.g;
  if (g.kind === "none" || e.pointerId !== g.id) return;
  clearTimeout(g.timer);
  c.holds = Math.max(0, c.holds - 1);
  const [vx, vy] = velocity(g.samples);
  const C = c.chartRect();
  if (g.kind === "pending" && !cancelled) {
    c.g = { kind: "none" };
    // a tap
    if (g.uid !== null) c.select(g.uid);
    else if (c.selected !== null) c.select(null);
  } else if ((g.kind === "pending" || g.kind === "armed") && g.uid !== null) {
    const v = c.vis.get(g.uid)!;
    const dx = g.x - g.x0, dy = g.y - g.y0, f = Math.min(1, Math.hypot(dx, dy) / SLOP);
    v.offX.set(dx * f).to(0);
    v.offY.set(g.kind === "armed" || g.fromSelected || g.type !== "touch" ? dy * f : 0).to(0);
  } else if (g.kind === "temp" || g.kind === "time") {
    const v = c.vis.get(g.uid!)!;
    const uid = g.uid!;
    const dx = g.x - g.x0, dy = g.y - g.y0;
    // where the handle is drawn right now, relative to where it will rest: it springs from there
    if (g.kind === "temp") v.offY.set(g.hy0 + c.limitY(dy, g) - c.yOf(cancelled ? g.v0 : g.q, C), vy).to(0);
    else v.offX.set(g.hx0 + c.limitX(dx, g) - c.xOf(cancelled ? g.v0 : g.q, C, 0), vx).to(0);
    const kind = g.kind, q = cancelled ? g.v0 : g.q;
    c.g = { kind: "none" };
    c.ky.to(1);
    c.by.to(0);
    const sp = c.work[c.active].find((s) => s.uid === uid)!;
    if (!cancelled && (kind === "temp" ? q !== sp.temp : q !== sp.time)) {
      c.commit((w) => {
        const s = w[c.active].find((x) => x.uid === uid)!;
        if (kind === "temp") s.temp = q; else s.time = q;
      }, kind === "temp" ? fmtTd(q) : `From ${formatTime(q)}`);
    } else {
      c.syncVis(false);
      c.refresh();
    }
    c.updateZoom();
    hap.thunk();
    return;
  } else if (g.kind === "swipe") {
    const w = c.geo.P.x1 - c.geo.P.x0;
    const proj = c.dayPos.x - (vx / w) * 0.18;
    const t = clamp(Math.round(proj), Math.round(g.dayPos0) - 1, Math.round(g.dayPos0) + 1);
    c.dayPos.to(cancelled ? Math.round(g.dayPos0) : t, cancelled ? undefined : -vx / w);
    c.g = { kind: "none" };
    c.setActive(mod(Math.round(c.dayPos.target), 7));
    if (mod(Math.round(c.dayPos.target), 7) !== mod(Math.round(g.dayPos0), 7)) hap.tick();
  }
  c.g = { kind: "none" };
  c.kick();
}

function onHold(c: Ctl) {
  const g = c.g;
  if (g.kind !== "pending") return;
  if (g.uid !== null) {
    g.kind = "armed";
    c.select(g.uid, false);
    c.vis.get(g.uid)!.pop.set(0, 10).to(0);
    hap.thunk();
  } else if (g.y > c.geo.P.y0 - 20 && g.y < c.geo.P.y1 + 10) {
    // hold on the chart: a new point is born under the finger, already armed
    const C = c.chartRect();
    const sec = ((g.x - C.x0) / (C.x1 - C.x0)) * DAY_SECONDS;
    const uid = addPoint(c, clamp(sec, 0, DAY_SECONDS - TIME_STEP));
    if (uid === null) return;
    ripple(c, g.x, g.y);
    const v = c.vis.get(uid)!;
    g.uid = uid;
    g.kind = "armed";
    g.fromSelected = true;
    g.x0 = g.x; g.y0 = g.y;
    g.hx0 = c.xOf(v.time.target, C, 0);
    g.hy0 = c.yOf(v.temp.target, C);
  }
  c.kick();
}

function beginDrag(c: Ctl, kind: "temp" | "time") {
  const g = c.g;
  if (g.kind === "none" || g.uid === null) return;
  const v = c.vis.get(g.uid)!;
  const sp = c.work[c.active].find((s) => s.uid === g.uid)!;
  c.select(g.uid, false);
  const C = c.chartRect();
  // The soft pre-lock follow put the handle at hx0 + d·f; with f = 1 past SLOP it is already
  // exactly under the finger, so the lock itself moves nothing.
  if (kind === "temp") {
    g.kind = "temp";
    g.v0 = g.q = sp.temp;
    g.lo = TEMP_MIN; g.hi = TEMP_MAX;
    const base = c.pxPerHalfDegree();
    g.g = Math.max(base, MIN_PX_PER_HALF_DEGREE);
    const K = g.g / base;
    c.ky.to(K);
    c.by.to(c.yOfNoZoom(sp.temp, C) * (1 - K));
    v.offX.set(g.x - g.x0).to(0); // the off-axis offset relaxes back to the line
  } else {
    [g.lo, g.hi] = c.bounds(c.active, g.uid);
    g.g = c.pxPerSlot() * c.zoomForDrag(sp);
    g.kind = "time";
    g.v0 = g.q = sp.time;
    v.offY.set(g.type === "touch" && !g.fromSelected ? 0 : g.y - g.y0).to(0);
  }
  hap.thunk();
}

function velocity(s: { t: number; x: number; y: number }[]): [number, number] {
  if (s.length < 2) return [0, 0];
  const a = s[0], b = s[s.length - 1];
  const dt = (b.t - a.t) / 1000;
  return dt > 0 ? [(b.x - a.x) / dt, (b.y - a.y) / dt] : [0, 0];
}

/** A soft ring that spreads from the finger where a point is born. */
function ripple(c: Ctl, x: number, y: number) {
  if (c.reduced) return;
  const r = document.createElement("span");
  r.className = "ripple";
  r.style.left = `${x - 40}px`;
  r.style.top = `${y - 40}px`;
  (c.el.stage as HTMLElement).appendChild(r);
  const a = r.animate?.([{ transform: "scale(.2)", opacity: 0.55 }, { transform: "scale(1)", opacity: 0 }], { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" });
  if (a) a.onfinish = () => r.remove(); else r.remove();
}

// ---------- the inspector's actions ----------
export function nudge(c: Ctl, what: "time" | "temp", dir: number) {
  const sp = c.selectedSP();
  if (!sp) return;
  if (what === "temp") {
    const t = clamp(sp.temp + dir * 0.5, TEMP_MIN, TEMP_MAX);
    if (t === sp.temp) return hap.bump();
    c.commit((w) => { w[c.active].find((s) => s.uid === sp.uid)!.temp = t; }, fmtTd(t));
  } else {
    const [lo, hi] = c.bounds(c.active, sp.uid);
    const t = clamp(sp.time + dir * TIME_STEP, lo, hi);
    if (t === sp.time) return hap.bump();
    c.commit((w) => { w[c.active].find((s) => s.uid === sp.uid)!.time = t; }, formatTime(t));
  }
  c.vis.get(sp.uid)?.pop.set(0, 8).to(0);
  hap.tick();
}

export function deleteSelected(c: Ctl) {
  const sp = c.selectedSP();
  if (!sp) return;
  const i = c.work[c.active].findIndex((s) => s.uid === sp.uid);
  c.commit((w) => { w[c.active] = w[c.active].filter((s) => s.uid !== sp.uid); }, `Deleted ${formatTime(sp.time)}`);
  hap.thunk();
  const rest = c.work[c.active];
  c.selected = rest.length ? rest[Math.min(i, rest.length - 1)].uid : null;
  c.updateZoom();
  c.refresh();
  if (c.selected !== null) queueMicrotask(() => c.vis.get(c.selected!)?.el?.focus({ preventScroll: true }));
}

/** Add a point: after the selected one, else in the middle of the longest period. */
export function addPoint(c: Ctl, at?: number): number | null {
  const day = c.work[c.active];
  let t: number | null;
  if (at !== undefined) t = freeSlotNear(day, at);
  else {
    const sel = c.selectedSP();
    const segs = c.segments(c.active, false);
    let seg = segs[0];
    if (sel) seg = segs.find((s) => s.uid === sel.uid) ?? seg;
    else for (const s of segs) if (s.to - s.from > seg.to - seg.from) seg = s;
    t = freeSlotNear(day, (seg.from + seg.to) / 2);
  }
  if (t === null) { hap.bump(); return null; }
  const temp = c.tempAt(c.active, t) ?? 19;
  const sp: SP = { uid: newUid(), key: null, time: t, temp };
  c.commit((w) => { w[c.active].push({ ...sp }); }, `Added ${formatTime(t)}, ${fmtTd(temp)}`);
  hap.thunk();
  c.selected = sp.uid;
  c.updateZoom();
  c.refresh();
  return sp.uid;
}

export function selectSibling(c: Ctl, dir: number) {
  const day = c.work[c.active];
  if (!day.length) return;
  const i = day.findIndex((s) => s.uid === c.selected);
  const j = i < 0 ? 0 : clamp(i + dir, 0, day.length - 1);
  c.select(day[j].uid);
  c.vis.get(day[j].uid)?.el?.focus({ preventScroll: true });
}

export function discardAll(c: Ctl) {
  if (!c.undoStack.length || !c.base) return;
  c.undoStack.push(cloneWeek(c.work));
  // Restore stored values onto the same uids so everything animates back in place.
  const fresh = weekFrom(c.base);
  const byKey = new Map<string, number>();
  c.work.forEach((d, i) => d.forEach((s) => s.key !== null && byKey.set(`${i}:${s.key}`, s.uid)));
  fresh.forEach((d, i) => d.forEach((s) => { const u = byKey.get(`${i}:${s.key}`); if (u) s.uid = u; }));
  c.work = fresh;
  c.selected = null;
  c.notice = null;
  c.syncVis(false);
  c.fitDomain(false);
  openSheet(c, false);
  c.refresh();
  c.announce("All changes discarded");
}

// ---------- preview ----------
/** Ask the integration's preview service what it would send. It validates and returns; it never writes. */
export async function requestPreview(c: Ctl) {
  if (!c.base) return;
  const p = preview(c.base, c.work);
  const sensor = c.watched[0];
  const sha = (c.base as unknown as { sha256?: string }).sha256;
  const me: NonNullable<Ctl["svc"]> = { state: "loading" };
  c.svc = c.hassObj && sensor && p.ops.length && !p.error ? me : undefined;
  c.main.bump();
  if (c.svc !== me) return;
  try {
    const resp = await c.hassObj!.callWS<{ response: Record<string, any> }>({
      type: "call_service",
      domain: "nle_schedule",
      service: "preview_set_schedule",
      service_data: { config_entry_id: sensor!.attributes.config_entry_id, changes: p.ops, ...(sha ? { base_sha256: sha } : {}) },
      return_response: true,
    });
    me.state = "done";
    me.res = resp?.response ?? {};
  } catch (e) {
    me.state = "error";
    me.msg = (e as Error)?.message ?? String(e);
  }
  if (c.svc === me) c.main.bump();
}

/** After a "stale" preview: drop the edits and load the device's current schedule. */
export function startOver(c: Ctl) {
  const s = c.latest ?? (c.watched[0]?.attributes as unknown as Schedule | undefined);
  openSheet(c, false);
  if (s?.days) c.setSchedule(s);
  c.refresh();
  c.announce("Reloaded the latest schedule; your edits were cleared");
}

export function openSheet(c: Ctl, open: boolean) {
  if (open === c.sheet) return;
  const back = !open && c.sr.activeElement && (c.el.sheet as HTMLElement | undefined)?.contains(c.sr.activeElement);
  c.sheet = open;
  if (open) void requestPreview(c);
  c.refresh();
  if (back) queueMicrotask(() => (c.el.prevw as HTMLElement | undefined)?.focus({ preventScroll: true }));
}

// ---------- keyboard ----------
export function onKey(c: Ctl, e: KeyboardEvent) {
  const target = e.composedPath()[0] as HTMLElement;
  if (e.key === "Escape") {
    if (c.sheet) openSheet(c, false);
    else if (c.selected !== null) c.select(null);
    else c.closeDay();
    e.preventDefault();
    return;
  }
  if (!target.classList?.contains("h")) return;
  const big = e.shiftKey;
  const map: Record<string, () => void> = {
    ArrowUp: () => nudge(c, "temp", 1),
    ArrowDown: () => nudge(c, "temp", -1),
    ArrowRight: () => { for (let i = 0; i < (big ? 4 : 1); i++) nudge(c, "time", 1); },
    ArrowLeft: () => { for (let i = 0; i < (big ? 4 : 1); i++) nudge(c, "time", -1); },
    Delete: () => deleteSelected(c),
    Backspace: () => deleteSelected(c),
    Insert: () => addPoint(c),
    PageUp: () => selectSibling(c, -1),
    PageDown: () => selectSibling(c, 1),
  };
  const fn = map[e.key];
  if (fn) { e.preventDefault(); fn(); }
}
