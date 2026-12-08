import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyOp, applyOps, copyDayOps, diff, displayTemp, EditError, formatTemp, moveBounds, periods, setpoints, zonedNow,
  type EditOp, type Schedule,
} from "../src/model.ts";
import { fixture } from "./fixture.ts";

const touch = { touched_at: 1800000000, touched_by: 1, touched_tzo: 0 };

test("display rounding matches the device (half-to-even at 0.5 steps)", () => {
  assert.deepEqual([18.89972, 20.75, 19.25, 22.40625, 21.83307, 19.66].map(displayTemp), [19, 21, 19, 22.5, 22, 19.5]);
  assert.equal(formatTemp(19.66), "19.5°");
});

test("periods: the view start inherits the last setpoint before it, continuations ignored", () => {
  const s = fixture();
  const ps = periods(s, 1, 1); // Tuesday only
  assert.equal(ps[0].start, 0);
  assert.equal(ps[0].entry.temp, 18.7); // Monday's last setpoint
  assert.equal(ps.at(-1)!.end, 86400);
  assert.equal(ps.length, 9);
  for (let i = 1; i < ps.length; i++) assert.equal(ps[i].start, ps[i - 1].end);
});

test("periods over 7 days wrap the week and tile without gaps", () => {
  const s = fixture();
  const ps = periods(s, 5, 7); // Sat → Fri
  assert.equal(ps[0].start, 0);
  assert.equal(ps.at(-1)!.end, 7 * 86400);
  for (let i = 1; i < ps.length; i++) assert.equal(ps[i].start, ps[i - 1].end);
});

test("edits keep every untouched day and entry by reference and byte-identical", () => {
  const s = fixture();
  const before = JSON.stringify(s);
  const e = applyOps(s, [
    { op: "set_temp", day: "1", key: "6", temp: 22.4 },
    { op: "move", day: "3", key: "2", time: 6.75 * 3600 },
  ], touch);
  assert.equal(JSON.stringify(s), before, "input not mutated");
  for (const d of ["0", "2", "4", "5", "6"]) assert.equal(e.days[d], s.days[d]);
  for (const k of Object.keys(s.days["1"])) if (k !== "6") assert.equal(e.days["1"][k], s.days["1"][k]);
  assert.equal(e.days["1"]["6"].temp, 22.5);
  assert.equal(e.days["1"]["6"].touched_at, 1800000000);
  assert.deepEqual(Object.keys(e.days["1"]["6"]), Object.keys(s.days["1"]["6"]), "key order kept");
  const ch = diff(s, e);
  assert.deepEqual(ch.map((c) => c.text), ["Tue 17:45 22° → 22.5°", "Thu 06:30 → 06:45"]);
});

test("random edit sequences never change entries they don't target", () => {
  let seed = 7;
  const rnd = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed % n);
  for (let run = 0; run < 300; run++) {
    const s = fixture();
    let cur: Schedule = s;
    const targeted = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const day = String(rnd(7));
      const sps = setpoints(cur, day);
      const sp = sps[rnd(sps.length)];
      const kind = rnd(4);
      let op: EditOp;
      if (kind === 0) op = { op: "set_temp", day, key: sp.key, temp: 15 + rnd(20) / 2 };
      else if (kind === 1) { const [lo, hi] = moveBounds(cur, day, sp.key); op = { op: "move", day, key: sp.key, time: lo + 900 * rnd(Math.max(1, (hi - lo) / 900 + 1)) }; }
      else if (kind === 2) op = { op: "add", day, time: 900 * rnd(96), temp: 20 };
      else op = { op: "delete", day, key: sp.key };
      try {
        cur = applyOp(cur, op, touch);
        targeted.add(`${day}/${"key" in op ? op.key : "new"}`);
      } catch (err) { assert.ok(err instanceof EditError); }
    }
    for (const [d, day] of Object.entries(s.days))
      for (const [k, entry] of Object.entries(day))
        if (!targeted.has(`${d}/${k}`) && cur.days[d][k] !== undefined) assert.equal(JSON.stringify(cur.days[d][k]), JSON.stringify(entry));
  }
});

test("rules from NLE's editor are enforced", () => {
  const s = fixture();
  assert.throws(() => applyOp(s, { op: "delete", day: "0", key: "0" }, touch), /continuation/);
  assert.throws(() => applyOp(s, { op: "add", day: "1", time: 22 * 3600, temp: 20 }, touch), /already exists/);
  assert.throws(() => applyOp(s, { op: "add", day: "1", time: 1000, temp: 20 }, touch), /15-minute/);
  assert.throws(() => applyOp(s, { op: "move", day: "1", key: "4", time: 9.75 * 3600 }, touch), /between/);
  assert.throws(() => applyOp(s, { op: "move", day: "9", key: "1", time: 0 }, touch), /unknown day/);
  const added = applyOp(s, { op: "add", day: "5", time: 6 * 3600, temp: 19.3 }, touch);
  assert.deepEqual(added.days["5"]["6"], { entry_type: "setpoint", temp: 19.5, time: 21600, type: "HEAT", ...touch });
});

test("copy day replaces target setpoints, keeps the continuation", () => {
  const s = fixture();
  const e = applyOps(s, copyDayOps(s, "5", ["6"]), touch);
  assert.deepEqual(setpoints(e, "6").map((x) => [x.entry.time, x.entry.temp]), setpoints(s, "5").map((x) => [x.entry.time, Math.round(x.entry.temp! * 2) / 2]));
  assert.equal(e.days["6"]["0"], s.days["6"]["0"]);
});

test("zonedNow gives the wall clock and offset of the HA time zone", () => {
  const z = zonedNow(new Date("2026-07-07T09:30:00Z"), "Europe/London"); // a Tuesday, BST
  assert.deepEqual(z, { weekday: 1, seconds: 10.5 * 3600, offset: 3600 });
  assert.equal(zonedNow(new Date("2026-12-07T23:30:00Z"), "America/Los_Angeles").weekday, 0);
});
