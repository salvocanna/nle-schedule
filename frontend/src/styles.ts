export const css = `
:host {
  display: block;
  --hc-bg: var(--ha-card-background, var(--card-background-color, #fff));
  --hc-fg: var(--primary-text-color, #1c1c1e);
  --hc-fg2: var(--secondary-text-color, #6b6b70);
  --hc-line: var(--divider-color, rgba(127,127,127,.22));
  --hc-accent: var(--primary-color, #03a9f4);
  --hc-heat: var(--state-climate-heat-color, #ff8100);
  --hc-radius: var(--ha-card-border-radius, 12px);
  --hc-soft: color-mix(in srgb, var(--hc-fg) 6%, transparent);
  --hc-soft2: color-mix(in srgb, var(--hc-fg) 11%, transparent);
  font-family: var(--paper-font-body1_-_font-family, var(--ha-font-family-body, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif));
  color: var(--hc-fg);
  -webkit-tap-highlight-color: transparent;
}
* { box-sizing: border-box; }
.card {
  background: var(--hc-bg);
  border-radius: var(--hc-radius);
  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--hc-line));
  box-shadow: var(--ha-card-box-shadow, none);
  padding: 12px 12px 8px;
  position: relative;
  container-type: inline-size;
  overflow: hidden;
}
/* a soft wash of the current target's colour behind the header */
.card::before {
  content: ""; position: absolute; left: -70px; top: -80px; width: 300px; height: 260px; pointer-events: none;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--orb, #f0a050) 22%, transparent), transparent);
  transition: background .8s;
}
/* heading (from s2): a 24-hour ring of today's schedule, room temperature inside, status beside */
.hero { position: relative; display: flex; align-items: center; gap: 14px; padding: 2px 4px 4px; margin-bottom: 8px; }
.dial { position: relative; flex: 0 0 auto; width: 92px; height: 92px; border-radius: 50%; outline: none; }
.dial:focus-visible { box-shadow: 0 0 0 2px var(--hc-accent); }
.dial svg { position: relative; width: 100%; height: 100%; overflow: visible; }
.dial .track { fill: none; stroke: color-mix(in srgb, var(--hc-fg) 8%, transparent); stroke-width: 9; }
.arcs { transform-origin: 50px 50px; transform-box: view-box; }
.arcs circle { fill: none; stroke-width: 9; transform: rotate(-90deg); transform-origin: 50px 50px; transform-box: view-box;
  transition: stroke-dasharray .45s cubic-bezier(.2,.9,.25,1.12), stroke-dashoffset .45s cubic-bezier(.2,.9,.25,1.12), stroke .45s, opacity .3s; }
.ringnow .nh { fill: var(--hc-bg); }
.ringnow .nd { fill: var(--hc-fg); stroke: var(--hc-bg); stroke-width: 2; }
.dial .glow { position: absolute; inset: -10px; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--orb, #f0a050) 40%, transparent) 55%, transparent); opacity: 0; will-change: transform, opacity; }
.heating .dial .glow { animation: breathe 2.6s ease-in-out infinite; }
@keyframes breathe { 0%,100% { transform: scale(.92); opacity: .3; } 50% { transform: scale(1.06); opacity: .85; } }
.roomt { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; pointer-events: none; }
.roomt b { font-size: 21px; font-weight: 600; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.roomt span { font-size: 10px; color: var(--hc-fg2); margin-top: 3px; text-transform: uppercase; letter-spacing: .08em; }
.htxt { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.hero h2 { font-size: 13px; color: var(--hc-fg2); font-weight: 500; letter-spacing: .02em; margin: 0; line-height: 1.2; }
.mode { display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 500; }
.mode .ico { display: grid; place-items: center; width: 18px; height: 18px; flex: none; }
.mode svg { width: 18px; height: 18px; fill: currentColor; }
.mode.heat { color: color-mix(in srgb, var(--orb) 85%, var(--hc-fg)); }
.mode.heat svg { transform-origin: 50% 90%; animation: flicker 1.6s ease-in-out infinite; }
.mode.ovr { color: var(--hc-accent); }
.mode.hold svg { opacity: .8; }
@keyframes flicker { 0%,100% { transform: scale(1) rotate(-2deg); } 35% { transform: scale(1.08,.94) rotate(2deg); } 70% { transform: scale(.95,1.07) rotate(-1deg); } }
.tgt { display: flex; align-items: baseline; flex-wrap: wrap; column-gap: 8px; }
.tgt b { font-size: 30px; font-weight: 600; letter-spacing: -.03em; line-height: 1.05; font-variant-numeric: tabular-nums; color: color-mix(in srgb, var(--orb, #f0a050) 85%, var(--hc-fg)); transition: color .45s; }
.until { font-size: 12.5px; color: var(--hc-fg2); font-variant-numeric: tabular-nums; }
@container (max-width: 330px) { .dial { width: 80px; height: 80px; } .hero { gap: 10px; } .tgt b { font-size: 26px; } .roomt b { font-size: 17px; } .roomt span { font-size: 8.5px; } }

.stage { position: relative; touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }

/* ---------- week ---------- */
.week { position: absolute; inset: 0 0 auto 0; }
.row {
  position: absolute; left: 0; right: 0; display: block; padding: 0; margin: 0;
  border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
  border-radius: 10px; will-change: transform, opacity;
  touch-action: pan-y;
}
.row:focus-visible { outline: 2px solid var(--hc-accent); outline-offset: -2px; }
.row .lbl { position: absolute; left: 0; top: 0; bottom: 0; display: flex; align-items: center; gap: 3px; font-size: .85rem; font-weight: 500; color: var(--hc-fg2); }
.row .nm { padding: 3px 6px; border-radius: 99px; }
.row.today .nm { color: var(--hc-accent); background: color-mix(in srgb, var(--hc-accent) 15%, transparent); font-weight: 650; }
.row .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--hc-accent); transform: scale(0); transition: transform .35s cubic-bezier(.3,1.7,.5,1); margin-left: -2px; }
.row:hover:not(:active) svg { filter: saturate(1.15); }
.nowmark .nh { stroke: var(--hc-bg); stroke-width: 5; stroke-linecap: round; }
.nowmark .nl { stroke: var(--hc-fg); stroke-width: 2; stroke-linecap: round; }
.nowmark .nd { fill: var(--hc-fg); stroke: var(--hc-bg); stroke-width: 2; }
.row.changed .dot { transform: scale(1); }
.row svg { position: absolute; overflow: visible; pointer-events: none; }
.row .press { position: absolute; inset: 2px 0; border-radius: 10px; background: var(--hc-soft); opacity: 0; transition: opacity .18s; }
.row:active .press { opacity: 1; transition: none; }
.legend { position: absolute; left: 46px; right: 4px; display: flex; align-items: center; gap: 8px; font-size: .75rem; color: var(--hc-fg2); will-change: opacity; }
.legend .grad { flex: 1; height: 6px; border-radius: 3px; max-width: 160px; }
.legend .hint { margin-left: auto; }

/* ---------- day ---------- */
svg.plot { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
.slots path:not(.line) { shape-rendering: crispEdges; }
.plotbg { fill: var(--hc-soft); }
.s-night { stop-color: color-mix(in srgb, #5866b8 20%, var(--hc-bg)); }
.s-dawn { stop-color: color-mix(in srgb, #f2a074 22%, var(--hc-bg)); }
.s-day { stop-color: color-mix(in srgb, #8cc8f2 17%, var(--hc-bg)); }
.s-dusk { stop-color: color-mix(in srgb, #e68aa0 20%, var(--hc-bg)); }
.grid { stroke: var(--hc-line); stroke-width: 1; fill: none; stroke-dasharray: 2 4; }
.halo { fill: none; stroke: var(--hc-bg); stroke-width: 6.5; stroke-linejoin: round; stroke-linecap: round; opacity: .9; }
.line { fill: none; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.nowl { stroke: var(--hc-fg); stroke-width: 1.25; stroke-dasharray: 2 3; opacity: .7; }
.nowdot { fill: var(--hc-fg); stroke: var(--hc-bg); stroke-width: 2; }
.guide { fill: none; stroke: var(--hc-fg); stroke-width: 1.25; stroke-dasharray: 3 3; opacity: 0; }
.ripple { position: absolute; width: 80px; height: 80px; border-radius: 50%; pointer-events: none; border: 2px solid var(--hc-fg); opacity: 0; }
.hit { position: absolute; touch-action: pan-y; }
.handles { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.h {
  position: absolute; left: 0; top: 0; width: 44px; height: 44px; margin: 0; padding: 0;
  border: 0; background: none; color: #18181a; font: inherit; pointer-events: none;
  will-change: transform, opacity; touch-action: none; outline: none;
}
.h.sel { pointer-events: auto; z-index: 2; }
.h .dot {
  position: absolute; left: 7px; top: 7px; width: 30px; height: 30px; border-radius: 50%;
  display: grid; place-items: center; font-size: 11.5px; font-weight: 600; letter-spacing: -.3px;
  font-variant-numeric: tabular-nums; will-change: transform;
  background-image: radial-gradient(circle at 34% 26%, rgba(255,255,255,.6), rgba(255,255,255,0) 58%);
  box-shadow: 0 0 0 2px var(--hc-bg), 0 2px 6px color-mix(in srgb, var(--c, #888) 55%, rgba(0,0,0,.35));
}
.h.sel .dot { box-shadow: 0 0 0 2px var(--hc-bg), 0 0 0 4.5px var(--hc-fg), 0 6px 20px color-mix(in srgb, var(--c, #888) 70%, transparent); }
.h:focus-visible .dot { box-shadow: 0 0 0 2px var(--hc-bg), 0 0 0 4.5px var(--hc-accent); }
.tip {
  position: absolute; left: 0; top: 0; pointer-events: none; white-space: nowrap;
  background: var(--hc-fg); color: var(--hc-bg); border-radius: 99px; padding: 3px 10px; box-shadow: 0 4px 14px rgba(0,0,0,.18);
  font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; will-change: transform, opacity;
}
.axis { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
.axis span { position: absolute; left: 0; top: 0; font-size: 11px; color: var(--hc-fg2); font-variant-numeric: tabular-nums; will-change: transform, opacity; white-space: nowrap; }
.nav { position: absolute; left: 0; right: 0; top: 0; height: 48px; display: flex; align-items: center; will-change: opacity, transform; }
.titles { position: relative; flex: 1; height: 48px; overflow: hidden; touch-action: pan-y; }
.titles span { position: absolute; left: 50%; top: 50%; font-size: 1.05rem; font-weight: 600; white-space: nowrap; will-change: transform, opacity; }
button.ib {
  min-width: 44px; height: 44px; border: 0; border-radius: 12px; background: none; color: inherit; font: inherit;
  display: inline-grid; place-items: center; cursor: pointer; padding: 0 8px; touch-action: manipulation;
}
button.ib:active { background: var(--hc-soft2); }
button.ib:focus-visible, button.tb:focus-visible { outline: 2px solid var(--hc-accent); outline-offset: 1px; }
button.ib[disabled], button.tb[disabled] { opacity: .35; pointer-events: none; }
.ib svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.back { gap: 2px; display: inline-flex !important; align-items: center; font-size: .9rem; color: var(--hc-fg2); padding-left: 2px !important; }

.insp { position: absolute; left: 0; right: 0; height: 100px; }
.layer { position: absolute; inset: 0; display: grid; grid-template-rows: 48px 48px; gap: 4px; will-change: opacity, transform; }
.r1, .r2 { display: flex; align-items: center; gap: 8px; }
.stepper { flex: 1; display: flex; align-items: center; border-radius: 16px; background: var(--hc-soft); min-width: 0; }
.stepper .val { flex: 1; text-align: center; font-variant-numeric: tabular-nums; font-weight: 600; font-size: 1.02rem; min-width: 0; }
.stepper .val small { display: block; font-size: .68rem; color: var(--hc-fg2); font-weight: 500; margin-top: -2px; }
button.tb {
  height: 44px; border: 0; border-radius: 12px; background: var(--hc-soft); color: inherit; font: inherit; font-size: .9rem;
  padding: 0 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: 1; touch-action: manipulation;
}
button.tb:active { background: var(--hc-soft2); }
button.tb svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.hinttext { color: var(--hc-fg2); font-size: .85rem; line-height: 1.25; padding: 0 4px; }

/* ---------- changes bar & sheet ---------- */
.bar { display: flex; align-items: center; gap: 8px; margin-top: 6px; min-height: 48px; border-top: 1px solid var(--hc-line); padding-top: 4px; }
.bar .count { flex: 1; font-size: .9rem; color: var(--hc-fg); font-variant-numeric: tabular-nums; transform-origin: 0 50%; line-height: 1.15; }
.bar .count b { font-weight: 650; }
.bar .count small { display: block; font-size: .72rem; color: var(--hc-fg2); }
.bar button.tb { flex: 0 0 auto; }
.bar .primary { background: var(--hc-accent); color: var(--text-primary-color, #fff); font-weight: 600; transition: box-shadow .4s; }
.bar.dirty .primary { box-shadow: 0 6px 18px color-mix(in srgb, var(--hc-accent) 45%, transparent); }
.sheet {
  position: absolute; left: 8px; right: 8px; bottom: 8px; max-height: calc(100% - 16px);
  background: var(--hc-bg); border-radius: 16px; border: 1px solid var(--hc-line);
  box-shadow: 0 12px 40px rgba(0,0,0,.28); display: flex; flex-direction: column; overflow: hidden;
  transform-origin: 85% 100%; will-change: transform, opacity; z-index: 6;
}
.scrim { position: absolute; inset: 0; z-index: 5; background: rgba(0,0,0,.28); will-change: opacity; }
.sheet h3 { margin: 0; font-size: 1rem; font-weight: 600; padding: 14px 16px 4px; }
.sheet .note { font-size: .78rem; color: var(--hc-fg2); padding: 0 16px 8px; }
.sheet .body { overflow: auto; padding: 0 16px; flex: 1; overscroll-behavior: contain; }
.sheet ul { list-style: none; margin: 0 0 10px; padding: 0; }
.sheet li { font-size: .9rem; padding: 7px 0; border-bottom: 1px solid var(--hc-line); font-variant-numeric: tabular-nums; }
.bal { font-size: .68rem; color: var(--hc-fg2); text-transform: uppercase; letter-spacing: .6px; margin: 4px 0 2px 38px; }
.ba { display: grid; grid-template-columns: 38px 1fr; align-items: center; padding: 5px 0; }
.ba .bd { font-size: .85rem; font-weight: 600; }
.ba .bs { display: grid; gap: 3px; }
.ba svg { width: 100%; height: 12px; display: block; }
.ba svg.was { opacity: .5; height: 8px; }
.sheet details { margin: 0 0 12px; }
.sheet summary { font-size: .8rem; color: var(--hc-fg2); cursor: pointer; padding: 6px 0; }
.sheet pre { font-size: .72rem; background: var(--hc-soft); border-radius: 10px; padding: 10px; overflow: auto; margin: 0 0 12px; }
.sheet .acts { display: flex; gap: 8px; padding: 10px 16px 14px; }
.sheet h3 { font-size: 1.05rem; }
@media (prefers-reduced-motion: reduce) { .heating .dial .glow, .mode.heat svg { animation: none; } .heating .dial .glow { opacity: .6; } .arcs circle, .tgt b { transition: none; } }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* production additions: list-editor button, empty/message state, read-only, service result lines */
.card.ro .bar, .card.ro .legend .hint { display: none; }
.card.ro .row { cursor: default; }
.msg { display: none; margin: 4px 4px 10px; color: var(--hc-fg2); font-size: .9rem; }
.card.empty .msg { display: block; }
.card.empty .stage, .card.empty .bar, .card.empty .hero { display: none; }
.sheet .st { font-size: .82rem; margin: 0 0 10px; line-height: 1.35; }
.sheet .st.ok { color: var(--success-color, #2e7d32); }
.sheet .st.warn, .sheet .st.err { color: var(--error-color, #c62828); }
.sheet .over { margin-bottom: 10px; }

/* ---------- the ring as a control, and its large dial ---------- */
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap} .dial{cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none} .dial svg{will-change:transform} .dial .nt{fill: none;stroke: var(--hc-fg);stroke-width: 1.4;opacity: 0;} .arcs circle.hot{stroke-width: 13;} .dial.scrubbing .arcs circle:not(.hot){opacity: .32 !important;} .scrub{position: absolute;left: 0;right: 0;bottom: 0;top: 19px;display: flex;flex-direction: column;justify-content: center;gap: 1px;visibility: hidden;pointer-events: none;will-change: transform, opacity;} .scrub .sat{font-size: 15px;font-weight: 500;font-variant-numeric: tabular-nums;} .scrub .sv{display: flex;align-items: baseline;column-gap: 8px;flex-wrap: wrap;} .scrub .stemp{font-size: 30px;font-weight: 600;letter-spacing: -.03em;line-height: 1.05;font-variant-numeric: tabular-nums;} .scrub .span{font-size: 12.5px;color: var(--hc-fg2);font-variant-numeric: tabular-nums;} .scrub.hint .sv{display: none;} .scrub.hint .sat{font-size: 13px;color: var(--hc-fg2);line-height: 1.3;} .arcs circle{transition-property: stroke-dasharray, stroke-dashoffset, stroke, opacity, stroke-width;} @container (max-width: 330px){.scrub .stemp{font-size: 26px;}} @media (prefers-reduced-motion: reduce){.arcs circle{transition: none;}}
.hubv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;pointer-events:none;opacity:0;will-change:transform,opacity}
.hubv b{font-size:21px;font-weight:650;letter-spacing:-.03em;font-variant-numeric:tabular-nums;will-change:transform}
.hubv span{font-size:9px;color:var(--hc-fg2);margin-top:3px;text-transform:uppercase;letter-spacing:.08em}
.hubv i{position:absolute;left:50%;width:0;height:0;margin-left:-4px;border:4px solid transparent;opacity:.55}
.hubv i.up{top:22%;border-bottom-color:var(--hc-fg);border-top:0}.hubv i.dn{bottom:22%;border-top-color:var(--hc-fg);border-bottom:0}
.roomt{will-change:opacity}
.dial.heatgrip .arcs circle.hot{transition:none}
.dial.kf{box-shadow:0 0 0 2px var(--hc-accent)}
@container (max-width: 330px){.hubv b{font-size:17px}.hubv span{font-size:8px}}
.zoom{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;color:var(--hc-fg)}
.zoom:not(:popover-open){display:none}
.zbg{position:absolute;inset:0;background:color-mix(in srgb,var(--hc-bg) 80%,transparent);opacity:0;will-change:opacity}
.zr{position:absolute;left:0;top:0;border-radius:50%;background:var(--hc-bg);box-shadow:0 14px 44px rgba(0,0,0,.28),0 0 0 1px var(--hc-line);transform-origin:50% 50%;will-change:transform}
.zr svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.zr .track{fill:none;stroke:color-mix(in srgb,var(--hc-fg) 8%,transparent);stroke-width:9}
.zr .hr{font-size:4.3px;fill:var(--hc-fg2);text-anchor:middle;dominant-baseline:central;font-variant-numeric:tabular-nums}
.zoom.scrubbing .arcs circle:not(.hot){opacity:.32 !important}
.zoom.heatgrip .arcs circle.hot{transition:none}
.zc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.1;opacity:0}
.za{font-size:15px;font-weight:500;font-variant-numeric:tabular-nums;max-width:62%}
.zt{font-size:56px;font-weight:650;letter-spacing:-.04em;line-height:1;margin:4px 0 3px;font-variant-numeric:tabular-nums;will-change:transform}
.zs{font-size:13.5px;color:var(--hc-fg2);font-variant-numeric:tabular-nums;max-width:62%}
.zc i{width:0;height:0;border:7px solid transparent;opacity:0;margin:6px 0}
.zoom.heatgrip .zc i{opacity:.5}
.zc i.up{border-bottom-color:var(--hc-fg);border-top:0}.zc i.dn{border-top-color:var(--hc-fg);border-bottom:0}
/* ---------- the notice under the header after a change made on the ring ---------- */
.notice { overflow: hidden; }
.notice .in { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; padding: 8px 8px 8px 12px; border-radius: 12px; background: color-mix(in srgb, var(--hc-accent) 10%, transparent); }
.notice .tx { flex: 1; min-width: 0; font-size: .86rem; line-height: 1.25; }
.notice .tx b { display: block; font-weight: 600; font-variant-numeric: tabular-nums; }
.notice .tx small { display: block; font-size: .74rem; color: var(--hc-fg2); }
.notice .primary { background: var(--hc-accent); color: var(--text-primary-color, #fff); font-weight: 600; }
`;
