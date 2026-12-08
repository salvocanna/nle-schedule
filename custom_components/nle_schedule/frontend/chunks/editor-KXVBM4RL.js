import{A as W,B as k,C as Q,a as N,b as p,c as q,d as b,e as B,f as V,g as v,h as Y,i as j,j as G,k as $,l as S,m as P,n as D,o as T,p as u,q as O,r as R,s as F,t as A,u as L,v as J,w as z,x as U}from"./chunk-GIXVJLQA.js";var X={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Z=o=>(...c)=>({_$litDirective$:o,values:c}),M=class{constructor(c){}get _$AU(){return this._$AM._$AU}_$AT(c,e,i){this._$Ct=c,this._$AM=e,this._$Ci=i}_$AS(c,e){return this.update(c,e)}update(c,e){return this.render(...e)}};var{I:oe}=B,ee=o=>o;var te=()=>document.createComment(""),E=(o,c,e)=>{let i=o._$AA.parentNode,t=c===void 0?o._$AB:c._$AA;if(e===void 0){let r=i.insertBefore(te(),t),s=i.insertBefore(te(),t);e=new oe(r,s,o,o.options)}else{let r=e._$AB.nextSibling,s=e._$AM,a=s!==o;if(a){let n;e._$AQ?.(o),e._$AM=o,e._$AP!==void 0&&(n=o._$AU)!==s._$AU&&e._$AP(n)}if(r!==t||a){let n=e._$AA;for(;n!==r;){let d=ee(n).nextSibling;ee(i).insertBefore(n,t),n=d}}}return e},x=(o,c,e=o)=>(o._$AI(c,e),o),le={},ie=(o,c=le)=>o._$AH=c,se=o=>o._$AH,C=o=>{o._$AR(),o._$AA.remove()};var re=(o,c,e)=>{let i=new Map;for(let t=c;t<=e;t++)i.set(o[t],t);return i},ae=Z(class extends M{constructor(o){if(super(o),o.type!==X.CHILD)throw Error("repeat() can only be used in text expressions")}dt(o,c,e){let i;e===void 0?e=c:c!==void 0&&(i=c);let t=[],r=[],s=0;for(let a of o)t[s]=i?i(a,s):s,r[s]=e(a,s),s++;return{values:r,keys:t}}render(o,c,e){return this.dt(o,c,e).values}update(o,[c,e,i]){let t=se(o),{values:r,keys:s}=this.dt(c,e,i);if(!Array.isArray(t))return this.ut=s,r;let a=this.ut??=[],n=[],d,y,l=0,g=t.length-1,h=0,m=r.length-1;for(;l<=g&&h<=m;)if(t[l]===null)l++;else if(t[g]===null)g--;else if(a[l]===s[h])n[h]=x(t[l],r[h]),l++,h++;else if(a[g]===s[m])n[m]=x(t[g],r[m]),g--,m--;else if(a[l]===s[m])n[m]=x(t[l],r[m]),E(o,n[m+1],t[l]),l++,m--;else if(a[g]===s[h])n[h]=x(t[g],r[h]),E(o,t[l],t[g]),g--,h++;else if(d===void 0&&(d=re(s,h,m),y=re(a,l,g)),d.has(a[l]))if(d.has(a[g])){let f=y.get(s[h]),H=f!==void 0?t[f]:null;if(H===null){let K=E(o,t[l]);x(K,r[h]),n[h]=K}else n[h]=x(H,r[h]),E(o,t[l],H),t[f]=null;h++}else C(t[g]),g--;else C(t[l]),l++;for(;h<=m;){let f=E(o,n[m+1]);x(f,r[h]),n[h++]=f}for(;l<=g;){let f=t[l++];f!==null&&C(f)}return this.ut=s,ie(o,n),q}});var w=64,ne=2700,I=class extends V{constructor(){super();this._rects=new Map;this._groups=[],this._redo=[],this._day="0",this._view="list",this._sheetKey=null,this._error="",this._review=null,this._copyOpen=!1,this._copyTargets=[],this._deviceChanged=!1}static{this.properties={_original:{state:!0},_groups:{state:!0},_redo:{state:!0},_day:{state:!0},_view:{state:!0},_sheetKey:{state:!0},_error:{state:!0},_review:{state:!0},_copyOpen:{state:!0},_copyTargets:{state:!0},_deviceChanged:{state:!0}}}open(e){this._opts=e,this._hass=e.hass,this._loadFromSensor();let i=R(new Date,e.tz).weekday;this._day=String(e.day??i),this._error="",this._review=null,this.updateComplete.then(()=>{let t=this._dlg("main");t.open||t.showModal(),this.renderRoot.querySelector("#ttl")?.focus(),this._scrollTimeline()})}updateHass(e){this._hass=e;let i=e.states[this._opts?.sensorEntity??""]?.attributes?.sha256;this._baseSha&&i&&i!==this._baseSha&&(this._groups.length?this._deviceChanged=!0:this._loadFromSensor())}_loadFromSensor(){let e=this._hass.states[this._opts.sensorEntity]?.attributes??{};this._original={ver:e.ver,name:e.name,schedule_mode:e.schedule_mode,days:e.days??{}},this._baseSha=e.sha256,this._entryId=e.config_entry_id,this._groups=[],this._redo=[],this._deviceChanged=!1}_dlg(e){return this.renderRoot.querySelector(`dialog[data-name=${e}]`)}_touch(){return{touched_at:Math.floor(Date.now()/1e3),touched_by:1,touched_tzo:R(new Date,this._opts?.tz??"UTC").offset}}get _ops(){return this._groups.flat()}get _current(){return L(this._original,this._ops,this._touch())}_do(e,i){try{L(this._current,e,this._touch())}catch(t){return this._error=t instanceof j?t.message:String(t),!1}return this._error="",this._groups=[...this._groups,e],this._redo=[],k(this.renderRoot,i),!0}_undo(){this._groups.length&&(this._redo=[...this._redo,this._groups.at(-1)],this._groups=this._groups.slice(0,-1),this._error="",k(this.renderRoot,"Undone"))}_redoOne(){this._redo.length&&(this._groups=[...this._groups,this._redo.at(-1)],this._redo=this._redo.slice(0,-1),k(this.renderRoot,"Redone"))}_discard(){this._groups.length&&!confirm("Discard all changes?")||(this._groups=[],this._redo=[],this._error="",k(this.renderRoot,"All changes discarded"))}_stepTemp(e,i){let t=this._current.days[this._day][e],r=S(t);if(r===void 0)return;let s=F(P(r)+i*.5);s!==r&&this._do([{op:"set_temp",day:this._day,key:e,temp:s}],`${u(t.time)} set to ${D(s).replace("\xB0"," degrees")}`)}_stepTime(e,i){let t=this._current.days[this._day][e],[r,s]=A(this._current,this._day,e),a=Math.min(s,Math.max(r,t.time+i));if(a===t.time){this._error=`Can't move past ${i<0?u(r-900):u(s+900)}: another setpoint is there.`;return}this._do([{op:"move",day:this._day,key:e,time:a}],`${u(t.time)} moved to ${u(a)}`)}_delete(e){let i=this._current.days[this._day][e],t=$(this._current,this._day),r=t.findIndex(s=>s.key===e);this._do([{op:"delete",day:this._day,key:e}],`${u(i.time)} setpoint deleted`)&&(this._sheetKey=null,this.updateComplete.then(()=>{let s=t[r+1]?.key??t[r-1]?.key;(s?this.renderRoot.querySelector(`[data-row="${s}"] [role=spinbutton]`):this.renderRoot.querySelector("#add"))?.focus()}))}_add(){let e=$(this._current,this._day),i=[0,...e.map(n=>n.entry.time),86400],t=0,r=6*3600;for(let n=0;n<i.length-1;n++){let d=i[n+1]-i[n];d>t&&(t=d,r=i[n]+Math.floor(d/2/900)*900)}e.some(n=>n.entry.time===r)&&(r+=900);let s=[...e].reverse().find(n=>n.entry.time<r),a=s?P(S(s.entry)??20):20;this._do([{op:"add",day:this._day,time:r,temp:a}],`Setpoint added at ${u(r)}`)&&this.updateComplete.then(()=>{let n=$(this._current,this._day).find(d=>d.entry.time===r)?.key;this.renderRoot.querySelector(`[data-row="${n}"] [role=spinbutton]`)?.focus()})}_applyCopy(){let e=this._copyTargets.filter(t=>t!==this._day);if(!e.length)return;let i=J(this._current,this._day,e);this._do(i,`${v[+this._day]} copied to ${e.map(t=>v[+t]).join(", ")}`)&&(this._copyOpen=!1,this._copyTargets=[])}_close(){this._groups.length&&!confirm("Close and discard your unsaved changes?")||(this._groups=[],this._redo=[],this._dlg("main").close(),this._opts?.opener?.focus())}async _reviewChanges(){let e=z(this._original,this._current),i=e.map(t=>`${t.day}/${t.key}`).sort();this._review={state:"loading"},await this.updateComplete,this._dlg("review").showModal(),this.renderRoot.querySelector("#review-ttl")?.focus();try{let t=await this._hass.callWS({type:"call_service",domain:"nle_schedule",service:"preview_set_schedule",service_data:{config_entry_id:this._entryId,changes:this._ops,...this._baseSha?{base_sha256:this._baseSha}:{}},return_response:!0});this._review={state:"done",result:t.response,localKeys:i,changes:e}}catch(t){this._review={state:"error",message:t?.message??String(t)}}}_startOver(){this._loadFromSensor(),this._dlg("review").close(),k(this.renderRoot,"Reloaded the latest schedule; your edits were cleared")}_onHandleDown(e,i){let t=e.currentTarget.closest(".block"),[r,s]=A(this._current,this._day,i),a=this._current.days[this._day][i].time;e.currentTarget.setPointerCapture(e.pointerId),e.preventDefault();let n=t.querySelector(".bubble");this._drag={key:i,el:t,bubble:n,y0:e.clientY,t0:a,lo:r,hi:s,t:a,id:e.pointerId},t.classList.add("dragging")}_onHandleMove(e){let i=this._drag;if(!i||e.pointerId!==i.id)return;let t=i.t0+(e.clientY-i.y0)/w*3600,r=Math.min(i.hi,Math.max(i.lo,Math.round(t/900)*900));r!==i.t&&(i.t=r,i.el.style.transform=`translateY(${(r-i.t0)/3600*w}px)`,i.bubble.textContent=u(r))}_onHandleUp(e,i=!1){let t=this._drag;!t||e.pointerId!==t.id||(this._drag=void 0,t.el.classList.remove("dragging"),t.el.style.transform="",!i&&t.t!==t.t0&&this._do([{op:"move",day:this._day,key:t.key,time:t.t}],`${u(t.t0)} moved to ${u(t.t)}`))}_scrollTimeline(){let e=this.renderRoot.querySelector(".tl-scroll");if(!e)return;let i=R(new Date,this._opts?.tz??"UTC"),t=String(i.weekday)===this._day?Math.max(0,i.seconds-3600):6*3600;e.scrollTop=t/3600*w}_spinKeys(e,i,t){let r=i==="time"?{ArrowUp:900,ArrowDown:-900,PageUp:3600,PageDown:-3600}:{ArrowUp:1,ArrowDown:-1,PageUp:2,PageDown:-2};if(i==="time"&&(e.key==="Home"||e.key==="End")){e.preventDefault();let[a,n]=A(this._current,this._day,t),d=this._current.days[this._day][t].time,y=e.key==="Home"?a:n;y!==d&&this._do([{op:"move",day:this._day,key:t,time:y}],`${u(d)} moved to ${u(y)}`);return}let s=r[e.key];if(s!==void 0)if(e.preventDefault(),i==="time")this._stepTime(t,s);else for(let a=0;a<Math.abs(s);a++)this._stepTemp(t,s>0?1:-1)}willUpdate(e){W()||!this.hasUpdated||(this._rects.clear(),this.renderRoot.querySelectorAll(".list [data-row]").forEach(i=>this._rects.set(i.dataset.row,i.getBoundingClientRect())))}updated(e){(e.has("_day")||e.has("_view"))&&this._scrollTimeline(),this._rects.size&&(this.renderRoot.querySelectorAll(".list [data-row]").forEach(i=>{let t=this._rects.get(i.dataset.row);if(!t){i.animate([{opacity:0,transform:"scale(0.96)"},{opacity:1,transform:"none"}],{duration:200,easing:"ease-out"});return}let r=t.top-i.getBoundingClientRect().top;Math.abs(r)>1&&i.animate([{transform:`translateY(${r}px)`},{transform:"none"}],{duration:220,easing:"cubic-bezier(0.2,0.8,0.2,1)"})}),this._rects.clear())}render(){if(!this._original)return p`<dialog data-name="main"></dialog>`;let e=this._current,i=R(new Date,this._opts?.tz??"UTC").weekday,t=Array.from({length:7},(n,d)=>String((i+d)%7)),r=+this._day,s=this._groups.length,a=z(this._original,e).length;return p`
      <dialog data-name="main" aria-labelledby="ttl" @cancel=${n=>{n.preventDefault(),this._close()}}>
        <div class="sheet">
          <header class="top">
            <h2 id="ttl" tabindex="-1">Edit ${v[r]}</h2>
            <button class="btn icon" aria-label="Close editor" @click=${this._close}>✕</button>
          </header>
          ${this._deviceChanged?p`<p class="warn" role="status">The schedule changed on the thermostat while you were editing. Your review will be checked against the latest version.</p>`:b}
          <nav class="days" aria-label="Day">
            <button class="btn icon" aria-label="Previous day" @click=${()=>this._day=String((r+6)%7)}>‹</button>
            <div class="chips">
              ${t.map(n=>p`<button class="chip ${n===this._day?"on":""}" aria-pressed=${n===this._day} aria-label=${v[+n]} @click=${()=>this._day=n}>
                ${Y[+n]}${e.days[n]!==this._original.days[n]?p`<span class="edited-dot" aria-hidden="true"></span>`:b}
              </button>`)}
            </div>
            <button class="btn icon" aria-label="Next day" @click=${()=>this._day=String((r+1)%7)}>›</button>
          </nav>
          <div class="toolbar">
            <button class="btn icon" aria-label="Undo" ?disabled=${!s} @click=${this._undo}>↶</button>
            <button class="btn icon" aria-label="Redo" ?disabled=${!this._redo.length} @click=${this._redoOne}>↷</button>
            <div class="seg" role="group" aria-label="View">
              <button class="segbtn ${this._view==="list"?"on":""}" aria-pressed=${this._view==="list"} @click=${()=>this._view="list"}>List</button>
              <button class="segbtn ${this._view==="timeline"?"on":""}" aria-pressed=${this._view==="timeline"} @click=${()=>this._view="timeline"}>Timeline</button>
            </div>
            <button class="btn" @click=${()=>{this._copyTargets=[],this._copyOpen=!this._copyOpen}} aria-expanded=${this._copyOpen}>Copy…</button>
          </div>
          ${this._copyOpen?this._renderCopy():b}
          <div class="panes" data-view=${this._view}>
            ${this._renderList(e)}
            ${this._renderTimeline(e)}
          </div>
          <p class="err" role="alert">${this._error}</p>
          <footer>
            <button class="btn" id="add" @click=${this._add}>＋ Add setpoint</button>
            <span class="spacer"></span>
            <button class="btn" ?disabled=${!s} @click=${this._discard}>Discard</button>
            <button class="btn primary" ?disabled=${!a} @click=${this._reviewChanges}>Review changes${a?` (${a})`:""}</button>
          </footer>
          <div class="sr-only" aria-live="polite" data-live></div>
        </div>
        ${this._renderEntrySheet(e)}
        ${this._renderReview()}
      </dialog>
    `}_renderCopy(){return p`<fieldset class="copy">
      <legend>Copy ${v[+this._day]}'s setpoints to</legend>
      <div class="copy-days">
        ${v.map((e,i)=>String(i)===this._day?b:p`<label class="check">
          <input type="checkbox" .checked=${this._copyTargets.includes(String(i))}
            @change=${t=>{let r=t.target.checked;this._copyTargets=r?[...this._copyTargets,String(i)]:this._copyTargets.filter(s=>s!==String(i))}} />${e}</label>`)}
      </div>
      <div class="copy-actions">
        <button class="btn" @click=${()=>this._copyOpen=!1}>Cancel</button>
        <button class="btn primary" ?disabled=${!this._copyTargets.length} @click=${this._applyCopy}>Copy</button>
      </div>
    </fieldset>`}_renderList(e){let i=e.days[this._day]??{},t=O(e,+this._day,1)[0],r=$(e,this._day);return p`<section class="list" aria-label="Setpoints for ${v[+this._day]}">
      ${t&&(!r.length||r[0].entry.time>0)?p`<div class="carry num">00:00 · ${T(t.entry)} <span>carried over from the day before</span></div>`:b}
      <ol>
        ${ae(r,s=>s.key,s=>this._renderRow(s.key,s.entry,i))}
      </ol>
      ${r.length?b:p`<p class="empty">No setpoints on this day.</p>`}
    </section>`}_renderRow(e,i,t){let[r,s]=A(this._current,this._day,e),a=S(i),n=this._original.days[this._day]?.[e]!==t[e],d=u(i.time),y=a===void 0?"":`${D(a).replace("\xB0","")} degrees`;return p`<li class="row ${n?"edited":""}" data-row=${e}>
      <div class="ctl time" role="group" aria-label="Time of ${d} setpoint">
        <button class="btn icon" aria-label="15 minutes earlier" ?disabled=${i.time<=r} @click=${()=>this._stepTime(e,-900)}>−</button>
        <span class="val num" role="spinbutton" tabindex="0" aria-label="Time" aria-valuemin=${r} aria-valuemax=${s} aria-valuenow=${i.time}
          aria-valuetext=${d} @keydown=${l=>this._spinKeys(l,"time",e)}>${d}</span>
        <button class="btn icon" aria-label="15 minutes later" ?disabled=${i.time>=s} @click=${()=>this._stepTime(e,900)}>+</button>
      </div>
      <div class="ctl temp" role="group" aria-label="Temperature at ${d}">
        <button class="btn icon" aria-label="Half a degree cooler" ?disabled=${i.type==="RANGE"} @click=${()=>this._stepTemp(e,-1)}>−</button>
        <span class="val num tempval" role="spinbutton" tabindex="0" aria-label="Temperature" aria-valuemin="9" aria-valuemax="32"
          aria-valuenow=${a??0} aria-valuetext=${y} title=${a!==void 0?`Stored: ${a}`:""}
          style="--sw:${U(a)}" @keydown=${l=>this._spinKeys(l,"temp",e)}>${T(i)}</span>
        <button class="btn icon" aria-label="Half a degree warmer" ?disabled=${i.type==="RANGE"} @click=${()=>this._stepTemp(e,1)}>+</button>
      </div>
      <button class="btn icon del" aria-label="Delete ${d} setpoint" @click=${()=>this._delete(e)}>🗑</button>
    </li>`}_renderTimeline(e){let i=O(e,+this._day,1),t=$(e,this._day),r=new Map;return t.forEach((s,a)=>{let n=a>0?t[a-1].entry.time:-1/0,d=a<t.length-1?t[a+1].entry.time:1/0;r.set(s.key,s.entry.time-n>=ne&&d-s.entry.time>=ne)}),p`<section class="timeline" aria-label="Timeline for ${v[+this._day]}">
      <div class="tl-scroll">
        <div class="track" style="height:${24*w}px">
          ${Array.from({length:24},(s,a)=>p`<div class="hour num" style="top:${a*w}px" aria-hidden="true">${String(a).padStart(2,"0")}</div>`)}
          ${i.map(s=>{let a=s.day===this._day&&G(e.days[this._day]?.[s.key])&&s.start===s.entry.time,n=s.start/3600*w,d=Math.max((s.end-s.start)/3600*w,4),y=a&&this._original.days[this._day]?.[s.key]!==e.days[this._day][s.key];return p`<div class="block ${y?"edited":""}" style="top:${n}px;height:${d}px;--c:${U(S(s.entry))}">
              <button class="block-btn num" ?disabled=${!a}
                aria-label=${a?`${u(s.start)}, ${T(s.entry)}. Edit`:`Carried over: ${T(s.entry)}`}
                @click=${()=>{a&&(this._sheetKey=s.key,this.updateComplete.then(()=>this._dlg("entry").showModal()))}}>
                <span class="b-time">${u(s.start)}</span><span class="b-temp">${T(s.entry)}</span>
              </button>
              ${a&&r.get(s.key)?p`<div class="handle" aria-hidden="true"
                @pointerdown=${l=>this._onHandleDown(l,s.key)}
                @pointermove=${this._onHandleMove}
                @pointerup=${l=>this._onHandleUp(l)}
                @pointercancel=${l=>this._onHandleUp(l,!0)}
                @lostpointercapture=${l=>this._onHandleUp(l,!0)}><span class="grip"></span><span class="bubble num"></span></div>`:b}
            </div>`})}
        </div>
      </div>
    </section>`}_renderEntrySheet(e){let i=this._sheetKey,t=i?e.days[this._day]?.[i]:void 0;return p`<dialog data-name="entry" class="entry" aria-labelledby="entry-ttl"
      @close=${()=>{let r=this._sheetKey;this._sheetKey=null,r&&this.renderRoot.querySelector(`.block-btn[aria-label^="${t?u(t.time):""}"]`)?.focus()}}>
      ${t&&i?p`<h3 id="entry-ttl">${v[+this._day]} · ${u(t.time)}</h3>
        <ol class="list single">${this._renderRow(i,t,e.days[this._day])}</ol>
        <p class="err" role="alert">${this._error}</p>
        <div class="entry-actions"><button class="btn primary" @click=${()=>this._dlg("entry").close()}>Done</button></div>`:b}
    </dialog>`}_renderReview(){let e=this._review,i=b;if(e?.state==="loading")i=p`<p role="status">Asking Home Assistant to prepare the request…</p>`;else if(e?.state==="error")i=p`<p class="err" role="alert">Preview failed: ${e.message}</p>`;else if(e?.state==="done"){let t=e.result??{};if(t.stale)i=p`<p class="warn" role="status">The schedule on the thermostat changed since you started editing. Nothing was applied or sent.</p>
          <div class="entry-actions"><button class="btn primary" @click=${this._startOver}>Start over from the latest schedule</button></div>`;else{let r=[...t.changed_entries??[]].sort(),s=JSON.stringify(r)===JSON.stringify(e.localKeys),a=t.would_send?.body??"";try{a=JSON.stringify(JSON.parse(a),null,1)}catch{}i=p`
          <p class="ok" role="status"><strong>Preview only: nothing was sent to the thermostat.</strong> Writing is not enabled in this version.</p>
          <h4>${e.changes.length} change${e.changes.length===1?"":"s"}</h4>
          <ol class="diff num">${e.changes.map(n=>p`<li class=${n.kind}>${n.text}</li>`)}</ol>
          <p class=${s?"ok small":"warn small"}>${s?`Every other entry is byte-identical to the current schedule (${r.length} entr${r.length===1?"y":"ies"} changed).`:`Check failed: the integration reports changes to ${r.join(", ")||"nothing"}, but you edited ${e.localKeys.join(", ")}.`}</p>
          <details>
            <summary>Request that would be sent</summary>
            <p class="small num">${t.would_send?.method} ${t.would_send?.path} · ${t.would_send_bytes} bytes · sha256 ${String(t.would_send_sha256).slice(0,12)}…</p>
            <pre>${a}</pre>
          </details>`}}return p`<dialog data-name="review" class="review" aria-labelledby="review-ttl">
      <h3 id="review-ttl" tabindex="-1">Review changes</h3>
      ${i}
      <div class="entry-actions"><button class="btn" @click=${()=>this._dlg("review").close()}>Back to editing</button></div>
    </dialog>`}static{this.styles=[Q,N`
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
    `]}};customElements.get("nle-schedule-editor")||customElements.define("nle-schedule-editor",I);export{I as NleScheduleEditor};
