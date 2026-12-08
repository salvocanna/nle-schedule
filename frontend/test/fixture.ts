// Synthetic schedule shaped like a real one (5–9 setpoints/day, 60-min clusters, raw floats).
// Made-up values; not the user's schedule.
import type { Schedule } from "../src/model.ts";

const H = 3600;
const raw: Record<string, [number, number][]> = {
  "0": [[1.25 * H, 18.96], [7 * H, 20.71], [8.5 * H, 21.81], [10.75 * H, 20.8], [13.75 * H, 19.25], [16.75 * H, 20.2], [18.25 * H, 21.8], [21.25 * H, 19.6], [22.75 * H, 18.7]],
  "1": [[3.5 * H, 19.2], [5.75 * H, 22.4], [7.75 * H, 21.5], [8.75 * H, 20.75], [9.75 * H, 19.65], [17.75 * H, 21.83307], [22 * H, 18.89972], [23 * H, 18]],
  "2": [[2 * H, 18], [7 * H, 20.2], [9 * H, 22.1], [10 * H, 19.6], [11.25 * H, 17.75], [17.5 * H, 19.6], [18.5 * H, 21.8], [22 * H, 22.3], [23 * H, 18]],
  "3": [[2 * H, 18.1], [6.5 * H, 19.2], [7.75 * H, 21.5], [9.75 * H, 19.6], [11 * H, 17.9], [18.5 * H, 21.9], [22.75 * H, 17.8]],
  "4": [[4.25 * H, 17.9], [6.5 * H, 21.6], [9.5 * H, 18.2], [10.5 * H, 19.7], [16.75 * H, 18.2], [18.25 * H, 22.5], [20 * H, 21.8], [23 * H, 18]],
  "5": [[2 * H, 19.1], [8.5 * H, 19.8], [10.25 * H, 22.02367], [12.25 * H, 19.8], [20.75 * H, 18.5]],
  "6": [[3.5 * H, 19.3], [8.25 * H, 19.8], [10 * H, 21.9], [15.5 * H, 20.98993], [21.75 * H, 19.7]],
};

export function fixture(): Schedule {
  const days: Schedule["days"] = {};
  for (let d = 0; d < 7; d++) {
    const prev = raw[String((d + 6) % 7)];
    const lastPrev = prev[prev.length - 1][1];
    const day: Schedule["days"][string] = {
      "0": { temp: lastPrev, time: 0, type: "HEAT", entry_type: "continuation", touched_at: 1796600000, touched_by: 1, touched_tzo: 0 },
    };
    raw[String(d)].forEach(([time, temp], i) => {
      day[String(i + 1)] = { temp, time, type: "HEAT", entry_type: "setpoint", touched_at: 1769000000 + i, touched_by: 2, touched_tzo: 0 };
    });
    days[String(d)] = day;
  }
  return { ver: 2, days, name: "Current Schedule", schedule_mode: "HEAT" };
}
