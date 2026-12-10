// Tiny motion kit: a damped spring baked into a CSS `linear()` easing, plus FLIP on WAAPI.
// No runtime per frame: the browser's compositor plays the animation.

export interface Spring { easing: string; duration: number }

/** Simulate a unit spring (0 -> 1) and sample it into a linear() easing. */
export function spring(stiffness = 260, damping = 26, mass = 1): Spring {
  const dt = 1 / 120;
  let x = 0, v = 0, t = 0;
  const pts: number[] = [];
  while (t < 2) {
    const a = (-stiffness * (x - 1) - damping * v) / mass;
    v += a * dt; x += v * dt; t += dt;
    pts.push(x);
    if (Math.abs(1 - x) < 0.0015 && Math.abs(v) < 0.01) break;
  }
  const step = Math.max(1, Math.floor(pts.length / 40));
  const s = pts.filter((_, i) => i % step === 0);
  s[s.length - 1] = 1;
  return { easing: `linear(0, ${s.map((p) => +p.toFixed(3)).join(", ")})`, duration: Math.round(t * 1000) };
}

const supportsLinear = typeof CSS !== "undefined" && CSS.supports?.("transition-timing-function", "linear(0, 1)");
export const SNAPPY = supportsLinear ? spring(420, 32) : { easing: "cubic-bezier(.2,.9,.25,1.05)", duration: 280 };
export const SOFT = supportsLinear ? spring(220, 24) : { easing: "cubic-bezier(.2,.8,.2,1)", duration: 420 };

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export type Rects = Map<string, DOMRect>;

export function measure(root: ParentNode, sel = "[data-flip]"): Rects {
  const m: Rects = new Map();
  root.querySelectorAll<HTMLElement>(sel).forEach((el) => m.set(el.dataset.flip!, el.getBoundingClientRect()));
  return m;
}

/** Play elements from their previous rects to where they are now. */
export function flip(root: ParentNode, before: Rects, opts: { stagger?: number; spring?: Spring } = {}) {
  if (reducedMotion()) return;
  const sp = opts.spring ?? SOFT;
  let i = 0;
  root.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => {
    const a = before.get(el.dataset.flip!);
    const b = el.getBoundingClientRect();
    if (!a || !b.width || !b.height) return;
    const dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
    el.animate(
      [{ transformOrigin: "0 0", transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: "0 0", transform: "none" }],
      { duration: sp.duration, easing: sp.easing, delay: (opts.stagger ?? 0) * i++, fill: "backwards" },
    );
  });
}

/** Animate an element's height from `from` px to its natural height. */
export function growHeight(el: HTMLElement, from: number, sp: Spring = SOFT) {
  if (reducedMotion()) return;
  const to = el.getBoundingClientRect().height;
  if (Math.abs(to - from) < 1) return;
  el.animate([{ height: `${from}px`, overflow: "hidden" }, { height: `${to}px`, overflow: "hidden" }], { duration: sp.duration, easing: sp.easing });
}

/** Enter: fade + rise + scale, staggered. */
export function enter(els: Iterable<Element>, stagger = 30, from = "translateY(6px) scale(.85)") {
  if (reducedMotion()) return;
  let i = 0;
  for (const el of els)
    (el as HTMLElement).animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], {
      duration: SNAPPY.duration, easing: SNAPPY.easing, delay: 60 + stagger * i++, fill: "backwards",
    });
}
