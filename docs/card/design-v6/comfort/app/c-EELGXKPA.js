import{a as N,b as $t,c as y,d as Ot}from"./c-SIEM5KKG.js";import{b as Lt,c as Ht,d as at,e as Pt,f as wt,h as zt,k as Ct,l as T,n as J,o as L,p as lt,q as tt,r as dt,s as et,t as it,u as I,v as F,w as Dt,x as z,y as kt,z as Tt}from"./c-QPRXASHF.js";import{b as Z,c as yt,k as Q,m as Mt}from"./c-IXXZWMR2.js";var Rt=`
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
  transform-origin: 85% 100%; will-change: transform, opacity; visibility: hidden; z-index: 6;
}
.scrim { position: absolute; inset: 0; z-index: 5; background: rgba(0,0,0,.28); will-change: opacity; visibility: hidden; }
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
`;var Gt=!1,ht,Vt,ct,Ut,Et=!1,St=class st extends HTMLElement{constructor(){super();this.nowSec=0;this.undoStack=[];this.live={};this.anim=new Ot;this.sr=this.attachShadow({mode:"open"});this.mode="week";this.active=0;this.selected=null;this.vis=new Map;this.g={kind:"none"};this.W=300;this.morph=new y(0,{k:260,zeta:.88,eps:5e-4},this.anim);this.morphOff=new y(0,{k:260,zeta:.9,eps:.05},this.anim);this.dayPos=new y(0,{k:300,zeta:.92,eps:5e-4},this.anim);this.selS=new y(0,{k:420,zeta:.9},this.anim);this.sheetS=new y(0,{k:380,zeta:.84,eps:5e-4},this.anim);this.kx=new y(1,{k:360,zeta:.95},this.anim);this.ky=new y(1,{k:360,zeta:.95},this.anim);this.domLo=new y(15,{k:200,zeta:1,eps:.005},this.anim);this.domHi=new y(23,{k:200,zeta:1,eps:.005},this.anim);this.ghostA=new y(0,{k:300,zeta:1},this.anim);this.ghostDay=-1;this.tipS=new y(0,{k:500,zeta:.85},this.anim);this.guideS=new y(0,{k:420,zeta:1},this.anim);this.lastCount=0;this.rowDir=Array.from({length:7},()=>new y(0,{k:260,zeta:.9},this.anim));this.bx=new y(0,{k:360,zeta:.95,eps:.05},this.anim);this.by=new y(0,{k:360,zeta:.95,eps:.05},this.anim);this.$=t=>this.sr.querySelector(t);this.rows=[];this.slots=[];this.axisSpans=[];this.titleSpans=[];this.nowTimer=0;this.dirtyStatic=!0;this.watched=[];this.baseWeek=[];this.msg="";this.canEdit=!0;this.warming=0;this.heroFirst=!0;this.heroMode="";this.anim.track(this.morph,this.morphOff,this.dayPos,this.selS,this.sheetS,this.kx,this.ky,this.bx,this.by,this.domLo,this.domHi,this.ghostA,this.tipS,this.guideS,...this.rowDir)}get edit(){return Gt}loadEdit(){return Vt??=import("./c-IQZ5ELCF.js").then(t=>{t.install(st.prototype),ct=t.hap,Gt=!0}),Vt.then(()=>ct.mountHaptics(this.sr))}loadRing(){return Ut??=import("./c-ROW5M2HM.js").then(t=>{t.install(st.prototype),Et=!0})}ring(t){Et?t(this):this.loadRing().then(()=>t(this))}set schedule(t){this.base=t,this.baseWeek=Lt(t),this.work=Ht(this.baseWeek),this.latest=void 0,this.selected=null,this.undoStack=[],this.syncVis(!0),this.fitDomain(!0),this.isConnected&&this.refresh()}set liveContext(t){this.live=t,this.isConnected&&this.refreshHeader()}setConfig(t){if(!t?.entity)throw new Error("Set `entity` to the NLE Schedule sensor (sensor.*_schedule)");this.config=t,this._hass&&(this.hass=this._hass),this.sr.firstChild&&(this.$("h2").textContent=t.title??"Heating")}set hass(t){let e=this._hass;if(this._hass=t,!this.config)return;let i=[t.states[this.config.entity],this.config.climate_entity?t.states[this.config.climate_entity]:void 0],s=!!t.user?.is_admin;if(e&&i.every((h,m)=>h===this.watched[m])&&s===this.canEdit)return;this.watched=i,this.canEdit=s,this.editor?.updateHass?.(t);let[n,o]=i,d=o?.attributes??{},u=h=>typeof h=="number"?h:void 0;if(this.live={room:u(d.current_temperature),target:u(d.temperature),action:typeof d.hvac_action=="string"?d.hvac_action:void 0,tz:t.config?.time_zone},this.msg=n?n.attributes?.days?"":"No schedule yet.":`Entity ${this.config.entity} not found.`,n?.attributes?.days){let h=n.attributes.sha256??n.state;if(h!==this.baseHash){this.baseHash=h;let m=n.attributes;this.base&&(this.dirty()||this.g.kind!=="none")?this.latest=m:this.schedule=m}}this.isConnected&&this.refresh()}get hass(){return this._hass}static getStubConfig(t){let e=Object.values(t.states).find(s=>s.entity_id.startsWith("sensor.")&&s.attributes?.days&&s.attributes?.config_entry_id),i=Object.keys(t.states).find(s=>s.startsWith("climate."));return{entity:e?.entity_id??"",...i?{climate_entity:i}:{}}}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:6,rows:"auto"}}dirty(){return!!this.base&&wt(this.base,this.work).some(Boolean)}async openListEditor(){!this.canEdit||!this._hass||!this.config||this.dirty()||(await import("./c-KELR4GV2.js"),this.editor||(this.editor=document.createElement("nle-schedule-editor"),this.sr.appendChild(this.editor)),this.editor.open({hass:this._hass,sensorEntity:this.config.entity,climateEntity:this.config.climate_entity,day:this.mode==="day"?this.active:null,opener:this.$(".list"),tz:this.live.tz}))}connectedCallback(){this.sr.firstChild||this.build(),ht||(ht=matchMedia("(prefers-reduced-motion: reduce)"),ht.addEventListener?.("change",e=>$t(e.matches))),$t(ht.matches),clearInterval(this.nowTimer),this.nowTimer=window.setInterval(()=>this.refreshHeader(),3e4),this.refresh(),(window.requestIdleCallback??(e=>setTimeout(e,200)))(()=>{if(this.loadRing().then(()=>this.ringInit()),this.canEdit&&this.loadEdit(),this.mode!=="week"||this.morph.x>0)return;this.warming=3;let e=()=>{this.anim.kick(),this.warming>0&&requestAnimationFrame(e)};e()})}disconnectedCallback(){clearInterval(this.nowTimer)}build(){this.sr.innerHTML=`<style>${Rt}</style>
<div class="card">
  <header class="hero" role="status">
    <div class="dial" role="button" tabindex="0" aria-label="Today"><span class="glow"></span>
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="track" r="38" cx="50" cy="50"/><g class="arcs"></g>
        <g class="ringnow"><circle class="nh" r="6.5"/><circle class="nd" r="4.5"/></g></svg>
      <div class="roomt" aria-hidden="true"><b></b><span>inside</span></div></div>
    <div class="htxt"><h2></h2>
      <div class="mode"><span class="ico"></span><span class="mt"></span></div>
      <div class="tgt"><b></b><span class="until"></span></div></div>
  </header>
  <p class="msg" role="status"></p>
  <div class="stage">
    <div class="week" role="list" aria-label="Week schedule"></div>
    <div class="legend" aria-hidden="true"><span>cooler</span><span class="grad"></span><span>warmer</span><span class="hint">Tap a day</span></div>
    <svg class="plot" aria-hidden="true">
      <defs>
        <clipPath id="clip"><rect class="cliprect"/></clipPath>
        <linearGradient id="sky" class="skyg" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
          <stop offset="0" class="s-night"/><stop offset=".21" class="s-night"/><stop offset=".3" class="s-dawn"/><stop offset=".42" class="s-day"/>
          <stop offset=".68" class="s-day"/><stop offset=".79" class="s-dusk"/><stop offset=".9" class="s-night"/><stop offset="1" class="s-night"/>
        </linearGradient>
      </defs>
      <rect class="plotbg"/>
      <rect class="sky" fill="url(#sky)"/>
      <g clip-path="url(#clip)"><path class="grid"/><g class="slots"></g><path class="guide"/></g>
      <path class="line-on-top"/>
    </svg>
    <div class="hit" aria-hidden="true"></div>
    <div class="axis" aria-hidden="true"></div>
    <div class="handles" role="group" aria-label="Setpoints"></div>
    <div class="tip" aria-hidden="true"></div>
    <div class="nav">
      <button class="ib back" aria-label="Back to week">${F.back}<span>Week</span></button>
      <div class="titles" aria-live="polite"></div>
      <button class="ib prev" aria-label="Previous day">${F.prev}</button>
      <button class="ib next" aria-label="Next day">${F.next}</button>
    </div>
    <div class="insp">
      <div class="layer empty">
        <div class="r1"><span class="hinttext">Tap a point to edit it. Drag it sideways to move it. Hold the chart to add a point.</span></div>
        <div class="r2"><button class="tb add0">${F.plus}Add point</button><button class="tb list" aria-label="Edit as a list" aria-haspopup="dialog">${F.edit}List</button></div>
      </div>
      <div class="layer selp">
        <div class="r1">
          <div class="stepper"><button class="ib tminus" aria-label="15 minutes earlier">${F.minus}</button><span class="val tval"></span><button class="ib tplus" aria-label="15 minutes later">${F.plus}</button></div>
          <div class="stepper"><button class="ib cminus" aria-label="Half a degree cooler">${F.minus}</button><span class="val cval"></span><button class="ib cplus" aria-label="Half a degree warmer">${F.plus}</button></div>
        </div>
        <div class="r2">
          <button class="ib pp" aria-label="Previous point">${F.prev}</button>
          <button class="tb del">${F.trash}Delete</button>
          <button class="tb add">${F.plus}Add</button>
          <button class="ib np" aria-label="Next point">${F.next}</button>
        </div>
      </div>
    </div>
  </div>
  <div class="bar">
    <span class="count" aria-live="polite"></span>
    <button class="tb undo">Undo</button>
    <button class="tb primary prevw">Preview</button>
  </div>
  <div class="scrim"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Preview of changes">
    <h3>Your changes</h3>
    <div class="note">Preview only. Nothing is sent to the thermostat.</div>
    <div class="body"></div>
    <div class="acts"><button class="tb discard">Discard all</button><button class="tb primary done">Done</button></div>
  </div>
  <div class="sr" aria-live="assertive"></div>
</div>`,this.$("h2").textContent=this.config?.title??"Heating";let t=this.$(".week");for(let a=0;a<7;a++){let r=document.createElement("button");r.className="row",r.setAttribute("role","listitem"),r.innerHTML=`<span class="press"></span><span class="lbl"><span class="nm">${yt[a]}</span><span class="dot"></span></span><svg></svg>`,r.addEventListener("click",()=>this.openDay(a)),t.appendChild(r),this.rows.push(r)}let e=this.$(".slots"),i=this.$("svg.plot defs");for(let a=0;a<3;a++){let r=z("g"),H=z("g"),p=z("path","line"),f=z("path","halo"),b=z("linearGradient");b.id=`lg${a}`,b.setAttribute("gradientUnits","userSpaceOnUse"),i.appendChild(b),p.setAttribute("stroke",`url(#lg${a})`);let v=z("line","nowl"),$=z("circle","nowdot");$.setAttribute("r","4"),r.append(H,v,f,p,$),e.appendChild(r),this.slots.push({g:r,ag:H,areas:[],fills:[],line:p,halo:f,now:v,nowDot:$,grad:b,stops:[]})}let s=this.$(".axis");for(let a=0;a<=24;a+=3){let r=document.createElement("span");r.textContent=String(a).padStart(2,"0"),s.appendChild(r),this.axisSpans.push(r)}let n=this.$(".titles");for(let a=0;a<7;a++){let r=document.createElement("span");r.textContent=Z[a],n.appendChild(r),this.titleSpans.push(r)}this.$(".legend .grad").setAttribute("style",`background:linear-gradient(90deg,${[15,17,19,21,23].map(a=>I(a)).join(",")})`);let o=(a,r)=>this.$(a).addEventListener("click",r);o(".back",()=>this.closeDay()),o(".prev",()=>this.stepDay(-1)),o(".next",()=>this.stepDay(1)),o(".tminus",()=>this.edit&&this.nudge("time",-1)),o(".tplus",()=>this.edit&&this.nudge("time",1)),o(".cminus",()=>this.edit&&this.nudge("temp",-1)),o(".cplus",()=>this.edit&&this.nudge("temp",1)),o(".del",()=>this.edit&&this.deleteSelected()),o(".add",()=>this.edit&&this.addPoint()),o(".add0",()=>this.edit&&this.addPoint()),o(".pp",()=>this.edit&&this.selectSibling(-1)),o(".np",()=>this.edit&&this.selectSibling(1)),o(".undo",()=>this.edit&&this.undo()),o(".prevw",()=>this.edit&&this.openSheet(!0)),o(".done",()=>this.edit&&this.openSheet(!1)),o(".scrim",()=>this.edit&&this.openSheet(!1)),o(".discard",()=>this.edit&&this.discardAll()),o(".list",()=>this.openListEditor());let d=this.$(".dial");for(let a of["pointerdown","click","keydown"])d.addEventListener(a,r=>Et||a!="pointerdown"?this.ring(H=>H.ringEvent(r)):this.loadRing());this.$(".sheet .body").addEventListener("click",a=>a.target.closest(".over")&&this.startOver());let u=this.$(".hit"),h=this.$(".handles");for(let a of[u,h])a.addEventListener("pointerdown",r=>this.edit&&this.onDown(r,a===h)),a.addEventListener("pointermove",r=>this.edit&&this.onMove(r)),a.addEventListener("pointerup",r=>this.edit&&this.onUp(r,!1)),a.addEventListener("pointercancel",r=>this.edit&&this.onUp(r,!0)),a.addEventListener("lostpointercapture",r=>this.edit&&this.onUp(r,!0)),a.addEventListener("touchmove",r=>{(this.g.kind==="armed"||this.g.kind==="temp"||this.g.kind==="time"||this.g.kind==="swipe")&&r.preventDefault()},{passive:!1}),a.addEventListener("contextmenu",r=>r.preventDefault());let m=this.$(".titles");m.addEventListener("pointerdown",a=>this.edit&&this.onDown(a,!1,!0)),m.addEventListener("pointermove",a=>this.edit&&this.onMove(a)),m.addEventListener("pointerup",a=>this.edit&&this.onUp(a,!1)),m.addEventListener("pointercancel",a=>this.edit&&this.onUp(a,!0)),this.sr.addEventListener("keydown",a=>this.edit&&this.onKey(a)),new ResizeObserver(()=>{let a=this.$(".stage").clientWidth;a&&Math.abs(a-this.W)>.5&&(this.W=a,this.relayout())}).observe(this.$(".stage")),this.W=this.$(".stage").clientWidth||300,this.anim.render=(a,r)=>this.frame(a,r)}computeLayout(){let t=this.W,e=t<420,i=e?46:50,s=48,n=e?176:t<700?220:250,o={x0:20,y0:s+30,x1:t-20,y1:s+30+n},d=o.y1+26,u=7*i+30,h=Math.max(u,d+100);return{W:t,compact:e,rowH:i,navH:s,P:o,inspY:d,weekH:u,stageH:h,stripX0:52,stripX1:t-4,stripH:28}}stripRect(t){let e=this.L,i=t*e.rowH+e.rowH/2;return{x0:e.stripX0,y0:i-e.stripH/2,x1:e.stripX1,y1:i+e.stripH/2}}relayout(){this.L=this.computeLayout();let t=this.L,e=this.$(".stage");e.style.height=`${t.stageH}px`,this.rows.forEach((d,u)=>{d.style.top=`${u*t.rowH}px`,d.style.height=`${t.rowH}px`});let i=this.$(".legend");i.style.top=`${7*t.rowH+6}px`,i.style.height="20px";let s=this.$("svg.plot");s.setAttribute("width",String(t.W)),s.setAttribute("height",String(t.stageH));let n=this.$(".hit");Object.assign(n.style,{left:"0px",top:`${t.navH}px`,width:`${t.W}px`,height:`${t.P.y1+22-t.navH}px`});let o=this.$(".insp");o.style.top=`${t.inspY}px`,this.dirtyStatic=!0,this.refresh()}refresh(){if(!this.sr.firstChild)return;let t=this.$(".card");t.classList.toggle("empty",!!this.msg||!this.base),t.classList.toggle("ro",!this.canEdit),this.$(".msg").textContent=this.msg;let e=this.$(".list");if(e.disabled=this.dirty(),e.title=e.disabled?"Preview or discard changes first":"Edit as a list",!(!this.base||this.msg)){if(!this.canEdit&&this.mode==="day"&&this.closeDay(),!this.L){this.relayout();return}this.renderStrips(),this.refreshHeader(),this.refreshBar(),this.refreshInspector(),this.anim.kick()}}nowWeekMinute(){if(this.live.weekMinute!==void 0)return this.live.weekMinute;if(this.live.tz){let e=Mt(new Date,this.live.tz);return e.weekday*1440+Math.floor(e.seconds/60)}let t=new Date;return(t.getDay()+6)%7*1440+t.getHours()*60+t.getMinutes()}tempAt(t,e,i=this.work){if(!i.length)return;let s=at(i,t);for(let n of i[t])n.time<=e&&(s=n.temp);return s}refreshHeader(){if(!this.base||!this.sr.firstChild)return;let t=this.nowWeekMinute(),e=Math.floor(t/1440),i=t%1440*60,s=this.tempAt(e,i),n=this.tempAt(e,i,this.baseWeek),o=this.live.target,d=this.live.override??(o!==void 0&&n!==void 0&&o!==n),u=d?this.live.overrideTemp??o??s:s,h=this.live.room,m=this.live.action?this.live.action==="heating":h!==void 0&&u!==void 0&&h<u-.05,a=this.$(".card");a.classList.toggle("heating",m&&!d),a.style.setProperty("--orb",I(u??18));let r=38,H=2*Math.PI*r,p=9,f=2.2,b=kt(this.work,e),v=this.$(".arcs");for(;v.childElementCount<b.length;){let x=v.appendChild(z("circle"));x.setAttribute("r","38"),x.setAttribute("cx","50"),x.setAttribute("cy","50")}[...v.children].forEach((x,P)=>{let w=x,D=b[P];if(!D){w.style.strokeDasharray=`0.001 ${H}`,w.style.opacity="0";return}let G=D.from/86400*H,pt=(D.to-D.from)/86400*H,ot=b.length>1?(p+f)/2:0;w.style.strokeDasharray=`${Math.max(.001,pt-2*ot).toFixed(2)} ${H.toFixed(2)}`,w.style.strokeDashoffset=(-(G+ot)).toFixed(2),w.style.stroke=I(D.temp),w.style.opacity="1",w.setAttribute("stroke-linecap",b.length>1?"round":"butt")});let $=i/86400*2*Math.PI;this.nowSec=i,this.rg||this.$(".ringnow").setAttribute("transform",`translate(${(50+r*Math.sin($)).toFixed(2)} ${(50-r*Math.cos($)).toFixed(2)})`),this.$(".roomt b").textContent=h!==void 0?`${h.toFixed(1)}\xB0`:"\u2013";let C="",E="";for(let x=0;x<8&&!C;x++){let P=(e+x)%7;for(let w of this.work[P])if(!(x===0&&w.time<=i)){if(x===7&&w.time>i)break;if(w.temp!==s){E=`${x===0?"":x===1?"tmrw ":yt[P]+" "}${Q(w.time)}`,C=`${dt(w.temp)}\xB0`;break}}}let W=d?"Manual override":m?"Heating":"Holding";d&&(E=this.live.overrideUntil??"",C=n!==void 0?`schedule ${dt(n)}\xB0`:"");let q=this.$(".mode");if(q.className=`mode ${d?"ovr":m?"heat":"hold"}`,W!==this.heroMode){let x=this.$(".mode .ico");x.innerHTML=d?F.hand:m?F.flame:F.moon,this.$(".mode .mt").textContent=W,!this.heroFirst&&!N&&x.animate([{transform:"scale(.4) rotate(-25deg)",opacity:0},{transform:"scale(1.15)",opacity:1,offset:.6},{transform:"none"}],{duration:420,easing:"ease-out"}),this.heroMode=W}let _=u!==void 0?et(u):"\u2013";this.$(".tgt b").textContent=_,this.$(".until").textContent=d?[E&&`until ${E}`,C].filter(Boolean).join(" \xB7 "):`${E?`until ${E}`:""}${C?` \xB7 then ${C}`:""}`,this.$(".hero").setAttribute("aria-label",`Room ${h!==void 0?h.toFixed(1):"unknown"} degrees. ${W}${u!==void 0?` to ${_}`:""}${E?`, until ${E}`:""}.`),this.heroFirst&&!N&&v.animate([{opacity:0,transform:"rotate(-60deg) scale(.86)"},{opacity:1,transform:"none"}],{duration:650,easing:"cubic-bezier(.2,.9,.25,1.18)"}),this.heroFirst=!1,this.rows.forEach((x,P)=>x.classList.toggle("today",P===e)),this.anim.kick()}renderStrips(){let t=this.L,e=wt(this.base,this.work),i=this.nowWeekMinute();for(let s=0;s<7;s++){let n=this.stripRect(0),o=n.x1-n.x0,d=n.y1-n.y0,u=this.rows[s].querySelector("svg");u.setAttribute("width",String(o)),u.setAttribute("height",String(d)),u.style.left=`${n.x0}px`,u.style.top=`${(t.rowH-d)/2}px`;let h=`<defs><clipPath id="rc${s}"><rect width="${o}" height="${d}" rx="8"/></clipPath></defs><g clip-path="url(#rc${s})">${Tt(kt(this.work,s),o,d,!0)}</g>`;if(Math.floor(i/1440)===s){let a=i%1440*60/86400*o;h+=`<g class="nowmark"><line x1="${a}" x2="${a}" y1="-2" y2="${d+2}" class="nh"/><line x1="${a}" x2="${a}" y1="-2" y2="${d+2}" class="nl"/><circle cx="${a}" cy="-3" r="3.5" class="nd"/></g>`}u.innerHTML=h,this.rows[s].classList.toggle("changed",e[s]);let m=this.work[s].length;this.rows[s].setAttribute("aria-label",`${Z[s]}, ${m} setpoint${m===1?"":"s"}${e[s]?", changed":""}.${this.canEdit?" Open to edit.":""}`),this.rows[s].setAttribute("aria-disabled",String(!this.canEdit))}}refreshBar(){let e=Pt(this.base,this.work).changes.length;this.$(".count").innerHTML=e?`<b>${e}</b> change${e===1?"":"s"}<small>not sent yet</small>`:"All saved<small>tap a day to edit</small>",e!==this.lastCount&&!N&&this.$(".count").animate?.([{transform:"scale(1.08)"},{transform:"scale(1)"}],{duration:260,easing:"cubic-bezier(.3,1.6,.5,1)"}),this.$(".bar").classList.toggle("dirty",e>0),this.lastCount=e,this.$(".undo").disabled=!this.undoStack.length,this.$(".prevw").disabled=!e,this.sheetS.target>0&&this.edit&&this.fillSheet()}refreshInspector(){let t=this.selectedSP();if(this.selS.to(t?1:0),this.$(".empty").toggleAttribute("inert",!!t),this.$(".selp").toggleAttribute("inert",!t),t){let e=this.g.kind!=="none"&&"uid"in this.g&&this.g.uid===t.uid?this.g:null,i=e&&e.kind==="time"?e.q:t.time,s=e&&e.kind==="temp"?e.q:t.temp;this.$(".tval").innerHTML=`${Q(i)}<small>from</small>`,this.$(".cval").innerHTML=`${et(s)}<small>heat to</small>`;let[n,o]=this.bounds(this.active,t.uid);this.$(".tminus").disabled=i<=n,this.$(".tplus").disabled=i>=o,this.$(".cminus").disabled=s<=9,this.$(".cplus").disabled=s>=32}this.g.kind!=="time"&&this.updateZoom()}selectedSP(){if(!(this.selected===null||this.mode!=="day"))return this.work[this.active].find(t=>t.uid===this.selected)}bounds(t,e){let i=this.work[t],s=i.findIndex(d=>d.uid===e),n=s>0?i[s-1].time+900:0,o=s>=0&&s<i.length-1?i[s+1].time-900:85500;return[n,o]}syncVis(t){let e=new Set;this.work.forEach((i,s)=>{for(let n of i){e.add(n.uid);let o=this.vis.get(n.uid);o||(o={uid:n.uid,day:s,temp:new y(n.temp,{k:520,zeta:.82,eps:.002},this.anim),time:new y(n.time,{k:520,zeta:.9,eps:1},this.anim),scale:new y(t?1:0,{k:420,zeta:.7},this.anim),pop:new y(0,{k:700,zeta:.5},this.anim),offX:new y(0,{k:420,zeta:.78,eps:.05},this.anim),offY:new y(0,{k:420,zeta:.78,eps:.05},this.anim),ghost:!1},this.anim.track(o.temp,o.time,o.scale,o.pop,o.offX,o.offY),this.vis.set(n.uid,o)),o.day=s,o.ghost=!1,t?(o.temp.set(n.temp),o.time.set(n.time)):(o.temp.to(n.temp),o.time.to(n.time)),o.scale.to(1)}});for(let i of this.vis.values()){if(e.has(i.uid)||i.ghost)continue;i.ghost=!0;let s=[...this.work[i.day]].reverse().find(o=>o.time<i.time.target),n=s?s.temp:at(this.work,i.day);n!==void 0&&i.temp.to(n),i.scale.to(0),this.selected===i.uid&&(this.selected=null)}}fitDomain(t){let e=1/0,i=-1/0;for(let s of this.work)for(let n of s)e=Math.min(e,n.temp),i=Math.max(i,n.temp);if(Number.isFinite(e)||(e=17,i=21),e=Math.floor(e)-1,i=Math.ceil(i)+1,i-e<6){let s=(i+e)/2;e=Math.floor(s-3),i=e+6}t?(this.domLo.set(e),this.domHi.set(i)):(this.domLo.to(e),this.domHi.to(i))}segments(t,e){let i;if(e){i=[];for(let h of this.vis.values())h.day===t&&i.push({time:h.time.x,temp:h.temp.x,uid:h.uid});i.sort((h,m)=>h.time-m.time)}else i=this.work[t].map(h=>({time:h.time,temp:h.temp,uid:h.uid}));let s=at(this.work,t)??18;if(e)for(let h=1;h<=7;h++){let m=(t-h+7)%7,a=null;for(let r of this.vis.values())r.day===m&&!r.ghost&&(!a||r.time.x>a.time.x)&&(a=r);if(a){s=a.temp.x;break}}let n=[],o=0,d=s,u=null;for(let h of i)h.time>o&&n.push({from:o,to:h.time,temp:d,uid:u}),o=Math.max(o,h.time),d=h.temp,u=h.uid;return n.push({from:o,to:86400,temp:d,uid:u}),n}chartRect(){let t=this.morph.x;if(N)return{...this.L.P};let e=lt(this.stripRect(this.active),this.L.P,t);return e.y0+=this.morphOff.x,e.y1+=this.morphOff.x,e}ep(){return N?1:L((this.morph.x-.15)/.85,0,1)}xOf(t,e,i){return(e.x0+i+t/86400*(e.x1-e.x0))*this.kx.x+this.bx.x}yOf(t,e){let i=this.ep(),s=e.y0+14*i,n=e.y1-8*i;return(s+(this.domHi.x-t)/(this.domHi.x-this.domLo.x)*(n-s))*this.ky.x+this.by.x}pxPerHalfDegree(){let t=this.L.P;return(t.y1-t.y0-22)/(this.domHi.target-this.domLo.target)*.5}pxPerSlot(){let t=this.L.P;return(t.x1-t.x0)/86400*900}frame(t,e){if(!this.L||!this.base)return!1;let i=this.L,s=this.morph.x,n=this.ep(),o=this.mode==="day",d=N,u=this.warming>0&&s<5e-4&&!o;this.warming>0&&this.warming--;for(let l=0;l<7;l++){let g=this.rows[l],c=l===this.active,S=d?0:this.rowDir[l].x*30*s,k=c?1-Math.min(1,s*3):1-Math.min(1,s*1.6);g.style.transform=`translate3d(0,${S.toFixed(2)}px,0)`,g.style.opacity=k.toFixed(3);let M=g.querySelector("svg"),R=c&&(s>5e-4||o)&&!d;M.style.visibility=R?"hidden":"visible",g.style.visibility=k<.002?"hidden":"visible",g.style.pointerEvents=o?"none":"auto"}let h=this.$(".legend");h.style.opacity=(1-Math.min(1,s*2)).toFixed(3);let m=this.$("svg.plot"),a=s>5e-4||o||u;m.style.visibility=a?"visible":"hidden";let r=this.chartRect(),H=u?.004:d?s:1;if(m.style.opacity=H.toFixed(3),a){let l=J(7,12,n),g=this.$(".cliprect");g.setAttribute("x",r.x0.toFixed(2)),g.setAttribute("y",r.y0.toFixed(2)),g.setAttribute("width",(r.x1-r.x0).toFixed(2)),g.setAttribute("height",(r.y1-r.y0).toFixed(2)),g.setAttribute("rx",l.toFixed(2));let c=this.$(".plotbg");c.setAttribute("x",r.x0.toFixed(2)),c.setAttribute("y",r.y0.toFixed(2)),c.setAttribute("width",(r.x1-r.x0).toFixed(2)),c.setAttribute("height",(r.y1-r.y0).toFixed(2)),c.setAttribute("rx",l.toFixed(2)),c.style.opacity=n.toFixed(3);let S=this.$(".sky");for(let V of["x","y","width","height","rx"])S.setAttribute(V,c.getAttribute(V));S.style.opacity=n.toFixed(3);let k=-this.dayPos.x*(r.x1-r.x0),M=this.$(".skyg");M.setAttribute("x1",this.xOf(0,r,k).toFixed(2)),M.setAttribute("x2",this.xOf(86400,r,k).toFixed(2));let R="";for(let V=Math.ceil(this.domLo.x);V<=this.domHi.x;V++){let ft=this.yOf(V,r);R+=`M${r.x0.toFixed(1)} ${ft.toFixed(1)}H${r.x1.toFixed(1)}`}let K=this.$(".grid");K.setAttribute("d",R),K.style.opacity=(n*.9).toFixed(3)}let p=this.dayPos.x,f=r.x1-r.x0,b=[];if(a){let l=Math.floor(p);for(let g of[l,l+1]){let c=(g-p)*f;Math.abs(c)<f-.5&&b.push({day:tt(g,7),ox:c,alpha:1-this.ghostA.x})}this.ghostA.x>.002&&this.ghostDay>=0&&b.push({day:this.ghostDay,ox:0,alpha:this.ghostA.x})}let v=new Map;this.slots.forEach((l,g)=>{let c=b[g];if(!c){l.g.style.display="none";return}l.g.style.display="",l.g.style.opacity=c.alpha.toFixed(3),(!v.has(c.day)||c.alpha>.5)&&v.set(c.day,c.ox),this.drawDay(l,c.day,r,c.ox,n)});let $=this.g.kind==="temp"||this.g.kind==="time"||this.g.kind==="armed"||this.g.kind==="pending"?this.g.uid:null,C=null,E=null,W=new Map,q=this.work[this.active];q.forEach((l,g)=>W.set(l.uid,q.length>1?g/(q.length-1):0));for(let l of this.vis.values()){if(l.ghost&&l.scale.x<.01&&l.scale.target===0){l.el?.remove(),this.vis.delete(l.uid);continue}let g=v.get(l.day),c=g!==void 0&&n>.01;l.el||this.makeHandle(l);let S=l.el;if(c!==l.lastShown&&(S.style.visibility=c?"visible":"hidden",l.lastShown=c),!c)continue;let k=this.xOf(l.time.x,r,g),M=this.yOf(l.temp.x,r);if($===l.uid&&this.g.kind!=="none"){let A=this.g,xt=A.x-A.x0,vt=A.y-A.y0;if(A.kind==="temp")k=A.hx0+l.offX.x,M=A.hy0+this.limitY(vt,A);else if(A.kind==="time")k=A.hx0+this.limitX(xt,A),M=A.hy0+l.offY.x;else{let qt=Math.hypot(xt,vt),Ft=Math.min(1,qt/zt);k=A.hx0+xt*Ft,M=A.hy0+(A.fromSelected||A.type!=="touch"||A.kind==="armed"?vt*Ft:0)}C={x:k,y:M}}else k+=l.offX.x,M+=l.offY.x;let R=l.uid===this.selected,K=d||l.day!==this.active?1:L((n-.3*(W.get(l.uid)??0))/.7,0,1),V=l.scale.x*(R?1.22+(this.g.kind==="temp"||this.g.kind==="time"?.12:0):1)*(1+l.pop.x*.12)*(d?1:Dt(K));S.style.transform=`translate3d(${(k-22).toFixed(2)}px,${(M-22).toFixed(2)}px,0)`;let ft=Math.max(0,r.x0-k,k-r.x1),Nt=$===l.uid?1:L(1-ft/14,0,1);S.style.opacity=(n*Nt*Math.min(1,l.scale.x*1.5)*Math.min(1,K*2.5)).toFixed(3),l.dotEl.style.transform=`scale(${V.toFixed(4)})`;let At=$===l.uid&&this.g.kind==="temp"?this.g.q:Math.round(l.temp.target*2)/2,bt=dt(At);bt!==l.lastLabel&&(l.dotEl.textContent=bt,l.lastLabel=bt);let rt=I(At);rt!==l.lastColor&&(l.dotEl.style.backgroundColor=rt,l.dotEl.style.setProperty("--c",rt),l.lastColor=rt),S.classList.toggle("sel",R&&o),R&&(E={x:k,y:M})}let _=this.g.kind==="temp"||this.g.kind==="time";this.guideS.to(_?1:0);let x=this.$(".guide");if(C&&_){let l=C;x.setAttribute("d",this.g.kind==="temp"?`M${r.x0.toFixed(1)} ${l.y.toFixed(2)}H${r.x1.toFixed(1)}`:`M${l.x.toFixed(2)} ${r.y0.toFixed(1)}V${r.y1.toFixed(1)}`)}x.style.opacity=(this.guideS.x*.9).toFixed(3);let P=this.$(".tip"),w=this.selectedSP();if(this.tipS.to(w&&o?1:0),E&&w){let l=this.g.kind!=="none"&&this.g.uid===w.uid?this.g:null,g=l?.kind==="time"?l.q:w.time,c=l?.kind==="temp"?`${et(l.q)}`:Q(g);P.textContent!==c&&(P.textContent=c);let S=P.offsetWidth||48,k=L(E.x-S/2,0,i.W-S),R=E.y-22-34>i.navH-6?E.y-22-32:E.y+26;P.style.transform=`translate3d(${k.toFixed(2)}px,${R.toFixed(2)}px,0) scale(${(.85+.15*this.tipS.x).toFixed(3)})`}P.style.opacity=(this.tipS.x*n).toFixed(3),this.axisSpans.forEach((l,g)=>{let c=g*3,S=this.xOf(c*3600,r,0),k=i.compact&&c%6!==0&&this.kx.x<1.5,M=S>=r.x0-12&&S<=r.x1+12;l.style.transform=`translate3d(${(S-8).toFixed(2)}px,${(r.y1+5).toFixed(2)}px,0)`,l.style.opacity=(k||!M?0:n).toFixed(3)});let D=this.$(".nav"),G=d?s:n;D.style.opacity=G.toFixed(3),D.style.transform=`translate3d(0,${((1-G)*-10).toFixed(2)}px,0)`,D.style.visibility=G<.002&&!o?"hidden":"visible",D.style.pointerEvents=o?"auto":"none";let pt=this.$(".titles").clientWidth||120;this.titleSpans.forEach((l,g)=>{let c=g-p;c=tt(c+3.5,7)-3.5;let S=c*pt*.62;l.style.transform=`translate3d(calc(-50% + ${S.toFixed(2)}px),-50%,0)`,l.style.opacity=L(1-Math.abs(c)*1.4,0,1).toFixed(3)});let ot=this.$(".hit");ot.style.pointerEvents=o?"auto":"none";let j=this.$(".insp");j.style.opacity=G.toFixed(3),j.style.transform=`translate3d(0,${((1-G)*14).toFixed(2)}px,0)`,j.style.visibility=G<.002&&!o?"hidden":"visible",j.style.pointerEvents=o?"auto":"none",j.inert=!o;let U=this.selS.x,ut=this.$(".empty"),mt=this.$(".selp");ut.style.opacity=L(1-U*1.6,0,1).toFixed(3),ut.style.transform=`translate3d(0,${(U*-8).toFixed(2)}px,0)`,ut.style.visibility=U>.99?"hidden":"visible",mt.style.opacity=L(U*1.4-.4,0,1).toFixed(3),mt.style.transform=`translate3d(0,${((1-U)*8).toFixed(2)}px,0)`,mt.style.visibility=U<.01?"hidden":"visible";let B=this.sheetS.x,nt=this.$(".sheet"),gt=this.$(".scrim");nt.style.visibility=gt.style.visibility=B>.002||this.sheetS.target>0?"visible":"hidden",gt.style.opacity=L(B,0,1).toFixed(3),nt.style.opacity=L(B*1.5,0,1).toFixed(3);let It=d?.98+.02*B:.6+.4*B;nt.style.transform=`translate3d(0,${((1-B)*(d?6:24)).toFixed(2)}px,0) scale(${It.toFixed(4)})`,nt.style.pointerEvents=gt.style.pointerEvents=this.sheetS.target>0?"auto":"none";let X=this.g.kind;return this.onFrame?.({t:e,finger:X!=="none"?{x:this.g.x,y:this.g.y}:null,handle:C,kind:X,uid:X!=="none"?this.g.uid:null,q:X==="temp"||X==="time"?this.g.q:null}),X!=="none"}limitY(t,e){let i=-((e.hi-e.v0)/.5)*e.g,s=(e.v0-e.lo)/.5*e.g;return t<i-e.g*T?i-e.g*T+it(t-(i-e.g*T)):t>s+e.g*T?s+e.g*T+it(t-(s+e.g*T)):t}limitX(t,e){let i=-((e.v0-e.lo)/900)*e.g,s=(e.hi-e.v0)/900*e.g;return t<i-e.g*T?i-e.g*T+it(t-(i-e.g*T)):t>s+e.g*T?s+e.g*T+it(t-(s+e.g*T)):t}drawDay(t,e,i,s,n){let o=this.segments(e,!0);for(;t.areas.length<o.length;){let p=`f${this.slots.indexOf(t)}_${t.areas.length}`,f=z("linearGradient");f.id=p,f.setAttribute("x2","0"),f.setAttribute("y2","1");let b=z("stop"),v=z("stop");b.setAttribute("offset","0"),v.setAttribute("offset","1"),f.append(b,v),this.$("svg.plot defs").appendChild(f);let $=z("path");$.setAttribute("fill",`url(#${p})`),t.ag.appendChild($),t.areas.push($),t.fills.push([b,v])}for(;t.stops.length<o.length*2;){let p=z("stop");t.grad.appendChild(p),t.stops.push(p)}let d="",u=J(1,.62,n),h=.75*(1-n),m=this.xOf(0,i,s),a=this.xOf(86400,i,s);t.grad.setAttribute("x1",m.toFixed(2)),t.grad.setAttribute("x2",a.toFixed(2));let r=a-m||1;o.forEach((p,f)=>{let b=this.xOf(p.from,i,s),v=this.xOf(p.to,i,s),$=this.yOf(p.temp,i),C=J(i.y0,$,n),E=t.areas[f];E.style.display="";let W=f>0?h:0,q=f<o.length-1?h:0;E.setAttribute("d",`M${(b+W).toFixed(2)} ${i.y1.toFixed(2)}V${C.toFixed(2)}H${(v-q).toFixed(2)}V${i.y1.toFixed(2)}Z`);let _=I(p.temp),[x,P]=t.fills[f];x.setAttribute("stop-color",I(p.temp,u)),P.setAttribute("stop-color",I(p.temp,u*J(1,.14,n)));let w=t.stops[f*2],D=t.stops[f*2+1];w.setAttribute("offset",L((b-2-m)/r,0,1).toFixed(4)),D.setAttribute("offset",L((v-2-m)/r,0,1).toFixed(4)),w.setAttribute("stop-color",_),D.setAttribute("stop-color",_),d+=f===0?`M${b.toFixed(2)} ${$.toFixed(2)}`:`V${$.toFixed(2)}`,d+=`H${v.toFixed(2)}`});for(let p=o.length;p<t.areas.length;p++)t.areas[p].style.display="none";for(let p=o.length*2;p<t.stops.length;p++)t.stops[p].setAttribute("offset","1");t.line.setAttribute("d",d),t.halo.setAttribute("d",d),t.line.style.opacity=n.toFixed(3),t.halo.style.opacity=n.toFixed(3);let H=this.nowWeekMinute();if(Math.floor(H/1440)===e){let p=H%1440*60,f=this.xOf(p,i,s);t.now.style.display=t.nowDot.style.display="",t.now.setAttribute("x1",f.toFixed(2)),t.now.setAttribute("x2",f.toFixed(2)),t.now.setAttribute("y1",i.y0.toFixed(2)),t.now.setAttribute("y2",i.y1.toFixed(2)),t.now.style.opacity=n.toFixed(3);let b=o.find(v=>v.from<=p&&p<v.to)??o[o.length-1];t.nowDot.setAttribute("cx",f.toFixed(2)),t.nowDot.setAttribute("cy",this.yOf(b.temp,i).toFixed(2)),t.nowDot.style.opacity=n.toFixed(3)}else t.now.style.display=t.nowDot.style.display="none"}makeHandle(t){let e=document.createElement("button");e.className="h",e.setAttribute("role","slider"),e.setAttribute("aria-valuemin",String(9)),e.setAttribute("aria-valuemax",String(32)),e.tabIndex=-1;let i=document.createElement("span");i.className="dot",e.appendChild(i),e.addEventListener("focus",()=>{this.mode==="day"&&t.day===this.active&&this.selected!==t.uid&&this.edit&&this.select(t.uid,!1)}),this.$(".handles").appendChild(e),t.el=e,t.dotEl=i,this.updateAria(t)}updateAria(t){let e=this.work[t.day]?.find(i=>i.uid===t.uid);!t.el||!e||(t.el.setAttribute("aria-valuenow",String(e.temp)),t.el.setAttribute("aria-valuetext",`From ${Q(e.time)}, ${et(e.temp)}`),t.el.setAttribute("aria-label",`${Z[t.day]} setpoint. Up and down change temperature, left and right change time, Delete removes.`),t.el.tabIndex=this.mode==="day"&&t.day===this.active?0:-1)}updateAllAria(){for(let t of this.vis.values())t.ghost||this.updateAria(t)}openDay(t){if(!this.canEdit||this.mode==="day"&&this.active===t)return;this.loadEdit();let e=this.morph.x;if(e>.001&&t!==this.active&&!N){let i=lt(this.stripRect(this.active),this.L.P,e),s=lt(this.stripRect(t),this.L.P,e);this.morphOff.set(this.morphOff.x+i.y0-s.y0,this.morphOff.v).to(0),this.ghostDay=this.active,this.ghostA.set(1).to(0)}this.active=t,this.dayPos.set(t),this.mode="day",this.selected=null,this.rowDir.forEach((i,s)=>i.to(Math.sign(s-t))),this.morph.to(1),ct?.thunk(),this.refreshInspector(),this.anim.kick(),this.updateAllAria(),this.announce(`${Z[t]} opened`),queueMicrotask(()=>this.$(".back").focus({preventScroll:!0}))}closeDay(){if(this.mode==="week")return;this.mode="week",this.selected=null;let t=tt(Math.round(this.dayPos.target),7);t!==this.active&&(this.active=t,this.rowDir.forEach((e,i)=>this.morph.x>.98?e.set(Math.sign(i-t)):e.to(Math.sign(i-t)))),this.dayPos.to(Math.round(this.dayPos.target)),this.kx.to(1),this.bx.to(0),this.ky.to(1),this.by.to(0),this.morph.to(0),this.refreshInspector(),this.anim.kick(),this.updateAllAria(),this.announce("Week"),queueMicrotask(()=>this.rows[this.active].focus({preventScroll:!0}))}stepDay(t){if(this.mode!=="day")return;this.selected=null;let e=Math.round(this.dayPos.target)+t;this.dayPos.to(e),this.setActive(tt(e,7)),ct?.tick()}setActive(t){t!==this.active&&(this.active=t,this.selected=null,this.rowDir.forEach((e,i)=>e.set(Math.sign(i-t))),this.refreshInspector(),this.anim.kick(),this.updateAllAria())}yOfNoZoom(t,e){let i=this.ep(),s=e.y0+14*i,n=e.y1-8*i;return s+(this.domHi.x-t)/(this.domHi.x-this.domLo.x)*(n-s)}xOfNoZoom(t,e){return e.x0+t/86400*(e.x1-e.x0)}zoomFor(t){let e=this.work[this.active],i=e.findIndex(d=>d.uid===t.uid),s=this.L.P,n=(s.x1-s.x0)/86400,o=1/0;return i>0&&(o=Math.min(o,(t.time-e[i-1].time)*n)),i>=0&&i<e.length-1&&(o=Math.min(o,(e[i+1].time-t.time)*n)),L(52/o,1,3.2)}updateZoom(){let t=this.selectedSP(),e=1,i=0;if(t&&this.mode==="day"){e=this.zoomFor(t);let s=this.g;s.kind==="time"&&s.uid===t.uid&&(e=Math.max(e,Ct/this.pxPerSlot()));let n=this.L.P,o=this.xOfNoZoom(t.time,n),d=L(o*this.kx.target+this.bx.target,n.x0+24,n.x1-24);i=L(d-o*e,n.x1*(1-e),n.x0*(1-e))}this.kx.to(e),this.bx.to(i)}announce(t){let e=this.$(".sr");e.textContent="",setTimeout(()=>e.textContent=t,30)}};customElements.get("nle-schedule-card")||customElements.define("nle-schedule-card",St);window.customCards=window.customCards??[];window.customCards.some(st=>st.type==="nle-schedule-card")||window.customCards.push({type:"nle-schedule-card",name:"NLE heating schedule",description:"Heating schedule: the week at a glance, edit by dragging, preview what would be sent (nothing is sent yet)."});export{St as NleScheduleCard};
