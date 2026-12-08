import{C as I,a as T,b as i,d,f as S,g as w,k as N,l as y,m as x,n as v,o as u,p as $,q as O,r as D,x as k,y as C,z as M}from"./chunks/chunk-Y6V6CTH3.js";var L=320,R=520,E=class extends S{constructor(){super();this._watched=[];this._expanded=null,this._width=0,this._tick=0}static{this.properties={_config:{state:!0},_expanded:{state:!0},_width:{state:!0},_tick:{state:!0}}}setConfig(e){if(!e?.entity)throw new Error("Set `entity` to the NLE Schedule sensor (sensor.*_schedule)");this._config=e}set hass(e){let t=this._hass;this._hass=e;let s=[e.states[this._config?.entity],this._config?.climate_entity?e.states[this._config.climate_entity]:void 0],n=!t||s.some((a,o)=>a!==this._watched[o])||t.user?.is_admin!==e.user?.is_admin;if(this._watched=s,n){let a=s[0],o=a?.attributes?.sha256??a?.state;o!==this._scheduleHash&&(this._scheduleHash=o,this._schedule=a?.attributes?.days?a.attributes:void 0),this.requestUpdate(),this._editor?.updateHass?.(e)}}get hass(){return this._hass}static getStubConfig(e){let t=Object.values(e.states).find(n=>n.entity_id.startsWith("sensor.")&&n.attributes?.days&&n.attributes?.config_entry_id),s=Object.keys(e.states).find(n=>n.startsWith("climate."));return{entity:t?.entity_id??"",...s?{climate_entity:s}:{}}}getCardSize(){return 5}getGridOptions(){return{columns:12,min_columns:4,rows:"auto"}}connectedCallback(){super.connectedCallback(),this._ro=new ResizeObserver(([e])=>{let t=Math.round(e.contentRect.width/20)*20;t!==this._width&&(this._width=t)}),this._ro.observe(this),this._timer=window.setInterval(()=>this._tick=(this._tick+1)%1e9,6e4)}disconnectedCallback(){super.disconnectedCallback(),this._ro?.disconnect(),clearInterval(this._timer)}get _ribbonWidth(){let e=this._width;return e<R?e-32:e-32-(e>=700?260:214)-16-30}get _tz(){return this._hass?.config?.time_zone??Intl.DateTimeFormat().resolvedOptions().timeZone}render(){let e=this._watched[0];if(!this._config)return d;if(!e)return i`<ha-card><div class="empty">Entity ${this._config.entity} not found.</div></ha-card>`;if(!this._schedule)return i`<ha-card><div class="empty">No schedule yet.</div></ha-card>`;let t=D(new Date,this._tz),s=O(this._schedule,t.weekday,8),n=s.find(m=>m.start<=t.seconds&&t.seconds<m.end),a=n?s[s.indexOf(n)+1]:void 0,o=this._watched[1],c=typeof o?.attributes?.temperature=="number"?o.attributes.temperature:void 0,l=n?C(n):void 0,p=c!==void 0&&l!==void 0&&x(l)!==c,h=!!this._hass?.user?.is_admin,f=this._width===0||this._width>=L;return i`
      <ha-card>
        <header>
          <div class="titles">
            <h2>${this._config.title??this._schedule.name??"Heating schedule"}</h2>
            <p class="now num" aria-live="off">
              ${n?i`<strong class="big">${u(n.entry)}</strong>
                <span>until ${this._whenLabel(a?.start,t.seconds)}${a?i`, then <strong>${u(a.entry)}</strong>`:d}</span>`:"No setpoints"}
            </p>
            ${p?i`<p class="badge" role="note"><span aria-hidden="true">✋</span> Override: ${v(c)} now (schedule says ${v(l)})</p>`:d}
          </div>
          ${h?i`<button class="btn" @click=${()=>this._openEditor(null)} aria-haspopup="dialog">Edit</button>`:d}
        </header>
        <ul class="days">
          ${Array.from({length:7},(m,b)=>this._renderDay(b,t.weekday,t.seconds,s,f,h))}
        </ul>
      </ha-card>
    `}_whenLabel(e,t){if(e===void 0)return"later";let s=Math.floor(e/86400),n=$(e%86400);return s===0?n:s===1?`tomorrow ${n}`:`${w[(Math.floor(t/86400)+s)%7]} ${n}`}_renderDay(e,t,s,n,a,o){let c=String((t+e)%7),l=e===0?"Today":e===1?"Tomorrow":w[(t+e)%7],p=N(this._schedule,c),h=p.map(r=>y(r.entry)).filter(r=>r!==void 0).map(x),f=h.length?`${Math.min(...h)}\u2013${Math.max(...h)}\xB0`:"no changes",m=`${p.length} change${p.length===1?"":"s"} \xB7 ${f}`,b=M(n,e),_=this._expanded===e,H=`day-${e}`;return i`
      <li class="day ${_?"open":""}">
        <button class="row" aria-expanded=${_} aria-controls=${H} @click=${()=>this._expanded=_?null:e}>
          <span class="name">${l}</span>
          ${a?i`<span class="ribbon" aria-hidden="true">
            ${b.map(r=>{let z=(r.end-r.start)/86400*100,W=z/100*this._ribbonWidth;return i`<span class="seg" style="flex-basis:${z}%;background:${k(C(r))}">${W>=40?u(r.entry):""}</span>`})}
            ${e===0?i`<span class="nowline" style="left:${s/86400*100}%"></span>`:d}
          </span>`:d}
          <span class="summary num">${m}</span>
          <span class="chev" aria-hidden="true">›</span>
        </button>
        <div class="expand" id=${H}>
          <div class="inner">
            <ol class="sps num">
              ${p.map(r=>i`<li><span class="dot" style="background:${k(y(r.entry))}"></span>${$(r.entry.time)} · ${u(r.entry)}</li>`)}
            </ol>
            ${o?i`<button class="btn small" @click=${()=>this._openEditor(Number(c))} aria-haspopup="dialog">Edit ${l.toLowerCase()==="today"?"today":l}</button>`:d}
          </div>
        </div>
      </li>
    `}async _openEditor(e){let t=this.shadowRoot?.activeElement??null;await import("./chunks/editor-RQLPQATM.js"),this._editor||(this._editor=document.createElement("nle-schedule-editor"),this.shadowRoot.appendChild(this._editor)),this._editor.open({hass:this._hass,sensorEntity:this._config.entity,climateEntity:this._config.climate_entity,day:e,opener:t,tz:this._tz})}static{this.styles=[I,T`
      :host { display: block; container-type: inline-size; }
      ha-card { padding: 16px 0 8px; overflow: hidden; }
      .empty { padding: 0 16px 8px; color: var(--nle-muted); }
      header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 0 16px 8px; }
      h2 { margin: 0; font-size: 0.95rem; font-weight: 500; color: var(--nle-muted); }
      .now { margin: 4px 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; }
      .big { font-size: 1.75rem; font-weight: 600; line-height: 1.1; }
      .badge {
        margin: 8px 0 0; display: inline-flex; gap: 6px; padding: 4px 10px; border-radius: 12px; font-size: 0.85rem;
        background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent);
      }
      .days { list-style: none; margin: 0; padding: 0; }
      .day + .day { border-top: 1px solid var(--nle-line); }
      .row {
        width: 100%; min-height: 52px; padding: 6px 16px; border: 0; background: none; text-align: left;
        display: grid; grid-template-columns: 84px 1fr 130px 16px; align-items: center; gap: 10px;
        transition: background-color 150ms;
      }
      .row:hover { background: color-mix(in srgb, var(--nle-accent) 6%, transparent); }
      .name { font-weight: 500; }
      .ribbon {
        position: relative; display: flex; height: 28px; border-radius: 8px; overflow: hidden; min-width: 0;
      }
      .seg {
        display: flex; align-items: center; justify-content: center; min-width: 0; overflow: hidden;
        font-size: 0.72rem; font-weight: 600; color: #1d1d1f; white-space: nowrap;
        box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.55);
      }
      .nowline { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--primary-text-color, #000); border-radius: 1px; }
      .summary { color: var(--nle-muted); font-size: 0.85rem; white-space: nowrap; }
      .chev { color: var(--nle-muted); transition: transform 200ms var(--nle-ease); font-size: 1.2rem; }
      .open .chev { transform: rotate(90deg); }
      .expand { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 220ms var(--nle-ease); }
      .open .expand { grid-template-rows: 1fr; }
      .inner { overflow: hidden; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px; padding: 0 16px; }
      .open .inner { padding-bottom: 12px; }
      .sps { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; }
      .sps li { display: inline-flex; align-items: center; gap: 6px; }
      .dot { width: 10px; height: 10px; border-radius: 50%; }
      .btn.small { min-height: 44px; font-size: 0.9rem; }
      /* Narrow: drop the ribbon, keep text. */
      @container (max-width: ${R-1}px) {
        .row { grid-template-columns: 1fr auto 16px; grid-template-areas: "name summary chev" "ribbon ribbon ribbon"; padding-top: 10px; padding-bottom: 10px; gap: 6px 10px; }
        .name { grid-area: name; } .summary { grid-area: summary; } .chev { grid-area: chev; } .ribbon { grid-area: ribbon; }
      }
      @container (max-width: ${L-1}px) {
        .ribbon { display: none; }
      }
      @container (min-width: 700px) {
        .row { grid-template-columns: 110px 1fr 150px 16px; }
        .ribbon { height: 32px; }
      }
    `]}};customElements.get("nle-schedule-card")||(customElements.define("nle-schedule-card",E),window.customCards=window.customCards||[],window.customCards.push({type:"nle-schedule-card",name:"NLE heating schedule",description:"Upcoming thermostat schedule with an editor (previews changes; nothing is sent yet).",preview:!0}));export{E as NleScheduleCard};
