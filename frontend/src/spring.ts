// A tiny interruptible spring engine. Every animated value in the card is a Spring:
// retargeting keeps the current position AND velocity, so any motion can be
// interrupted mid-way and change course without a jump.

export interface SpringOpts {
  /** Stiffness (1/s²). */
  k?: number;
  /** Damping ratio: 1 = critically damped, < 1 = a little overshoot. */
  zeta?: number;
  /** Rest threshold in the value's own units. */
  eps?: number;
}

export let reducedMotion = false;
export function setReducedMotion(r: boolean) {
  reducedMotion = r;
}

export class Spring {
  x: number;
  v = 0;
  target: number;
  k: number;
  zeta: number;
  eps: number;
  /** The loop this spring belongs to (one per card, so cards on a dashboard don't drive each other). */
  private a: Animator;
  constructor(x: number, opts: SpringOpts = {}, a?: Animator) {
    this.a = a ?? animator;
    this.x = this.target = x;
    this.k = opts.k ?? 380;
    this.zeta = opts.zeta ?? 0.86;
    this.eps = opts.eps ?? 0.001;
  }
  get resting() {
    return Math.abs(this.x - this.target) < this.eps && Math.abs(this.v) < this.eps * 10;
  }
  /** Move toward a new target from wherever we are now, keeping velocity. */
  to(target: number, velocity?: number) {
    this.target = target;
    if (velocity !== undefined) this.v = velocity;
    this.a.kick();
    return this;
  }
  /** Jump (no animation): for values driven directly by a finger. */
  set(x: number, v = 0) {
    this.x = this.target = x;
    this.v = v;
    return this;
  }
  step(dt: number) {
    // Reduced motion: no overshoot, a little quicker to settle.
    const zeta = reducedMotion ? Math.max(1, this.zeta) : this.zeta;
    const k = reducedMotion ? this.k * 1.6 : this.k;
    const c = 2 * zeta * Math.sqrt(k);
    // Semi-implicit Euler in 4 ms sub-steps: stable for any frame time.
    let t = dt;
    while (t > 0) {
      const h = Math.min(t, 0.004);
      const a = -k * (this.x - this.target) - c * this.v;
      this.v += a * h;
      this.x += this.v * h;
      t -= h;
    }
    if (this.resting) {
      this.x = this.target;
      this.v = 0;
    }
  }
}

type FrameFn = (dt: number, now: number) => boolean | void;

/** One rAF loop per card. Runs only while something moves. */
export class Animator {
  springs = new Set<Spring>();
  private raf = 0;
  private last = 0;
  render: FrameFn | null = null;
  /** Extra reasons to keep the loop alive (e.g. a finger is down). */
  holds = 0;
  track(...s: Spring[]) {
    for (const x of s) this.springs.add(x);
  }
  private inTick = false;
  kick() {
    if (this.raf || this.inTick) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => {
    this.raf = 0;
    const dt = this.last ? Math.min(0.064, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    let moving = false;
    for (const s of this.springs) {
      if (!s.resting || s.x !== s.target) {
        s.step(dt);
        moving = true;
      }
    }
    this.inTick = true;
    let more: boolean | void = false;
    try {
      more = this.render?.(dt, now);
    } finally {
      this.inTick = false;
    }
    // springs retargeted during render count as moving
    if (!moving) for (const s of this.springs) if (s.x !== s.target || s.v !== 0) { moving = true; break; }
    if ((moving || more || this.holds > 0) && !this.raf) this.raf = requestAnimationFrame(this.tick);
  };
}

/** Fallback loop for springs created without one. */
export const animator = new Animator();
