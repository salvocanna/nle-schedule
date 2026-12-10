// A tiny spring integrator (~0.6 KB gzip). One rAF loop drives every animated number
// the card draws; when nothing moves the loop stops. Under prefers-reduced-motion every
// value jumps straight to its target.

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface S {
  v: number;
  to: number;
  vel: number;
  k: number;
  c: number;
  eps: number;
}

export class Springs {
  private m = new Map<string, S>();
  private raf = 0;
  private last = 0;
  constructor(private onFrame: () => void) {}

  has(id: string) {
    return this.m.has(id);
  }
  val(id: string, fallback = 0) {
    return this.m.get(id)?.v ?? fallback;
  }
  target(id: string, fallback = 0) {
    return this.m.get(id)?.to ?? fallback;
  }
  settled(id: string) {
    const s = this.m.get(id);
    return !s || (s.v === s.to && s.vel === 0);
  }
  /** Spring `id` towards `to`. A new spring starts at `from` (default: `to`). */
  to(id: string, to: number, from = to, k = 380, c = 32, eps = 0.002) {
    let s = this.m.get(id);
    if (!s) this.m.set(id, (s = { v: from, to, vel: 0, k, c, eps }));
    s.to = to;
    s.k = k;
    s.c = c;
    if (reducedMotion()) {
      s.v = to;
      s.vel = 0;
    }
    if (s.v !== s.to) this.kick();
  }
  jump(id: string, v: number) {
    const s = this.m.get(id);
    if (s) {
      s.v = s.to = v;
      s.vel = 0;
    } else this.to(id, v);
  }
  drop(id: string) {
    this.m.delete(id);
  }
  private kick() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => {
    // __motionScale lets the screenshot script slow time down to capture frames.
    const scale = (globalThis as { __motionScale?: number }).__motionScale ?? 1;
    const dt = Math.min(0.05, (now - this.last) / 1000) * scale;
    this.last = now;
    let active = false;
    for (const s of this.m.values()) {
      if (s.v === s.to && s.vel === 0) continue;
      const n = Math.max(1, Math.ceil(dt / 0.006));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        s.vel += (-s.k * (s.v - s.to) - s.c * s.vel) * h;
        s.v += s.vel * h;
      }
      const scaleEps = s.eps * Math.max(1, Math.abs(s.to));
      if (Math.abs(s.v - s.to) < scaleEps && Math.abs(s.vel) < scaleEps * 20) {
        s.v = s.to;
        s.vel = 0;
      } else active = true;
    }
    this.raf = active ? requestAnimationFrame(this.tick) : 0;
    this.onFrame();
  };
}
