var xe=Object.defineProperty;var we=(o,e,t)=>e in o?xe(o,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):o[e]=t;var m=(o,e,t)=>we(o,typeof e!="symbol"?e+"":e,t);var dt=globalThis,ut=dt.ShadowRoot&&(dt.ShadyCSS===void 0||dt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,_t=Symbol(),Bt=new WeakMap,J=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==_t)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(ut&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Bt.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Bt.set(t,e))}return e}toString(){return this.cssText}},Wt=o=>new J(typeof o=="string"?o:o+"",void 0,_t),kt=(o,...e)=>{let t=o.length===1?o[0]:e.reduce((s,i,n)=>s+(r=>{if(r._$cssResult$===!0)return r.cssText;if(typeof r=="number")return r;throw Error("Value passed to 'css' function must be a 'css' function result: "+r+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+o[n+1],o[0]);return new J(t,o,_t)},Kt=(o,e)=>{if(ut)o.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),i=dt.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=t.cssText,o.appendChild(s)}},St=ut?o=>o:o=>o instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return Wt(t)})(o):o;var{is:_e,defineProperty:ke,getOwnPropertyDescriptor:Se,getOwnPropertyNames:Me,getOwnPropertySymbols:Ee,getPrototypeOf:Ae}=Object,mt=globalThis,Vt=mt.trustedTypes,Te=Vt?Vt.emptyScript:"",Pe=mt.reactiveElementPolyfillSupport,Z=(o,e)=>o,Mt={toAttribute(o,e){switch(e){case Boolean:o=o?Te:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,e){let t=o;switch(e){case Boolean:t=o!==null;break;case Number:t=o===null?null:Number(o);break;case Object:case Array:try{t=JSON.parse(o)}catch{t=null}}return t}},Ft=(o,e)=>!_e(o,e),Xt={attribute:!0,type:String,converter:Mt,reflect:!1,useDefault:!1,hasChanged:Ft};Symbol.metadata??=Symbol("metadata"),mt.litPropertyMetadata??=new WeakMap;var D=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Xt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(e,s,t);i!==void 0&&ke(this.prototype,e,i)}}static getPropertyDescriptor(e,t,s){let{get:i,set:n}=Se(this.prototype,e)??{get(){return this[t]},set(r){this[t]=r}};return{get:i,set(r){let h=i?.call(this);n?.call(this,r),this.requestUpdate(e,h,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Xt}static _$Ei(){if(this.hasOwnProperty(Z("elementProperties")))return;let e=Ae(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Z("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Z("properties"))){let t=this.properties,s=[...Me(t),...Ee(t)];for(let i of s)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,i]of t)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let i=this._$Eu(t,s);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let i of s)t.unshift(St(i))}else e!==void 0&&t.push(St(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Kt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:Mt).toAttribute(t,s.type);this._$Em=e,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(e,t){let s=this.constructor,i=s._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Mt;this._$Em=i;let h=r.fromAttribute(t,n.type);this[i]=h??this._$Ej?.get(i)??h,this._$Em=null}}requestUpdate(e,t,s,i=!1,n){if(e!==void 0){let r=this.constructor;if(i===!1&&(n=this[e]),s??=r.getPropertyOptions(e),!((s.hasChanged??Ft)(n,t)||s.useDefault&&s.reflect&&n===this._$Ej?.get(e)&&!this.hasAttribute(r._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:i,wrapped:n},r){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,r??t??this[e]),n!==!0||r!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:r}=n,h=this[i];r!==!0||this._$AL.has(i)||h===void 0||this.C(i,void 0,n,h)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};D.elementStyles=[],D.shadowRootOptions={mode:"open"},D[Z("elementProperties")]=new Map,D[Z("finalized")]=new Map,Pe?.({ReactiveElement:D}),(mt.reactiveElementVersions??=[]).push("2.1.2");var Dt=globalThis,Gt=o=>o,ft=Dt.trustedTypes,Jt=ft?ft.createPolicy("lit-html",{createHTML:o=>o}):void 0,ie="$lit$",N=`lit$${Math.random().toFixed(9).slice(2)}$`,re="?"+N,Oe=`<${re}>`,L=document,tt=()=>L.createComment(""),et=o=>o===null||typeof o!="object"&&typeof o!="function",zt=Array.isArray,Ce=o=>zt(o)||typeof o?.[Symbol.iterator]=="function",Et=`[ 	
\f\r]`,Q=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Zt=/-->/g,Qt=/>/g,I=RegExp(`>|${Et}(?:([^\\s"'>=/]+)(${Et}*=${Et}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),te=/'/g,ee=/"/g,ne=/^(?:script|style|textarea|title)$/i,Nt=o=>(e,...t)=>({_$litType$:o,strings:e,values:t}),y=Nt(1),U=Nt(2),Ke=Nt(3),Y=Symbol.for("lit-noChange"),u=Symbol.for("lit-nothing"),se=new WeakMap,q=L.createTreeWalker(L,129);function oe(o,e){if(!zt(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return Jt!==void 0?Jt.createHTML(e):e}var De=(o,e)=>{let t=o.length-1,s=[],i,n=e===2?"<svg>":e===3?"<math>":"",r=Q;for(let h=0;h<t;h++){let l=o[h],a,p,c=-1,f=0;for(;f<l.length&&(r.lastIndex=f,p=r.exec(l),p!==null);)f=r.lastIndex,r===Q?p[1]==="!--"?r=Zt:p[1]!==void 0?r=Qt:p[2]!==void 0?(ne.test(p[2])&&(i=RegExp("</"+p[2],"g")),r=I):p[3]!==void 0&&(r=I):r===I?p[0]===">"?(r=i??Q,c=-1):p[1]===void 0?c=-2:(c=r.lastIndex-p[2].length,a=p[1],r=p[3]===void 0?I:p[3]==='"'?ee:te):r===ee||r===te?r=I:r===Zt||r===Qt?r=Q:(r=I,i=void 0);let g=r===I&&o[h+1].startsWith("/>")?" ":"";n+=r===Q?l+Oe:c>=0?(s.push(a),l.slice(0,c)+ie+l.slice(c)+N+g):l+N+(c===-2?h:g)}return[oe(o,n+(o[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},st=class o{constructor({strings:e,_$litType$:t},s){let i;this.parts=[];let n=0,r=0,h=e.length-1,l=this.parts,[a,p]=De(e,t);if(this.el=o.createElement(a,s),q.currentNode=this.el.content,t===2||t===3){let c=this.el.content.firstChild;c.replaceWith(...c.childNodes)}for(;(i=q.nextNode())!==null&&l.length<h;){if(i.nodeType===1){if(i.hasAttributes())for(let c of i.getAttributeNames())if(c.endsWith(ie)){let f=p[r++],g=i.getAttribute(c).split(N),_=/([.?@])?(.*)/.exec(f);l.push({type:1,index:n,name:_[2],strings:g,ctor:_[1]==="."?Tt:_[1]==="?"?Pt:_[1]==="@"?Ot:K}),i.removeAttribute(c)}else c.startsWith(N)&&(l.push({type:6,index:n}),i.removeAttribute(c));if(ne.test(i.tagName)){let c=i.textContent.split(N),f=c.length-1;if(f>0){i.textContent=ft?ft.emptyScript:"";for(let g=0;g<f;g++)i.append(c[g],tt()),q.nextNode(),l.push({type:2,index:++n});i.append(c[f],tt())}}}else if(i.nodeType===8)if(i.data===re)l.push({type:2,index:n});else{let c=-1;for(;(c=i.data.indexOf(N,c+1))!==-1;)l.push({type:7,index:n}),c+=N.length-1}n++}}static createElement(e,t){let s=L.createElement("template");return s.innerHTML=e,s}};function W(o,e,t=o,s){if(e===Y)return e;let i=s!==void 0?t._$Co?.[s]:t._$Cl,n=et(e)?void 0:e._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(o),i._$AT(o,t,s)),s!==void 0?(t._$Co??=[])[s]=i:t._$Cl=i),i!==void 0&&(e=W(o,i._$AS(o,e.values),i,s)),e}var At=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,i=(e?.creationScope??L).importNode(t,!0);q.currentNode=i;let n=q.nextNode(),r=0,h=0,l=s[0];for(;l!==void 0;){if(r===l.index){let a;l.type===2?a=new it(n,n.nextSibling,this,e):l.type===1?a=new l.ctor(n,l.name,l.strings,this,e):l.type===6&&(a=new Ct(n,this,e)),this._$AV.push(a),l=s[++h]}r!==l?.index&&(n=q.nextNode(),r++)}return q.currentNode=L,i}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},it=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,i){this.type=2,this._$AH=u,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=W(this,e,t),et(e)?e===u||e==null||e===""?(this._$AH!==u&&this._$AR(),this._$AH=u):e!==this._$AH&&e!==Y&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Ce(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==u&&et(this._$AH)?this._$AA.nextSibling.data=e:this.T(L.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,i=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=st.createElement(oe(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(t);else{let n=new At(i,this),r=n.u(this.options);n.p(t),this.T(r),this._$AH=n}}_$AC(e){let t=se.get(e.strings);return t===void 0&&se.set(e.strings,t=new st(e)),t}k(e){zt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,i=0;for(let n of e)i===t.length?t.push(s=new o(this.O(tt()),this.O(tt()),this,this.options)):s=t[i],s._$AI(n),i++;i<t.length&&(this._$AR(s&&s._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Gt(e).nextSibling;Gt(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},K=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,i,n){this.type=1,this._$AH=u,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=u}_$AI(e,t=this,s,i){let n=this.strings,r=!1;if(n===void 0)e=W(this,e,t,0),r=!et(e)||e!==this._$AH&&e!==Y,r&&(this._$AH=e);else{let h=e,l,a;for(e=n[0],l=0;l<n.length-1;l++)a=W(this,h[s+l],t,l),a===Y&&(a=this._$AH[l]),r||=!et(a)||a!==this._$AH[l],a===u?e=u:e!==u&&(e+=(a??"")+n[l+1]),this._$AH[l]=a}r&&!i&&this.j(e)}j(e){e===u?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Tt=class extends K{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===u?void 0:e}},Pt=class extends K{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==u)}},Ot=class extends K{constructor(e,t,s,i,n){super(e,t,s,i,n),this.type=5}_$AI(e,t=this){if((e=W(this,e,t,0)??u)===Y)return;let s=this._$AH,i=e===u&&s!==u||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,n=e!==u&&(s===u||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ct=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){W(this,e)}};var ze=Dt.litHtmlPolyfillSupport;ze?.(st,it),(Dt.litHtmlVersions??=[]).push("3.3.3");var ae=(o,e,t)=>{let s=t?.renderBefore??e,i=s._$litPart$;if(i===void 0){let n=t?.renderBefore??null;s._$litPart$=i=new it(e.insertBefore(tt(),n),n,void 0,t??{})}return i._$AI(o),i};var Ut=globalThis,H=class extends D{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=ae(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return Y}};H._$litElement$=!0,H.finalized=!0,Ut.litElementHydrateSupport?.({LitElement:H});var Ne=Ut.litElementPolyfillSupport;Ne?.({LitElement:H});(Ut.litElementVersions??=[]).push("4.2.2");var z=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],nt=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],O=class extends Error{},Rt=o=>!!o&&o.entry_type!=="continuation";function T(o,e){let t=o.days?.[e]??{};return Object.entries(t).filter(([,s])=>Rt(s)).map(([s,i])=>({day:e,key:s,entry:i})).sort((s,i)=>s.entry.time-i.entry.time)}function X(o){if(typeof o.temp=="number")return o.temp;if(typeof o["temp-min"]=="number")return o["temp-min"]}function It(o){let e=o*2,t=Math.floor(e),s=e-t,i;return Math.abs(s-.5)<1e-9?i=t%2===0?t:t+1:i=Math.round(e),i/2}function Ht(o){if(o===void 0)return"\u2013";let e=It(o);return Number.isInteger(e)?`${e}\xB0`:`${e.toFixed(1)}\xB0`}function V(o){return o.type==="RANGE"&&typeof o["temp-min"]=="number"&&typeof o["temp-max"]=="number"?`${Ht(o["temp-min"])}\u2013${Ht(o["temp-max"])}`:Ht(X(o))}function v(o){let e=(o%86400+86400)%86400,t=Math.floor(e/3600),s=Math.floor(e%3600/60);return`${String(t).padStart(2,"0")}:${String(s).padStart(2,"0")}`}var Ue=(o,e)=>Number(o)*86400+e;function ot(o,e,t=7){let s=[];for(let a=0;a<7;a++)for(let p of T(o,String(a)))s.push({off:Ue(String(a),p.entry.time),sp:p});if(!s.length)return[];s.sort((a,p)=>a.off-p.off);let i=7*86400,n=e*86400,r=n+t*86400,h=[];for(let a=-1;a*i<r+i;a++)for(let p of s)h.push({abs:p.off+a*i,sp:p.sp});let l=[];for(let a=0;a<h.length-1;a++){let p=h[a].abs,c=h[a+1].abs;if(c<=n||p>=r)continue;let f=Math.max(p,n),g=Math.min(c,r);l.push({day:h[a].sp.day,start:f-n,end:g-n,key:h[a].sp.key,entry:h[a].sp.entry})}return l}var rt=o=>Math.min(85500,Math.max(0,Math.round(o/900)*900)),he=o=>Math.min(32,Math.max(9,Math.round(o/.5)*.5));function at(o,e,t){let s=T(o,e),i=s.findIndex(h=>h.key===t),n=i>0?s[i-1].entry.time+900:0,r=i>=0&&i<s.length-1?s[i+1].entry.time-900:85500;return[n,r]}function He(o){let e=[],t=new Set;for(let[s,i]of Object.entries(o))Rt(i)&&((i.time%900!==0||i.time<0||i.time>=86400)&&e.push(`entry ${s}: time ${i.time} not a 15-minute step in a day`),t.has(i.time)&&e.push(`entry ${s}: duplicate time ${v(i.time)}`),t.add(i.time));return e}function Re(o){let e=Object.keys(o).map(Number).filter(Number.isFinite);return String(e.length?Math.max(...e)+1:0)}function gt(o,e,t){let s=o.days?.[e.day];if(!/^[0-6]$/.test(e.day)||!s)throw new O(`unknown day ${e.day}`);let i;if(e.op==="add"){let r=e.time;if(r!==rt(r))throw new O("time must be a 15-minute step");if(T(o,e.day).some(a=>a.entry.time===r))throw new O(`a setpoint already exists at ${v(r)}`);let h=he(e.temp),l=o.schedule_mode==="COOL"?"COOL":"HEAT";i={...s,[Re(s)]:{entry_type:"setpoint",temp:h,time:r,type:l,...t}}}else{let r=s[e.key];if(!r)throw new O(`no entry ${e.key} on day ${e.day}`);if(!Rt(r))throw new O("continuation entries cannot be edited");if(e.op==="delete"){let{[e.key]:h,...l}=s;i=l}else if(e.op==="move"){let[h,l]=at(o,e.day,e.key);if(e.time!==rt(e.time)||e.time<h||e.time>l)throw new O(`time must stay between ${v(h)} and ${v(l)}`);i={...s,[e.key]:{...r,time:e.time,...t}}}else{if(r.type==="RANGE")throw new O("editing RANGE setpoints is not supported yet");i={...s,[e.key]:{...r,temp:he(e.temp),...t}}}}let n=He(i);if(n.length)throw new O(n.join("; "));return{...o,days:{...o.days,[e.day]:i}}}function qt(o,e,t){return e.reduce((s,i)=>gt(s,i,t),o)}function le(o,e,t){let s=T(o,e),i=[];for(let n of t)if(n!==e){for(let r of T(o,n))i.push({op:"delete",day:n,key:r.key});for(let r of s){let h=X(r.entry);h!==void 0&&i.push({op:"add",day:n,time:r.entry.time,temp:h})}}return i}function pe(o,e){let t=[];for(let s=0;s<7;s++){let i=String(s),n=o.days?.[i]??{},r=e.days?.[i]??{};if(n===r)continue;let h=nt[s];for(let l of new Set([...Object.keys(n),...Object.keys(r)])){let a=n[l],p=r[l];if(a!==p){if(a&&!p)t.push({day:i,kind:"removed",key:l,before:a,text:`${h} \u2212 ${v(a.time)} ${V(a)}`});else if(!a&&p)t.push({day:i,kind:"added",key:l,after:p,text:`${h} + ${v(p.time)} ${V(p)}`});else if(a&&p&&JSON.stringify(a)!==JSON.stringify(p)){let c=[];a.time!==p.time?c.push(`${v(a.time)} \u2192 ${v(p.time)}`):c.push(v(a.time)),(V(a)!==V(p)||X(a)!==X(p))&&c.push(`${V(a)} \u2192 ${V(p)}`),t.push({day:i,kind:"changed",key:l,before:a,after:p,text:`${h} ${c.join(" ")}`})}}}}return t}var bt=class{constructor(e){m(this,"onFrame",e);m(this,"m",new Map);m(this,"raf",0);m(this,"last",0);m(this,"reduced",!1);m(this,"slow",1);m(this,"step",e=>{let t=Math.min(.05,(e-this.last)/1e3)/this.slow;this.last=e;let s=!1,i=Math.max(1,Math.ceil(t*240)),n=t/i;for(let r of this.m.values())if(!(r.x===r.t&&r.v===0)){for(let h=0;h<i;h++){let l=-r.k*(r.x-r.t)-r.c*r.v;r.v+=l*n,r.x+=r.v*n}Math.abs(r.x-r.t)<r.eps&&Math.abs(r.v)<r.eps*20?(r.x=r.t,r.v=0):s=!0}this.raf=0,s&&(this.raf=requestAnimationFrame(this.step)),this.onFrame()})}has(e){return this.m.has(e)}get(e,t=0){return this.m.get(e)?.x??t}target(e){return this.m.get(e)?.t}to(e,t,s={},i){let n=this.m.get(e);if(n?(s.k&&(n.k=s.k),s.c&&(n.c=s.c)):(n={x:i??t,v:0,t,k:s.k??380,c:s.c??32,eps:s.eps??.001},this.m.set(e,n)),n.t=t,this.reduced){n.x=t,n.v=0;return}(n.x!==n.t||n.v!==0)&&this.kick()}jump(e,t){let s=this.m.get(e);s&&(s.x=s.t=t,s.v=0)}delete(e){this.m.delete(e)}get active(){return this.raf!==0}kick(){this.raf||(this.last=performance.now(),this.raf=requestAnimationFrame(this.step))}};var P=86400,ct=44,ce=24,de=60,C=(o,e,t)=>o+(e-o)*t,M=(o,e,t)=>Math.min(t,Math.max(e,o)),k=o=>It(X(o)??20),S=o=>Number.isInteger(o)?`${o}\xB0`:`${o.toFixed(1)}\xB0`;function yt(o,e,t){for(let s=0;s<8;s++){let i=((e-s)%7+7)%7,n=T(o,String(i)).filter(r=>s>0||r.entry.time<=t);if(n.length)return k(n[n.length-1].entry)}return 20}function ue(o,e){let t=new Map;for(let s of T(o,String(e)))t.set(s.entry.time,[...t.get(s.entry.time)??[],s.key]);return new Set([...t.values()].filter(s=>s.length>1).flat())}var vt=class extends H{constructor(){super(...arguments);m(this,"original",{days:{}});m(this,"live");m(this,"title","Heating");m(this,"previewer",async t=>({ops:t}));m(this,"ops",[]);m(this,"draft",null);m(this,"open",null);m(this,"sel",null);m(this,"ghost",null);m(this,"copyMode",!1);m(this,"copyTo",new Set);m(this,"g",null);m(this,"lensOn",!1);m(this,"trayOpen",!1);m(this,"preview",{state:"idle"});m(this,"armDiscard",!1);m(this,"msg","");m(this,"announce","");m(this,"width",360);m(this,"known",new Map);m(this,"prevView",null);m(this,"dying",new Map);m(this,"sp",new bt(()=>this.requestUpdate()));m(this,"ro",new ResizeObserver(t=>{let s=Math.round(t[0].contentRect.width);s&&s!==this.width&&(this.width=s,this.requestUpdate())}));m(this,"mq",matchMedia("(prefers-reduced-motion: reduce)"));m(this,"onMq",()=>{this.sp.reduced=this.mq.matches,this.requestUpdate()});m(this,"_wKey",null);m(this,"_w",{days:{}});m(this,"lastItems",new Map);m(this,"lohi",[16,22])}setConfig(t){t?.title&&(this.title=t.title)}getCardSize(){return 6}connectedCallback(){super.connectedCallback(),this.ro.observe(this),this.sp.reduced=this.mq.matches,this.mq.addEventListener("change",this.onMq);let t=Number(new URLSearchParams(location.search).get("slow"));t>0&&(this.sp.slow=t)}disconnectedCallback(){super.disconnectedCallback(),this.ro.disconnect(),this.mq.removeEventListener("change",this.onMq)}touchStamp(){return{touched_at:Math.floor(Date.now()/1e3),touched_by:0,touched_tzo:this.live?.now.offset??0}}get working(){return this._wKey!==this.ops&&(this._w=qt(this.original,this.ops,this.touchStamp()),this._wKey=this.ops),this._w}get view(){if(!this.draft)return this.working;try{return gt(this.working,this.draft,this.touchStamp())}catch{return this.working}}tryOp(t){try{return gt(this.working,t,this.touchStamp()),!0}catch(s){return this.say(s.message,!0),!1}}commit(t){if(!this.tryOp(t))return;let s=this.ops[this.ops.length-1],i=s&&s.op===t.op&&s.op!=="add"&&s.op!=="delete"&&s.day===t.day&&"key"in s&&"key"in t&&s.key===t.key;this.ops=i?[...this.ops.slice(0,-1),t]:[...this.ops,t],this.armDiscard=!1,this.preview={state:"idle"}}say(t,s=!1){this.announce=t,this.msg=s?t:"",s&&setTimeout(()=>(this.msg="",this.requestUpdate()),3200),this.requestUpdate()}get cw(){return Math.max(160,this.width-24-52)}get chartH(){return Math.round(M(this.cw*.5,190,300))}get narrow(){return this.width<440}get podH(){return this.narrow?124:68}zoom(t){return this.open===t?[this.sp.get("z0",0),this.sp.get("z1",P)]:[0,P]}pxPerStep(t){let[s,i]=this.zoom(t);return this.cw/(i-s)*900}domain(){let t=99,s=-99;for(let i=0;i<7;i++)for(let n of T(this.view,String(i))){let r=k(n.entry);t=Math.min(t,r),s=Math.max(s,r)}return t>s&&([t,s]=[16,22]),[Math.max(9,Math.floor(t)-1),Math.min(32,Math.ceil(s)+1)]}items(t,s){let i=this.view,n=String(t),r=new Set,h=this.original.days?.[n]??{},l=ue(i,t),a=[],p=new Map,c=T(i,n);for(let b of c)p.set(b.entry.time,(p.get(b.entry.time)??0)+1);let f=new Map,g=this.known.get(t),_={k:900,c:55};for(let b of c){r.add(b.key);let $=`${t}.${b.key}`,A=!s&&g&&!g.has(b.key),R=A&&this.prevView?yt(this.prevView,t,b.entry.time):void 0;this.sp.to(`t${$}`,b.entry.time,{..._,eps:2}),this.sp.to(`v${$}`,k(b.entry),{..._,eps:.004},R),this.sp.to(`a${$}`,1,{k:300,c:22},A?0:void 0);let G=p.get(b.entry.time),j=f.get(b.entry.time)??0;f.set(b.entry.time,j+1),a.push({id:b.key,key:b.key,t:this.sp.get(`t${$}`),v:this.sp.get(`v${$}`),a:this.sp.get(`a${$}`),dying:!1,edited:h[b.key]!==b.entry,clash:l.has(b.key),fan:G>1?(j-(G-1)/2)*34:0})}if(g&&!s){for(let b of g)if(!r.has(b)&&!this.dying.has(`${t}.${b}`)){let $=`${t}.${b}`,A=this.sp.get(`t${$}`);this.dying.set($,{day:t,t:A,v:this.sp.get(`v${$}`)}),this.sp.to(`v${$}`,yt(i,t,A)),this.sp.to(`a${$}`,0,{k:300,c:30,eps:.01})}}for(let[b,$]of this.dying){if($.day!==t)continue;let A=b.split(".")[1];if(r.has(A)){this.dying.delete(b);continue}if(this.sp.get(`a${b}`)<=.01){this.dying.delete(b);for(let R of"tva")this.sp.delete(`${R}${b}`);continue}a.push({id:`x${A}`,t:this.sp.get(`t${b}`),v:this.sp.get(`v${b}`),a:this.sp.get(`a${b}`),dying:!0,edited:!1,clash:!1,fan:0})}this.known.set(t,r),a.sort((b,$)=>b.t-$.t||b.fan-$.fan);let $t=yt(i,(t+6)%7,P);return this.sp.to(`c${t}`,$t,_),a.unshift({id:"carry",t:0,v:this.sp.get(`c${t}`),a:1,dying:!1,edited:!1,clash:!1,fan:0}),a}plotXY(t,s){let i=s.getBoundingClientRect();return{x:t.clientX-i.left,y:t.clientY-i.top}}bubblePos(t,s,i){let[n,r]=this.zoom(t);return{x:(s.t-n)/(r-n)*this.cw+s.fan,y:this.Y(s.v,i,this.chartH)}}Y(t,[s,i],n){let h=n-14;return 34+(i-t)/(i-s)*(h-34)}nearest(t,s,i){let n=(this.lastItems.get(t)??[]).filter(a=>a.key&&!a.dying),r,h=1e9,l=0;for(let a of n){let p=this.bubblePos(t,a,this.lohi),c=Math.hypot(p.x-s,(p.y-i)*.8);Math.abs(p.x-s)<30&&l++,c<h&&(h=c,r=a)}return{it:h<=30?r:void 0,crowd:l>=2}}onDown(t,s){if(this.open!==s||this.g)return;let i=t.currentTarget,{x:n,y:r}=this.plotXY(t,i),{it:h,crowd:l}=this.nearest(s,n,r),a=t.pointerType!=="mouse";if(h){i.setPointerCapture(t.pointerId),t.preventDefault();let p=this.working.days[String(s)][h.key],c=this.bubblePos(s,h,this.lohi);this.g={pid:t.pointerId,day:s,key:h.key,x0:n,y0:r,t0:p.time,v0:k(p),grab:c.x-h.fan-n,k:0,crowd:l,touch:a,x:n,y:r}}else this.g={pid:t.pointerId,day:s,x0:n,y0:r,t0:0,v0:0,grab:0,k:0,crowd:l,touch:a,x:n,y:r}}onMove(t){let s=this.g;if(!s||t.pointerId!==s.pid||!s.key)return;let{x:i,y:n}=this.plotXY(t,t.currentTarget);s.x=i,s.y=n;let r=i-s.x0,h=n-s.y0,l=s.touch?9:4;if(!s.axis){if(Math.hypot(r,h)<l)return;s.axis=Math.abs(r)>Math.abs(h)?"t":"v",this.sp.to("ro",1,{k:500,c:30},0),s.axis==="t"&&this.pxPerStep(s.day)<12&&this.lens(s.day,s.t0,s.x0+s.grab),this.ghost=null}let a=String(s.day);if(s.axis==="v"){let p=s.touch?22:14,c=(s.y0-n)/p,f=.2,g=s.k;for(;c>g+.5+f;)g++;for(;c<g-.5-f;)g--;let _=M(s.v0+g*.5,9,32);g=(_-s.v0)/.5,g!==s.k&&navigator.vibrate?.(4),s.k=g,this.draft=g===0?null:{op:"set_temp",day:a,key:s.key,temp:_}}else{let[p,c]=this.zoom(s.day),[f,g]=at(this.working,a,s.key),_=M(rt(p+(i+s.grab)/this.cw*(c-p)),f,g);_!==(this.draft&&this.draft.op==="move"?this.draft.time:s.t0)&&navigator.vibrate?.(4),this.draft=_===s.t0?null:{op:"move",day:a,key:s.key,time:_}}this.draft&&!this.tryOp(this.draft)&&(this.draft=null),this.requestUpdate()}onUp(t,s=!1){let i=this.g;if(!i||t.pointerId!==i.pid)return;if(this.g=null,this.sp.to("ro",0,{k:500,c:40}),s)return this.draft=null,this.lensOn&&!this.sel&&this.unlens(),this.requestUpdate();if(i.key&&i.axis){if(this.draft){let a=this.draft;this.draft=null,this.commit(a),this.say(a.op==="set_temp"?`${S(a.temp)}`:`Moved to ${v(a.time)}`)}return this.lensOn&&!this.sel&&this.unlens(),this.requestUpdate()}if(Math.hypot(i.x-i.x0,i.y-i.y0)>10)return;if(i.crowd&&this.pxPerStep(i.day)<12){let[a,p]=this.zoom(i.day);this.lens(i.day,a+i.x0/this.cw*(p-a),i.x0),this.say("Zoomed in. Tap a setpoint.");return}if(i.key)return this.select(i.day,i.key);let[r,h]=this.zoom(i.day),l=rt(r+i.x0/this.cw*(h-r));this.sel=null,this.ghost={day:i.day,time:l,temp:yt(this.working,i.day,l)},this.sp.to(`q${i.day}`,1,{k:260,c:28}),this.sp.to("ga",1,{k:400,c:22},0),this.say(`New setpoint at ${v(l)}. Adjust, then Add.`),this.requestUpdate()}lens(t,s,i){let n=this.cw/18*900;if(n>=P)return;let r=M(s-i/this.cw*n,0,P-n);this.sp.to("z0",r,{k:260,c:30,eps:2}),this.sp.to("z1",r+n,{k:260,c:30,eps:2}),this.lensOn=!0}unlens(){this.sp.to("z0",0,{k:220,c:30,eps:2}),this.sp.to("z1",P,{k:220,c:30,eps:2}),this.lensOn=!1}select(t,s){this.sel={day:t,key:s},this.ghost=null,this.sp.to(`q${t}`,1,{k:260,c:28});let i=this.working.days[String(t)][s];if(this.narrow&&this.pxPerStep(t)<12){let[n,r]=this.zoom(t);this.lens(t,i.time,(i.time-n)/(r-n)*this.cw)}this.say(`${z[t]} ${v(i.time)}, ${S(k(i))}`),this.requestUpdate(),this.updateComplete.then(()=>this.renderRoot.querySelector(".pod button")?.focus({preventScroll:!0}))}closePod(t){let s=this.sel?.key;this.sel=null,this.ghost=null,this.sp.to(`q${t}`,0,{k:300,c:34}),this.lensOn&&this.unlens(),this.requestUpdate(),s&&this.updateComplete.then(()=>this.renderRoot.querySelector(`.bub[data-key="${s}"]`)?.focus({preventScroll:!0}))}toggleDay(t){let s=this.open!==t;this.open!==null&&this.closePod(this.open),this.open=s?t:null,this.copyMode=!1,this.sp.jump("z0",0),this.sp.jump("z1",P),this.sp.to("z0",0),this.sp.to("z1",P),this.lensOn=!1,this.say(s?`${z[t]} open. Tap a setpoint to edit or an empty spot to add one.`:`${z[t]} closed`),this.requestUpdate()}onKey(t,s,i){let n=String(s),r=this.working.days[n]?.[i];if(!r)return;let h=null,l=t.shiftKey;switch(t.key){case"ArrowUp":case"ArrowDown":{let a=M(k(r)+(t.key==="ArrowUp"?1:-1)*(l?1:.5),9,32);h={op:"set_temp",day:n,key:i,temp:a};break}case"ArrowLeft":case"ArrowRight":{let[a,p]=at(this.working,n,i),c=M(r.time+(t.key==="ArrowRight"?1:-1)*(l?3600:900),a,p);c!==r.time&&(h={op:"move",day:n,key:i,time:c});break}case"Delete":case"Backspace":h={op:"delete",day:n,key:i};break;case"Enter":case" ":return t.preventDefault(),this.select(s,i);case"Escape":return this.closePod(s);default:return}if(t.preventDefault(),h){this.commit(h);let a=this.working.days[n]?.[i];this.say(a?`${v(a.time)}, ${S(k(a))}`:"Setpoint deleted")}}nudge(t,s){if(this.ghost){let h=this.ghost;this.ghost={...h,time:M(h.time+t,0,P-900),temp:M(h.temp+s,9,32)},this.say(`${v(this.ghost.time)}, ${S(this.ghost.temp)}`);return}if(!this.sel)return;let i=String(this.sel.day),n=this.working.days[i][this.sel.key];if(s&&this.commit({op:"set_temp",day:i,key:this.sel.key,temp:M(k(n)+s,9,32)}),t){let[h,l]=at(this.working,i,this.sel.key),a=M(n.time+t,h,l);a!==n.time?this.commit({op:"move",day:i,key:this.sel.key,time:a}):this.say("Can't pass the neighbouring setpoint",!0)}let r=this.working.days[i][this.sel.key];this.say(`${v(r.time)}, ${S(k(r))}`)}addGhost(){let t=this.ghost,s={op:"add",day:String(t.day),time:t.time,temp:t.temp};if(!this.tryOp(s))return;this.commit(s);let i=T(this.working,String(t.day)).find(n=>n.entry.time===t.time)?.key;this.ghost=null,this.say(`Added ${v(t.time)} at ${S(t.temp)}`),i&&this.select(t.day,i)}remove(t,s){this.commit({op:"delete",day:String(t),key:s}),this.say("Setpoint deleted"),this.closePod(t)}applyCopy(t){let s=le(this.working,String(t),[...this.copyTo].map(String));try{qt(this.working,s,this.touchStamp())}catch(i){return this.say(i.message,!0)}this.ops=[...this.ops,...s],this.say(`Copied ${z[t]} to ${[...this.copyTo].map(i=>nt[i]).join(", ")}`),this.copyMode=!1,this.copyTo=new Set,this.preview={state:"idle"}}undo(){this.ops=this.ops.slice(0,-1),this.sel=null,this.ghost=null,this.preview={state:"idle"},this.say("Undone")}discard(){if(!this.armDiscard)return this.armDiscard=!0,this.requestUpdate();this.ops=[],this.armDiscard=!1,this.trayOpen=!1,this.sel=null,this.preview={state:"idle"},this.say("All changes discarded")}async runPreview(){this.preview={state:"busy"},this.requestUpdate();let t=await this.previewer(this.ops,this.working),s=JSON.stringify(t,(i,n)=>i==="ops"?"\xA7OPS\xA7":n,2).replace('"\xA7OPS\xA7"',`[
`+this.ops.map(i=>"    "+JSON.stringify(i)).join(`,
`)+`
  ]`);this.preview={state:"done",body:s},this.say("Preview ready")}render(){let t=!this.prevView,s=this.domain();this.sp.to("lo",s[0],{eps:.01}),this.sp.to("hi",s[1],{eps:.01}),this.lohi=[this.sp.get("lo"),this.sp.get("hi")];let i=[0,1,2,3,4,5,6].map(r=>{this.sp.to(`p${r}`,this.open===r?1:0,{k:240,c:28}),this.open!==r&&this.sp.to(`q${r}`,0);let h=this.items(r,t);return this.lastItems.set(r,h),this.row(r,h)});this.prevView=this.view;let n=pe(this.original,this.working);return this.sp.to("tray",n.length?1:0,{k:320,c:30}),y`
      <ha-card>
        ${this.header()}
        ${this.msg?y`<div class="toast" role="status">${this.msg}</div>`:u}
        <div class="week" role="list" aria-label="Weekly schedule">${i}</div>
        ${this.tray(n)}
        <div class="sr" aria-live="polite">${this.announce}</div>
      </ha-card>
    `}header(){let t=this.live;if(!t)return y`<div class="head"><h2>${this.title}</h2></div>`;let{weekday:s,seconds:i}=t.now,n=ot(this.working,s,1).find(l=>l.start<=i&&i<l.end),r=ot(this.working,s,2).find(l=>l.start>i),h=n?k(n.entry):void 0;return y`<div class="head">
      <div>
        <h2>${this.title}</h2>
        <div class="sub">
          ${t.override?y`<span class="chip warn" title="Someone changed the temperature on the device or in an app">Manual ${S(t.target??0)}</span>
                <span>schedule says ${h!==void 0?S(h):"\u2013"}${r?y`, resumes ${v(r.start)}`:u}</span>`:y`<span>Heating to <b>${h!==void 0?S(h):"\u2013"}</b></span>${r?y`<span> · ${S(k(r.entry))} at ${v(r.start%P)}</span>`:u}`}
        </div>
      </div>
      ${t.room!==void 0?y`<div class="room" aria-label="Room temperature ${t.room} degrees"><span>${t.room.toFixed(1)}</span><small>°C now</small></div>`:u}
    </div>`}color(t,s=18){let[i,n]=this.lohi,r=M((t-i)/(n-i),0,1);return`color-mix(in srgb, var(--rr-warm) ${Math.round(s+(100-s)*r)}%, var(--rr-tint))`}row(t,s){let i=this.sp.get(`p${t}`),n=this.sp.get(`q${t}`),r=this.open===t,h=this.chartH,l=C(ct,h,i),a=this.cw,[p,c]=this.zoom(t),f=d=>(d-p)/(c-p)*a,g=10,_=ct-10,$t=d=>C(g,this.Y(d,this.lohi,h),i),b=C(_,h,i),$=this.live?.now.weekday===t,A=[],R="";for(let d=0;d<s.length;d++){let x=s[d],w=Math.max(0,f(x.t)),E=Math.min(a,d+1<s.length?f(s[d+1].t):f(P));if(E<=w)continue;let B=$t(x.v);A.push(U`<rect x=${w} y=${B} width=${E-w+.5} height=${Math.max(0,b-B)} fill=${this.color(x.v)} opacity=${C(1,.6,i)}/>`),R+=`${R?"L":"M"}${w},${B}L${E},${B}`,i<.5&&E-w>34&&this.width>=420&&!x.dying&&A.push(U`<text x=${(w+E)/2} y=${ct/2+4} class="bandtxt" opacity=${1-i*2}>${Math.round(x.v*2)/2}</text>`)}let G=u;if(i>.05&&this.working.days[String(t)]!==this.original.days[String(t)]){let d=ot(this.original,t,1),x="";for(let w of d){let E=this.Y(k(w.entry),this.lohi,h);x+=`M${M(f(w.start),0,a)},${E}L${M(f(w.end),0,a)},${E}`}G=U`<path d=${x} class="orig" opacity=${i}/>`}let j=$?f(this.live.now.seconds):-1,Lt=[];if(i>.02){let d=(c-p)/3600,x=[1,2,3,6].find(w=>a/d*w>=46)??6;for(let w=Math.ceil(p/3600/x)*x;w*3600<=c;w+=x){let E=f(w*3600);Lt.push(U`<line x1=${E} x2=${E} y1=${28} y2=${h} class="grid" opacity=${i}/>`)}}let me=i>.05?s.filter(d=>d.key||d.dying).map(d=>{let{x,y:w}=this.bubblePos(t,d,this.lohi),E=C(ct/2,w,i);if(x<-30||x>a+30)return u;let B=this.sel?.day===t&&this.sel.key===d.key,ye=this.g?.key===d.key&&this.g.day===t&&!!this.g.axis,wt=d.key?this.view.days[String(t)][d.key]:void 0,ve=wt?`${v(wt.time)}, ${S(k(wt))}${d.clash?", clashes with another setpoint at the same time":""}${d.edited?", changed":""}`:"";return y`<button
                class="bub ${B?"sel":""} ${ye?"drag":""} ${d.edited?"edited":""} ${d.clash?"clash":""}"
                data-key=${d.key??""}
                tabindex=${r&&d.key?0:-1}
                aria-hidden=${d.dying?"true":"false"}
                aria-label=${ve}
                aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Delete Enter"
                style="transform:translate(${x-22}px,${E-22}px) scale(${C(.4,1,i)*d.a});opacity:${Math.min(1,i*1.6)*d.a};--c:${this.color(d.v,45)}"
                @keydown=${$e=>d.key&&this.onKey($e,t,d.key)}
              >
                <span>${S(Math.round(d.v*2)/2)}</span>
              </button>`}):u,Yt=u;if(this.ghost?.day===t&&i>.5){let d=this.sp.get("ga"),x=f(this.ghost.time),w=this.Y(this.ghost.temp,this.lohi,h);Yt=y`<div class="ghostline" style="transform:translateX(${x}px);opacity:${d}"></div>
        <div class="bub ghost" style="transform:translate(${x-22}px,${w-22}px) scale(${d})"><span>+${S(this.ghost.temp)}</span></div>`}let jt=u,xt=this.sp.get("ro");if(this.g?.day===t&&this.g.key&&xt>.01){let d=this.view.days[String(t)][this.g.key],x=this.g.axis==="t",w=f(d.time);jt=y`<div class="readout" style="transform:translate(${M(w,40,a-40)-50}px, ${Math.max(-6,this.Y(k(d),this.lohi,h)-96)}px) scale(${xt});opacity:${xt}">
        <b>${x?v(d.time):S(k(d))}</b><small>${x?S(k(d)):v(d.time)}</small>
      </div>`}let fe=r&&(this.sel||this.ghost)?this.pod(t,f):u,ge=i*(ce+de)+n*this.podH,be=r&&(p>1||c<P-1);return y`<div class="row ${r?"open":""} ${$?"today":""}" role="listitem" style="--p:${i}">
      <button class="day" aria-expanded=${r} aria-controls="plot${t}" @click=${()=>this.toggleDay(t)}>
        <span>${nt[t]}</span>${$?y`<i class="dot" aria-label="today"></i>`:u}
      </button>
      <div class="main">
        <div
          id="plot${t}"
          class="plot"
          style="height:${l}px"
          @click=${()=>!r&&this.toggleDay(t)}
          @pointerdown=${d=>this.onDown(d,t)}
          @pointermove=${d=>this.onMove(d)}
          @pointerup=${d=>this.onUp(d)}
          @pointercancel=${d=>this.onUp(d,!0)}
          @lostpointercapture=${d=>this.g?.key&&this.onUp(d,!0)}
        >
          <svg width=${a} height=${l} aria-hidden="true">
            <defs><clipPath id="clip${t}"><rect x="0" y=${C(g,0,i)} width=${a} height=${l} rx=${C(7,10,i)}/></clipPath></defs>
            <g clip-path="url(#clip${t})">
              ${Lt}${A}
              <path d=${R} class="step" opacity=${i}/>
              ${G}
            </g>
            ${$?U`<line x1=${j} x2=${j} y1=${C(4,22,i)} y2=${C(ct-4,h,i)} class="now"/>`:u}
            ${$&&i>.3?U`<text x=${j} y=${16} class="nowtxt" opacity=${i}>now</text>`:u}
          </svg>
          ${me}${Yt}${jt}
          ${be&&i>.9?y`<button class="mini zoomout" @pointerdown=${d=>d.stopPropagation()} @click=${()=>(this.unlens(),this.requestUpdate())}>⤢ 24 h</button>`:u}
        </div>
        ${i>.01?y`<div class="below" style="height:${ge}px">
              <svg class="axis" width=${a} height=${ce} aria-hidden="true" style="opacity:${i}">
                ${this.axisLabels(p,c,f)}
              </svg>
              <div class="podwrap" style="height:${n*this.podH}px;opacity:${n}">${fe}</div>
              <div class="toolbar" style="opacity:${i}">${r?this.toolbar(t):u}</div>
            </div>`:u}
      </div>
    </div>`}axisLabels(t,s,i){let n=(s-t)/3600,r=[1,2,3,6].find(l=>this.cw/n*l>=46)??6,h=[];for(let l=Math.ceil(t/3600/r)*r;l*3600<=s;l+=r){let a=i(l*3600);a<12||a>this.cw-12||h.push(U`<text x=${a} y="15">${String(l%24).padStart(2,"0")}</text>`)}return h}pod(t,s){let i=String(t),n=this.ghost,r=this.sel?this.working.days[i]?.[this.sel.key]:void 0;if(!n&&!r)return u;let h=n?n.time:r.time,l=n?n.temp:k(r),a=M(s(h),14,this.cw-14);if(r&&ue(this.working,t).has(this.sel.key)){let f=T(this.working,i).filter(g=>g.entry.time===r.time);return y`<div class="pod" role="group" aria-label="Clashing setpoints" style="--caret:${a}px">
        <p>Two setpoints start at ${v(r.time)}; the thermostat can only honour one. Keep:</p>
        <div class="btns">
          ${f.map(g=>y`<button class="pill" @click=${()=>{for(let _ of f)_.key!==g.key&&this.remove(t,_.key)}}>${S(k(g.entry))}</button>`)}
          <button class="icon" aria-label="Close" @click=${()=>this.closePod(t)}>✕</button>
        </div>
      </div>`}let c=n?void 0:ot(this.working,t,1).find(f=>f.key===this.sel.key&&f.day===i);return y`<div class="pod ${n?"new":""} ${this.narrow?"narrow":""}" role="group" aria-label=${n?"New setpoint":`Setpoint ${v(h)}`} style="--caret:${a}px">
      <div class="stepper" role="group" aria-label="Temperature">
        <button class="icon" aria-label="Cooler by half a degree" @click=${()=>this.nudge(0,-.5)}>−</button>
        <output aria-live="off">${S(l)}</output>
        <button class="icon" aria-label="Warmer by half a degree" @click=${()=>this.nudge(0,.5)}>+</button>
      </div>
      <div class="stepper" role="group" aria-label="Start time">
        <button class="icon" aria-label="15 minutes earlier" @click=${()=>this.nudge(-900,0)}>‹</button>
        <output>${v(h)}${c?y`<small>–${v(c.end)}</small>`:u}</output>
        <button class="icon" aria-label="15 minutes later" @click=${()=>this.nudge(900,0)}>›</button>
      </div>
      <div class="btns">
        ${n?y`<button class="pill primary" @click=${()=>this.addGhost()}>Add</button>`:y`<button class="icon danger" aria-label="Delete this setpoint" @click=${()=>this.remove(t,this.sel.key)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z" fill="currentColor"/></svg>
            </button>`}
        <button class="icon" aria-label=${n?"Cancel":"Done"} @click=${()=>this.closePod(t)}>${n?"\u2715":"\u2713"}</button>
      </div>
    </div>`}toolbar(t){return this.copyMode?y`<div class="copy" role="group" aria-label="Copy ${z[t]} to">
        <span class="lbl">Copy to</span>
        <div class="chips">
          ${nt.map((s,i)=>i===t?u:y`<button class="chip ${this.copyTo.has(i)?"on":""}" aria-pressed=${this.copyTo.has(i)} @click=${()=>{this.copyTo.has(i)?this.copyTo.delete(i):this.copyTo.add(i),this.requestUpdate()}}>${s}</button>`)}
        </div>
        <button class="pill primary" ?disabled=${!this.copyTo.size} @click=${()=>this.applyCopy(t)}>Copy</button>
        <button class="icon" aria-label="Cancel copy" @click=${()=>(this.copyMode=!1,this.requestUpdate())}>✕</button>
      </div>`:y`<div class="tools">
      <button class="icon" aria-label="Previous day, ${z[(t+6)%7]}" @click=${()=>this.toggleDay((t+6)%7)}>‹</button>
      ${this.narrow?u:y`<span class="dname">${z[t]}</span>`}
      <button class="icon" aria-label="Next day, ${z[(t+1)%7]}" @click=${()=>this.toggleDay((t+1)%7)}>›</button>
      <span class="grow"></span>
      <button class="pill" @click=${()=>(this.copyMode=!0,this.requestUpdate())}>Copy day…</button>
    </div>`}tray(t){let s=this.sp.get("tray");return s<.01&&!t.length?u:y`<div class="tray" style="transform:translateY(${(1-s)*24}px);opacity:${s}">
      <div class="bar">
        <button class="pill ghostbtn" aria-expanded=${this.trayOpen} @click=${()=>(this.trayOpen=!this.trayOpen,this.requestUpdate())}>
          <b>${t.length}</b> change${t.length===1?"":"s"} <span class="chev ${this.trayOpen?"up":""}">⌄</span>
        </button>
        <span class="grow"></span>
        <button class="icon" aria-label="Undo" ?disabled=${!this.ops.length} @click=${()=>this.undo()}>↶</button>
        <button class="pill primary" @click=${()=>(this.trayOpen=!0,this.runPreview())}>Preview</button>
      </div>
      <div class="fold ${this.trayOpen?"on":""}">
        <div>
          <ul>
            ${t.map(i=>y`<li class=${i.kind}>${i.text}</li>`)}
          </ul>
          <div class="trayrow">
            <button class="pill ${this.armDiscard?"danger":""}" @click=${()=>this.discard()}>${this.armDiscard?"Tap again to discard":"Discard all"}</button>
          </div>
          ${this.preview.state!=="idle"?y`<div class="preview">
                <div class="ptitle">Would-be request <small>(preview only — nothing is sent to the thermostat)</small></div>
                ${this.preview.state==="busy"?y`<div class="busy">Asking Home Assistant…</div>`:y`<pre>${this.preview.body}</pre>`}
              </div>`:u}
        </div>
      </div>
    </div>`}};m(vt,"styles",kt`
    :host {
      display: block;
      --rr-warm: var(--state-climate-heat-color, #ff8100);
      --rr-cool: var(--state-climate-cool-color, #2b9af9);
      --rr-fg: var(--primary-text-color, #212121);
      --rr-fg2: var(--secondary-text-color, #727272);
      --rr-bg: var(--card-background-color, var(--ha-card-background, #fff));
      --rr-line: var(--divider-color, rgba(0, 0, 0, 0.12));
      --rr-accent: var(--primary-color, #03a9f4);
      --rr-err: var(--error-color, #db4437);
      --rr-tint: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
      color: var(--rr-fg);
      font-family: var(--paper-font-body1_-_font-family, inherit);
      -webkit-tap-highlight-color: transparent;
    }
    ha-card {
      display: block;
      background: var(--rr-bg);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--rr-line));
      padding: 12px 12px 4px;
      overflow: clip;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
      padding: 4px 4px 12px;
    }
    h2 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 500;
    }
    .sub {
      color: var(--rr-fg2);
      font-size: 0.9rem;
      margin-top: 2px;
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      align-items: center;
    }
    .sub b {
      color: var(--rr-fg);
      font-weight: 600;
    }
    .room {
      text-align: right;
      line-height: 1;
    }
    .room span {
      font-size: 2rem;
      font-weight: 300;
    }
    .room small {
      display: block;
      color: var(--rr-fg2);
      font-size: 0.75rem;
    }
    .chip {
      border-radius: 99px;
      padding: 2px 10px;
      font-size: 0.8rem;
      background: color-mix(in srgb, var(--rr-fg) 8%, transparent);
    }
    .chip.warn {
      background: color-mix(in srgb, var(--rr-warm) 22%, transparent);
      color: var(--rr-fg);
      font-weight: 600;
    }
    .row {
      display: flex;
      gap: 8px;
      margin-bottom: 4px;
    }
    .day {
      flex: 0 0 44px;
      height: 44px;
      border: 0;
      background: none;
      color: var(--rr-fg2);
      font: inherit;
      font-size: 0.85rem;
      border-radius: 8px;
      cursor: pointer;
      position: relative;
      padding: 0;
    }
    .row.today .day {
      color: var(--rr-fg);
      font-weight: 700;
    }
    .row.open .day {
      color: var(--rr-accent);
      font-weight: 700;
    }
    .dot {
      position: absolute;
      left: 50%;
      bottom: 6px;
      width: 4px;
      height: 4px;
      margin-left: -2px;
      border-radius: 50%;
      background: var(--rr-accent);
    }
    .main {
      flex: 1;
      min-width: 0;
    }
    .plot {
      position: relative;
      cursor: pointer;
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
    }
    .row.open .plot {
      cursor: crosshair;
    }
    .plot > svg {
      display: block;
      overflow: visible;
    }
    .bandtxt {
      font-size: 11px;
      text-anchor: middle;
      fill: var(--rr-fg);
      font-weight: 600;
      pointer-events: none;
    }
    .step {
      fill: none;
      stroke: var(--rr-fg);
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .orig {
      fill: none;
      stroke: var(--rr-fg2);
      stroke-width: 1.5;
      stroke-dasharray: 4 4;
    }
    .grid {
      stroke: var(--rr-line);
    }
    .now {
      stroke: var(--rr-accent);
      stroke-width: 2;
    }
    .nowtxt {
      fill: var(--rr-accent);
      font-size: 10px;
      text-anchor: middle;
      font-weight: 700;
    }
    .axis {
      display: block;
    }
    .axis text {
      fill: var(--rr-fg2);
      font-size: 11px;
      text-anchor: middle;
      font-variant-numeric: tabular-nums;
    }
    .bub {
      position: absolute;
      left: 0;
      top: 0;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      background: none;
      display: grid;
      place-items: center;
      touch-action: none;
      cursor: grab;
      font: inherit;
      color: var(--rr-fg);
      will-change: transform;
      outline: none;
    }
    .bub span {
      min-width: 38px;
      height: 26px;
      padding: 0 5px;
      box-sizing: border-box;
      border-radius: 13px;
      display: grid;
      place-items: center;
      font-size: 12.5px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      background: var(--rr-bg);
      border: 2.5px solid var(--c);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      transition: transform 0.18s cubic-bezier(0.3, 1.5, 0.5, 1), box-shadow 0.18s;
    }
    .bub.edited span::after {
      content: "";
      position: absolute;
      margin: -24px 0 0 34px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--rr-accent);
      border: 1.5px solid var(--rr-bg);
    }
    .bub.clash span {
      border-style: dashed;
      border-color: var(--rr-err);
    }
    .bub.sel span,
    .bub:focus-visible span {
      background: var(--c);
      color: #fff;
      text-shadow: 0 0 2px rgba(0, 0, 0, 0.4);
    }
    .bub:focus-visible span {
      outline: 3px solid var(--rr-accent);
      outline-offset: 2px;
    }
    .bub.drag span {
      transform: scale(1.25);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3);
      cursor: grabbing;
    }
    .bub.ghost {
      pointer-events: none;
    }
    .bub.ghost span {
      border-style: dashed;
      border-color: var(--rr-accent);
      color: var(--rr-accent);
    }
    .ghostline {
      position: absolute;
      top: 28px;
      bottom: 0;
      left: 0;
      border-left: 2px dashed var(--rr-accent);
      pointer-events: none;
    }
    .readout {
      position: absolute;
      left: 0;
      top: 0;
      width: 100px;
      height: 56px;
      border-radius: 16px;
      background: var(--rr-fg);
      color: var(--rr-bg);
      display: grid;
      place-content: center;
      text-align: center;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
      transform-origin: 50% 100%;
      z-index: 3;
    }
    .readout b {
      font-size: 1.35rem;
      font-variant-numeric: tabular-nums;
    }
    .readout small {
      font-size: 0.72rem;
      opacity: 0.75;
    }
    .below {
      overflow: hidden;
    }
    .podwrap {
      overflow: hidden;
    }
    .pod {
      position: relative;
      margin: 8px 0 4px;
      padding: 8px;
      border-radius: 14px;
      background: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      align-items: center;
      box-sizing: border-box;
    }
    .pod::before {
      content: "";
      position: absolute;
      top: -6px;
      left: calc(var(--caret) - 6px);
      border: 6px solid transparent;
      border-top: 0;
      border-bottom-color: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
    }
    .pod.narrow {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 4px;
    }
    .pod.narrow .btns {
      grid-column: 2;
      grid-row: 1 / span 2;
      flex-direction: column;
      justify-self: end;
    }
    .pod p {
      margin: 0 4px;
      font-size: 0.85rem;
      flex: 1 1 100%;
    }
    .stepper {
      display: flex;
      align-items: center;
    }
    .stepper output {
      min-width: 64px;
      text-align: center;
      font-size: 1.15rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      display: flex;
      flex-direction: column;
      line-height: 1.1;
    }
    .stepper output small {
      font-size: 0.7rem;
      color: var(--rr-fg2);
      font-weight: 400;
    }
    .btns {
      display: flex;
      gap: 4px;
      margin-left: auto;
      align-items: center;
    }
    button.icon,
    button.pill {
      min-width: 44px;
      height: 44px;
      border-radius: 22px;
      border: 0;
      font: inherit;
      font-size: 1.15rem;
      color: var(--rr-fg);
      background: color-mix(in srgb, var(--rr-fg) 8%, transparent);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    button.pill {
      white-space: nowrap;
      padding: 0 16px;
      font-size: 0.92rem;
      font-weight: 500;
    }
    button.primary {
      background: var(--rr-accent);
      color: var(--text-primary-color, #fff);
    }
    button.danger {
      color: var(--rr-err);
    }
    button.pill.danger {
      background: var(--rr-err);
      color: #fff;
    }
    button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    button:focus-visible {
      outline: 3px solid var(--rr-accent);
      outline-offset: 2px;
    }
    .mini.zoomout {
      position: absolute;
      right: 0;
      top: 0;
      height: 32px;
      padding: 0 10px;
      border-radius: 16px;
      border: 0;
      font: inherit;
      font-size: 0.8rem;
      background: var(--rr-fg);
      color: var(--rr-bg);
      cursor: pointer;
      z-index: 2;
    }
    .mini.zoomout::after {
      content: "";
      position: absolute;
      inset: -6px;
    }
    .tools,
    .copy {
      display: flex;
      align-items: center;
      gap: 6px;
      height: ${de}px;
      box-sizing: border-box;
      padding: 8px 0;
    }
    .dname {
      font-weight: 600;
      min-width: 6.5em;
      text-align: center;
    }
    .grow {
      flex: 1;
    }
    .copy .lbl {
      font-size: 0.85rem;
      color: var(--rr-fg2);
      white-space: nowrap;
    }
    .chips {
      display: flex;
      gap: 4px;
      overflow-x: auto;
      flex: 1;
      scrollbar-width: none;
    }
    .copy .chip {
      height: 44px;
      min-width: 44px;
      padding: 0 8px;
      border: 0;
      font: inherit;
      color: var(--rr-fg);
      cursor: pointer;
    }
    .copy .chip.on {
      background: var(--rr-accent);
      color: var(--text-primary-color, #fff);
    }
    .tray {
      position: sticky;
      bottom: 0;
      margin: 8px -12px 0;
      padding: 4px 12px 8px;
      background: var(--rr-bg);
      border-top: 1px solid var(--rr-line);
      z-index: 4;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ghostbtn {
      background: none !important;
    }
    .chev {
      display: inline-block;
      transition: transform 0.25s;
    }
    .chev.up {
      transform: rotate(180deg);
    }
    .fold {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 0.32s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    .fold.on {
      grid-template-rows: 1fr;
    }
    .fold > div {
      overflow: hidden;
    }
    .fold ul {
      list-style: none;
      margin: 4px 0;
      padding: 0;
      font-size: 0.88rem;
      font-variant-numeric: tabular-nums;
    }
    .fold li {
      padding: 6px 4px;
      border-bottom: 1px solid var(--rr-line);
    }
    .fold li.added::before {
      content: "＋ ";
      color: var(--rr-accent);
    }
    .fold li.removed::before {
      content: "－ ";
      color: var(--rr-err);
    }
    .fold li.changed::before {
      content: "● ";
      color: var(--rr-warm);
    }
    .trayrow {
      display: flex;
      justify-content: flex-end;
      padding: 6px 0;
    }
    .preview {
      border-radius: 12px;
      background: color-mix(in srgb, var(--rr-fg) 6%, var(--rr-bg));
      padding: 8px 10px;
      margin-bottom: 6px;
    }
    .ptitle {
      font-weight: 600;
      font-size: 0.85rem;
    }
    .ptitle small {
      font-weight: 400;
      color: var(--rr-fg2);
    }
    pre {
      white-space: pre-wrap;
      word-break: break-word;
      margin: 6px 0 0;
      font-size: 11px;
      max-height: 220px;
      overflow: auto;
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .toast {
      color: var(--rr-err);
      font-size: 0.85rem;
      padding: 0 4px 8px;
    }
    @media (prefers-reduced-motion: reduce) {
      .fold,
      .chev,
      .bub span {
        transition: none;
      }
    }
  `);customElements.define("rising-ribbons-card",vt);export{vt as RisingRibbonsCard};
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
