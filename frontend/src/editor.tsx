// <nle-schedule-editor>: lazily loaded. A native <dialog> with a list editor (default) and a
// vertical timeline (touch drag as an extra). "Review changes" only previews: the integration
// applies the ops to a fresh raw GET and returns the PUT it *would* send. Nothing is sent.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AnimatePresence, MotionConfig, motion, preloadFeatures, useReducedMotion } from "motion/react";
import {
  DAY_SECONDS, DAY_SHORT, DAY_NAMES, EditError, TIME_STEP, TEMP_STEP, applyOps, copyDayOps, diff, displayTemp,
  entryTemp, formatTemp, formatTime, isSetpoint, label, moveBounds, periods, setpoints, snapTemp, zonedNow,
  type EditOp, type Entry, type Schedule, type Touch,
} from "./model.ts";
import { announce, baseStyles, tempColor, type Hass } from "./shared.ts";

const PX_PER_HOUR = 64;
const DRAG_MIN_GAP = 2700; // neighbours closer than 45 min: no drag handle, edit via the sheet
const EASE = [0.2, 0.8, 0.2, 1] as const;

interface OpenOpts {
  hass: Hass;
  sensorEntity: string;
  climateEntity?: string;
  day: number | null;
  opener?: HTMLElement | null;
  tz?: string;
}

type Review =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "done"; result: any; localKeys: string[]; changes: ReturnType<typeof diff> };

/** The schedule as loaded from the sensor plus the edit history on top of it. */
interface Edits {
  original: Schedule;
  baseSha?: string;
  entryId?: string;
  groups: EditOp[][];
  redo: EditOp[][];
  deviceChanged: boolean;
}

function load(hass: Hass, sensor: string): Edits {
  const a = hass.states[sensor]?.attributes ?? {};
  return {
    original: { ver: a.ver, name: a.name, schedule_mode: a.schedule_mode, days: a.days ?? {} },
    baseSha: a.sha256, entryId: a.config_entry_id, groups: [], redo: [], deviceChanged: false,
  };
}

const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** A fresh object per open() call, so the editor knows to (re)open. */
interface Session { opts: OpenOpts }

interface Drag { key: string; el: HTMLElement; bubble: HTMLElement; y0: number; t0: number; lo: number; hi: number; t: number; id: number }

function Editor({ session, hass, root }: { session: Session | null; hass: Hass | undefined; root: ShadowRoot }) {
  const [ed, setEd] = useState<Edits | null>(null);
  const [day, setDay] = useState("0");
  const [view, setView] = useState<"list" | "timeline">("list");
  const [sheetKey, setSheetKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyTargets, setCopyTargets] = useState<string[]>([]);
  const reduced = useReducedMotion();

  const opts = session?.opts;
  const tz = opts?.tz ?? "UTC";
  const hassRef = useRef(hass);
  hassRef.current = hass;

  // Work to do once React has committed the next render (focus, showModal).
  const after = useRef<(() => void)[]>([]);
  const later = (fn: () => void) => after.current.push(fn);
  // Rows that mount after the editor's first full render are new and fade in.
  const mounted = useRef(false);
  const drag = useRef<Drag>(undefined);
  useEffect(() => {
    if (!ed) return;
    mounted.current = true;
    after.current.splice(0).forEach((fn) => fn());
  });

  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel);
  const dlg = (name: string) => q<HTMLDialogElement>(`dialog[data-name=${name}]`)!;
  const say = (text: string) => announce(root, text);

  const scrollTimeline = () => {
    const sc = q<HTMLElement>(".tl-scroll");
    if (!sc) return;
    const today = zonedNow(new Date(), tz);
    const focusS = String(today.weekday) === day ? Math.max(0, today.seconds - 3600) : 6 * 3600;
    sc.scrollTop = (focusS / 3600) * PX_PER_HOUR;
  };

  // open(): reload from the sensor, pick the day, then show the dialog once it has rendered.
  useLayoutEffect(() => {
    if (!session || !hassRef.current) return;
    const { opts } = session;
    setEd(load(hassRef.current, opts.sensorEntity));
    setDay(String(opts.day ?? zonedNow(new Date(), opts.tz ?? "UTC").weekday));
    setError("");
    setReview(null);
    // Fetch the layout animation code now so the first reorder animates.
    preloadFeatures();
    later(() => {
      const d = dlg("main");
      if (!d.open) d.showModal();
      q<HTMLElement>("#ttl")?.focus();
      scrollTimeline();
    });
  }, [session]);

  // updateHass(): follow the device when nothing would be lost, otherwise warn.
  useEffect(() => {
    if (!hass || !ed || !opts) return;
    const sha = hass.states[opts.sensorEntity]?.attributes?.sha256;
    if (ed.baseSha && sha && sha !== ed.baseSha) {
      if (!ed.groups.length) setEd(load(hass, opts.sensorEntity));
      else if (!ed.deviceChanged) setEd({ ...ed, deviceChanged: true });
    }
  }, [hass]);

  useEffect(scrollTimeline, [day, view]);

  const touch = (): Touch => ({ touched_at: Math.floor(Date.now() / 1000), touched_by: 1, touched_tzo: zonedNow(new Date(), tz).offset });
  const ops = useMemo(() => ed?.groups.flat() ?? [], [ed]);
  // Ops were validated when added, so re-applying cannot fail.
  const cur = useMemo(() => ed && applyOps(ed.original, ops, touch()), [ed, ops]);

  if (!ed || !cur) return <dialog data-name="main"></dialog>;
  const original = ed.original;

  // ---------- edits ----------

  /** Validate and push edit groups (each one undo step) against the schedule as rendered. */
  function apply(groups: EditOp[][], text: string): boolean {
    try {
      groups.reduce((s, g) => applyOps(s, g, touch()), cur!);
    } catch (e) {
      setError(e instanceof EditError ? e.message : String(e));
      return false;
    }
    setError("");
    setEd({ ...ed!, groups: [...ed!.groups, ...groups], redo: [] });
    say(text);
    return true;
  }

  const undo = () => {
    if (!ed.groups.length) return;
    setEd({ ...ed, redo: [...ed.redo, ed.groups.at(-1)!], groups: ed.groups.slice(0, -1) });
    setError("");
    say("Undone");
  };

  const redo = () => {
    if (!ed.redo.length) return;
    setEd({ ...ed, groups: [...ed.groups, ed.redo.at(-1)!], redo: ed.redo.slice(0, -1) });
    say("Redone");
  };

  const discard = () => {
    if (ed.groups.length && !confirm("Discard all changes?")) return;
    setEd({ ...ed, groups: [], redo: [] });
    setError("");
    say("All changes discarded");
  };

  /** `steps` half-degree steps, each its own undo step (PageUp/PageDown take two). */
  const stepTemp = (key: string, dir: 1 | -1, steps = 1) => {
    const groups: EditOp[][] = [];
    let s = cur, text = "";
    for (let i = 0; i < steps; i++) {
      const e = s.days[day][key];
      const t = entryTemp(e);
      if (t === undefined) break;
      const next = snapTemp(displayTemp(t) + dir * TEMP_STEP);
      if (next === t) break;
      const g: EditOp[] = [{ op: "set_temp", day, key, temp: next }];
      s = applyOps(s, g, touch());
      groups.push(g);
      text = `${formatTime(e.time)} set to ${formatTemp(next).replace("°", " degrees")}`;
    }
    if (groups.length) apply(groups, text);
  };

  const moveTo = (key: string, t: number) => {
    const from = cur.days[day][key].time;
    apply([[{ op: "move", day, key, time: t }]], `${formatTime(from)} moved to ${formatTime(t)}`);
  };

  const stepTime = (key: string, delta: number) => {
    const e = cur.days[day][key];
    const [lo, hi] = moveBounds(cur, day, key);
    const t = Math.min(hi, Math.max(lo, e.time + delta));
    if (t === e.time) {
      setError(`Can't move past ${delta < 0 ? formatTime(lo - TIME_STEP) : formatTime(hi + TIME_STEP)}: another setpoint is there.`);
      return;
    }
    moveTo(key, t);
  };

  const remove = (key: string) => {
    const e = cur.days[day][key];
    const rows = setpoints(cur, day);
    const idx = rows.findIndex((r) => r.key === key);
    if (apply([[{ op: "delete", day, key }]], `${formatTime(e.time)} setpoint deleted`)) {
      setSheetKey(null);
      later(() => {
        const nextKey = rows[idx + 1]?.key ?? rows[idx - 1]?.key;
        (nextKey ? q<HTMLElement>(`[data-row="${nextKey}"] [role=spinbutton]`) : q<HTMLElement>("#add"))?.focus();
      });
    }
  };

  const add = () => {
    const sps = setpoints(cur, day);
    const times = [0, ...sps.map((s) => s.entry.time), DAY_SECONDS];
    let best = 0, at = 6 * 3600;
    for (let i = 0; i < times.length - 1; i++) {
      const gap = times[i + 1] - times[i];
      if (gap > best) { best = gap; at = times[i] + Math.floor(gap / 2 / TIME_STEP) * TIME_STEP; }
    }
    if (sps.some((s) => s.entry.time === at)) at += TIME_STEP;
    const before = [...sps].reverse().find((s) => s.entry.time < at);
    const temp = before ? displayTemp(entryTemp(before.entry) ?? 20) : 20;
    const g: EditOp[] = [{ op: "add", day, time: at, temp }];
    if (apply([g], `Setpoint added at ${formatTime(at)}`)) {
      const key = setpoints(applyOps(cur, g, touch()), day).find((s) => s.entry.time === at)?.key;
      later(() => q<HTMLElement>(`[data-row="${key}"] [role=spinbutton]`)?.focus());
    }
  };

  const applyCopy = () => {
    const targets = copyTargets.filter((d) => d !== day);
    if (!targets.length) return;
    if (apply([copyDayOps(cur, day, targets)], `${DAY_NAMES[+day]} copied to ${targets.map((d) => DAY_NAMES[+d]).join(", ")}`)) {
      setCopyOpen(false);
      setCopyTargets([]);
    }
  };

  const close = () => {
    if (ed.groups.length && !confirm("Close and discard your unsaved changes?")) return;
    setEd({ ...ed, groups: [], redo: [] });
    dlg("main").close();
    opts?.opener?.focus();
  };

  // ---------- review (preview only) ----------

  const reviewChanges = async () => {
    const changes = diff(original, cur);
    const localKeys = changes.map((c) => `${c.day}/${c.key}`).sort();
    setReview({ state: "loading" });
    later(() => {
      dlg("review").showModal();
      q<HTMLElement>("#review-ttl")?.focus();
    });
    try {
      const resp = await hassRef.current!.callWS<{ response: any }>({
        type: "call_service",
        domain: "nle_schedule",
        service: "preview_set_schedule",
        service_data: { config_entry_id: ed.entryId, changes: ops, ...(ed.baseSha ? { base_sha256: ed.baseSha } : {}) },
        return_response: true,
      });
      setReview({ state: "done", result: resp.response, localKeys, changes });
    } catch (e: any) {
      setReview({ state: "error", message: e?.message ?? String(e) });
    }
  };

  const startOver = () => {
    setEd(load(hassRef.current!, opts!.sensorEntity));
    dlg("review").close();
    say("Reloaded the latest schedule; your edits were cleared");
  };

  // ---------- keyboard on spinbuttons ----------

  const spinKeys = (e: KeyboardEvent, kind: "time" | "temp", key: string) => {
    if (kind === "time" && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      const [lo, hi] = moveBounds(cur, day, key);
      const t = e.key === "Home" ? lo : hi;
      if (t !== cur.days[day][key].time) moveTo(key, t);
      return;
    }
    const map: Record<string, number> = kind === "time"
      ? { ArrowUp: TIME_STEP, ArrowDown: -TIME_STEP, PageUp: 3600, PageDown: -3600 }
      : { ArrowUp: 1, ArrowDown: -1, PageUp: 2, PageDown: -2 };
    const v = map[e.key];
    if (v === undefined) return;
    e.preventDefault();
    if (kind === "time") stepTime(key, v);
    else stepTemp(key, v > 0 ? 1 : -1, Math.abs(v));
  };

  // ---------- render ----------

  const today = zonedNow(new Date(), tz).weekday;
  const order = Array.from({ length: 7 }, (_, i) => String((today + i) % 7));
  const dayIdx = +day;
  const n = ed.groups.length;
  const changedCount = diff(original, cur).length;

  const row = (key: string, e: Entry, dayEntries: Record<string, Entry>, animate: boolean) => {
    const [lo, hi] = moveBounds(cur, day, key);
    const t = entryTemp(e);
    const edited = original.days[day]?.[key] !== dayEntries[key];
    const timeText = formatTime(e.time);
    const tempText = t === undefined ? "" : `${formatTemp(t).replace("°", "")} degrees`;
    // Reordered rows glide to their new place; rows added after the first render fade in.
    const enter = animate && !reduced && mounted.current;
    return (
      <motion.li key={key} className={`row${edited ? " edited" : ""}`} data-row={key}
        layout={animate ? "position" : undefined}
        initial={enter ? { opacity: 0, scale: 0.96 } : false} animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: "easeOut", layout: { duration: 0.22, ease: EASE } }}>
        <div className="ctl time" role="group" aria-label={`Time of ${timeText} setpoint`}>
          <button className="btn icon" aria-label="15 minutes earlier" disabled={e.time <= lo} onClick={() => stepTime(key, -TIME_STEP)}>−</button>
          <span className="val num" role="spinbutton" tabIndex={0} aria-label="Time" aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={e.time}
            aria-valuetext={timeText} onKeyDown={(ev) => spinKeys(ev, "time", key)}>{timeText}</span>
          <button className="btn icon" aria-label="15 minutes later" disabled={e.time >= hi} onClick={() => stepTime(key, TIME_STEP)}>+</button>
        </div>
        <div className="ctl temp" role="group" aria-label={`Temperature at ${timeText}`}>
          <button className="btn icon" aria-label="Half a degree cooler" disabled={e.type === "RANGE"} onClick={() => stepTemp(key, -1)}>−</button>
          <span className="val num tempval" role="spinbutton" tabIndex={0} aria-label="Temperature" aria-valuemin={9} aria-valuemax={32}
            aria-valuenow={t ?? 0} aria-valuetext={tempText} title={t !== undefined ? `Stored: ${t}` : ""}
            style={css({ "--sw": tempColor(t) })} onKeyDown={(ev) => spinKeys(ev, "temp", key)}>{label(e)}</span>
          <button className="btn icon" aria-label="Half a degree warmer" disabled={e.type === "RANGE"} onClick={() => stepTemp(key, 1)}>+</button>
        </div>
        <button className="btn icon del" aria-label={`Delete ${timeText} setpoint`} onClick={() => remove(key)}>🗑</button>
      </motion.li>
    );
  };

  const list = () => {
    const entries = cur.days[day] ?? {};
    const carry = periods(cur, dayIdx, 1)[0];
    const sps = setpoints(cur, day);
    return (
      <section className="list" aria-label={`Setpoints for ${DAY_NAMES[dayIdx]}`}>
        {carry && (!sps.length || sps[0].entry.time > 0) && <div className="carry num">00:00 · {label(carry.entry)} <span>carried over from the day before</span></div>}
        <ol>{sps.map((s) => row(s.key, s.entry, entries, true))}</ol>
        {!sps.length && <p className="empty">No setpoints on this day.</p>}
      </section>
    );
  };

  const timeline = () => {
    const ps = periods(cur, dayIdx, 1);
    const sps = setpoints(cur, day);
    const gaps = new Map<string, boolean>();
    sps.forEach((s, i) => {
      const prev = i > 0 ? sps[i - 1].entry.time : -Infinity;
      const next = i < sps.length - 1 ? sps[i + 1].entry.time : Infinity;
      gaps.set(s.key, s.entry.time - prev >= DRAG_MIN_GAP && next - s.entry.time >= DRAG_MIN_GAP);
    });
    return (
      <section className="timeline" aria-label={`Timeline for ${DAY_NAMES[dayIdx]}`}>
        <div className="tl-scroll">
          <div className="track" style={{ height: `${24 * PX_PER_HOUR}px` }}>
            {Array.from({ length: 24 }, (_, h) => <div key={`h${h}`} className="hour num" style={{ top: `${h * PX_PER_HOUR}px` }} aria-hidden="true">{String(h).padStart(2, "0")}</div>)}
            {ps.map((p) => {
              const own = p.day === day && isSetpoint(cur.days[day]?.[p.key]) && p.start === p.entry.time;
              const top = (p.start / 3600) * PX_PER_HOUR;
              const h = Math.max(((p.end - p.start) / 3600) * PX_PER_HOUR, 4);
              const edited = own && original.days[day]?.[p.key] !== cur.days[day][p.key];
              return (
                <div key={`${p.day}/${p.key}/${p.start}`} className={`block${edited ? " edited" : ""}`}
                  style={css({ top: `${top}px`, height: `${h}px`, "--c": tempColor(entryTemp(p.entry)) })}>
                  <button className="block-btn num" disabled={!own}
                    aria-label={own ? `${formatTime(p.start)}, ${label(p.entry)}. Edit` : `Carried over: ${label(p.entry)}`}
                    onClick={() => { if (own) { setSheetKey(p.key); later(() => dlg("entry").showModal()); } }}>
                    <span className="b-time">{formatTime(p.start)}</span><span className="b-temp">{label(p.entry)}</span>
                  </button>
                  {own && gaps.get(p.key) && (
                    <div className="handle" aria-hidden="true"
                      onPointerDown={(e) => onHandleDown(e, p.key)}
                      onPointerMove={onHandleMove}
                      onPointerUp={(e) => onHandleUp(e)}
                      onPointerCancel={(e) => onHandleUp(e, true)}
                      onLostPointerCapture={(e) => onHandleUp(e, true)}><span className="grip"></span><span className="bubble num"></span></div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  // ---------- timeline drag (transform-only while moving; commit on release) ----------

  function onHandleDown(e: PointerEvent<HTMLElement>, key: string) {
    const el = e.currentTarget.closest<HTMLElement>(".block")!;
    const [lo, hi] = moveBounds(cur!, day, key);
    const t0 = cur!.days[day][key].time;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    const bubble = el.querySelector<HTMLElement>(".bubble")!;
    drag.current = { key, el, bubble, y0: e.clientY, t0, lo, hi, t: t0, id: e.pointerId };
    el.classList.add("dragging");
  }

  function onHandleMove(e: PointerEvent) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const raw = d.t0 + ((e.clientY - d.y0) / PX_PER_HOUR) * 3600;
    const t = Math.min(d.hi, Math.max(d.lo, Math.round(raw / TIME_STEP) * TIME_STEP));
    if (t === d.t) return;
    d.t = t;
    d.el.style.transform = `translateY(${((t - d.t0) / 3600) * PX_PER_HOUR}px)`;
    d.bubble.textContent = formatTime(t);
  }

  function onHandleUp(e: PointerEvent, cancel = false) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = undefined;
    d.el.classList.remove("dragging");
    d.el.style.transform = "";
    if (!cancel && d.t !== d.t0) apply([[{ op: "move", day, key: d.key, time: d.t }]], `${formatTime(d.t0)} moved to ${formatTime(d.t)}`);
  }

  const entrySheet = () => {
    const e = sheetKey ? cur.days[day]?.[sheetKey] : undefined;
    return (
      <dialog data-name="entry" className="entry" aria-labelledby="entry-ttl"
        onClose={(ev) => {
          if (ev.target !== ev.currentTarget) return;
          const k = sheetKey;
          setSheetKey(null);
          if (k) q<HTMLElement>(`.block-btn[aria-label^="${e ? formatTime(e.time) : ""}"]`)?.focus();
        }}>
        {e && sheetKey && <>
          <h3 id="entry-ttl">{DAY_NAMES[dayIdx]} · {formatTime(e.time)}</h3>
          <ol className="list single">{row(sheetKey, e, cur.days[day], false)}</ol>
          <p className="err" role="alert">{error}</p>
          <div className="entry-actions"><button className="btn primary" onClick={() => dlg("entry").close()}>Done</button></div>
        </>}
      </dialog>
    );
  };

  const reviewSheet = () => {
    const r = review;
    let body = null;
    if (r?.state === "loading") body = <p role="status">Asking Home Assistant to prepare the request…</p>;
    else if (r?.state === "error") body = <p className="err" role="alert">Preview failed: {r.message}</p>;
    else if (r?.state === "done") {
      const res = r.result ?? {};
      if (res.stale) {
        body = <>
          <p className="warn" role="status">The schedule on the thermostat changed since you started editing. Nothing was applied or sent.</p>
          <div className="entry-actions"><button className="btn primary" onClick={startOver}>Start over from the latest schedule</button></div>
        </>;
      } else {
        const server: string[] = [...(res.changed_entries ?? [])].sort();
        const match = JSON.stringify(server) === JSON.stringify(r.localKeys);
        let pretty = res.would_send?.body ?? "";
        try { pretty = JSON.stringify(JSON.parse(pretty), null, 1); } catch { /* keep raw */ }
        body = <>
          <p className="ok" role="status"><strong>Preview only: nothing was sent to the thermostat.</strong> Writing is not enabled in this version.</p>
          <h4>{r.changes.length} change{r.changes.length === 1 ? "" : "s"}</h4>
          <ol className="diff num">{r.changes.map((c) => <li key={`${c.day}/${c.key}`} className={c.kind}>{c.text}</li>)}</ol>
          <p className={match ? "ok small" : "warn small"}>{match
            ? `Every other entry is byte-identical to the current schedule (${server.length} entr${server.length === 1 ? "y" : "ies"} changed).`
            : `Check failed: the integration reports changes to ${server.join(", ") || "nothing"}, but you edited ${r.localKeys.join(", ")}.`}</p>
          <details>
            <summary>Request that would be sent</summary>
            <p className="small num">{`${res.would_send?.method} ${res.would_send?.path} · ${res.would_send_bytes} bytes · sha256 ${String(res.would_send_sha256).slice(0, 12)}…`}</p>
            <pre>{pretty}</pre>
          </details>
        </>;
      }
    }
    return (
      <dialog data-name="review" className="review" aria-labelledby="review-ttl">
        <h3 id="review-ttl" tabIndex={-1}>Review changes</h3>
        {body}
        <div className="entry-actions"><button className="btn" onClick={() => dlg("review").close()}>Back to editing</button></div>
      </dialog>
    );
  };

  const fade = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.15 } };

  return (
    <dialog data-name="main" aria-labelledby="ttl" onCancel={(e) => {
      // React re-dispatches a nested sheet's cancel here; those close themselves.
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      close();
    }}>
      <div className="sheet">
        <header className="top">
          <h2 id="ttl" tabIndex={-1}>Edit {DAY_NAMES[dayIdx]}</h2>
          <button className="btn icon" aria-label="Close editor" onClick={close}>✕</button>
        </header>
        <AnimatePresence initial={false}>
          {ed.deviceChanged && <motion.p key="changed" className="warn" role="status" {...fade}>The schedule changed on the thermostat while you were editing. Your review will be checked against the latest version.</motion.p>}
        </AnimatePresence>
        <nav className="days" aria-label="Day">
          <button className="btn icon" aria-label="Previous day" onClick={() => setDay(String((dayIdx + 6) % 7))}>‹</button>
          <div className="chips">
            {order.map((d) => (
              <button key={d} className={`chip${d === day ? " on" : ""}`} aria-pressed={d === day} aria-label={DAY_NAMES[+d]} onClick={() => setDay(d)}>
                {DAY_SHORT[+d]}{cur.days[d] !== original.days[d] && <span className="edited-dot" aria-hidden="true"></span>}
              </button>
            ))}
          </div>
          <button className="btn icon" aria-label="Next day" onClick={() => setDay(String((dayIdx + 1) % 7))}>›</button>
        </nav>
        <div className="toolbar">
          <button className="btn icon" aria-label="Undo" disabled={!n} onClick={undo}>↶</button>
          <button className="btn icon" aria-label="Redo" disabled={!ed.redo.length} onClick={redo}>↷</button>
          <div className="seg" role="group" aria-label="View">
            <button className={`segbtn${view === "list" ? " on" : ""}`} aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
            <button className={`segbtn${view === "timeline" ? " on" : ""}`} aria-pressed={view === "timeline"} onClick={() => setView("timeline")}>Timeline</button>
          </div>
          <button className="btn" onClick={() => { setCopyTargets([]); setCopyOpen(!copyOpen); }} aria-expanded={copyOpen}>Copy…</button>
        </div>
        <AnimatePresence initial={false}>
          {copyOpen && (
            <motion.fieldset key="copy" className="copy" {...fade}>
              <legend>Copy {DAY_NAMES[dayIdx]}'s setpoints to</legend>
              <div className="copy-days">
                {DAY_NAMES.map((name, i) => String(i) === day ? null : (
                  <label key={name} className="check">
                    <input type="checkbox" checked={copyTargets.includes(String(i))}
                      onChange={(e) => setCopyTargets(e.target.checked ? [...copyTargets, String(i)] : copyTargets.filter((d) => d !== String(i)))} />{name}
                  </label>
                ))}
              </div>
              <div className="copy-actions">
                <button className="btn" onClick={() => setCopyOpen(false)}>Cancel</button>
                <button className="btn primary" disabled={!copyTargets.length} onClick={applyCopy}>Copy</button>
              </div>
            </motion.fieldset>
          )}
        </AnimatePresence>
        <div className="panes" data-view={view}>
          {list()}
          {timeline()}
        </div>
        <p className="err" role="alert">{error}</p>
        <footer>
          <button className="btn" id="add" onClick={add}>＋ Add setpoint</button>
          <span className="spacer"></span>
          <button className="btn" disabled={!n} onClick={discard}>Discard</button>
          <button className="btn primary" disabled={!changedCount} onClick={reviewChanges}>Review changes{changedCount ? ` (${changedCount})` : ""}</button>
        </footer>
        <div className="sr-only" aria-live="polite" data-live></div>
      </div>
      {entrySheet()}
      {reviewSheet()}
    </dialog>
  );
}

const STYLES = `${baseStyles}
  dialog {
    box-sizing: border-box; border: 0; padding: 0; color: inherit;
    background: var(--card-background-color, var(--ha-card-background, #fff));
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3);
  }
  dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
  dialog[data-name="main"] {
    width: min(720px, 100vw - 32px); max-width: none; max-height: min(92dvh, 960px); border-radius: 20px;
    animation: pop 220ms var(--nle-ease);
  }
  dialog[data-name="main"][open] { display: flex; }
  @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(0.98); } }
  @keyframes rise { from { transform: translateY(100%); } }
  .sheet { display: flex; flex-direction: column; min-height: 0; width: 100%; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); gap: 10px; box-sizing: border-box; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  h2 { margin: 0; font-size: 1.25rem; }
  h2:focus { outline: none; }
  .days { display: flex; align-items: center; gap: 4px; }
  .chips { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; flex: 1; justify-content: space-between; }
  .chip {
    position: relative; min-width: 44px; min-height: 44px; padding: 0 6px; border-radius: 22px; border: 1px solid transparent; background: none;
    transition: background-color 150ms, color 150ms;
  }
  .chip.on { background: var(--nle-accent); color: var(--text-primary-color, #fff); }
  .edited-dot { position: absolute; top: 6px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: var(--warning-color, #ffa600); }
  .toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .seg { display: inline-flex; border: 1px solid var(--nle-line); border-radius: 22px; overflow: hidden; }
  .segbtn { min-height: 42px; padding: 0 14px; border: 0; background: none; }
  .segbtn.on { background: color-mix(in srgb, var(--nle-accent) 18%, transparent); font-weight: 600; }
  .copy { border: 1px solid var(--nle-line); border-radius: 12px; margin: 0; padding: 8px 12px; }
  .copy-days { display: flex; flex-wrap: wrap; gap: 0 12px; }
  .check { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
  .check input { width: 20px; height: 20px; }
  .copy-actions, .entry-actions { display: flex; justify-content: flex-end; gap: 8px; }
  .panes { flex: 1; min-height: 0; display: grid; gap: 12px; overflow: hidden; }
  .panes[data-view="list"] .timeline, .panes[data-view="timeline"] .list { display: none; }
  .list { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
  .list ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .carry, .empty { color: var(--nle-muted); padding: 6px 4px; font-size: 0.9rem; }
  .carry span { font-size: 0.8rem; }
  .row {
    display: grid; grid-template-columns: auto auto 1fr; grid-template-areas: "time temp del"; align-items: center; gap: 6px 10px;
    padding: 6px 8px; border-radius: 14px; background: color-mix(in srgb, var(--primary-text-color, #000) 4%, transparent);
    transition: box-shadow 200ms;
  }
  .row.edited { box-shadow: inset 3px 0 0 var(--warning-color, #ffa600); }
  .ctl { display: inline-flex; align-items: center; }
  .ctl.time { grid-area: time; }
  .ctl.temp { grid-area: temp; }
  .del { grid-area: del; justify-self: end; border-color: transparent; }
  .val { min-width: 58px; text-align: center; font-weight: 600; font-size: 1.05rem; padding: 10px 2px; border-radius: 8px; }
  .tempval { background: var(--sw); color: #1d1d1f; margin: 0 2px; }
  .ctl .btn.icon { border-color: transparent; font-size: 1.2rem; }
  .timeline { min-height: 0; display: flex; }
  .tl-scroll { flex: 1; overflow-y: auto; overscroll-behavior: contain; max-height: 60dvh; border-radius: 12px; touch-action: pan-y; }
  .track { position: relative; margin-left: 40px; }
  .hour { position: absolute; left: -40px; width: 34px; text-align: right; font-size: 0.75rem; color: var(--nle-muted); transform: translateY(-50%); }
  .hour::after { content: ""; position: absolute; left: 40px; width: 2000px; top: 50%; border-top: 1px solid var(--nle-line); }
  .block { position: absolute; left: 0; right: 0; background: var(--c); border-radius: 8px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.6); color: #1d1d1f; will-change: auto; }
  .block.edited { outline: 2px solid var(--warning-color, #ffa600); outline-offset: -2px; }
  .block.dragging { z-index: 2; box-shadow: 0 8px 24px rgba(0,0,0,0.25); will-change: transform; }
  .block-btn { position: absolute; inset: 0; width: 100%; border: 0; background: none; display: flex; align-items: flex-start; gap: 10px; padding: 6px 10px; color: inherit; text-align: left; overflow: hidden; }
  .block-btn:disabled { cursor: default; opacity: 0.85; }
  .b-time { font-size: 0.8rem; }
  .b-temp { font-weight: 700; }
  .handle { position: absolute; top: -22px; right: 8px; width: 88px; height: 44px; touch-action: none; cursor: ns-resize; display: flex; align-items: center; justify-content: center; }
  .grip { width: 36px; height: 6px; border-radius: 3px; background: rgba(0,0,0,0.55); box-shadow: 0 0 0 2px rgba(255,255,255,0.8); }
  .bubble { position: absolute; right: 96px; padding: 2px 8px; border-radius: 10px; background: var(--primary-text-color, #000); color: var(--card-background-color, #fff); font-size: 0.8rem; opacity: 0; transition: opacity 120ms; pointer-events: none; }
  .dragging .bubble { opacity: 1; }
  .err { margin: 0; min-height: 1.2em; color: var(--error-color, #db4437); font-size: 0.9rem; }
  .err:empty { min-height: 0; }
  .warn { margin: 0; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent); }
  .ok { margin: 0; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--success-color, #43a047) 15%, transparent); }
  .small { font-size: 0.85rem; }
  footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .spacer { flex: 1; }
  dialog.entry, dialog.review {
    width: min(520px, 100vw - 24px); max-width: none; border-radius: 20px; padding: 16px; animation: pop 200ms var(--nle-ease);
  }
  dialog.review { max-height: 85dvh; overflow: auto; }
  .single { margin: 0 0 8px; }
  .diff { padding-left: 1.2em; }
  .review p.small { overflow-wrap: anywhere; }
  pre { max-height: 40dvh; overflow: auto; font-size: 0.75rem; background: color-mix(in srgb, var(--primary-text-color, #000) 6%, transparent); padding: 8px; border-radius: 8px; white-space: pre-wrap; word-break: break-all; }
  h3, h4 { margin: 0 0 8px; }
  h3:focus { outline: none; }
  /* Phone: full-screen editor, bottom sheets. */
  @media (max-width: 599px) {
    .days > .btn.icon { display: none; }
    .chips { gap: 2px; }
    .chips .chip { flex: 1; }
    .segbtn { padding: 0 10px; }
    .ctl .btn.icon { width: 36px; min-width: 36px; }
    .val { min-width: 52px; }
    .row { gap: 6px; padding: 6px 4px; }
    #add { order: -1; flex-basis: 100%; border-style: dashed; }
    footer .spacer { display: none; }
    footer .btn.primary { flex: 1; }
    dialog[data-name="main"] { width: 100vw; height: 100dvh; max-height: none; border-radius: 0; margin: 0; animation-name: rise; }
    dialog.entry, dialog.review { margin: auto 0 0; width: 100vw; border-radius: 20px 20px 0 0; animation-name: rise; padding-bottom: calc(16px + env(safe-area-inset-bottom)); }
    .tl-scroll { max-height: none; }
    .chips .chip { min-width: 0; padding: 0 2px; font-size: 0.85rem; }
  }
  @media (max-width: 359px) {
    .row { grid-template-columns: auto 1fr; grid-template-areas: "time del" "temp temp"; }
    .sheet { padding-left: 10px; padding-right: 10px; }
  }
  /* Wide: list and timeline side by side, no toggle. */
  @media (min-width: 768px) {
    dialog[data-name="main"] { width: min(980px, 100vw - 48px); }
    .panes { grid-template-columns: 1.1fr 1fr; }
    .panes[data-view] .timeline, .panes[data-view] .list { display: flex; flex-direction: column; }
    .seg { display: none; }
    .tl-scroll { max-height: 62dvh; }
  }
`;

/**
 * The element is a thin shell: its own shadow root, the CSS, and one React root on a div inside
 * (a ShadowRoot can't be a React container). The card calls open() and updateHass().
 */
class NleScheduleEditor extends HTMLElement {
  #shadow: ShadowRoot;
  #root: Root;
  #session: Session | null = null;
  #hass?: Hass;

  constructor() {
    super();
    this.#shadow = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLES;
    const host = document.createElement("div");
    this.#shadow.append(style, host);
    // Kept for the element's lifetime: the card keeps the editor attached between uses, and HA
    // re-attaching the card must not lose an open edit session.
    this.#root = createRoot(host);
  }

  open(opts: OpenOpts) {
    this.#hass = opts.hass;
    this.#session = { opts };
    this.#render();
  }

  updateHass(hass: Hass) {
    this.#hass = hass;
    if (this.#session) this.#render();
  }

  #render() {
    this.#root.render(
      <MotionConfig reducedMotion="user">
        <Editor session={this.#session} hass={this.#hass} root={this.#shadow} />
      </MotionConfig>,
    );
  }
}

if (!customElements.get("nle-schedule-editor")) customElements.define("nle-schedule-editor", NleScheduleEditor);
