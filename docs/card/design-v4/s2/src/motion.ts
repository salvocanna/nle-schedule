// Tiny interruptible spring engine. Every animated number in the card is a Spring:
// retargeting keeps position *and* velocity, so any motion can be reversed mid-flight
// without a snap. One rAF loop drives all springs and runs only while something moves.

export interface SpringCfg {
  k: number; // stiffness
  c: number; // damping (mass = 1)
}

export const SPRING = {
  layout: { k: 420, c: 36 } as SpringCfg, // open / close / reflow (ζ ≈ 0.88)
  shape: { k: 560, c: 42 } as SpringCfg, // segment geometry after an edit (ζ ≈ 0.89)
  settle: { k: 700, c: 40 } as SpringCfg, // a released bubble settling on its step (ζ ≈ 0.76)
  pop: { k: 900, c: 34 } as SpringCfg, // small scale pops
};

/** Reduced motion: critically damped (no overshoot), a little quicker. */
export function gentle(cfg: SpringCfg): SpringCfg {
  const k = cfg.k * 1.3;
  return { k, c: 2 * Math.sqrt(k) };
}

export class Spring {
  x: number;
  v = 0;
  target: number;
  cfg: SpringCfg;
  constructor(x: number, cfg: SpringCfg) {
    this.x = this.target = x;
    this.cfg = cfg;
  }
  get moving() {
    return Math.abs(this.x - this.target) > 1e-3 || Math.abs(this.v) > 1e-3;
  }
  set(target: number, cfg?: SpringCfg) {
    if (cfg) this.cfg = cfg;
    this.target = target;
    if (this.moving) loop.wake();
  }
  /** Jump with no animation (e.g. while a finger owns the value). */
  snap(x: number, v = 0) {
    this.x = this.target = x;
    this.v = v;
  }
  /** Hand over from a finger: keep position, inherit velocity, animate to target. */
  release(target: number, v: number, cfg?: SpringCfg) {
    this.v = v;
    this.set(target, cfg);
    loop.wake();
  }
  step(dt: number) {
    if (!this.moving) {
      this.x = this.target;
      this.v = 0;
      return false;
    }
    // semi-implicit Euler, 4 ms substeps: stable for any frame time
    const n = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / n;
    const { k, c } = this.cfg;
    for (let i = 0; i < n; i++) {
      this.v += (-k * (this.x - this.target) - c * this.v) * h;
      this.x += this.v * h;
    }
    return true;
  }
}

type FrameFn = (dt: number, now: number) => boolean | void;

class Loop {
  private springs = new Set<Spring>();
  private fns = new Set<FrameFn>();
  private raf = 0;
  private last = 0;
  /** Frame timestamps, for the measurement harness (ring buffer). */
  frames: number[] = [];
  record = false;
  track(s: Spring) {
    this.springs.add(s);
    return s;
  }
  untrack(s: Spring) {
    this.springs.delete(s);
  }
  /** Run fn every frame while it returns true (or while any spring moves). */
  every(fn: FrameFn) {
    this.fns.add(fn);
    this.wake();
  }
  wake() {
    if (this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => {
    this.raf = 0;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    if (this.record) this.frames.push(now);
    let busy = false;
    for (const s of this.springs) if (s.step(dt)) busy = true;
    for (const fn of this.fns) {
      if (fn(dt, now)) busy = true;
    }
    if (busy) {
      this.raf = requestAnimationFrame(this.tick);
    }
  };
}

export const loop = new Loop();
export const spring = (x: number, cfg: SpringCfg) => loop.track(new Spring(x, cfg));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
/** iOS-style rubber band: resistance grows with distance, never exceeds `dim`. */
export const rubber = (over: number, dim = 60) => (Math.sign(over) * (1 - 1 / ((Math.abs(over) * 0.55) / dim + 1))) * dim;
