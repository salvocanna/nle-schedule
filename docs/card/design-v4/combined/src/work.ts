// The editable working copy of the week, and its translation back into the four EditOps.
import {
  type EditOp,
  type Schedule,
  type Change,
  setpoints,
  entryTemp,
  displayTemp,
  applyOps,
  diff,
  DAY_SECONDS,
  TIME_STEP,
} from "../../../../../frontend/src/model";

export interface SP {
  /** UI identity, stable across edits (drives animation). */
  uid: number;
  /** Entry key in the stored schedule; null for a setpoint added here. */
  key: string | null;
  time: number;
  temp: number;
}
export type Week = SP[][];

let nextUid = 1;
export const newUid = () => nextUid++;

export function weekFrom(s: Schedule): Week {
  const w: Week = [];
  for (let d = 0; d < 7; d++) {
    w.push(
      setpoints(s, String(d))
        .filter((sp) => entryTemp(sp.entry) !== undefined)
        .map((sp) => ({ uid: newUid(), key: sp.key, time: sp.entry.time, temp: displayTemp(entryTemp(sp.entry)!) })),
    );
  }
  return w;
}

export const cloneWeek = (w: Week): Week => w.map((d) => d.map((s) => ({ ...s })));

/** Temperature running at 00:00 of `day`: the last setpoint before it, wrapping the week. */
export function carryIn(w: Week, day: number): number | undefined {
  for (let i = 1; i <= 7; i++) {
    const d = w[(day - i + 7) % 7];
    if (d.length) return d[d.length - 1].temp;
  }
  return undefined;
}

/**
 * The ops that turn the stored schedule into `w`. Order matters for validation:
 * deletes first, then moves (left-moving ones in ascending order, right-moving ones
 * descending, so no move ever crosses a neighbour), then temperatures, then adds.
 */
export function opsFor(base: Schedule, w: Week): EditOp[] {
  const del: EditOp[] = [], left: [number, EditOp][] = [], right: [number, EditOp][] = [], temps: EditOp[] = [], adds: EditOp[] = [];
  for (let d = 0; d < 7; d++) {
    const day = String(d);
    const orig = new Map(setpoints(base, day).map((s) => [s.key, s.entry]));
    const kept = new Set<string>();
    for (const sp of w[d]) {
      if (sp.key === null) {
        adds.push({ op: "add", day, time: sp.time, temp: sp.temp });
        continue;
      }
      kept.add(sp.key);
      const e = orig.get(sp.key)!;
      if (e.time !== sp.time) {
        const op: EditOp = { op: "move", day, key: sp.key, time: sp.time };
        if (sp.time < e.time) left.push([d * DAY_SECONDS + e.time, op]);
        else right.push([d * DAY_SECONDS + e.time, op]);
      }
      const t = entryTemp(e);
      if (t !== undefined && displayTemp(t) !== sp.temp) temps.push({ op: "set_temp", day, key: sp.key, temp: sp.temp });
    }
    for (const k of orig.keys()) if (!kept.has(k)) del.push({ op: "delete", day, key: k });
  }
  left.sort((a, b) => a[0] - b[0]);
  right.sort((a, b) => b[0] - a[0]);
  return [...del, ...left.map((x) => x[1]), ...right.map((x) => x[1]), ...temps, ...adds];
}

export interface Preview {
  ops: EditOp[];
  changes: Change[];
  error?: string;
}

export function preview(base: Schedule, w: Week): Preview {
  const ops = opsFor(base, w);
  try {
    const after = applyOps(base, ops, { touched_at: 0, touched_by: 0, touched_tzo: 0 });
    return { ops, changes: diff(base, after) };
  } catch (e) {
    return { ops, changes: [], error: String((e as Error).message) };
  }
}

/** Days whose setpoints differ from the stored schedule. */
export function changedDays(base: Schedule, w: Week): boolean[] {
  const ops = opsFor(base, w);
  const out = Array(7).fill(false);
  for (const o of ops) out[+o.day] = true;
  return out;
}

/** Free slot for a new setpoint near `t` on day `d` (null if the day is full). */
export function freeSlotNear(day: SP[], t: number): number | null {
  const taken = new Set(day.map((s) => s.time));
  const base = Math.round(t / TIME_STEP) * TIME_STEP;
  for (let i = 0; i < 96; i++) {
    for (const c of [base + i * TIME_STEP, base - i * TIME_STEP]) {
      if (c >= 0 && c < DAY_SECONDS && !taken.has(c)) return c;
    }
  }
  return null;
}
