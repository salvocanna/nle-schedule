// Shared by the card (glance, chart rendering) and its lazily loaded editing code.
import { DAY_SECONDS, formatTime } from "./model.ts";
import { type Week, carryIn } from "./work.ts";
import type { Spring } from "./spring.ts";

export const SLOP = 8; // px before a touch counts as movement
export const HOLD_MS = 320; // press-and-hold to arm a point / add one
export const MIN_PX_PER_HALF_DEGREE = 16; // drag gain floor for temperature
export const MIN_PX_PER_SLOT = 11; // drag gain floor for time (one 15-min slot)
export const THRESH = 0.7; // steps of travel from the current value needed to change it (0.5 = no hysteresis)
export const HIT_R = 34; // nearest-point hit radius (px)

export interface Live {
  room?: number;
  /** The thermostat's current target; differs from the schedule during a manual override. */
  target?: number;
  /** climate hvac_action ("heating", "idle", ...), when the entity reports one. */
  action?: string;
  /** Home time zone (Home Assistant's), for "now". */
  tz?: string;
  /** Forces override on or off (demo only); otherwise derived from `target`. */
  override?: boolean;
  overrideUntil?: string;
  /** Target while a manual override is active (falls back to the schedule's). */
  overrideTemp?: number;
  /** Minutes since Monday 00:00 for "now" (home time zone). Defaults to the browser clock. */
  weekMinute?: number;
}

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x0: lerp(a.x0, b.x0, t), y0: lerp(a.y0, b.y0, t), x1: lerp(a.x1, b.x1, t), y1: lerp(a.y1, b.y1, t) });
export const mod = (n: number, m: number) => ((n % m) + m) % m;
export const fmtT = (t: number) => (Number.isInteger(t) ? `${t}` : t.toFixed(1));
export const fmtTd = (t: number) => `${t.toFixed(1)}°`;
/** Rubber band: free up to 0, then resistance that grows with distance. */
export const rubber = (excess: number) => Math.sign(excess) * (1 - 1 / (Math.abs(excess) / 90 + 1)) * 90;

// Temperature colour ramp (independent of theme; text on it is always dark).
export const STOPS: [number, [number, number, number]][] = [
  [14, [74, 128, 214]],
  [17, [124, 166, 206]],
  [19, [238, 190, 86]],
  [21, [240, 128, 60]],
  [23.5, [218, 72, 52]],
];
export function tempRGB(t: number): [number, number, number] {
  if (t <= STOPS[0][0]) return STOPS[0][1];
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [ta, a] = STOPS[i - 1], [tb, b] = STOPS[i];
      const f = (t - ta) / (tb - ta);
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    }
  }
  return STOPS[STOPS.length - 1][1];
}
export const tempColor = (t: number, a = 1) => {
  const [r, g, b] = tempRGB(t);
  return `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
};

export const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2.6c.9 3.6 5.6 5.9 5.6 10.6a5.6 5.6 0 0 1-11.2 0c0-2.5 1.3-4.2 2.8-5.3.1 1.8.9 2.9 2 3.4-.6-3.1.2-6.2.8-8.7z"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M9 11V5a1.5 1.5 0 013 0v5-6.5a1.5 1.5 0 013 0V11v-4a1.5 1.5 0 013 0v7c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2.3-4a1.4 1.4 0 012.3-1.6L9 13"/></svg>',
};
/** Ease with a little overshoot, for points popping in as the chart opens. */
export const backOut = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const SVGNS = "http://www.w3.org/2000/svg";
export const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, cls?: string) => {
  const e = document.createElementNS(SVGNS, tag);
  if (cls) e.setAttribute("class", cls);
  return e;
};
/** A day's periods for any week (used by the week strips and the before/after preview). */
export function daySegs(w: Week, day: number) {
  const segs: { from: number; to: number; temp: number }[] = [];
  let t0 = 0, temp = carryIn(w, day) ?? 18;
  for (const p of w[day]) {
    if (p.time > t0) segs.push({ from: t0, to: p.time, temp });
    t0 = Math.max(t0, p.time);
    temp = p.temp;
  }
  segs.push({ from: t0, to: DAY_SECONDS, temp });
  return segs;
}
/** Small pill-segmented strip as an SVG string, in a 0..w × 0..h box. */
export function stripSVG(segs: { from: number; to: number; temp: number }[], w: number, h: number, labels: boolean, gap = 1.5) {
  let s = "";
  for (const sg of segs) {
    const x0 = (sg.from / DAY_SECONDS) * w, x1 = (sg.to / DAY_SECONDS) * w;
    const g0 = sg.from > 0 ? gap / 2 : 0, g1 = sg.to < DAY_SECONDS ? gap / 2 : 0;
    const ww = Math.max(0.5, x1 - x0 - g0 - g1);
    s += `<rect x="${(x0 + g0).toFixed(2)}" y="0" width="${ww.toFixed(2)}" height="${h}" rx="${Math.min(4, ww / 2).toFixed(1)}" fill="${tempColor(sg.temp)}"/>`;
    if (labels && x1 - x0 > 30) s += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${h / 2 + 4}" text-anchor="middle" font-size="11" font-weight="650" fill="#18181a" opacity=".8">${fmtT(sg.temp)}</text>`;
  }
  return s;
}

/** Per-setpoint animated display state, keyed by uid; outlives deletion while it shrinks away. */
export interface Vis {
  uid: number;
  day: number;
  temp: Spring;
  time: Spring;
  scale: Spring;
  pop: Spring; // label "pop" on each step
  offX: Spring; // handle offset from its chart position (finger / release)
  offY: Spring;
  ghost: boolean;
  el?: HTMLButtonElement;
  dotEl?: HTMLElement;
  lastLabel?: string;
  lastShown?: boolean;
  lastColor?: string;
}

export type Gesture =
  | { kind: "none" }
  | {
      kind: "pending" | "armed" | "temp" | "time" | "swipe" | "ignored";
      id: number;
      type: string;
      x0: number; y0: number; x: number; y: number;
      t0: number;
      uid: number | null; // point under the finger
      fromSelected: boolean;
      hx0: number; hy0: number; // handle position at pointerdown
      v0: number; q: number; // start value and current quantized value
      lo: number; hi: number; // value bounds
      g: number; // px per step on the drag axis
      dayPos0: number;
      samples: { t: number; x: number; y: number }[];
      timer: number;
      atLimit: boolean;
    };
