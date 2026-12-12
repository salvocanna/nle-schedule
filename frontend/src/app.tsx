// The card's view. React renders its structure and text from the controller's state (ctl.ts);
// motion animates what moves: styles bound to motion values, the preview sheet and the notice
// entering and leaving, the large dial growing out of the header and going back on release.
// The chart's SVG and the handles' positions change every frame from many values at once, so
// the controller paints those directly (React renders their elements once and leaves them be).
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { AnimatePresence, LazyMotion, MotionConfig, m as motion, useTransform, type Transition } from "motion/react";
import { DAY_NAMES, DAY_SHORT, DAY_SECONDS, TEMP_MIN, TEMP_MAX, formatTime } from "./model.ts";
import { css } from "./styles.ts";
import { Ctl } from "./ctl.ts";
import { type Week, weekFrom, preview, changedDays } from "./work.ts";
import { ICON, R, clamp, fmtTd, tempColor, daySegs, stripSVG } from "./ui.ts";
import { isReduced } from "./sp.ts";

export function mount(host: HTMLElement, sr: ShadowRoot): { ctl: Ctl; root: Root } {
  const ctl = new Ctl(sr);
  const root = createRoot(host);
  root.render(<App c={ctl} />);
  return { ctl, root };
}

/** A spring given as stiffness and damping ratio, like the controller's. */
const spring = (k: number, z: number): Transition => ({ type: "spring", stiffness: k, damping: 2 * z * Math.sqrt(k), mass: 1 });
const useMain = (c: Ctl) => useSyncExternalStore(c.main.sub, c.main.get);
const useRing = (c: Ctl) => useSyncExternalStore(c.ring.sub, c.ring.get);
const Icon = ({ svg, className }: { svg: string; className?: string }) => <span className={className} style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: svg }} />;
const until = (to: number) => (to >= DAY_SECONDS ? "midnight" : formatTime(to));

// Fetched as soon as this chunk runs, so it is usually there by the first animation.
const featuresP = import("./features.ts").then((x) => x.default);
const features = () => featuresP;

function App({ c }: { c: Ctl }) {
  useMain(c);
  useEffect(() => { c.attach(); return () => c.detach(); }, [c]);
  useLayoutEffect(() => c.kick());
  const keys = (e: React.KeyboardEvent) => c.em?.onKey(c, e.nativeEvent);
  const h = c.header();
  const cls = ["card", c.msg || !c.base ? "empty" : "", c.canEdit ? "" : "ro", h.heating && !h.ov ? "heating" : ""].filter(Boolean).join(" ");
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={features}>
      <style>{css}</style>
      <div className={cls} onKeyDown={keys} style={{ "--orb": tempColor(h.target ?? 18) } as React.CSSProperties}>
        <Header c={c} />
        <p className="msg" role="status">{c.msg}</p>
        <Notice c={c} />
        <Stage c={c} />
        <Bar c={c} />
        <Sheet c={c} />
        <div className="sr" aria-live="assertive" ref={(e) => { c.el.sr = e; }} />
      </div>
      <Zoom c={c} />
      </LazyMotion>
    </MotionConfig>
  );
}

// ---------- the header ----------
function Header({ c }: { c: Ctl }) {
  useRing(c);
  const h = c.header();
  const r = c.rg;
  const rest = useTransform(r.on.mv, (v) => 1 - Math.min(1, clamp(v, 0, 1) * 1.6));
  const first = useRef(true);
  useEffect(() => { if (c.ready) first.current = false; });
  const p = c.canEdit && c.ready ? c.rm?.period(c, c.nowSec) : null;
  return (
    <>
      <header className="hero" role="status" aria-label={h.label}>
        <Dial c={c} segs={h.segs} room={h.room} />
        <div className="htxt">
          <h2>{c.config?.title ?? "Heating"}</h2>
          <motion.div className={`mode ${h.kind}`} style={{ opacity: rest }}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={h.mode} className="ico" dangerouslySetInnerHTML={{ __html: h.ov ? ICON.hand : h.heating ? ICON.flame : ICON.moon }}
                initial={first.current ? false : { scale: 0.4, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={spring(500, 0.55)} />
            </AnimatePresence>
            <span className="mt">{h.mode}</span>
          </motion.div>
          <motion.div className="tgt" style={{ opacity: rest }}><b>{h.tgt}</b><span className="until">{h.untilText}</span></motion.div>
          <Readout c={c} />
        </div>
      </header>
      {/* The heat grip for screen readers and keyboards: a native range is "adjustable" to VoiceOver
          and TalkBack (swipe up/down). It sits after the header: a button can't hold a control,
          and the header is a live region. */}
      <input type="range" className="vh heatnow" min={TEMP_MIN} max={TEMP_MAX} step={0.5} hidden={!p}
        value={p ? p.sp.temp : 20} aria-label="Heat to now, in today's schedule"
        aria-valuetext={p ? `${fmtTd(p.sp.temp)}, from ${formatTime(p.from)} until ${until(p.to)}` : undefined}
        onChange={(e) => c.rm?.heatSet(c, Number(e.target.value), c.nowSec)}
        onFocus={() => c.el.dial?.classList.add("kf")} onBlur={() => c.el.dial?.classList.remove("kf")} />
    </>
  );
}

/** Today's periods as pill arcs round the ring, the same colours and gaps as the day bars. */
function Arcs({ segs, hot, sweep }: { segs: { from: number; to: number; temp: number }[]; hot: number; sweep: boolean }) {
  const C = 2 * Math.PI * R, SW = 9, GAP = 2.2;
  const inset = segs.length > 1 ? (SW + GAP) / 2 : 0;
  return (
    <motion.g className="arcs" initial={sweep ? { opacity: 0, rotate: -60, scale: 0.86 } : false} animate={{ opacity: 1, rotate: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: [0.2, 0.9, 0.25, 1.18] }} style={{ originX: "50px", originY: "50px" }}>
      {segs.map((sg, i) => {
        const a0 = (sg.from / DAY_SECONDS) * C, len = ((sg.to - sg.from) / DAY_SECONDS) * C;
        return <circle key={i} r={R} cx={50} cy={50} className={i === hot ? "hot" : undefined} strokeLinecap={segs.length > 1 ? "round" : "butt"}
          style={{ strokeDasharray: `${Math.max(0.001, len - 2 * inset).toFixed(2)} ${C.toFixed(2)}`, strokeDashoffset: (-(a0 + inset)).toFixed(2), stroke: tempColor(sg.temp) }} />;
      })}
    </motion.g>
  );
}

function Dial({ c, segs, room }: { c: Ctl; segs: { from: number; to: number; temp: number }[]; room: number | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { c.el.dial = ref.current; c.bindDial(ref.current!); }, [c]);
  const r = c.rg;
  const hs = useTransform(r.hs.mv, (v) => clamp(v, 0, 1));
  const roomOp = useTransform(hs, (v) => 1 - v);
  const hubScale = useTransform(hs, (v) => 0.85 + 0.15 * v);
  const swept = useRef(false);
  const sweep = !swept.current && !!segs.length;
  useEffect(() => { if (segs.length) swept.current = true; });
  const scrubbing = r.mode === "scrub" || r.mode === "heat" || (r.mode === "key" && r.seg >= 0);
  const desc = c.ready ? `Today: ${daySegs(c.work, r.today).map((s) => `${fmtTd(s.temp)} until ${until(s.to)}`).join(", ")}.` : "";
  return (
    <div ref={ref} className={`dial${scrubbing ? " scrubbing" : ""}${r.mode === "heat" ? " heatgrip" : ""}`} role="button" tabIndex={0} aria-describedby="ringdesc"
      aria-label={`Today${c.canEdit ? ". Press to go to now" : ""}. Left and right arrows look through the day${c.canEdit ? "; up and down change the heat at the dot" : ""}.`}
      style={r.zm || r.zv ? { opacity: 0 } : undefined}>
      <span className="glow" />
      <motion.svg viewBox="0 0 100 100" aria-hidden="true" style={{ scale: r.s.mv }}>
        <circle className="track" r={R} cx={50} cy={50} />
        <Arcs segs={segs} hot={scrubbing ? r.seg : -1} sweep={sweep} />
        <circle className="nt" r={2.4} ref={(e) => { c.el.nt = e; }} />
        <g className="ringnow" ref={(e) => { c.el.ringnow = e; }}><circle className="nh" r={6.5} /><circle className="nd" r={4.5} /></g>
      </motion.svg>
      <motion.div className="roomt" aria-hidden="true" style={{ opacity: roomOp }}><b>{room !== undefined ? `${room.toFixed(1)}°` : "–"}</b><span>inside</span></motion.div>
      <span className="vh" id="ringdesc">{desc}</span>
      <motion.div className="hubv" aria-hidden="true" style={{ opacity: hs, scale: hubScale }}>
        <i className="up" /><b ref={(e) => { c.el.hubb = e; }}>{r.h ? fmtTd(r.h.q) : ""}</b><span>heat to</span><i className="dn" />
      </motion.div>
    </div>
  );
}

/** What the ring is showing (a time and its heat, or the heat being set) takes the header's place. */
function Readout({ c }: { c: Ctl }) {
  const r = c.rg, ro = r.ro;
  const on = r.on.mv;
  const opacity = useTransform(on, (v) => Math.max(0, v * 1.4 - 0.4));
  const y = useTransform(on, (v) => (1 - v) * 6);
  const visibility = useTransform(on, (v) => (v < 0.002 ? "hidden" : "visible"));
  return (
    <motion.div className={`scrub${r.hint ? " hint" : ""}`} aria-hidden="true" style={{ opacity, y, visibility }}>
      <div className="sat">{ro.sat}</div>
      <div className="sv"><b className="stemp" style={{ color: `color-mix(in srgb, ${ro.col || "var(--hc-fg)"} 85%, var(--hc-fg))` }}>{ro.temp}</b><span className="span">{ro.span}</span></div>
    </motion.div>
  );
}

/** The held dial, grown large over the page (touch). On release it goes back to the header dial,
 *  measured again at that moment, and leaves nothing over the page. */
function Zoom({ c }: { c: Ctl }) {
  useRing(c);
  const r = c.rg, zm = r.zm;
  const pop = useRef<HTMLDivElement>(null);
  if (zm && !r.zv) r.zv = true; // the header dial hides in the same frame the large one shows
  useLayoutEffect(() => { const p = pop.current; if (r.zv && p && !p.matches(":popover-open")) p.showPopover(); });
  if (!r.zv) return null;
  const done = () => {
    if (pop.current?.matches(":popover-open")) pop.current.hidePopover();
    r.zv = false;
    c.ring.bump();
  };
  const scrubbing = r.mode === "scrub" || r.mode === "heat";
  return (
    <div ref={pop} className={`zoom${(zm ?? r.zlast)?.grip === "heat" ? " heatgrip" : ""}${scrubbing ? " scrubbing" : ""}`} popover="manual" aria-hidden="true">
      <AnimatePresence custom={r.home} onExitComplete={done}>
        {zm && <motion.div key="bg" className="zbg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} />}
        {zm && <ZoomDial key="zr" c={c} zm={zm} />}
      </AnimatePresence>
    </div>
  );
}

function ZoomDial({ c, zm }: { c: Ctl; zm: NonNullable<Ctl["rg"]["zm"]> }) {
  const r = c.rg, ro = r.ro, D = zm.D, h = D / 2;
  const red = isReduced();
  useEffect(() => { r.zlast = zm; });
  const hrs = [0, 6, 12, 18].map((hr) => { const a = (hr / 24) * 2 * Math.PI; return <text key={hr} className="hr" x={(50 + 29 * Math.sin(a)).toFixed(1)} y={(50 - 29 * Math.cos(a)).toFixed(1)}>{String(hr).padStart(2, "0")}</text>; });
  const segs = c.ready ? daySegs(c.work, r.today) : [];
  return (
    <motion.div className="zr" style={{ width: D, height: D }}
      initial={{ x: zm.c0x - h, y: zm.c0y - h, scale: zm.s0, opacity: red ? 0 : 1 }}
      animate={{ x: zm.x - h, y: zm.y - h, scale: 1, opacity: 1 }}
      variants={{ home: (m: Ctl["rg"]["home"]) => ({ x: m.x - h, y: m.y - h, scale: m.s, opacity: red ? 0 : 1 }) }}
      exit="home" transition={spring(340, 0.8)}>
      <svg viewBox="0 0 100 100">
        <circle className="track" r={R} cx={50} cy={50} />
        <Arcs segs={segs} hot={r.mode === "scrub" || r.mode === "heat" ? r.seg : -1} sweep={false} />
        {hrs}
        <circle className="nt" r={1.6} ref={(e) => { c.el.znt = e; }} />
        <g className="ringnow" ref={(e) => { c.el.zringnow = e; }}><circle className="nh" r={4.4} /><circle className="nd" r={3} /></g>
      </svg>
      <motion.div className="zc" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.08, duration: 0.18 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
        <i className="up" /><div className="za">{ro.sat}</div>
        <b className="zt" ref={(e) => { c.el.zt = e; }} style={{ color: `color-mix(in srgb, ${ro.col || "var(--hc-fg)"} 85%, var(--hc-fg))` }}>{ro.temp}</b>
        <div className="zs">{ro.span}</div><i className="dn" />
      </motion.div>
    </motion.div>
  );
}

/** After the ring changed the heat: what changed, that nothing was sent, and the way to check it. */
function Notice({ c }: { c: Ctl }) {
  const n = c.notice && c.dirty() && c.mode === "week" ? c.notice : null;
  return (
    <AnimatePresence initial={false}>
      {n && (
        <motion.div key="notice" className="notice" role="status" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }} transition={{ ...spring(380, 1), delay: 0.12 }}>
          <div className="in">
            <motion.div key={n.id} className="tx" initial={{ opacity: 0.2, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={spring(420, 0.9)}>
              <b>{n.text}</b><small>Not sent yet. Preview shows what would change.</small>
            </motion.div>
            <button className="tb" onClick={() => c.undo()}>Undo</button>
            <button className="tb primary" onClick={() => void c.loadEdit().then((m) => m.openSheet(c, true))}>Preview</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- the week, and the day chart that grows out of it ----------
function Stage({ c }: { c: Ctl }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    c.el.stage = el;
    c.setWidth(el.clientWidth || 300);
    const ro = new ResizeObserver(() => c.setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [c]);
  const L = c.geo, inDay = c.mode === "day";
  const ui = useTransform(c.morph.mv, (p) => (isReduced() ? p : clamp((p - 0.15) / 0.85, 0, 1)));
  const navY = useTransform(ui, (v) => (1 - v) * -10);
  const inspY = useTransform(ui, (v) => (1 - v) * 14);
  const vis = useTransform(ui, (v) => (v < 0.002 && !inDay ? "hidden" : "visible"));
  const legendOp = useTransform(c.morph.mv, (p) => 1 - Math.min(1, p * 2));
  return (
    <div className="stage" ref={ref} style={{ height: L.stageH }}>
      <div className="week" role="list" aria-label="Week schedule">
        {Array.from({ length: 7 }, (_, d) => <Row key={d} c={c} d={d} />)}
      </div>
      <motion.div className="legend" aria-hidden="true" style={{ top: 7 * L.rowH + 6, height: 20, opacity: legendOp }}>
        <span>cooler</span><span className="grad" style={{ background: `linear-gradient(90deg,${[15, 17, 19, 21, 23].map((t) => tempColor(t)).join(",")})` }} /><span>warmer</span><span className="hint">Tap a day</span>
      </motion.div>
      <Plot c={c} />
      <div className="hit" aria-hidden="true" ref={useBind(c, false)} style={{ left: 0, top: L.navH, width: L.W, height: L.P.y1 + 22 - L.navH, pointerEvents: inDay ? "auto" : "none" }} />
      <div className="axis" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <span key={i} ref={(e) => { (c.el.axis ??= [])[i] = e; }}>{String(i * 3).padStart(2, "0")}</span>)}
      </div>
      <Handles c={c} />
      <div className="tip" aria-hidden="true" ref={(e) => { c.el.tip = e; }} />
      <motion.div className="nav" style={{ opacity: ui, y: navY, visibility: vis, pointerEvents: inDay ? "auto" : "none" }}>
        <button className="ib back" aria-label="Back to week" ref={(e) => { c.el.back = e; }} onClick={() => c.closeDay()}><Icon svg={ICON.back} /><span>Week</span></button>
        <div className="titles" aria-live="polite" ref={useBind(c, false, true, (e) => { c.el.titles = e; })}>
          {DAY_NAMES.map((n, d) => <span key={d} ref={(e) => { (c.el.title ??= [])[d] = e; }}>{n}</span>)}
        </div>
        <button className="ib prev" aria-label="Previous day" onClick={() => c.stepDay(-1)}><Icon svg={ICON.prev} /></button>
        <button className="ib next" aria-label="Next day" onClick={() => c.stepDay(1)}><Icon svg={ICON.next} /></button>
      </motion.div>
      <motion.div className="insp" inert={!inDay} style={{ top: L.inspY, opacity: ui, y: inspY, visibility: vis, pointerEvents: inDay ? "auto" : "none" }}>
        <Inspector c={c} />
      </motion.div>
    </div>
  );
}

/** Native pointer listeners for a chart surface (touchmove must be cancellable; React's are passive). */
function useBind(c: Ctl, handles: boolean, titles = false, also?: (e: HTMLElement) => void) {
  const bound = useRef<HTMLElement | null>(null);
  return (e: HTMLElement | null) => {
    if (!e || bound.current === e) return;
    bound.current = e;
    also?.(e);
    c.bindChart(e, handles, titles);
  };
}

function Row({ c, d }: { c: Ctl; d: number }) {
  const L = c.geo;
  const isA = d === c.active, inDay = c.mode === "day";
  const y = useTransform([c.rowDir[d].mv, c.morph.mv], ([dir, p]: number[]) => (isReduced() ? 0 : dir * 30 * p));
  const opacity = useTransform(c.morph.mv, (p) => (isA ? 1 - Math.min(1, p * 3) : 1 - Math.min(1, p * 1.6)));
  const visibility = useTransform(opacity, (o) => (o < 0.002 ? "hidden" : "visible"));
  if (!c.ready) return null;
  const changed = changedDays(c.base!, c.work)[d];
  const sr = c.stripRect(0), w = sr.x1 - sr.x0, h = sr.y1 - sr.y0;
  const wm = c.nowWeekMinute();
  let inner = `<defs><clipPath id="rc${d}"><rect width="${w}" height="${h}" rx="8"/></clipPath></defs><g clip-path="url(#rc${d})">${stripSVG(daySegs(c.work, d), w, h, true)}</g>`;
  if (Math.floor(wm / 1440) === d) {
    const x = (((wm % 1440) * 60) / DAY_SECONDS) * w;
    inner += `<g class="nowmark"><line x1="${x}" x2="${x}" y1="-2" y2="${h + 2}" class="nh"/><line x1="${x}" x2="${x}" y1="-2" y2="${h + 2}" class="nl"/><circle cx="${x}" cy="-3" r="3.5" class="nd"/></g>`;
  }
  const n = c.work[d].length;
  return (
    <motion.button className={`row${d === Math.floor(wm / 1440) ? " today" : ""}${changed ? " changed" : ""}`} role="listitem"
      ref={(e) => { (c.el.rows ??= [])[d] = e; }}
      aria-label={`${DAY_NAMES[d]}, ${n} setpoint${n === 1 ? "" : "s"}${changed ? ", changed" : ""}.${c.canEdit ? " Open to edit." : ""}`}
      aria-disabled={!c.canEdit} onClick={() => c.openDay(d)}
      style={{ top: d * L.rowH, height: L.rowH, y, opacity, visibility, pointerEvents: inDay ? "none" : "auto" }}>
      <span className="press" /><span className="lbl"><span className="nm">{DAY_SHORT[d]}</span><span className="dot" /></span>
      <svg width={w} height={h} style={{ left: sr.x0, top: (L.rowH - h) / 2 }} dangerouslySetInnerHTML={{ __html: inner }} />
    </motion.button>
  );
}

function Plot({ c }: { c: Ctl }) {
  const L = c.geo;
  const slots = useRef<SVGGElement>(null), defs = useRef<SVGDefsElement>(null);
  useLayoutEffect(() => c.buildSlots(slots.current!, defs.current!), [c]);
  const reg = (k: string) => (e: Element | null) => { c.el[k] = e; };
  return (
    <svg className="plot" aria-hidden="true" width={L.W} height={L.stageH} ref={reg("plot")}>
      <defs>
        <clipPath id="clip"><rect className="cliprect" ref={reg("cliprect")} /></clipPath>
        <linearGradient id="sky" className="skyg" gradientUnits="userSpaceOnUse" spreadMethod="repeat" ref={reg("skyg")}>
          {([[0, "night"], [0.21, "night"], [0.3, "dawn"], [0.42, "day"], [0.68, "day"], [0.79, "dusk"], [0.9, "night"], [1, "night"]] as const).map(([o, k], i) => <stop key={i} offset={o} className={`s-${k}`} />)}
        </linearGradient>
      </defs>
      <defs ref={defs} />
      <rect className="plotbg" ref={reg("plotbg")} />
      <rect className="sky" fill="url(#sky)" ref={reg("sky")} />
      <g clipPath="url(#clip)"><path className="grid" ref={reg("grid")} /><g className="slots" ref={slots} /><path className="guide" ref={reg("guide")} /></g>
    </svg>
  );
}

/** One focusable slider per setpoint of the open day; the controller places and labels them each frame. */
function Handles({ c }: { c: Ctl }) {
  const vs = [...c.vis.values()];
  return (
    <div className="handles" role="group" aria-label="Setpoints" ref={useBind(c, true)}>
      {vs.map((v) => {
        const sp = c.work[v.day]?.find((s) => s.uid === v.uid);
        return (
          <button key={v.uid} className="h" role="slider" aria-valuemin={TEMP_MIN} aria-valuemax={TEMP_MAX} style={{ visibility: "hidden" }}
            aria-valuenow={sp?.temp} aria-valuetext={sp ? `From ${formatTime(sp.time)}, ${fmtTd(sp.temp)}` : undefined}
            aria-label={`${DAY_NAMES[v.day]} setpoint. Up and down change temperature, left and right change time, Delete removes.`}
            tabIndex={c.mode === "day" && v.day === c.active && !v.ghost ? 0 : -1}
            ref={(e) => { v.el = e; if (!e) v.lastShown = undefined; }}
            onFocus={() => { if (c.mode === "day" && v.day === c.active && c.selected !== v.uid) c.select(v.uid, false); }}>
            <span className="dot" ref={(e) => { v.dotEl = e; if (!e) { v.lastLabel = v.lastColor = undefined; } }} />
          </button>
        );
      })}
    </div>
  );
}

function Inspector({ c }: { c: Ctl }) {
  const sp = c.selectedSP();
  const em = c.em;
  const act = (f: (m: NonNullable<Ctl["em"]>) => void) => () => { if (em) f(em); };
  const g = sp && c.g.kind !== "none" && c.g.uid === sp.uid ? c.g : null;
  const time = sp ? (g?.kind === "time" ? g.q : sp.time) : 0;
  const temp = sp ? (g?.kind === "temp" ? g.q : sp.temp) : 0;
  const [lo, hi] = sp ? c.bounds(c.active, sp.uid) : [0, 0];
  const t = spring(420, 0.9);
  return (
    <>
      <motion.div className="layer empty" inert={!!sp} initial={false} animate={sp ? { opacity: 0, y: -8, visibility: "hidden" } : { opacity: 1, y: 0, visibility: "visible" }} transition={t}>
        <div className="r1"><span className="hinttext">Tap a point to edit it. Drag it sideways to move it. Hold the chart to add a point.</span></div>
        <div className="r2">
          <button className="tb add0" onClick={act((m) => m.addPoint(c))}><Icon svg={ICON.plus} />Add point</button>
          <button className="tb list" aria-label="Edit as a list" aria-haspopup="dialog" ref={(e) => { c.el.list = e; }} disabled={c.dirty()}
            title={c.dirty() ? "Preview or discard changes first" : "Edit as a list"} onClick={() => void c.openListEditor()}><Icon svg={ICON.edit} />List</button>
        </div>
      </motion.div>
      <motion.div className="layer selp" inert={!sp} initial={false} animate={sp ? { opacity: 1, y: 0, visibility: "visible" } : { opacity: 0, y: 8, visibility: "hidden" }} transition={t}>
        <div className="r1">
          <div className="stepper">
            <button className="ib tminus" aria-label="15 minutes earlier" disabled={time <= lo} onClick={act((m) => m.nudge(c, "time", -1))}><Icon svg={ICON.minus} /></button>
            <span className="val tval">{sp ? formatTime(time) : ""}<small>from</small></span>
            <button className="ib tplus" aria-label="15 minutes later" disabled={time >= hi} onClick={act((m) => m.nudge(c, "time", 1))}><Icon svg={ICON.plus} /></button>
          </div>
          <div className="stepper">
            <button className="ib cminus" aria-label="Half a degree cooler" disabled={temp <= TEMP_MIN} onClick={act((m) => m.nudge(c, "temp", -1))}><Icon svg={ICON.minus} /></button>
            <span className="val cval">{sp ? fmtTd(temp) : ""}<small>heat to</small></span>
            <button className="ib cplus" aria-label="Half a degree warmer" disabled={temp >= TEMP_MAX} onClick={act((m) => m.nudge(c, "temp", 1))}><Icon svg={ICON.plus} /></button>
          </div>
        </div>
        <div className="r2">
          <button className="ib pp" aria-label="Previous point" onClick={act((m) => m.selectSibling(c, -1))}><Icon svg={ICON.prev} /></button>
          <button className="tb del" onClick={act((m) => m.deleteSelected(c))}><Icon svg={ICON.trash} />Delete</button>
          <button className="tb add" onClick={act((m) => m.addPoint(c))}><Icon svg={ICON.plus} />Add</button>
          <button className="ib np" aria-label="Next point" onClick={act((m) => m.selectSibling(c, 1))}><Icon svg={ICON.next} /></button>
        </div>
      </motion.div>
    </>
  );
}

// ---------- changes ----------
function Bar({ c }: { c: Ctl }) {
  const n = c.ready ? preview(c.base!, c.work).changes.length : 0;
  return (
    <div className={`bar${n ? " dirty" : ""}`}>
      <span className="count" aria-live="polite">
        <motion.span key={n} style={{ display: "block", transformOrigin: "0 50%" }} initial={c.ready ? { scale: 1.08 } : false} animate={{ scale: 1 }} transition={spring(500, 0.45)}>
          {n ? <><b>{n}</b> change{n === 1 ? "" : "s"}<small>not sent yet</small></> : <>All saved<small>tap a day to edit</small></>}
        </motion.span>
      </span>
      <button className="tb undo" disabled={!c.undoStack.length} onClick={() => c.undo()}>Undo</button>
      <button className="tb primary prevw" disabled={!n} ref={(e) => { c.el.prevw = e; }} onClick={() => void c.loadEdit().then((m) => m.openSheet(c, true))}>Preview</button>
    </div>
  );
}

function Sheet({ c }: { c: Ctl }) {
  const close = () => c.em?.openSheet(c, false);
  const red = isReduced();
  return (
    <AnimatePresence>
      {c.sheet && <motion.div key="scrim" className="scrim" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={spring(380, 1)} />}
      {c.sheet && (
        <motion.div key="sheet" className="sheet" role="dialog" aria-modal="true" aria-label="Preview of changes" ref={(e) => { c.el.sheet = e; }}
          initial={{ opacity: 0, y: red ? 6 : 24, scale: red ? 0.98 : 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: red ? 6 : 24, scale: red ? 0.98 : 0.6 }} transition={spring(380, 0.84)}>
          <h3>Your changes</h3>
          <div className="note">Preview only. Nothing is sent to the thermostat.</div>
          <div className="body"><SheetBody c={c} /></div>
          <div className="acts"><button className="tb discard" onClick={() => c.em && c.em.discardAll(c)}>Discard all</button><button className="tb primary done" onClick={close}>Done</button></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SheetBody({ c }: { c: Ctl }) {
  if (!c.base) return null;
  const p = preview(c.base, c.work);
  const baseW = weekFrom(c.base);
  const changed = changedDays(c.base, c.work);
  const strip = (w: Week, d: number, cls: string) => <svg className={cls} viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: stripSVG(daySegs(w, d), 240, 12, false, 1.2) }} />;
  const days = changed.map((ch, d) => ch && <div className="ba" key={d}><span className="bd">{DAY_SHORT[d]}</span><div className="bs">{strip(baseW, d, "was")}{strip(c.work, d, "will")}</div></div>).filter(Boolean);
  const v = c.svc;
  let svc: ReactNode;
  if (!v) svc = <details><summary>Changes ({p.ops.length} op{p.ops.length === 1 ? "" : "s"})</summary><pre>{JSON.stringify({ changes: p.ops }, null, 1)}</pre></details>;
  else if (v.state === "loading") svc = <p className="st" role="status">Asking Home Assistant to prepare the request…</p>;
  else if (v.state === "error") svc = <p className="st err" role="alert">Preview failed: {v.msg ?? ""}</p>;
  else if (v.res?.stale) svc = <><p className="st warn" role="status">The schedule on the thermostat changed since you started editing. Nothing was applied or sent.</p><p><button className="tb primary over" onClick={() => c.em?.startOver(c)}>Start over from the latest schedule</button></p></>;
  else {
    const r = v.res ?? {};
    const server = [...((r.changed_entries as string[]) ?? [])].sort();
    const local = p.changes.map((x) => `${x.day}/${x.key}`).sort();
    const match = JSON.stringify(server) === JSON.stringify(local);
    let body = String(r.would_send?.body ?? "");
    try { body = JSON.stringify(JSON.parse(body), null, 1); } catch { /* keep raw */ }
    svc = (
      <>
        <p className="st ok" role="status">Preview only: nothing was sent to the thermostat.</p>
        <p className={`st ${match ? "ok" : "warn"}`}>{match
          ? `Every other entry is byte-identical to the current schedule (${server.length} entr${server.length === 1 ? "y" : "ies"} changed).`
          : `Check failed: the integration reports changes to ${server.join(", ") || "nothing"}, but you edited ${local.join(", ")}.`}</p>
        <details><summary>Request that would be sent</summary><p className="st">{`${r.would_send?.method} ${r.would_send?.path} · ${r.would_send_bytes} bytes · sha256 ${String(r.would_send_sha256).slice(0, 12)}…`}</p><pre>{body}</pre></details>
      </>
    );
  }
  return (
    <>
      {p.error && <p className="st err">{p.error}</p>}
      {days.length > 0 && <><div className="bal">Before, then after</div>{days}</>}
      <ul>{p.changes.length ? p.changes.map((x, i) => <li key={i}>{x.text}</li>) : <li>No changes</li>}</ul>
      {svc}
    </>
  );
}

