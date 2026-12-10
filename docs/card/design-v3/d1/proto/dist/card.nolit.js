import{LitElement as pe,html as l,css as le,nothing as f,svg as Q,unsafeCSS as ce}from"lit";var C=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],H=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],v=class extends Error{},j=o=>!!o&&o.entry_type!=="continuation";function q(o,a){let e=o.days?.[a]??{};return Object.entries(e).filter(([,r])=>j(r)).map(([r,t])=>({day:a,key:r,entry:t})).sort((r,t)=>r.entry.time-t.entry.time)}function U(o){if(typeof o.temp=="number")return o.temp;if(typeof o["temp-min"]=="number")return o["temp-min"]}function g(o){let a=o*2,e=Math.floor(a),r=a-e,t;return Math.abs(r-.5)<1e-9?t=e%2===0?e:e+1:t=Math.round(a),t/2}function B(o){if(o===void 0)return"\u2013";let a=g(o);return Number.isInteger(a)?`${a}\xB0`:`${a.toFixed(1)}\xB0`}function S(o){let a=(o%86400+86400)%86400,e=Math.floor(a/3600),r=Math.floor(a%3600/60);return`${String(e).padStart(2,"0")}:${String(r).padStart(2,"0")}`}var k=o=>Math.min(85500,Math.max(0,Math.round(o/900)*900)),z=o=>Math.min(32,Math.max(9,Math.round(o/.5)*.5));function ne(o,a,e){let r=q(o,a),t=r.findIndex(n=>n.key===e),i=t>0?r[t-1].entry.time+900:0,s=t>=0&&t<r.length-1?r[t+1].entry.time-900:85500;return[i,s]}function se(o){let a=[],e=new Set;for(let[r,t]of Object.entries(o))j(t)&&((t.time%900!==0||t.time<0||t.time>=86400)&&a.push(`entry ${r}: time ${t.time} not a 15-minute step in a day`),e.has(t.time)&&a.push(`entry ${r}: duplicate time ${S(t.time)}`),e.add(t.time));return a}function ae(o){let a=Object.keys(o).map(Number).filter(Number.isFinite);return String(a.length?Math.max(...a)+1:0)}function oe(o,a,e){let r=o.days?.[a.day];if(!/^[0-6]$/.test(a.day)||!r)throw new v(`unknown day ${a.day}`);let t;if(a.op==="add"){let s=a.time;if(s!==k(s))throw new v("time must be a 15-minute step");if(q(o,a.day).some(d=>d.entry.time===s))throw new v(`a setpoint already exists at ${S(s)}`);let n=z(a.temp),m=o.schedule_mode==="COOL"?"COOL":"HEAT";t={...r,[ae(r)]:{entry_type:"setpoint",temp:n,time:s,type:m,...e}}}else{let s=r[a.key];if(!s)throw new v(`no entry ${a.key} on day ${a.day}`);if(!j(s))throw new v("continuation entries cannot be edited");if(a.op==="delete"){let{[a.key]:n,...m}=r;t=m}else if(a.op==="move"){let[n,m]=ne(o,a.day,a.key);if(a.time!==k(a.time)||a.time<n||a.time>m)throw new v(`time must stay between ${S(n)} and ${S(m)}`);t={...r,[a.key]:{...s,time:a.time,...e}}}else{if(s.type==="RANGE")throw new v("editing RANGE setpoints is not supported yet");t={...r,[a.key]:{...s,temp:z(a.temp),...e}}}}let i=se(t);if(i.length)throw new v(i.join("; "));return{...o,days:{...o.days,[a.day]:t}}}function K(o,a,e){return a.reduce((r,t)=>oe(r,t,e),o)}function W(o=260,a=26,e=1){let r=.008333333333333333,t=0,i=0,s=0,n=[];for(;s<2;){let p=(-o*(t-1)-a*i)/e;if(i+=p*r,t+=i*r,s+=r,n.push(t),Math.abs(1-t)<.0015&&Math.abs(i)<.01)break}let m=Math.max(1,Math.floor(n.length/40)),d=n.filter((p,y)=>y%m===0);return d[d.length-1]=1,{easing:`linear(0, ${d.map(p=>+p.toFixed(3)).join(", ")})`,duration:Math.round(s*1e3)}}var G=typeof CSS<"u"&&CSS.supports?.("transition-timing-function","linear(0, 1)"),P=G?W(420,32):{easing:"cubic-bezier(.2,.9,.25,1.05)",duration:280},J=G?W(220,24):{easing:"cubic-bezier(.2,.8,.2,1)",duration:420},D=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function Z(o,a="[data-flip]"){let e=new Map;return o.querySelectorAll(a).forEach(r=>e.set(r.dataset.flip,r.getBoundingClientRect())),e}function V(o,a,e={}){if(D())return;let r=e.spring??J,t=0;o.querySelectorAll("[data-flip]").forEach(i=>{let s=a.get(i.dataset.flip),n=i.getBoundingClientRect();if(!s||!n.width||!n.height)return;let m=s.left-n.left,d=s.top-n.top,p=s.width/n.width,y=s.height/n.height;Math.abs(m)<.5&&Math.abs(d)<.5&&Math.abs(p-1)<.01&&Math.abs(y-1)<.01||i.animate([{transformOrigin:"0 0",transform:`translate(${m}px,${d}px) scale(${p},${y})`},{transformOrigin:"0 0",transform:"none"}],{duration:r.duration,easing:r.easing,delay:(e.stagger??0)*t++,fill:"backwards"})})}function A(o,a,e=J){if(D())return;let r=o.getBoundingClientRect().height;Math.abs(r-a)<1||o.animate([{height:`${a}px`,overflow:"hidden"},{height:`${r}px`,overflow:"hidden"}],{duration:e.duration,easing:e.easing})}function R(o,a=30,e="translateY(6px) scale(.85)"){if(D())return;let r=0;for(let t of o)t.animate([{opacity:0,transform:e},{opacity:1,transform:"none"}],{duration:P.duration,easing:P.easing,delay:60+a*r++,fill:"backwards"})}var ee=14,me=12,ue=6,I=o=>{let a=Math.max(-1,Math.min(1,(o-18)/4.5)),e=Math.abs(a),r=a<0?240:75-45*a;return`oklch(${(.8-.08*e).toFixed(3)} ${(.035+.14*e).toFixed(3)} ${r.toFixed(0)})`},te=o=>`${o.toFixed(1)}\xB0`,u=o=>B(o),h=o=>S(o),re=o=>{let a=Math.floor(o/3600),e=Math.round(o%3600/60);return a?e?`${a} h ${e}`:`${a} h`:`${e} min`},Y=class extends pe{constructor(){super(...arguments);this._items=[];this._open=null;this._sel=null;this._drag=null;this._tray=!1;this._preview=null;this._busy=!1;this._say="";this._seq=0;this._dragged=!1}tap(e){if(this._dragged){this._dragged=!1;return}this.select(e)}willUpdate(e){if(e.has("schedule")&&this.schedule&&this.schedule!==this._base){this._base=this.schedule;let r=[];for(let t=0;t<7;t++)for(let i of q(this.schedule,String(t))){let s=U(i.entry)??0;r.push({id:`${t}.${i.key}`,day:t,key:i.key,time:i.entry.time,temp:s,time0:i.entry.time,temp0:s})}this._items=r}}live_(e){return this._items.filter(r=>r.day===e&&!r.deleted).sort((r,t)=>r.time-t.time||(r.key??"").localeCompare(t.key??""))}periods(e){let r=this.live_(e),t;for(let s=1;s<=7&&!t;s++){let n=this.live_((e-s+7)%7);t=n[n.length-1]}!t&&r.length&&(t=r[r.length-1]);let i=[];return t&&(!r.length||r[0].time>0)&&i.push({id:`${e}|c`,item:t,start:0,end:r[0]?.time??86400,carried:!0}),r.forEach((s,n)=>i.push({id:`${e}|${s.id}`,item:s,start:s.time,end:r[n+1]?.time??86400,carried:!1})),i}domain(){let e=this._items.filter(i=>!i.deleted).map(i=>g(i.temp)),r=Math.floor(Math.min(...e))-1,t=Math.ceil(Math.max(...e))+1;if(t-r<6){let i=(t+r)/2;r=Math.floor(i-3),t=r+6}return[Math.max(9,r),Math.min(32,t)]}conflicts(e){let r=new Map;for(let t of this.live_(e))r.set(t.time,[...r.get(t.time)??[],t]);return[...r.values()].filter(t=>t.length>1)}changed(e){return e.isNew||e.deleted||e.time!==e.time0||g(e.temp)!==g(e.temp0)||e.temp!==e.temp0}ops(){let e=[];for(let r=0;r<7;r++){let t=String(r),i=this._items.filter(n=>n.day===r);for(let n of i)n.deleted&&n.key&&e.push({op:"delete",day:t,key:n.key});let s=i.filter(n=>!n.deleted&&n.key&&n.time!==n.time0);s.filter(n=>n.time>n.time0).sort((n,m)=>m.time0-n.time0).forEach(n=>e.push({op:"move",day:t,key:n.key,time:n.time})),s.filter(n=>n.time<n.time0).sort((n,m)=>n.time0-m.time0).forEach(n=>e.push({op:"move",day:t,key:n.key,time:n.time}));for(let n of i)!n.deleted&&n.key&&n.temp!==n.temp0&&e.push({op:"set_temp",day:t,key:n.key,temp:n.temp});for(let n of i)!n.deleted&&n.isNew&&e.push({op:"add",day:t,time:n.time,temp:n.temp})}return e}changes(){return this._items.filter(e=>this.changed(e)).sort((e,r)=>e.day-r.day||(e.time0??e.time)-(r.time0??r.time)).map(e=>{let r=H[e.day];if(e.isNew)return{kind:"added",text:`${r} ${h(e.time)} ${u(e.temp)}, new`};if(e.deleted)return{kind:"removed",text:`${r} ${h(e.time0)} ${u(e.temp0)}, removed`};let t=[e.time!==e.time0?`${h(e.time0)} \u2192 ${h(e.time)}`:h(e.time)];return e.temp!==e.temp0&&t.push(`${u(e.temp0)} \u2192 ${u(e.temp)}`),{kind:"changed",text:`${r} ${t.join(", ")}`}})}result(){let e=this.ops();if(!e.length||!this._base)return{changes:[]};try{return K(this._base,e,{touched_at:0,touched_by:0,touched_tzo:0}),{changes:this.changes()}}catch(r){return{changes:this.changes(),error:r.message}}}patch(e,r){this._items=this._items.map(t=>t.id===e?{...t,...r}:t),this._preview=null}bounds(e){let r=this.live_(e.day).filter(s=>s.id!==e.id),t=r.filter(s=>s.time<e.time||s.time===e.time&&s.id<e.id).pop(),i=r.find(s=>s.time>e.time||s.time===e.time&&s.id>e.id);return[t?t.time+900:0,i?i.time-900:85500]}setTemp(e,r){let t=z(r);t!==g(e.temp)&&(this.patch(e.id,{temp:e.temp0!==void 0&&t===g(e.temp0)?e.temp0:t}),this.tick(),this.announce(e.id))}setTime(e,r){let[t,i]=this.bounds(e),s=Math.min(i,Math.max(t,k(r)));s!==e.time&&(this.patch(e.id,{time:s}),this.tick(),this.announce(e.id))}tick(){try{navigator.vibrate?.(4)}catch{}}announce(e){let r=this._items.find(t=>t.id===e);r&&(this._say=`${C[r.day]}, from ${h(r.time)}, ${u(r.temp)}`)}async remove(e){let r=this.renderRoot.querySelector(`[data-row="${e.id}"]`);r&&!D()&&await r.animate([{height:`${r.offsetHeight}px`,opacity:1},{height:"0px",opacity:0}],{duration:220,easing:"ease-in",fill:"forwards"}).finished,e.isNew?this._items=this._items.filter(t=>t.id!==e.id):this.patch(e.id,{deleted:!0}),this._sel=null,this._say=`Removed the ${h(e.time)} setpoint`}async split(e){let r=k((e.start+e.end)/2);if(r<=e.start||r>=e.end)return;let t={id:`n${++this._seq}`,day:this._open,time:r,temp:g(e.item.temp),isNew:!0};this._items=[...this._items,t],this._sel=t.id,this._preview=null,await this.updateComplete;let i=this.renderRoot.querySelector(`[data-row="${t.id}"]`);i&&(A(i,0,P),R(i.querySelectorAll(".time,.bubble"))),this._say=`Added a setpoint at ${h(r)}, ${u(t.temp)}. Adjust it below.`}keep(e,r){for(let t of e)t!==r&&this.patch(t.id,{deleted:!0});this._say=`Kept ${u(r.temp)} at ${h(r.time)}`}discard(){this._items=this._items.filter(e=>!e.isNew).map(e=>({...e,time:e.time0,temp:e.temp0,deleted:!1})),this._tray=!1,this._preview=null,this._sel=null}async toggleDay(e){let r=this._open,t=r===e?null:e,i=[r,t].filter(d=>d!==null),s=this.renderRoot,n=Z(s),m=new Map(i.map(d=>[d,s.querySelector(`[data-day="${d}"]`).getBoundingClientRect().height]));this._open=t,this._sel=null,await this.updateComplete;for(let d of i){let p=s.querySelector(`[data-day="${d}"]`);A(p,m.get(d)),V(p,n,{stagger:22})}if(t!==null){let d=s.querySelector(`[data-day="${t}"]`);R(d.querySelectorAll(".time,.bubble,.dur"),28),d.querySelector(".head")?.scrollIntoView({block:"nearest",behavior:D()?"auto":"smooth"})}}async select(e){let r=this._sel;if(this._sel=r===e?null:e,!this._sel)return;await this.updateComplete;let t=this.renderRoot.querySelector(".lens");t&&(A(t,0,P),R(t.querySelectorAll(".ctl"),24,"translateY(-6px)"))}press(e,r,t){if(e.button!==0)return;let i=e.currentTarget;i.setPointerCapture(e.pointerId);let s=i.closest(".row")?.querySelector(".track"),[n,m]=this.domain(),d=s?Math.max(ee,s.clientWidth*.82/((m-n)/.5)):ee,p=e.clientX,y=e.clientY,c=g(r.temp),T=r.time,M=!1,_=L=>{let x=L.clientX-p,O=L.clientY-y;if(!M){if(Math.hypot(x,O)<ue)return;M=!0,this._drag={id:r.id,kind:t}}let b=this._items.find(ie=>ie.id===r.id);t==="temp"?this.setTemp(b,c+Math.round(x/d)*.5):this.setTime(b,T+Math.round(O/me)*900)},E=()=>{i.removeEventListener("pointermove",_),i.removeEventListener("pointerup",E),i.removeEventListener("pointercancel",E),this._drag=null,this._dragged=M};i.addEventListener("pointermove",_),i.addEventListener("pointerup",E),i.addEventListener("pointercancel",E)}key(e,r,t){let i=e.key,s=!0;if(t==="temp"){let n=g(r.temp);i==="ArrowRight"||i==="ArrowUp"?this.setTemp(r,n+.5):i==="ArrowLeft"||i==="ArrowDown"?this.setTemp(r,n-.5):i==="PageUp"?this.setTemp(r,n+1):i==="PageDown"?this.setTemp(r,n-1):s=!1}else i==="ArrowDown"||i==="ArrowRight"?this.setTime(r,r.time+900):i==="ArrowUp"||i==="ArrowLeft"?this.setTime(r,r.time-900):i==="PageDown"?this.setTime(r,r.time+3600):i==="PageUp"?this.setTime(r,r.time-3600):s=!1;(i==="Delete"||i==="Backspace")&&(this.remove(r),s=!0),s&&e.preventDefault()}async previewRequest(){let e=this.ops();this._busy=!0;try{let t=await this.hass?.callService?.("nle_schedule","preview_edit",{ops:e},void 0,!1,!0);this._preview=JSON.stringify(t?.response??t??{ops:e},null,2)}catch(t){this._preview=`Preview failed: ${t.message}`}this._busy=!1,await this.updateComplete;let r=this.renderRoot.querySelector(".preview");r&&A(r,0)}render(){if(!this._items.length)return l`<div class="card"><p class="muted">No schedule.</p></div>`;let e=this.result(),r=this._items.filter(t=>this.changed(t)).length;return l`<div class="card">
      ${this.renderHeader()}
      <div class="week">
        <div class="head axis" aria-hidden="true"><span class="dname"></span><span class="ticks">${[0,6,12,18,24].map(t=>l`<span style="left:${t/24*100}%">${String(t).padStart(2,"0")}</span>`)}</span><span class="slot"></span><span class="chev"></span></div>
        ${[0,1,2,3,4,5,6].map(t=>this.renderDay(t))}
      </div>
      ${r||this._tray?this.renderTray(r,e):f}
      <div class="sr" aria-live="polite">${this._say}</div>
    </div>`}renderHeader(){let e=this.live,r=e?this.periods(e.weekday).find(t=>t.start<=e.seconds&&e.seconds<t.end):void 0;return l`<header>
      <div class="title">Heating<span class="muted"> · week</span></div>
      ${e?l`<div class="now">
        <span class="room" title="Room temperature">${e.room!==void 0?te(e.room):"\u2013"}</span>
        <span class="tgt">${e.override?l`<span class="chip warn" title="Someone changed the temperature against the schedule">Manual ${u(e.target)} · schedule says ${r?u(r.item.temp):"\u2013"}</span>`:l`heating to <b>${u(e.target??r?.item.temp??NaN)}</b>${r?l` until ${h(r.end%86400)}`:f}`}</span>
      </div>`:f}
    </header>`}renderDay(e){let r=this._open===e,t=this.periods(e),i=this.conflicts(e),s=this._items.some(d=>d.day===e&&this.changed(d)),n=t.map(d=>g(d.item.temp)),m=this.live?.weekday===e;return l`<section class="day ${r?"open":""} ${m?"today":""}" data-day=${e}>
      <button class="head" aria-expanded=${r} aria-controls="lad${e}" @click=${()=>this.toggleDay(e)}
        aria-label="${C[e]}, ${t.filter(d=>!d.carried).length} setpoints, ${u(Math.min(...n))} to ${u(Math.max(...n))}${i.length?", needs attention":""}${s?", edited":""}">
        <span class="dname">${r?C[e]:H[e]}${s?l`<i class="dot" aria-hidden="true"></i>`:f}</span>
        ${r?l`<span class="range muted">${u(Math.min(...n))} – ${u(Math.max(...n))}</span>`:l`<span class="ribbon" aria-hidden="true">
              ${t.map(d=>l`<span class="seg" data-flip=${d.id} style="left:${d.start/86400*100}%;width:${(d.end-d.start)/86400*100}%;background:${I(g(d.item.temp))}"></span>`)}
              ${m&&this.live?l`<span class="needle" style="left:${this.live.seconds/86400*100}%"></span>`:f}
            </span>`}
        <span class="slot" aria-hidden="true">${i.length?l`<span class="chip warn">!</span>`:f}</span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true">${Q`<path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`}</svg>
      </button>
      ${r?this.renderLadder(e,t,i):f}
    </section>`}renderLadder(e,r,t){let[i,s]=this.domain(),n=p=>14+(g(p)-i)/(s-i)*80,m=r.find(p=>!p.carried&&p.item.id===this._sel),d=this.live;return l`<div class="ladder ${m?"has-lens":""}" id="lad${e}" role="group" aria-label="${C[e]} setpoints">
      ${t.map(p=>l`<div class="conflict" role="alert">
        <p><b>${p.length} setpoints share ${h(p[0].time)}.</b> The thermostat can only follow one. Which should stay?</p>
        <div class="btns">${p.map(y=>l`<button class="pill" @click=${()=>this.keep(p,y)} style="--c:${I(g(y.temp))}">Keep ${u(y.temp)}</button>`)}</div>
      </div>`)}
      <div class="rows">
      ${r.map((p,y)=>{let c=p.item,T=p.end-p.start,M=c.id===this._sel&&!p.carried,_=this._drag?.id===c.id&&!p.carried?this._drag.kind:null,E=d&&d.weekday===e&&p.start<=d.seconds&&d.seconds<p.end,L=p.carried?44:Math.round(52+Math.min(8,T/3600)*6),x=g(c.temp),O=!p.carried&&this.changed(c);return l`<div class="row ${p.carried?"carried":""} ${M?"sel":""} ${_?`drag-${_}`:""}" data-row=${p.carried?`c${e}`:c.id} style="--h:${L}px">
          ${p.carried?l`<span class="time static" title="Carried over from the previous day">00:00</span>`:l`<button class="time" role="slider" aria-label="Start time" aria-valuemin=${this.bounds(c)[0]} aria-valuemax=${this.bounds(c)[1]}
                aria-valuenow=${c.time} aria-valuetext="from ${h(c.time)}" aria-keyshortcuts="ArrowUp ArrowDown PageUp PageDown Delete"
                @pointerdown=${b=>this.press(b,c,"time")} @click=${()=>this.tap(c.id)} @keydown=${b=>this.key(b,c,"time")}>
                ${_==="time"?l`<span class="call tcall" aria-hidden="true">${h(c.time)}<small>${re(T)} at ${u(x)}</small></span>`:f}<svg viewBox="0 0 8 14" aria-hidden="true">${Q`<path d="M4 1v12M1 4l3-3 3 3M1 10l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.3"/>`}</svg>${h(c.time)}</button>`}
          <div class="track" @click=${b=>{!p.carried&&b.target===b.currentTarget&&this.select(c.id)}}>
            <div class="bar ${O?"edited":""}" data-flip=${p.id} style="width:${n(c.temp)}%;background:${I(x)}">
              ${O&&!c.isNew&&c.temp0!==void 0?l`<i class="ghost" style="width:${n(c.temp0)/n(c.temp)*100}%"></i>`:f}
            </div>
            ${p.carried?l`<span class="bubble static" style="left:${n(c.temp)}%">${u(x)}</span>`:l`<button class="bubble" role="slider" style="left:${n(c.temp)}%;--c:${I(x)}" aria-label="Temperature from ${h(c.time)}"
                  aria-valuemin=${9} aria-valuemax=${32} aria-valuenow=${x} aria-valuetext="${u(x)}C" aria-expanded=${M}
                  @pointerdown=${b=>this.press(b,c,"temp")} @click=${()=>this.tap(c.id)} @keydown=${b=>this.key(b,c,"temp")}>
                  ${_==="temp"?l`<span class="call" aria-hidden="true">${u(x)}<small>from ${h(c.time)}</small></span>`:f}
                  <span class="val">${u(x)}</span></button>`}
            <span class="dur muted">${p.carried?`from ${H[(e+6)%7]}`:`until ${h(p.end%86400)}`} · ${re(T)}</span>
            ${E?l`<span class="nowtag" style="top:${(d.seconds-p.start)/T*100}%">now${d.room!==void 0?` \xB7 ${te(d.room)} in room`:""}</span>`:f}
          </div>
        </div>
        ${M?this.renderLens(p,y):f}`})}
      </div>
      <p class="hint muted">Drag a bubble sideways for temperature, a time up or down. Tap either for buttons.</p>
    </div>`}renderLens(e,r){let t=e.item,i=g(t.temp),[s,n]=this.bounds(t),m=k((e.start+e.end)/2)>e.start&&k((e.start+e.end)/2)<e.end;return l`<div class="lens" style="--r:${r+1}" role="region" aria-label="Setpoint at ${h(t.time)}" @keydown=${d=>d.key==="Escape"&&this.select(null)}>
      <div class="ctl stepper"><span class="lbl">Temperature</span>
        <button class="sq" aria-label="Cooler" ?disabled=${i<=9} @click=${()=>this.setTemp(t,i-.5)}>−</button>
        <output style="color:${I(i)}">${u(i)}</output>
        <button class="sq" aria-label="Warmer" ?disabled=${i>=32} @click=${()=>this.setTemp(t,i+.5)}>+</button>
        ${t.temp0!==void 0&&t.temp0!==g(t.temp0)&&t.temp===t.temp0?l`<span class="raw muted">stored ${t.temp0}</span>`:f}
      </div>
      <div class="ctl stepper"><span class="lbl">Starts</span>
        <button class="sq" aria-label="15 minutes earlier" ?disabled=${t.time<=s} @click=${()=>this.setTime(t,t.time-900)}>−</button>
        <output>${h(t.time)}</output>
        <button class="sq" aria-label="15 minutes later" ?disabled=${t.time>=n} @click=${()=>this.setTime(t,t.time+900)}>+</button>
      </div>
      <div class="ctl acts">
        <button class="pill" ?disabled=${!m} @click=${()=>this.split(e)}>Split</button>
        ${t.isNew||t.time!==t.time0||t.temp!==t.temp0?l`<button class="pill" @click=${()=>t.isNew?this.remove(t):this.patch(t.id,{time:t.time0,temp:t.temp0})}>Undo</button>`:f}
        <button class="pill danger" @click=${()=>this.remove(t)}>Delete</button>
        <button class="pill quiet" @click=${()=>this.select(null)}>Done</button>
      </div>
    </div>`}renderTray(e,r){return l`<div class="tray ${this._tray?"up":""}">
      <button class="trayhead" aria-expanded=${this._tray} @click=${async()=>{let t=this.renderRoot.querySelector(".tray"),i=t?.offsetHeight??0;this._tray=!this._tray,await this.updateComplete,t&&A(t,i)}}>
        <span class="count">${e}</span> ${e===1?"change":"changes"} not sent
        ${r.error?l`<span class="chip warn">needs a fix</span>`:f}
        <span class="muted grow">${this._tray?"Hide":"Review"}</span>
      </button>
      ${this._tray?l`<div class="traybody">
        ${r.error?l`<p class="err">${r.error.includes("duplicate")?"A day has two setpoints at the same time. Open it and choose which to keep.":r.error}</p>`:f}
        <ul>${r.changes.map(t=>l`<li class=${t.kind}>${t.text}</li>`)}</ul>
        <div class="btns">
          <button class="pill quiet" @click=${()=>this.discard()}>Discard all</button>
          <button class="pill primary" ?disabled=${!!r.error||!e||this._busy} @click=${()=>this.previewRequest()}>${this._busy?"Preparing\u2026":"Preview request"}</button>
        </div>
        ${this._preview?l`<div class="preview"><p class="muted">Nothing has been sent to the thermostat. This is the request it would receive:</p><pre>${this._preview}</pre></div>`:f}
      </div>`:f}
    </div>`}};Y.properties={schedule:{attribute:!1},live:{attribute:!1},hass:{attribute:!1},_items:{state:!0},_open:{state:!0},_sel:{state:!0},_drag:{state:!0},_tray:{state:!0},_preview:{state:!0},_busy:{state:!0},_say:{state:!0}},Y.styles=le`
    :host { display: block; container-type: inline-size; --spring: ${ce(P.easing)};
      --fg: var(--primary-text-color, #1c1c1c); --fg2: var(--secondary-text-color, #6b6b6b);
      --bg: var(--ha-card-background, var(--card-background-color, #fff)); --line: var(--divider-color, rgba(0,0,0,.12));
      --acc: var(--primary-color, #03a9f4); --warn: var(--warning-color, #ff9800); --err: var(--error-color, #db4437);
      --r: var(--ha-card-border-radius, 12px); font: 14px/1.35 var(--paper-font-body1_-_font-family, system-ui, sans-serif); color: var(--fg); }
    * { box-sizing: border-box; }
    button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
    button:focus-visible, .head:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
    .card { background: var(--bg); border-radius: var(--r); box-shadow: var(--ha-card-box-shadow, none); border: 1px solid var(--ha-card-border-color, var(--line)); overflow: clip; }
    .muted { color: var(--fg2); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 14px 16px 8px; flex-wrap: wrap; }
    .title { font-size: 16px; font-weight: 600; }
    .now { display: flex; align-items: baseline; gap: 8px; }
    .room { font-size: 26px; font-weight: 300; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
    .tgt { color: var(--fg2); font-size: 13px; }
    .tgt b { color: var(--fg); font-weight: 600; }
    .chip { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 99px; font-size: 12px; font-weight: 600; }
    .chip.warn { background: color-mix(in srgb, var(--warn) 22%, transparent); color: color-mix(in srgb, var(--warn) 70%, var(--fg)); }
    .week { padding: 0 8px 8px; }
    .day { border-radius: calc(var(--r) - 4px); }
    .day.open { background: color-mix(in srgb, var(--fg) 4%, transparent); margin: 4px 0; }
    .head { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0 8px; text-align: left; border-radius: inherit; }
    .dname { width: 36px; flex: none; font-weight: 600; font-size: 13px; position: relative; }
    .day.today .dname { color: var(--acc); }
    .open .dname { width: auto; font-size: 15px; }
    .dot { position: absolute; top: -1px; right: -2px; width: 6px; height: 6px; border-radius: 50%; background: var(--acc); }
    .open .dot { position: static; display: inline-block; margin-left: 6px; vertical-align: middle; }
    .range { flex: 1; font-size: 13px; }
    .ribbon { position: relative; flex: 1; height: 22px; border-radius: 6px; overflow: hidden; background: var(--line); }
    .ribbon::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent calc(25% - .5px), color-mix(in srgb, var(--bg) 55%, transparent) 0 calc(25% + .5px), transparent 0 calc(50% - .5px), color-mix(in srgb, var(--bg) 55%, transparent) 0 calc(50% + .5px), transparent 0 calc(75% - .5px), color-mix(in srgb, var(--bg) 55%, transparent) 0 calc(75% + .5px), transparent 0); pointer-events: none; }
    .seg { position: absolute; top: 0; bottom: 0; border-right: 1px solid var(--bg); }
    .needle { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--fg); box-shadow: 0 0 0 1px var(--bg); }
    .slot { width: 22px; flex: none; display: grid; place-items: center; }
    .slot .chip { padding: 0; width: 22px; height: 22px; justify-content: center; }
    .axis { min-height: 18px; pointer-events: none; }
    .ticks { position: relative; flex: 1; height: 14px; font-size: 10px; color: var(--fg2); }
    .ticks span { position: absolute; transform: translateX(-50%); }
    .ticks span:first-child { transform: none; } .ticks span:last-child { transform: translateX(-100%); }
    .chev { width: 20px; height: 20px; flex: none; color: var(--fg2); transition: transform .3s var(--spring); }
    .open .chev { transform: rotate(180deg); }
    .ladder { padding: 0 8px 10px; }
    .rows { display: flex; flex-direction: column; }
    .row { display: flex; align-items: stretch; height: var(--h); transition: height .32s var(--spring); position: relative; }
    .row + .row { border-top: 1px dashed var(--line); }
    .time { flex: none; width: 76px; display: flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums; font-weight: 600; touch-action: none; user-select: none; min-height: 44px; padding: 0 4px; border-radius: 10px; align-self: flex-start; }
    .time svg { width: 8px; height: 14px; color: var(--fg2); }
    .time.static { color: var(--fg2); font-weight: 400; padding-left: 18px; }
    .drag-time .time { background: color-mix(in srgb, var(--acc) 16%, transparent); }
    .track { position: relative; flex: 1; min-width: 0; }
    .bar { position: absolute; left: 0; top: 7px; height: 30px; border-radius: 4px 15px 15px 4px; transition: width .22s var(--spring), background-color .3s; opacity: .9; }
    .carried .bar { opacity: .35; top: 9px; height: 26px; }
    .bar .ghost { position: absolute; inset: 0 auto 0 0; border-right: 2px dotted var(--fg); opacity: .45; border-radius: inherit; }
    .bubble { position: absolute; top: 0; width: 44px; height: 44px; margin-left: -30px; display: grid; place-items: center; touch-action: none; user-select: none; -webkit-user-select: none; }
    .bubble .val { min-width: 38px; height: 30px; padding: 0 6px; border-radius: 15px; display: grid; place-items: center; background: var(--bg); color: var(--fg);
      font-weight: 700; font-size: 13px; font-variant-numeric: tabular-nums; box-shadow: 0 0 0 2px var(--c), 0 1px 4px rgba(0,0,0,.18); transition: transform .25s var(--spring), box-shadow .2s; }
    .bubble.static { margin-left: -30px; font-size: 12px; color: var(--fg2); }
    .bubble:focus-visible { outline: none; }
    .bubble:focus-visible .val { outline: 2px solid var(--acc); outline-offset: 3px; }
    .sel .bubble .val { box-shadow: 0 0 0 3px var(--c), 0 0 0 6px color-mix(in srgb, var(--c) 30%, transparent); }
    .drag-temp .bubble .val { transform: scale(1.18); }
    .call { position: absolute; bottom: 48px; left: 50%; transform: translateX(-50%); background: var(--fg); color: var(--bg); padding: 6px 10px; border-radius: 10px;
      font-size: 22px; font-weight: 700; white-space: nowrap; display: grid; justify-items: center; line-height: 1.1; pointer-events: none; z-index: 3;
      animation: pop .22s var(--spring); }
    .time { position: relative; }
    .tcall { bottom: auto; top: 50%; left: 100%; transform: translate(6px, -50%); animation: none; }
    .call small { font-size: 11px; font-weight: 500; opacity: .8; }
    @keyframes pop { from { opacity: 0; transform: translateX(-50%) scale(.6); } }
    .dur { position: absolute; left: 0; bottom: 3px; font-size: 11px; pointer-events: none; padding-left: 2px; }
    .carried .dur { display: none; }
    .bubble { z-index: 2; }
    .nowtag { z-index: 1; background: var(--bg); padding: 0 6px; border-radius: 8px; position: absolute; right: 0; transform: translateY(-50%); font-size: 11px; font-weight: 600; color: var(--acc); pointer-events: none; }
    .nowtag::before { content: ""; position: absolute; right: 100%; top: 50%; width: 24px; height: 0; border-top: 2px solid var(--acc); margin-right: 4px; }
    .lens { display: grid; gap: 8px; padding: 10px; margin: 2px 0 8px 76px; border-radius: 12px; background: var(--bg); box-shadow: 0 2px 12px rgba(0,0,0,.14); border: 1px solid var(--line); overflow: hidden; }
    .stepper { display: grid; grid-template-columns: 1fr 44px 72px 44px; align-items: center; gap: 4px; }
    .stepper .raw { grid-column: 1 / -1; font-size: 11px; text-align: right; }
    .lbl { font-size: 12px; color: var(--fg2); }
    output { text-align: center; font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .sq { height: 44px; border-radius: 12px; font-size: 22px; background: color-mix(in srgb, var(--fg) 7%, transparent); }
    .sq:active { transform: scale(.94); }
    button:disabled { opacity: .35; cursor: default; }
    .acts, .btns { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill { min-height: 44px; padding: 0 14px; border-radius: 22px; background: color-mix(in srgb, var(--c, var(--fg)) 12%, transparent); font-weight: 600; }
    .pill.danger { color: var(--err); }
    .pill.quiet { background: none; }
    .pill.primary { background: var(--acc); color: var(--text-primary-color, #fff); }
    .conflict { margin: 4px 0 8px; padding: 10px 12px; border-radius: 12px; background: color-mix(in srgb, var(--warn) 14%, transparent); }
    .conflict p { margin: 0 0 8px; }
    .hint { font-size: 12px; margin: 8px 4px 0; }
    .tray { position: sticky; bottom: 0; border-top: 1px solid var(--line); background: var(--bg); }
    .trayhead { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; padding: 0 16px; font-weight: 600; }
    .count { min-width: 24px; height: 24px; border-radius: 12px; background: var(--acc); color: var(--text-primary-color, #fff); display: grid; place-items: center; font-size: 13px; animation: bump .3s var(--spring); }
    @keyframes bump { 40% { transform: scale(1.3); } }
    .grow { margin-left: auto; font-weight: 500; }
    .traybody { padding: 0 16px 14px; }
    .traybody ul { margin: 0 0 10px; padding: 0; list-style: none; font-variant-numeric: tabular-nums; }
    .traybody li { padding: 4px 0; border-bottom: 1px solid var(--line); }
    .traybody li.added::before { content: "+ "; color: var(--acc); } .traybody li.removed { color: var(--err); }
    .err { color: var(--err); margin: 0 0 8px; }
    .preview pre { max-height: 240px; overflow: auto; font-size: 11px; background: color-mix(in srgb, var(--fg) 6%, transparent); padding: 10px; border-radius: 8px; margin: 6px 0 0; }
    .preview p { margin: 10px 0 0; font-size: 12px; }
    @container (max-width: 380px) {
      .lens { margin-left: 0; }
      .stepper { grid-template-columns: 1fr 44px 64px 44px; }
      .time { width: 70px; }
    }
    @container (min-width: 620px) {
      .ladder.has-lens .rows { display: grid; grid-template-columns: 1fr 300px; column-gap: 16px; }
      .ladder.has-lens .row { grid-column: 1; }
      .ladder.has-lens .lens { grid-column: 2; grid-row: var(--r) / span 5; align-self: start; margin: 0; }
      .time { width: 92px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before { transition: none !important; animation: none !important; }
    }
  `;customElements.define("schedule-ribbons-card",Y);export{Y as ScheduleRibbons,I as tempColor};
