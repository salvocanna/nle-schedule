// spring.js: the whole proposed motion layer (~1.6 KB gzip minified).
// Analytic damped springs, rendered by WAAPI with a generated CSS linear() easing, so every
// animation runs on the compositor when it animates transform/opacity/clip-path.
// Interruptible: re-targeting a running channel starts from its current value AND velocity.

let timeScale = 1, forceReduced = null;
export const setTimeScale = (s) => (timeScale = s);
export const setReduced = (v) => (forceReduced = v);
export const reduced = () => forceReduced ?? matchMedia("(prefers-reduced-motion: reduce)").matches;

// response: seconds for one undamped oscillation (SwiftUI semantics); damping: ratio (1 = no overshoot).
export const SPRINGS = {
  container: { response: 0.44, damping: 0.88 }, // card row -> editor, day expand
  layout: { response: 0.36, damping: 0.84 },    // FLIP: list reorder, insert, remove
  snappy: { response: 0.26, damping: 0.92 },    // enters/exits, indicators
  soft: { response: 0.32, damping: 1 },         // opacity, scrims: never overshoot
};

// Normalized spring: position p 0 -> 1, initial velocity v0 (in "distances per second").
function solve({ response, damping: z }, v0) {
  const w = (2 * Math.PI) / response, x0 = -1;
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z), B = (v0 + z * w * x0) / wd;
    return (t) => {
      const e = Math.exp(-z * w * t), c = Math.cos(wd * t), s = Math.sin(wd * t);
      return [1 + e * (x0 * c + B * s), e * (-z * w * (x0 * c + B * s) + wd * (B * c - x0 * s))];
    };
  }
  const B = v0 + w * x0;
  return (t) => { const e = Math.exp(-w * t); return [1 + e * (x0 + B * t), e * (B - w * (x0 + B * t))]; };
}

const LINEAR_OK = typeof CSS !== "undefined" && CSS.supports("animation-timing-function", "linear(0, 1)");

// Settle time + a linear() easing sampled at ~60 points per second of motion.
function curve(f) {
  let T = 0.05;
  for (; T < 3; T += 1 / 120) { const [p, v] = f(T); if (Math.abs(1 - p) < 5e-4 && Math.abs(v) < 5e-3) break; }
  const n = Math.max(8, Math.ceil(T * 60)), pts = [];
  for (let i = 0; i <= n; i++) pts.push(+f((T * i) / n)[0].toFixed(4));
  pts[n] = 1;
  return { ms: T * 1000, easing: LINEAR_OK ? `linear(${pts.join(",")})` : "cubic-bezier(.2,.8,.2,1)" };
}

const live = new WeakMap(); // element -> { [channel]: { anim, f, from, to, delay } }

/** Current value + velocity of a running channel, or null. */
export function current(el, key) {
  const c = live.get(el)?.[key];
  if (!c) return null;
  if (c.settled) return { value: c.to, vel: c.to.map(() => 0) };
  const t = Math.max(0, ((c.anim.currentTime ?? 0) - c.delay) / 1000 / timeScale);
  const [p, v] = c.f(t);
  return { value: c.from.map((a, i) => a + (c.to[i] - a) * p), vel: c.from.map((a, i) => ((c.to[i] - a) * v) / timeScale) };
}

/**
 * Spring `el`'s channel `key` from `from` to `to` (number arrays); frame(vec) -> keyframe object.
 * If the channel is already moving we start from where it IS (unless o.keepFrom, used by FLIP,
 * where `from` is already the re-based visual position) and carry its velocity over.
 * o: { spring, delay, pseudo, keepFrom, fresh, keep, done }
 */
export function springTo(el, key, from, to, frame, o = {}) {
  const map = live.get(el) ?? (live.set(el, {}), live.get(el));
  const cur = o.fresh ? null : current(el, key);
  map[key]?.anim.cancel();
  let start = cur && !o.keepFrom ? cur.value : from, v0 = 0;
  if (cur) {
    const d = to.map((b, i) => b - start[i]), dd = d.reduce((s, x) => s + x * x, 0);
    if (dd > 1e-6) v0 = cur.vel.reduce((s, x, i) => s + x * d[i], 0) / dd; // project onto new path
  }
  // keep: leave the end state applied (fill) as a "settled" channel; the next springTo on this
  // channel cancels it. Otherwise drop the animation and let the element's own style show.
  const finish = (anim) => {
    if (map[key]?.anim !== anim) return;
    if (o.keep) map[key].settled = true; else delete map[key];
    o.done?.();
    if (!o.keep) anim.cancel();
  };
  if (reduced()) {
    const opacityOnly = Object.keys(frame(to)).every((k) => k === "opacity");
    if (!opacityOnly) { delete map[key]; if (o.done) queueMicrotask(o.done); return null; }
    const anim = el.animate([frame(start), frame(to)], { duration: 120, fill: "both", pseudoElement: o.pseudo });
    map[key] = { anim, f: () => [1, 0], from: start, to, delay: 0 };
    anim.finished.then(() => finish(anim), () => {});
    return anim;
  }
  const f = solve(o.spring ?? SPRINGS.layout, v0), { ms, easing } = curve(f);
  const delay = (o.delay ?? 0) * timeScale;
  const anim = el.animate([frame(start), frame(to)], { duration: ms * timeScale, delay, easing, fill: "both", pseudoElement: o.pseudo });
  map[key] = { anim, f, from: start, to, delay };
  anim.finished.then(() => finish(anim), () => {});
  return anim;
}

const pos = (el) => [el.offsetLeft, el.offsetTop];
const tr = (v) => ({ translate: `${v[0]}px ${v[1]}px` });

/**
 * FLIP the children matching `sel` under `root` across an (async) DOM mutation.
 * Positions come from offsetLeft/Top (transform-free) plus any in-flight translate, so a
 * second mutation mid-animation re-bases smoothly and keeps velocity.
 * Returns the elements that are new after the mutation (caller animates their entrance).
 */
export async function flip(root, sel, mutate, o = {}) {
  const before = new Map();
  for (const el of root.querySelectorAll(sel)) {
    const p = pos(el), c = current(el, "flip");
    before.set(el, c ? [p[0] + c.value[0], p[1] + c.value[1]] : p);
  }
  await mutate();
  const entered = [];
  for (const el of root.querySelectorAll(sel)) {
    const b = before.get(el);
    if (!b) { entered.push(el); continue; }
    const p = pos(el), d = [b[0] - p[0], b[1] - p[1]];
    if (Math.abs(d[0]) + Math.abs(d[1]) < 0.5 && !current(el, "flip")) continue;
    springTo(el, "flip", d, [0, 0], tr, { keepFrom: true, spring: o.spring ?? SPRINGS.layout });
  }
  return entered;
}

/** Exit animation for an element that is about to leave the DOM: freeze a clone in place. */
export function ghostOut(el, frame, o = {}) {
  const g = el.cloneNode(true), parent = el.offsetParent ?? el.parentElement;
  Object.assign(g.style, { position: "absolute", left: el.offsetLeft + "px", top: el.offsetTop + "px", width: el.offsetWidth + "px", height: el.offsetHeight + "px", margin: 0, pointerEvents: "none", zIndex: 0 });
  g.setAttribute("aria-hidden", "true");
  g.dataset.ghost = "";
  g.removeAttribute("id");
  (o.host ?? parent).appendChild(g);
  springTo(g, "exit", [0], [1], (v) => frame(v[0]), { spring: o.spring ?? SPRINGS.snappy, keep: true, done: () => g.remove() });
  return g;
}
