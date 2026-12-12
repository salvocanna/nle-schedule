// A named spring on one motion value. motion (animateSingleValue) does the physics and keeps velocity
// when a spring is retargeted mid-flight; this only remembers each value's target and spring
// settings, because the card reads targets back (where the day swipe is heading, whether the
// sheet is opening) and retargets the same value from many places.
import { animateSingleValue, motionValue, type MotionValue } from "motion/react";

export interface SpOpts {
  /** Stiffness (1/s²). */
  k?: number;
  /** Damping ratio: 1 = critically damped, < 1 = a little overshoot. */
  z?: number;
  /** Rest threshold in the value's own units. */
  eps?: number;
}

let reduced = false;
export const setReduced = (r: boolean) => { reduced = r; };
export const isReduced = () => reduced;

export class Sp {
  readonly mv: MotionValue<number>;
  target: number;
  private k: number;
  private z: number;
  private eps: number;
  private pv: number | undefined;
  constructor(x: number, o: SpOpts = {}) {
    this.mv = motionValue(x);
    this.target = x;
    this.k = o.k ?? 380;
    this.z = o.z ?? 0.86;
    this.eps = o.eps ?? 0.001;
  }
  get x() { return this.mv.get(); }
  /** Units per second. */
  get v() { return this.mv.getVelocity(); }
  get resting() { return !this.mv.isAnimating(); }
  /** Spring toward `target` from wherever the value is, keeping its velocity (or starting with `v`). */
  to(target: number, v?: number) {
    this.target = target;
    const vel = v ?? this.pv;
    this.pv = undefined;
    if (target === this.x && !vel && !this.mv.isAnimating()) return this;
    // Reduced motion: no overshoot, a little quicker to settle.
    const k = reduced ? this.k * 1.6 : this.k, z = reduced ? Math.max(1, this.z) : this.z;
    animateSingleValue(this.mv, target, {
      type: "spring", stiffness: k, damping: 2 * z * Math.sqrt(k), mass: 1,
      restDelta: this.eps, restSpeed: this.eps * 10,
      ...(vel !== undefined ? { velocity: vel } : {}),
    });
    return this;
  }
  /** Jump there (stops any spring); a following to() starts with velocity `v`. */
  set(x: number, v = 0) {
    this.mv.jump(x);
    this.target = x;
    this.pv = v || undefined;
    return this;
  }
}
