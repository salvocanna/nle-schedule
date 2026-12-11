// Fuzz: random edit sessions (move within neighbours, set temp, add, delete) on the sample
// schedule must always produce ops that applyOps accepts and that reproduce the edited week.
//   node measure/ops-fuzz.mjs  (bundled on the fly by measure/run-ops-fuzz.mjs)
import { weekFrom, cloneWeek, opsFor, newUid, freeSlotNear, type Week } from "../src/work";
import { applyOps, setpoints, entryTemp, displayTemp, DAY_SECONDS, TIME_STEP, type Schedule } from "../../../../../frontend/src/model";
import sample from "../../sample-schedule.json";

let seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const base = sample as unknown as Schedule;
let ok = 0, fail = 0;
for (let run = 0; run < 3000; run++) {
  let w: Week = weekFrom(base);
  const n = 1 + Math.floor(rnd() * 12);
  for (let i = 0; i < n; i++) {
    w = cloneWeek(w);
    const d = Math.floor(rnd() * 7), day = w[d];
    const r = rnd();
    if (r < 0.3 && day.length) {
      const j = Math.floor(rnd() * day.length);
      const lo = j > 0 ? day[j - 1].time + TIME_STEP : 0, hi = j < day.length - 1 ? day[j + 1].time - TIME_STEP : DAY_SECONDS - TIME_STEP;
      day[j].time = lo + Math.floor(rnd() * ((hi - lo) / TIME_STEP + 1)) * TIME_STEP;
    } else if (r < 0.6 && day.length) {
      day[Math.floor(rnd() * day.length)].temp = 9 + Math.floor(rnd() * 47) / 2;
    } else if (r < 0.8) {
      const t = freeSlotNear(day, rnd() * DAY_SECONDS);
      if (t !== null) day.push({ uid: newUid(), key: null, time: t, temp: 15 + Math.floor(rnd() * 20) / 2 });
    } else if (day.length) day.splice(Math.floor(rnd() * day.length), 1);
    day.sort((a, b) => a.time - b.time);
  }
  try {
    const after = applyOps(base, opsFor(base, w), { touched_at: 0, touched_by: 0, touched_tzo: 0 });
    for (let d = 0; d < 7; d++) {
      const got = setpoints(after, String(d)).map((s) => `${s.entry.time}:${displayTemp(entryTemp(s.entry)!)}`).join(",");
      const want = w[d].map((s) => `${s.time}:${s.temp}`).join(",");
      if (got !== want) throw new Error(`day ${d}: ${got} != ${want}`);
    }
    ok++;
  } catch (e) {
    fail++;
    if (fail < 4) console.log("FAIL", (e as Error).message);
  }
}
console.log(JSON.stringify({ sessions: ok + fail, ok, fail }));
