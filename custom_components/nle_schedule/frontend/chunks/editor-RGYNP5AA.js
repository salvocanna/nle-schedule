/*! Third-party licences: THIRD_PARTY_LICENSES.txt next to this file */
import{a as rt}from"./chunk-GQEEGH6N.js";import{a as x,b as Me,c as _e,d as He,e as M,f as _,g as se,h as le,i as H,j as b,k as de,l as I,m as Pe,n as K,o as Y,p as De,q as ce}from"./chunk-4ANYCODD.js";import{a as ie,c as Se,f as Te,g as W,h as $e}from"./chunk-QJOJMSQL.js";import"./chunk-LACA4OJJ.js";import{a as ot,b as Ce}from"./chunk-7V2OBZOG.js";import"./chunk-ER4PNPA6.js";import{c as J}from"./chunk-HEHQSUBF.js";var u=J(ot(),1),Ie=J(rt(),1);function pe(f){if(f===void 0)return"var(--disabled-color, #bbb)";let g=Math.min(1,Math.max(0,(f-17)/6));return`hsl(${(215-g*205).toFixed(0)} ${(62+g*18).toFixed(0)}% ${(76-g*8).toFixed(0)}%)`}function Oe(f,g){let h=f?.querySelector("[data-live]");h&&(h.textContent="",requestAnimationFrame(()=>h.textContent=g))}var ze=`
  :host {
    --nle-radius: var(--ha-card-border-radius, 12px);
    --nle-gap: 8px;
    --nle-muted: var(--secondary-text-color, #666);
    --nle-line: var(--divider-color, rgba(127, 127, 127, 0.25));
    --nle-accent: var(--primary-color, #03a9f4);
    --nle-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
    color: var(--primary-text-color, #1a1a1a);
    font-family: var(--paper-font-body1_-_font-family, inherit);
  }
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap; border: 0;
  }
  button {
    font: inherit; color: inherit; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .btn {
    min-height: 44px; min-width: 44px; padding: 0 14px; border-radius: 22px;
    border: 1px solid var(--nle-line); background: transparent;
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    transition: background-color 150ms, transform 150ms var(--nle-ease);
  }
  .btn:hover { background: color-mix(in srgb, var(--nle-accent) 10%, transparent); }
  .btn:active { transform: scale(0.96); }
  .btn:disabled { opacity: 0.4; cursor: default; transform: none; }
  .btn.primary { background: var(--nle-accent); color: var(--text-primary-color, #fff); border-color: transparent; }
  .btn.icon { padding: 0; width: 44px; }
  :focus-visible { outline: 2px solid var(--nle-accent); outline-offset: 2px; }
  .num { font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition-duration: 0ms !important; animation-duration: 0ms !important; animation-iteration-count: 1 !important; }
  }
`;var t=J(Ce(),1),E=64,Ae=2700,st=[.2,.8,.2,1];function me(f,g){let h=f.states[g]?.attributes??{};return{original:{ver:h.ver,name:h.name,schedule_mode:h.schedule_mode,days:h.days??{}},baseSha:h.sha256,entryId:h.config_entry_id,groups:[],redo:[],deviceChanged:!1}}var Le=f=>f;function lt({session:f,hass:g,root:h}){let[s,v]=(0,u.useState)(null),[i,U]=(0,u.useState)("0"),[C,ge]=(0,u.useState)("list"),[P,B]=(0,u.useState)(null),[he,S]=(0,u.useState)(""),[Ke,j]=(0,u.useState)(null),[V,X]=(0,u.useState)(!1),[D,Q]=(0,u.useState)([]),Ye=Te(),T=f?.opts,Z=T?.tz??"UTC",R=(0,u.useRef)(g);R.current=g;let be=(0,u.useRef)([]),O=e=>be.current.push(e),fe=(0,u.useRef)(!1),q=(0,u.useRef)(void 0);(0,u.useEffect)(()=>{s&&(fe.current=!0,be.current.splice(0).forEach(e=>e()))});let k=e=>h.querySelector(e),N=e=>k(`dialog[data-name=${e}]`),z=e=>Oe(h,e),ye=()=>{let e=k(".tl-scroll");if(!e)return;let n=I(new Date,Z),a=String(n.weekday)===i?Math.max(0,n.seconds-3600):6*3600;e.scrollTop=a/3600*E};(0,u.useLayoutEffect)(()=>{if(!f||!R.current)return;let{opts:e}=f;v(me(R.current,e.sensorEntity)),U(String(e.day??I(new Date,e.tz??"UTC").weekday)),S(""),j(null),$e(),O(()=>{let n=N("main");n.open||n.showModal(),k("#ttl")?.focus(),ye()})},[f]),(0,u.useEffect)(()=>{if(!g||!s||!T)return;let e=g.states[T.sensorEntity]?.attributes?.sha256;s.baseSha&&e&&e!==s.baseSha&&(s.groups.length?s.deviceChanged||v({...s,deviceChanged:!0}):v(me(g,T.sensorEntity)))},[g]),(0,u.useEffect)(ye,[i,C]);let F=()=>({touched_at:Math.floor(Date.now()/1e3),touched_by:1,touched_tzo:I(new Date,Z).offset}),ee=(0,u.useMemo)(()=>s?.groups.flat()??[],[s]),l=(0,u.useMemo)(()=>s&&Y(s.original,ee,F()),[s,ee]);if(!s||!l)return(0,t.jsx)("dialog",{"data-name":"main"});let A=s.original;function $(e,n){try{e.reduce((a,o)=>Y(a,o,F()),l)}catch(a){return S(a instanceof _e?a.message:String(a)),!1}return S(""),v({...s,groups:[...s.groups,...e],redo:[]}),z(n),!0}let Ue=()=>{s.groups.length&&(v({...s,redo:[...s.redo,s.groups.at(-1)],groups:s.groups.slice(0,-1)}),S(""),z("Undone"))},je=()=>{s.redo.length&&(v({...s,groups:[...s.groups,s.redo.at(-1)],redo:s.redo.slice(0,-1)}),z("Redone"))},qe=()=>{s.groups.length&&!confirm("Discard all changes?")||(v({...s,groups:[],redo:[]}),S(""),z("All changes discarded"))},te=(e,n,a=1)=>{let o=[],r=l,c="";for(let d=0;d<a;d++){let p=r.days[i][e],m=_(p);if(m===void 0)break;let L=Pe(se(m)+n*.5);if(L===m)break;let G=[{op:"set_temp",day:i,key:e,temp:L}];r=Y(r,G,F()),o.push(G),c=`${b(p.time)} set to ${le(L).replace("\xB0"," degrees")}`}o.length&&$(o,c)},xe=(e,n)=>{let a=l.days[i][e].time;$([[{op:"move",day:i,key:e,time:n}]],`${b(a)} moved to ${b(n)}`)},ne=(e,n)=>{let a=l.days[i][e],[o,r]=K(l,i,e),c=Math.min(r,Math.max(o,a.time+n));if(c===a.time){S(`Can't move past ${n<0?b(o-900):b(r+900)}: another setpoint is there.`);return}xe(e,c)},Fe=e=>{let n=l.days[i][e],a=M(l,i),o=a.findIndex(r=>r.key===e);$([[{op:"delete",day:i,key:e}]],`${b(n.time)} setpoint deleted`)&&(B(null),O(()=>{let r=a[o+1]?.key??a[o-1]?.key;k(r?`[data-row="${r}"] [role=spinbutton]`:"#add")?.focus()}))},Ge=()=>{let e=M(l,i),n=[0,...e.map(p=>p.entry.time),86400],a=0,o=6*3600;for(let p=0;p<n.length-1;p++){let m=n[p+1]-n[p];m>a&&(a=m,o=n[p]+Math.floor(m/2/900)*900)}e.some(p=>p.entry.time===o)&&(o+=900);let r=[...e].reverse().find(p=>p.entry.time<o),c=r?se(_(r.entry)??20):20,d=[{op:"add",day:i,time:o,temp:c}];if($([d],`Setpoint added at ${b(o)}`)){let p=M(Y(l,d,F()),i).find(m=>m.entry.time===o)?.key;O(()=>k(`[data-row="${p}"] [role=spinbutton]`)?.focus())}},Je=()=>{let e=D.filter(n=>n!==i);e.length&&$([De(l,i,e)],`${x[+i]} copied to ${e.map(n=>x[+n]).join(", ")}`)&&(X(!1),Q([]))},ve=()=>{s.groups.length&&!confirm("Close and discard your unsaved changes?")||(v({...s,groups:[],redo:[]}),N("main").close(),T?.opener?.focus())},We=async()=>{let e=ce(A,l),n=e.map(a=>`${a.day}/${a.key}`).sort();j({state:"loading"}),O(()=>{N("review").showModal(),k("#review-ttl")?.focus()});try{let a=await R.current.callWS({type:"call_service",domain:"nle_schedule",service:"preview_set_schedule",service_data:{config_entry_id:s.entryId,changes:ee,...s.baseSha?{base_sha256:s.baseSha}:{}},return_response:!0});j({state:"done",result:a.response,localKeys:n,changes:e})}catch(a){j({state:"error",message:a?.message??String(a)})}},Be=()=>{v(me(R.current,T.sensorEntity)),N("review").close(),z("Reloaded the latest schedule; your edits were cleared")},we=(e,n,a)=>{if(n==="time"&&(e.key==="Home"||e.key==="End")){e.preventDefault();let[c,d]=K(l,i,a),p=e.key==="Home"?c:d;p!==l.days[i][a].time&&xe(a,p);return}let r=(n==="time"?{ArrowUp:900,ArrowDown:-900,PageUp:3600,PageDown:-3600}:{ArrowUp:1,ArrowDown:-1,PageUp:2,PageDown:-2})[e.key];r!==void 0&&(e.preventDefault(),n==="time"?ne(a,r):te(a,r>0?1:-1,Math.abs(r)))},Ve=I(new Date,Z).weekday,Xe=Array.from({length:7},(e,n)=>String((Ve+n)%7)),w=+i,ke=s.groups.length,ae=ce(A,l).length,Ne=(e,n,a,o)=>{let[r,c]=K(l,i,e),d=_(n),p=A.days[i]?.[e]!==a[e],m=b(n.time),L=d===void 0?"":`${le(d).replace("\xB0","")} degrees`,G=o&&!Ye&&fe.current;return(0,t.jsxs)(W.li,{className:`row${p?" edited":""}`,"data-row":e,layout:o?"position":void 0,initial:G?{opacity:0,scale:.96}:!1,animate:{opacity:1,scale:1},transition:{duration:.2,ease:"easeOut",layout:{duration:.22,ease:st}},children:[(0,t.jsxs)("div",{className:"ctl time",role:"group","aria-label":`Time of ${m} setpoint`,children:[(0,t.jsx)("button",{className:"btn icon","aria-label":"15 minutes earlier",disabled:n.time<=r,onClick:()=>ne(e,-900),children:"\u2212"}),(0,t.jsx)("span",{className:"val num",role:"spinbutton",tabIndex:0,"aria-label":"Time","aria-valuemin":r,"aria-valuemax":c,"aria-valuenow":n.time,"aria-valuetext":m,onKeyDown:re=>we(re,"time",e),children:m}),(0,t.jsx)("button",{className:"btn icon","aria-label":"15 minutes later",disabled:n.time>=c,onClick:()=>ne(e,900),children:"+"})]}),(0,t.jsxs)("div",{className:"ctl temp",role:"group","aria-label":`Temperature at ${m}`,children:[(0,t.jsx)("button",{className:"btn icon","aria-label":"Half a degree cooler",disabled:n.type==="RANGE",onClick:()=>te(e,-1),children:"\u2212"}),(0,t.jsx)("span",{className:"val num tempval",role:"spinbutton",tabIndex:0,"aria-label":"Temperature","aria-valuemin":9,"aria-valuemax":32,"aria-valuenow":d??0,"aria-valuetext":L,title:d!==void 0?`Stored: ${d}`:"",style:Le({"--sw":pe(d)}),onKeyDown:re=>we(re,"temp",e),children:H(n)}),(0,t.jsx)("button",{className:"btn icon","aria-label":"Half a degree warmer",disabled:n.type==="RANGE",onClick:()=>te(e,1),children:"+"})]}),(0,t.jsx)("button",{className:"btn icon del","aria-label":`Delete ${m} setpoint`,onClick:()=>Fe(e),children:"\u{1F5D1}"})]},e)},Qe=()=>{let e=l.days[i]??{},n=de(l,w,1)[0],a=M(l,i);return(0,t.jsxs)("section",{className:"list","aria-label":`Setpoints for ${x[w]}`,children:[n&&(!a.length||a[0].entry.time>0)&&(0,t.jsxs)("div",{className:"carry num",children:["00:00 \xB7 ",H(n.entry)," ",(0,t.jsx)("span",{children:"carried over from the day before"})]}),(0,t.jsx)("ol",{children:a.map(o=>Ne(o.key,o.entry,e,!0))}),!a.length&&(0,t.jsx)("p",{className:"empty",children:"No setpoints on this day."})]})},Ze=()=>{let e=de(l,w,1),n=M(l,i),a=new Map;return n.forEach((o,r)=>{let c=r>0?n[r-1].entry.time:-1/0,d=r<n.length-1?n[r+1].entry.time:1/0;a.set(o.key,o.entry.time-c>=Ae&&d-o.entry.time>=Ae)}),(0,t.jsx)("section",{className:"timeline","aria-label":`Timeline for ${x[w]}`,children:(0,t.jsx)("div",{className:"tl-scroll",children:(0,t.jsxs)("div",{className:"track",style:{height:`${24*E}px`},children:[Array.from({length:24},(o,r)=>(0,t.jsx)("div",{className:"hour num",style:{top:`${r*E}px`},"aria-hidden":"true",children:String(r).padStart(2,"0")},`h${r}`)),e.map(o=>{let r=o.day===i&&He(l.days[i]?.[o.key])&&o.start===o.entry.time,c=o.start/3600*E,d=Math.max((o.end-o.start)/3600*E,4),p=r&&A.days[i]?.[o.key]!==l.days[i][o.key];return(0,t.jsxs)("div",{className:`block${p?" edited":""}`,style:Le({top:`${c}px`,height:`${d}px`,"--c":pe(_(o.entry))}),children:[(0,t.jsxs)("button",{className:"block-btn num",disabled:!r,"aria-label":r?`${b(o.start)}, ${H(o.entry)}. Edit`:`Carried over: ${H(o.entry)}`,onClick:()=>{r&&(B(o.key),O(()=>N("entry").showModal()))},children:[(0,t.jsx)("span",{className:"b-time",children:b(o.start)}),(0,t.jsx)("span",{className:"b-temp",children:H(o.entry)})]}),r&&a.get(o.key)&&(0,t.jsxs)("div",{className:"handle","aria-hidden":"true",onPointerDown:m=>et(m,o.key),onPointerMove:tt,onPointerUp:m=>oe(m),onPointerCancel:m=>oe(m,!0),onLostPointerCapture:m=>oe(m,!0),children:[(0,t.jsx)("span",{className:"grip"}),(0,t.jsx)("span",{className:"bubble num"})]})]},`${o.day}/${o.key}/${o.start}`)})]})})})};function et(e,n){let a=e.currentTarget.closest(".block"),[o,r]=K(l,i,n),c=l.days[i][n].time;e.currentTarget.setPointerCapture(e.pointerId),e.preventDefault();let d=a.querySelector(".bubble");q.current={key:n,el:a,bubble:d,y0:e.clientY,t0:c,lo:o,hi:r,t:c,id:e.pointerId},a.classList.add("dragging")}function tt(e){let n=q.current;if(!n||e.pointerId!==n.id)return;let a=n.t0+(e.clientY-n.y0)/E*3600,o=Math.min(n.hi,Math.max(n.lo,Math.round(a/900)*900));o!==n.t&&(n.t=o,n.el.style.transform=`translateY(${(o-n.t0)/3600*E}px)`,n.bubble.textContent=b(o))}function oe(e,n=!1){let a=q.current;!a||e.pointerId!==a.id||(q.current=void 0,a.el.classList.remove("dragging"),a.el.style.transform="",!n&&a.t!==a.t0&&$([[{op:"move",day:i,key:a.key,time:a.t}]],`${b(a.t0)} moved to ${b(a.t)}`))}let nt=()=>{let e=P?l.days[i]?.[P]:void 0;return(0,t.jsx)("dialog",{"data-name":"entry",className:"entry","aria-labelledby":"entry-ttl",onClose:n=>{if(n.target!==n.currentTarget)return;let a=P;B(null),a&&k(`.block-btn[aria-label^="${e?b(e.time):""}"]`)?.focus()},children:e&&P&&(0,t.jsxs)(t.Fragment,{children:[(0,t.jsxs)("h3",{id:"entry-ttl",children:[x[w]," \xB7 ",b(e.time)]}),(0,t.jsx)("ol",{className:"list single",children:Ne(P,e,l.days[i],!1)}),(0,t.jsx)("p",{className:"err",role:"alert",children:he}),(0,t.jsx)("div",{className:"entry-actions",children:(0,t.jsx)("button",{className:"btn primary",onClick:()=>N("entry").close(),children:"Done"})})]})})},at=()=>{let e=Ke,n=null;if(e?.state==="loading")n=(0,t.jsx)("p",{role:"status",children:"Asking Home Assistant to prepare the request\u2026"});else if(e?.state==="error")n=(0,t.jsxs)("p",{className:"err",role:"alert",children:["Preview failed: ",e.message]});else if(e?.state==="done"){let a=e.result??{};if(a.stale)n=(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)("p",{className:"warn",role:"status",children:"The schedule on the thermostat changed since you started editing. Nothing was applied or sent."}),(0,t.jsx)("div",{className:"entry-actions",children:(0,t.jsx)("button",{className:"btn primary",onClick:Be,children:"Start over from the latest schedule"})})]});else{let o=[...a.changed_entries??[]].sort(),r=JSON.stringify(o)===JSON.stringify(e.localKeys),c=a.would_send?.body??"";try{c=JSON.stringify(JSON.parse(c),null,1)}catch{}n=(0,t.jsxs)(t.Fragment,{children:[(0,t.jsxs)("p",{className:"ok",role:"status",children:[(0,t.jsx)("strong",{children:"Preview only: nothing was sent to the thermostat."})," Writing is not enabled in this version."]}),(0,t.jsxs)("h4",{children:[e.changes.length," change",e.changes.length===1?"":"s"]}),(0,t.jsx)("ol",{className:"diff num",children:e.changes.map(d=>(0,t.jsx)("li",{className:d.kind,children:d.text},`${d.day}/${d.key}`))}),(0,t.jsx)("p",{className:r?"ok small":"warn small",children:r?`Every other entry is byte-identical to the current schedule (${o.length} entr${o.length===1?"y":"ies"} changed).`:`Check failed: the integration reports changes to ${o.join(", ")||"nothing"}, but you edited ${e.localKeys.join(", ")}.`}),(0,t.jsxs)("details",{children:[(0,t.jsx)("summary",{children:"Request that would be sent"}),(0,t.jsx)("p",{className:"small num",children:`${a.would_send?.method} ${a.would_send?.path} \xB7 ${a.would_send_bytes} bytes \xB7 sha256 ${String(a.would_send_sha256).slice(0,12)}\u2026`}),(0,t.jsx)("pre",{children:c})]})]})}}return(0,t.jsxs)("dialog",{"data-name":"review",className:"review","aria-labelledby":"review-ttl",children:[(0,t.jsx)("h3",{id:"review-ttl",tabIndex:-1,children:"Review changes"}),n,(0,t.jsx)("div",{className:"entry-actions",children:(0,t.jsx)("button",{className:"btn",onClick:()=>N("review").close(),children:"Back to editing"})})]})},Ee={initial:{opacity:0,y:-6},animate:{opacity:1,y:0},exit:{opacity:0,y:-6},transition:{duration:.15}};return(0,t.jsxs)("dialog",{"data-name":"main","aria-labelledby":"ttl",onCancel:e=>{e.target===e.currentTarget&&(e.preventDefault(),ve())},children:[(0,t.jsxs)("div",{className:"sheet",children:[(0,t.jsxs)("header",{className:"top",children:[(0,t.jsxs)("h2",{id:"ttl",tabIndex:-1,children:["Edit ",x[w]]}),(0,t.jsx)("button",{className:"btn icon","aria-label":"Close editor",onClick:ve,children:"\u2715"})]}),(0,t.jsx)(ie,{initial:!1,children:s.deviceChanged&&(0,t.jsx)(W.p,{className:"warn",role:"status",...Ee,children:"The schedule changed on the thermostat while you were editing. Your review will be checked against the latest version."},"changed")}),(0,t.jsxs)("nav",{className:"days","aria-label":"Day",children:[(0,t.jsx)("button",{className:"btn icon","aria-label":"Previous day",onClick:()=>U(String((w+6)%7)),children:"\u2039"}),(0,t.jsx)("div",{className:"chips",children:Xe.map(e=>(0,t.jsxs)("button",{className:`chip${e===i?" on":""}`,"aria-pressed":e===i,"aria-label":x[+e],onClick:()=>U(e),children:[Me[+e],l.days[e]!==A.days[e]&&(0,t.jsx)("span",{className:"edited-dot","aria-hidden":"true"})]},e))}),(0,t.jsx)("button",{className:"btn icon","aria-label":"Next day",onClick:()=>U(String((w+1)%7)),children:"\u203A"})]}),(0,t.jsxs)("div",{className:"toolbar",children:[(0,t.jsx)("button",{className:"btn icon","aria-label":"Undo",disabled:!ke,onClick:Ue,children:"\u21B6"}),(0,t.jsx)("button",{className:"btn icon","aria-label":"Redo",disabled:!s.redo.length,onClick:je,children:"\u21B7"}),(0,t.jsxs)("div",{className:"seg",role:"group","aria-label":"View",children:[(0,t.jsx)("button",{className:`segbtn${C==="list"?" on":""}`,"aria-pressed":C==="list",onClick:()=>ge("list"),children:"List"}),(0,t.jsx)("button",{className:`segbtn${C==="timeline"?" on":""}`,"aria-pressed":C==="timeline",onClick:()=>ge("timeline"),children:"Timeline"})]}),(0,t.jsx)("button",{className:"btn",onClick:()=>{Q([]),X(!V)},"aria-expanded":V,children:"Copy\u2026"})]}),(0,t.jsx)(ie,{initial:!1,children:V&&(0,t.jsxs)(W.fieldset,{className:"copy",...Ee,children:[(0,t.jsxs)("legend",{children:["Copy ",x[w],"'s setpoints to"]}),(0,t.jsx)("div",{className:"copy-days",children:x.map((e,n)=>String(n)===i?null:(0,t.jsxs)("label",{className:"check",children:[(0,t.jsx)("input",{type:"checkbox",checked:D.includes(String(n)),onChange:a=>Q(a.target.checked?[...D,String(n)]:D.filter(o=>o!==String(n)))}),e]},e))}),(0,t.jsxs)("div",{className:"copy-actions",children:[(0,t.jsx)("button",{className:"btn",onClick:()=>X(!1),children:"Cancel"}),(0,t.jsx)("button",{className:"btn primary",disabled:!D.length,onClick:Je,children:"Copy"})]})]},"copy")}),(0,t.jsxs)("div",{className:"panes","data-view":C,children:[Qe(),Ze()]}),(0,t.jsx)("p",{className:"err",role:"alert",children:he}),(0,t.jsxs)("footer",{children:[(0,t.jsx)("button",{className:"btn",id:"add",onClick:Ge,children:"\uFF0B Add setpoint"}),(0,t.jsx)("span",{className:"spacer"}),(0,t.jsx)("button",{className:"btn",disabled:!ke,onClick:qe,children:"Discard"}),(0,t.jsxs)("button",{className:"btn primary",disabled:!ae,onClick:We,children:["Review changes",ae?` (${ae})`:""]})]}),(0,t.jsx)("div",{className:"sr-only","aria-live":"polite","data-live":!0})]}),nt(),at()]})}var dt=`${ze}
  dialog {
    box-sizing: border-box; border: 0; padding: 0; color: inherit;
    background: var(--card-background-color, var(--ha-card-background, #fff));
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3);
  }
  dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
  dialog[data-name="main"] {
    width: min(720px, 100vw - 32px); max-width: none; max-height: min(92dvh, 960px); border-radius: 20px;
    animation: pop 220ms var(--nle-ease);
  }
  dialog[data-name="main"][open] { display: flex; }
  @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(0.98); } }
  @keyframes rise { from { transform: translateY(100%); } }
  .sheet { display: flex; flex-direction: column; min-height: 0; width: 100%; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); gap: 10px; box-sizing: border-box; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  h2 { margin: 0; font-size: 1.25rem; }
  h2:focus { outline: none; }
  .days { display: flex; align-items: center; gap: 4px; }
  .chips { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; flex: 1; justify-content: space-between; }
  .chip {
    position: relative; min-width: 44px; min-height: 44px; padding: 0 6px; border-radius: 22px; border: 1px solid transparent; background: none;
    transition: background-color 150ms, color 150ms;
  }
  .chip.on { background: var(--nle-accent); color: var(--text-primary-color, #fff); }
  .edited-dot { position: absolute; top: 6px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: var(--warning-color, #ffa600); }
  .toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .seg { display: inline-flex; border: 1px solid var(--nle-line); border-radius: 22px; overflow: hidden; }
  .segbtn { min-height: 42px; padding: 0 14px; border: 0; background: none; }
  .segbtn.on { background: color-mix(in srgb, var(--nle-accent) 18%, transparent); font-weight: 600; }
  .copy { border: 1px solid var(--nle-line); border-radius: 12px; margin: 0; padding: 8px 12px; }
  .copy-days { display: flex; flex-wrap: wrap; gap: 0 12px; }
  .check { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
  .check input { width: 20px; height: 20px; }
  .copy-actions, .entry-actions { display: flex; justify-content: flex-end; gap: 8px; }
  .panes { flex: 1; min-height: 0; display: grid; gap: 12px; overflow: hidden; }
  .panes[data-view="list"] .timeline, .panes[data-view="timeline"] .list { display: none; }
  .list { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
  .list ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .carry, .empty { color: var(--nle-muted); padding: 6px 4px; font-size: 0.9rem; }
  .carry span { font-size: 0.8rem; }
  .row {
    display: grid; grid-template-columns: auto auto 1fr; grid-template-areas: "time temp del"; align-items: center; gap: 6px 10px;
    padding: 6px 8px; border-radius: 14px; background: color-mix(in srgb, var(--primary-text-color, #000) 4%, transparent);
    transition: box-shadow 200ms;
  }
  .row.edited { box-shadow: inset 3px 0 0 var(--warning-color, #ffa600); }
  .ctl { display: inline-flex; align-items: center; }
  .ctl.time { grid-area: time; }
  .ctl.temp { grid-area: temp; }
  .del { grid-area: del; justify-self: end; border-color: transparent; }
  .val { min-width: 58px; text-align: center; font-weight: 600; font-size: 1.05rem; padding: 10px 2px; border-radius: 8px; }
  .tempval { background: var(--sw); color: #1d1d1f; margin: 0 2px; }
  .ctl .btn.icon { border-color: transparent; font-size: 1.2rem; }
  .timeline { min-height: 0; display: flex; }
  .tl-scroll { flex: 1; overflow-y: auto; overscroll-behavior: contain; max-height: 60dvh; border-radius: 12px; touch-action: pan-y; }
  .track { position: relative; margin-left: 40px; }
  .hour { position: absolute; left: -40px; width: 34px; text-align: right; font-size: 0.75rem; color: var(--nle-muted); transform: translateY(-50%); }
  .hour::after { content: ""; position: absolute; left: 40px; width: 2000px; top: 50%; border-top: 1px solid var(--nle-line); }
  .block { position: absolute; left: 0; right: 0; background: var(--c); border-radius: 8px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.6); color: #1d1d1f; will-change: auto; }
  .block.edited { outline: 2px solid var(--warning-color, #ffa600); outline-offset: -2px; }
  .block.dragging { z-index: 2; box-shadow: 0 8px 24px rgba(0,0,0,0.25); will-change: transform; }
  .block-btn { position: absolute; inset: 0; width: 100%; border: 0; background: none; display: flex; align-items: flex-start; gap: 10px; padding: 6px 10px; color: inherit; text-align: left; overflow: hidden; }
  .block-btn:disabled { cursor: default; opacity: 0.85; }
  .b-time { font-size: 0.8rem; }
  .b-temp { font-weight: 700; }
  .handle { position: absolute; top: -22px; right: 8px; width: 88px; height: 44px; touch-action: none; cursor: ns-resize; display: flex; align-items: center; justify-content: center; }
  .grip { width: 36px; height: 6px; border-radius: 3px; background: rgba(0,0,0,0.55); box-shadow: 0 0 0 2px rgba(255,255,255,0.8); }
  .bubble { position: absolute; right: 96px; padding: 2px 8px; border-radius: 10px; background: var(--primary-text-color, #000); color: var(--card-background-color, #fff); font-size: 0.8rem; opacity: 0; transition: opacity 120ms; pointer-events: none; }
  .dragging .bubble { opacity: 1; }
  .err { margin: 0; min-height: 1.2em; color: var(--error-color, #db4437); font-size: 0.9rem; }
  .err:empty { min-height: 0; }
  .warn { margin: 0; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent); }
  .ok { margin: 0; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--success-color, #43a047) 15%, transparent); }
  .small { font-size: 0.85rem; }
  footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .spacer { flex: 1; }
  dialog.entry, dialog.review {
    width: min(520px, 100vw - 24px); max-width: none; border-radius: 20px; padding: 16px; animation: pop 200ms var(--nle-ease);
  }
  dialog.review { max-height: 85dvh; overflow: auto; }
  .single { margin: 0 0 8px; }
  .diff { padding-left: 1.2em; }
  .review p.small { overflow-wrap: anywhere; }
  pre { max-height: 40dvh; overflow: auto; font-size: 0.75rem; background: color-mix(in srgb, var(--primary-text-color, #000) 6%, transparent); padding: 8px; border-radius: 8px; white-space: pre-wrap; word-break: break-all; }
  h3, h4 { margin: 0 0 8px; }
  h3:focus { outline: none; }
  /* Phone: full-screen editor, bottom sheets. */
  @media (max-width: 599px) {
    .days > .btn.icon { display: none; }
    .chips { gap: 2px; }
    .chips .chip { flex: 1; }
    .segbtn { padding: 0 10px; }
    .ctl .btn.icon { width: 36px; min-width: 36px; }
    .val { min-width: 52px; }
    .row { gap: 6px; padding: 6px 4px; }
    #add { order: -1; flex-basis: 100%; border-style: dashed; }
    footer .spacer { display: none; }
    footer .btn.primary { flex: 1; }
    dialog[data-name="main"] { width: 100vw; height: 100dvh; max-height: none; border-radius: 0; margin: 0; animation-name: rise; }
    dialog.entry, dialog.review { margin: auto 0 0; width: 100vw; border-radius: 20px 20px 0 0; animation-name: rise; padding-bottom: calc(16px + env(safe-area-inset-bottom)); }
    .tl-scroll { max-height: none; }
    .chips .chip { min-width: 0; padding: 0 2px; font-size: 0.85rem; }
  }
  @media (max-width: 359px) {
    .row { grid-template-columns: auto 1fr; grid-template-areas: "time del" "temp temp"; }
    .sheet { padding-left: 10px; padding-right: 10px; }
  }
  /* Wide: list and timeline side by side, no toggle. */
  @media (min-width: 768px) {
    dialog[data-name="main"] { width: min(980px, 100vw - 48px); }
    .panes { grid-template-columns: 1.1fr 1fr; }
    .panes[data-view] .timeline, .panes[data-view] .list { display: flex; flex-direction: column; }
    .seg { display: none; }
    .tl-scroll { max-height: 62dvh; }
  }
`,ue=class extends HTMLElement{#e;#a;#t=null;#n;constructor(){super(),this.#e=this.attachShadow({mode:"open"});let g=document.createElement("style");g.textContent=dt;let h=document.createElement("div");this.#e.append(g,h),this.#a=(0,Ie.createRoot)(h)}open(g){this.#n=g.hass,this.#t={opts:g},this.#o()}updateHass(g){this.#n=g,this.#t&&this.#o()}#o(){this.#a.render((0,t.jsx)(Se,{reducedMotion:"user",children:(0,t.jsx)(lt,{session:this.#t,hass:this.#n,root:this.#e})}))}};customElements.get("nle-schedule-editor")||customElements.define("nle-schedule-editor",ue);
