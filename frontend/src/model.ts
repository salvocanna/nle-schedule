// Pure schedule model: no DOM, no Lit. Shared by every view and unit-tested in Node.
//
// Invariant: edits never rewrite entries they do not target. Untouched days and entries
// are carried over by reference, so they serialize byte-identically. The card does not
// send a whole schedule anyway: it sends `EditOp`s, which the integration applies on
// top of the raw schedule it fetched itself (Python is the source of truth for previews).

export const DAY_SECONDS = 86400;
export const TIME_STEP = 900; // 15 min, as NLE's own editor enforces
export const TEMP_STEP = 0.5; // provisional (docs/OPEN_QUESTIONS.md Q1)
export const TEMP_MIN = 9;
export const TEMP_MAX = 32;
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export interface Entry {
  time: number;
  type: string;
  entry_type: string;
  temp?: number;
  "temp-min"?: number;
  "temp-max"?: number;
  touched_at?: number;
  touched_by?: number;
  touched_tzo?: number;
  [k: string]: unknown;
}
export type Day = Record<string, Entry>;
export interface Schedule {
  ver?: number;
  name?: string;
  schedule_mode?: string;
  days: Record<string, Day>;
  [k: string]: unknown;
}

export type EditOp =
  | { op: "set_temp"; day: string; key: string; temp: number }
  | { op: "move"; day: string; key: string; time: number }
  | { op: "add"; day: string; time: number; temp: number }
  | { op: "delete"; day: string; key: string };

export interface Setpoint {
  day: string;
  key: string;
  entry: Entry;
}

export class EditError extends Error {}

// ---------- reading ----------

export const isSetpoint = (e: Entry | undefined): e is Entry => !!e && e.entry_type !== "continuation";

export function setpoints(schedule: Schedule, day: string): Setpoint[] {
  const d = schedule.days?.[day] ?? {};
  return Object.entries(d)
    .filter(([, e]) => isSetpoint(e))
    .map(([key, entry]) => ({ day, key, entry }))
    .sort((a, b) => a.entry.time - b.entry.time);
}

/** Main temperature of an entry (heat setpoint; RANGE uses its lower bound). */
export function entryTemp(e: Entry): number | undefined {
  if (typeof e.temp === "number") return e.temp;
  if (typeof e["temp-min"] === "number") return e["temp-min"];
  return undefined;
}

/** Round to the 0.5 °C step the thermostat displays (round-half-to-even, as observed live). */
export function displayTemp(t: number): number {
  const x = t * 2;
  const f = Math.floor(x);
  const diff = x - f;
  let r: number;
  if (Math.abs(diff - 0.5) < 1e-9) r = f % 2 === 0 ? f : f + 1;
  else r = Math.round(x);
  return r / 2;
}

export function formatTemp(t: number | undefined): string {
  if (t === undefined) return "–";
  const d = displayTemp(t);
  return Number.isInteger(d) ? `${d}°` : `${d.toFixed(1)}°`;
}

export function label(e: Entry): string {
  if (e.type === "RANGE" && typeof e["temp-min"] === "number" && typeof e["temp-max"] === "number") {
    return `${formatTemp(e["temp-min"])}–${formatTemp(e["temp-max"])}`;
  }
  return formatTemp(entryTemp(e));
}

export function formatTime(seconds: number): string {
  const s = ((seconds % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Weekly offset (seconds from Monday 00:00) of a setpoint. */
const weekOffset = (day: string, time: number) => Number(day) * DAY_SECONDS + time;

export interface Period {
  /** Day key ("0" = Monday) the period starts in, and that day's index in the 7-day view. */
  day: string;
  /** Seconds since the start of the view (view starts at 00:00 of `startDay`). */
  start: number;
  end: number;
  key: string;
  entry: Entry;
}

/**
 * Periods covering `days` consecutive days starting at 00:00 of `startDay` (0 = Monday).
 * The period running at the view start is the last setpoint before it (wrapping the week),
 * which matches the device; continuation entries are ignored.
 */
export function periods(schedule: Schedule, startDay: number, days = 7): Period[] {
  const all: { off: number; sp: Setpoint }[] = [];
  for (let d = 0; d < 7; d++) for (const sp of setpoints(schedule, String(d))) all.push({ off: weekOffset(String(d), sp.entry.time), sp });
  if (!all.length) return [];
  all.sort((a, b) => a.off - b.off);
  const W = 7 * DAY_SECONDS;
  const viewStart = startDay * DAY_SECONDS;
  const viewEnd = viewStart + days * DAY_SECONDS;
  // Unroll the weekly list over enough weeks to cover [viewStart, viewEnd), plus one before.
  const points: { abs: number; sp: Setpoint }[] = [];
  for (let w = -1; w * W < viewEnd + W; w++) for (const p of all) points.push({ abs: p.off + w * W, sp: p.sp });
  const out: Period[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i].abs, b = points[i + 1].abs;
    if (b <= viewStart || a >= viewEnd) continue;
    const s = Math.max(a, viewStart), e = Math.min(b, viewEnd);
    out.push({ day: points[i].sp.day, start: s - viewStart, end: e - viewStart, key: points[i].sp.key, entry: points[i].sp.entry });
  }
  return out;
}

// ---------- time zone ----------

export interface ZonedNow {
  /** 0 = Monday. */
  weekday: number;
  /** Seconds since local midnight in the zone. */
  seconds: number;
  /** UTC offset of the zone right now, in seconds (east positive), as `touched_tzo` uses. */
  offset: number;
}

export function zonedNow(date: Date, timeZone: string): ZonedNow {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const weekday = DAY_SHORT.indexOf(parts.weekday);
  const seconds = Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  const offset = Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 1000);
  return { weekday, seconds, offset };
}

// ---------- editing ----------

export const snapTime = (t: number) => Math.min(DAY_SECONDS - TIME_STEP, Math.max(0, Math.round(t / TIME_STEP) * TIME_STEP));
export const snapTemp = (t: number) => Math.min(TEMP_MAX, Math.max(TEMP_MIN, Math.round(t / TEMP_STEP) * TEMP_STEP));

/** Allowed time range for moving `key` within its day: strictly between its neighbours. */
export function moveBounds(schedule: Schedule, day: string, key: string): [number, number] {
  const sps = setpoints(schedule, day);
  const i = sps.findIndex((s) => s.key === key);
  const lo = i > 0 ? sps[i - 1].entry.time + TIME_STEP : 0;
  const hi = i >= 0 && i < sps.length - 1 ? sps[i + 1].entry.time - TIME_STEP : DAY_SECONDS - TIME_STEP;
  return [lo, hi];
}

export function validateDay(day: Day): string[] {
  const errors: string[] = [];
  const times = new Set<number>();
  for (const [k, e] of Object.entries(day)) {
    if (!isSetpoint(e)) continue;
    if (e.time % TIME_STEP !== 0 || e.time < 0 || e.time >= DAY_SECONDS) errors.push(`entry ${k}: time ${e.time} not a 15-minute step in a day`);
    if (times.has(e.time)) errors.push(`entry ${k}: duplicate time ${formatTime(e.time)}`);
    times.add(e.time);
  }
  return errors;
}

export interface Touch {
  touched_at: number;
  touched_by: number;
  touched_tzo: number;
}

function nextKey(day: Day): string {
  const nums = Object.keys(day).map(Number).filter(Number.isFinite);
  return String(nums.length ? Math.max(...nums) + 1 : 0);
}

/** Apply one op immutably. Throws EditError on invalid ops. Untouched days/entries are kept by reference. */
export function applyOp(schedule: Schedule, op: EditOp, touch: Touch): Schedule {
  const day = schedule.days?.[op.day];
  if (!/^[0-6]$/.test(op.day) || !day) throw new EditError(`unknown day ${op.day}`);
  let newDay: Day;
  if (op.op === "add") {
    const time = op.time;
    if (time !== snapTime(time)) throw new EditError("time must be a 15-minute step");
    if (setpoints(schedule, op.day).some((s) => s.entry.time === time)) throw new EditError(`a setpoint already exists at ${formatTime(time)}`);
    const temp = snapTemp(op.temp);
    const type = schedule.schedule_mode === "COOL" ? "COOL" : "HEAT";
    newDay = { ...day, [nextKey(day)]: { entry_type: "setpoint", temp, time, type, ...touch } };
  } else {
    const e = day[op.key];
    if (!e) throw new EditError(`no entry ${op.key} on day ${op.day}`);
    if (!isSetpoint(e)) throw new EditError("continuation entries cannot be edited");
    if (op.op === "delete") {
      const { [op.key]: _gone, ...rest } = day;
      newDay = rest;
    } else if (op.op === "move") {
      const [lo, hi] = moveBounds(schedule, op.day, op.key);
      if (op.time !== snapTime(op.time) || op.time < lo || op.time > hi) throw new EditError(`time must stay between ${formatTime(lo)} and ${formatTime(hi)}`);
      newDay = { ...day, [op.key]: { ...e, time: op.time, ...touch } };
    } else {
      if (e.type === "RANGE") throw new EditError("editing RANGE setpoints is not supported yet");
      newDay = { ...day, [op.key]: { ...e, temp: snapTemp(op.temp), ...touch } };
    }
  }
  const errors = validateDay(newDay);
  if (errors.length) throw new EditError(errors.join("; "));
  return { ...schedule, days: { ...schedule.days, [op.day]: newDay } };
}

export function applyOps(schedule: Schedule, ops: EditOp[], touch: Touch): Schedule {
  return ops.reduce((s, op) => applyOp(s, op, touch), schedule);
}

/** Ops that make each target day's setpoints a copy of `from`'s (continuations untouched). */
export function copyDayOps(schedule: Schedule, from: string, to: string[]): EditOp[] {
  const src = setpoints(schedule, from);
  const ops: EditOp[] = [];
  for (const d of to) {
    if (d === from) continue;
    for (const sp of setpoints(schedule, d)) ops.push({ op: "delete", day: d, key: sp.key });
    for (const sp of src) {
      const t = entryTemp(sp.entry);
      if (t !== undefined) ops.push({ op: "add", day: d, time: sp.entry.time, temp: t });
    }
  }
  return ops;
}

// ---------- diff ----------

export interface Change {
  day: string;
  kind: "added" | "removed" | "changed";
  key: string;
  before?: Entry;
  after?: Entry;
  text: string;
}

export function diff(before: Schedule, after: Schedule): Change[] {
  const out: Change[] = [];
  for (let d = 0; d < 7; d++) {
    const day = String(d);
    const a = before.days?.[day] ?? {};
    const b = after.days?.[day] ?? {};
    if (a === b) continue;
    const name = DAY_SHORT[d];
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[key], y = b[key];
      if (x === y) continue;
      if (x && !y) out.push({ day, kind: "removed", key, before: x, text: `${name} − ${formatTime(x.time)} ${label(x)}` });
      else if (!x && y) out.push({ day, kind: "added", key, after: y, text: `${name} + ${formatTime(y.time)} ${label(y)}` });
      else if (x && y && JSON.stringify(x) !== JSON.stringify(y)) {
        const parts: string[] = [];
        if (x.time !== y.time) parts.push(`${formatTime(x.time)} → ${formatTime(y.time)}`);
        else parts.push(formatTime(x.time));
        if (label(x) !== label(y) || entryTemp(x) !== entryTemp(y)) parts.push(`${label(x)} → ${label(y)}`);
        out.push({ day, kind: "changed", key, before: x, after: y, text: `${name} ${parts.join(" ")}` });
      }
    }
  }
  return out;
}
