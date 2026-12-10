// A tiny spring integrator (~0.6 KB min+gz). It replaces Framer Motion for this card:
// every animated number (row height, bubble x/y, zoom window) is a damped spring that can be
// retargeted mid-flight without a jump, which is the thing that makes motion feel "physical".

export interface SpringOpts {
  k?: number; // stiffness
  c?: number; // damping
  eps?: number; // settle threshold, in the value's own unit
}
interface S {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
  eps: number;
}

export class Springs {
  private m = new Map<string, S>();
  private raf = 0;
  private last = 0;
  /** prefers-reduced-motion: every spring lands on its target at once. */
  reduced = false;
  /** Debug time dilation (?slow=4) so frame sequences are legible. */
  slow = 1;

  constructor(private onFrame: () => void) {}

  has(key: string) {
    return this.m.has(key);
  }
  get(key: string, fallback = 0) {
    return this.m.get(key)?.x ?? fallback;
  }
  target(key: string) {
    return this.m.get(key)?.t;
  }
  /** Retarget a spring; creates it at `from` (default: the target, i.e. no animation). */
  to(key: string, target: number, o: SpringOpts = {}, from?: number) {
    let s = this.m.get(key);
    if (!s) {
      s = { x: from ?? target, v: 0, t: target, k: o.k ?? 380, c: o.c ?? 32, eps: o.eps ?? 1e-3 };
      this.m.set(key, s);
    } else {
      if (o.k) s.k = o.k;
      if (o.c) s.c = o.c;
    }
    s.t = target;
    if (this.reduced) {
      s.x = target;
      s.v = 0;
      return;
    }
    if (s.x !== s.t || s.v !== 0) this.kick();
  }
  jump(key: string, value: number) {
    const s = this.m.get(key);
    if (s) {
      s.x = s.t = value;
      s.v = 0;
    }
  }
  delete(key: string) {
    this.m.delete(key);
  }
  get active() {
    return this.raf !== 0;
  }

  private kick() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000) / this.slow;
    this.last = now;
    let active = false;
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    for (const s of this.m.values()) {
      if (s.x === s.t && s.v === 0) continue;
      for (let i = 0; i < n; i++) {
        const a = -s.k * (s.x - s.t) - s.c * s.v;
        s.v += a * h;
        s.x += s.v * h;
      }
      if (Math.abs(s.x - s.t) < s.eps && Math.abs(s.v) < s.eps * 20) {
        s.x = s.t;
        s.v = 0;
      } else active = true;
    }
    this.raf = 0;
    if (active) this.raf = requestAnimationFrame(this.step);
    this.onFrame();
  };
}
