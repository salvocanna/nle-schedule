var Ee=Object.defineProperty;var ke=(o,e,t)=>e in o?Ee(o,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):o[e]=t;var m=(o,e,t)=>ke(o,typeof e!="symbol"?e+"":e,t);var ut=globalThis,mt=ut.ShadowRoot&&(ut.ShadyCSS===void 0||ut.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Et=Symbol(),Kt=new WeakMap,Z=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==Et)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(mt&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Kt.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Kt.set(t,e))}return e}toString(){return this.cssText}},Vt=o=>new Z(typeof o=="string"?o:o+"",void 0,Et),kt=(o,...e)=>{let t=o.length===1?o[0]:e.reduce((s,i,n)=>s+(r=>{if(r._$cssResult$===!0)return r.cssText;if(typeof r=="number")return r;throw Error("Value passed to 'css' function must be a 'css' function result: "+r+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+o[n+1],o[0]);return new Z(t,o,Et)},Xt=(o,e)=>{if(mt)o.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),i=ut.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=t.cssText,o.appendChild(s)}},St=mt?o=>o:o=>o instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return Vt(t)})(o):o;var{is:Se,defineProperty:Me,getOwnPropertyDescriptor:Ae,getOwnPropertyNames:Te,getOwnPropertySymbols:Pe,getPrototypeOf:Oe}=Object,ft=globalThis,Ft=ft.trustedTypes,Ce=Ft?Ft.emptyScript:"",He=ft.reactiveElementPolyfillSupport,Q=(o,e)=>o,Mt={toAttribute(o,e){switch(e){case Boolean:o=o?Ce:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,e){let t=o;switch(e){case Boolean:t=o!==null;break;case Number:t=o===null?null:Number(o);break;case Object:case Array:try{t=JSON.parse(o)}catch{t=null}}return t}},Jt=(o,e)=>!Se(o,e),Gt={attribute:!0,type:String,converter:Mt,reflect:!1,useDefault:!1,hasChanged:Jt};Symbol.metadata??=Symbol("metadata"),ft.litPropertyMetadata??=new WeakMap;var H=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Gt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(e,s,t);i!==void 0&&Me(this.prototype,e,i)}}static getPropertyDescriptor(e,t,s){let{get:i,set:n}=Ae(this.prototype,e)??{get(){return this[t]},set(r){this[t]=r}};return{get:i,set(r){let p=i?.call(this);n?.call(this,r),this.requestUpdate(e,p,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Gt}static _$Ei(){if(this.hasOwnProperty(Q("elementProperties")))return;let e=Oe(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Q("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Q("properties"))){let t=this.properties,s=[...Te(t),...Pe(t)];for(let i of s)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,i]of t)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let i=this._$Eu(t,s);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let i of s)t.unshift(St(i))}else e!==void 0&&t.push(St(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Xt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:Mt).toAttribute(t,s.type);this._$Em=e,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(e,t){let s=this.constructor,i=s._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Mt;this._$Em=i;let p=r.fromAttribute(t,n.type);this[i]=p??this._$Ej?.get(i)??p,this._$Em=null}}requestUpdate(e,t,s,i=!1,n){if(e!==void 0){let r=this.constructor;if(i===!1&&(n=this[e]),s??=r.getPropertyOptions(e),!((s.hasChanged??Jt)(n,t)||s.useDefault&&s.reflect&&n===this._$Ej?.get(e)&&!this.hasAttribute(r._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:i,wrapped:n},r){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,r??t??this[e]),n!==!0||r!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:r}=n,p=this[i];r!==!0||this._$AL.has(i)||p===void 0||this.C(i,void 0,n,p)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};H.elementStyles=[],H.shadowRootOptions={mode:"open"},H[Q("elementProperties")]=new Map,H[Q("finalized")]=new Map,He?.({ReactiveElement:H}),(ft.reactiveElementVersions??=[]).push("2.1.2");var Dt=globalThis,Zt=o=>o,yt=Dt.trustedTypes,Qt=yt?yt.createPolicy("lit-html",{createHTML:o=>o}):void 0,ne="$lit$",N=`lit$${Math.random().toFixed(9).slice(2)}$`,oe="?"+N,De=`<${oe}>`,L=document,et=()=>L.createComment(""),st=o=>o===null||typeof o!="object"&&typeof o!="function",Nt=Array.isArray,Ne=o=>Nt(o)||typeof o?.[Symbol.iterator]=="function",At=`[ 	
\f\r]`,tt=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,te=/-->/g,ee=/>/g,I=RegExp(`>|${At}(?:([^\\s"'>=/]+)(${At}*=${At}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),se=/'/g,ie=/"/g,ae=/^(?:script|style|textarea|title)$/i,zt=o=>(e,...t)=>({_$litType$:o,strings:e,values:t}),b=zt(1),z=zt(2),Ze=zt(3),Y=Symbol.for("lit-noChange"),u=Symbol.for("lit-nothing"),re=new WeakMap,q=L.createTreeWalker(L,129);function pe(o,e){if(!Nt(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return Qt!==void 0?Qt.createHTML(e):e}var ze=(o,e)=>{let t=o.length-1,s=[],i,n=e===2?"<svg>":e===3?"<math>":"",r=tt;for(let p=0;p<t;p++){let h=o[p],a,l,c=-1,f=0;for(;f<h.length&&(r.lastIndex=f,l=r.exec(h),l!==null);)f=r.lastIndex,r===tt?l[1]==="!--"?r=te:l[1]!==void 0?r=ee:l[2]!==void 0?(ae.test(l[2])&&(i=RegExp("</"+l[2],"g")),r=I):l[3]!==void 0&&(r=I):r===I?l[0]===">"?(r=i??tt,c=-1):l[1]===void 0?c=-2:(c=r.lastIndex-l[2].length,a=l[1],r=l[3]===void 0?I:l[3]==='"'?ie:se):r===ie||r===se?r=I:r===te||r===ee?r=tt:(r=I,i=void 0);let y=r===I&&o[p+1].startsWith("/>")?" ":"";n+=r===tt?h+De:c>=0?(s.push(a),h.slice(0,c)+ne+h.slice(c)+N+y):h+N+(c===-2?p:y)}return[pe(o,n+(o[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},it=class o{constructor({strings:e,_$litType$:t},s){let i;this.parts=[];let n=0,r=0,p=e.length-1,h=this.parts,[a,l]=ze(e,t);if(this.el=o.createElement(a,s),q.currentNode=this.el.content,t===2||t===3){let c=this.el.content.firstChild;c.replaceWith(...c.childNodes)}for(;(i=q.nextNode())!==null&&h.length<p;){if(i.nodeType===1){if(i.hasAttributes())for(let c of i.getAttributeNames())if(c.endsWith(ne)){let f=l[r++],y=i.getAttribute(c).split(N),_=/([.?@])?(.*)/.exec(f);h.push({type:1,index:n,name:_[2],strings:y,ctor:_[1]==="."?Pt:_[1]==="?"?Ot:_[1]==="@"?Ct:K}),i.removeAttribute(c)}else c.startsWith(N)&&(h.push({type:6,index:n}),i.removeAttribute(c));if(ae.test(i.tagName)){let c=i.textContent.split(N),f=c.length-1;if(f>0){i.textContent=yt?yt.emptyScript:"";for(let y=0;y<f;y++)i.append(c[y],et()),q.nextNode(),h.push({type:2,index:++n});i.append(c[f],et())}}}else if(i.nodeType===8)if(i.data===oe)h.push({type:2,index:n});else{let c=-1;for(;(c=i.data.indexOf(N,c+1))!==-1;)h.push({type:7,index:n}),c+=N.length-1}n++}}static createElement(e,t){let s=L.createElement("template");return s.innerHTML=e,s}};function W(o,e,t=o,s){if(e===Y)return e;let i=s!==void 0?t._$Co?.[s]:t._$Cl,n=st(e)?void 0:e._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(o),i._$AT(o,t,s)),s!==void 0?(t._$Co??=[])[s]=i:t._$Cl=i),i!==void 0&&(e=W(o,i._$AS(o,e.values),i,s)),e}var Tt=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,i=(e?.creationScope??L).importNode(t,!0);q.currentNode=i;let n=q.nextNode(),r=0,p=0,h=s[0];for(;h!==void 0;){if(r===h.index){let a;h.type===2?a=new rt(n,n.nextSibling,this,e):h.type===1?a=new h.ctor(n,h.name,h.strings,this,e):h.type===6&&(a=new Ht(n,this,e)),this._$AV.push(a),h=s[++p]}r!==h?.index&&(n=q.nextNode(),r++)}return q.currentNode=L,i}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},rt=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,i){this.type=2,this._$AH=u,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=W(this,e,t),st(e)?e===u||e==null||e===""?(this._$AH!==u&&this._$AR(),this._$AH=u):e!==this._$AH&&e!==Y&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Ne(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==u&&st(this._$AH)?this._$AA.nextSibling.data=e:this.T(L.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,i=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=it.createElement(pe(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(t);else{let n=new Tt(i,this),r=n.u(this.options);n.p(t),this.T(r),this._$AH=n}}_$AC(e){let t=re.get(e.strings);return t===void 0&&re.set(e.strings,t=new it(e)),t}k(e){Nt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,i=0;for(let n of e)i===t.length?t.push(s=new o(this.O(et()),this.O(et()),this,this.options)):s=t[i],s._$AI(n),i++;i<t.length&&(this._$AR(s&&s._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Zt(e).nextSibling;Zt(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},K=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,i,n){this.type=1,this._$AH=u,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=u}_$AI(e,t=this,s,i){let n=this.strings,r=!1;if(n===void 0)e=W(this,e,t,0),r=!st(e)||e!==this._$AH&&e!==Y,r&&(this._$AH=e);else{let p=e,h,a;for(e=n[0],h=0;h<n.length-1;h++)a=W(this,p[s+h],t,h),a===Y&&(a=this._$AH[h]),r||=!st(a)||a!==this._$AH[h],a===u?e=u:e!==u&&(e+=(a??"")+n[h+1]),this._$AH[h]=a}r&&!i&&this.j(e)}j(e){e===u?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Pt=class extends K{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===u?void 0:e}},Ot=class extends K{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==u)}},Ct=class extends K{constructor(e,t,s,i,n){super(e,t,s,i,n),this.type=5}_$AI(e,t=this){if((e=W(this,e,t,0)??u)===Y)return;let s=this._$AH,i=e===u&&s!==u||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,n=e!==u&&(s===u||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ht=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){W(this,e)}};var Ue=Dt.litHtmlPolyfillSupport;Ue?.(it,rt),(Dt.litHtmlVersions??=[]).push("3.3.3");var he=(o,e,t)=>{let s=t?.renderBefore??e,i=s._$litPart$;if(i===void 0){let n=t?.renderBefore??null;s._$litPart$=i=new rt(e.insertBefore(et(),n),n,void 0,t??{})}return i._$AI(o),i};var Ut=globalThis,U=class extends H{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=he(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return Y}};U._$litElement$=!0,U.finalized=!0,Ut.litElementHydrateSupport?.({LitElement:U});var Re=Ut.litElementPolyfillSupport;Re?.({LitElement:U});(Ut.litElementVersions??=[]).push("4.2.2");var D=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],ot=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],O=class extends Error{},It=o=>!!o&&o.entry_type!=="continuation";function T(o,e){let t=o.days?.[e]??{};return Object.entries(t).filter(([,s])=>It(s)).map(([s,i])=>({day:e,key:s,entry:i})).sort((s,i)=>s.entry.time-i.entry.time)}function X(o){if(typeof o.temp=="number")return o.temp;if(typeof o["temp-min"]=="number")return o["temp-min"]}function qt(o){let e=o*2,t=Math.floor(e),s=e-t,i;return Math.abs(s-.5)<1e-9?i=t%2===0?t:t+1:i=Math.round(e),i/2}function Rt(o){if(o===void 0)return"\u2013";let e=qt(o);return Number.isInteger(e)?`${e}\xB0`:`${e.toFixed(1)}\xB0`}function V(o){return o.type==="RANGE"&&typeof o["temp-min"]=="number"&&typeof o["temp-max"]=="number"?`${Rt(o["temp-min"])}\u2013${Rt(o["temp-max"])}`:Rt(X(o))}function v(o){let e=(o%86400+86400)%86400,t=Math.floor(e/3600),s=Math.floor(e%3600/60);return`${String(t).padStart(2,"0")}:${String(s).padStart(2,"0")}`}var Ie=(o,e)=>Number(o)*86400+e;function at(o,e,t=7){let s=[];for(let a=0;a<7;a++)for(let l of T(o,String(a)))s.push({off:Ie(String(a),l.entry.time),sp:l});if(!s.length)return[];s.sort((a,l)=>a.off-l.off);let i=7*86400,n=e*86400,r=n+t*86400,p=[];for(let a=-1;a*i<r+i;a++)for(let l of s)p.push({abs:l.off+a*i,sp:l.sp});let h=[];for(let a=0;a<p.length-1;a++){let l=p[a].abs,c=p[a+1].abs;if(c<=n||l>=r)continue;let f=Math.max(l,n),y=Math.min(c,r);h.push({day:p[a].sp.day,start:f-n,end:y-n,key:p[a].sp.key,entry:p[a].sp.entry})}return h}var nt=o=>Math.min(85500,Math.max(0,Math.round(o/900)*900)),le=o=>Math.min(32,Math.max(9,Math.round(o/.5)*.5));function pt(o,e,t){let s=T(o,e),i=s.findIndex(p=>p.key===t),n=i>0?s[i-1].entry.time+900:0,r=i>=0&&i<s.length-1?s[i+1].entry.time-900:85500;return[n,r]}function qe(o){let e=[],t=new Set;for(let[s,i]of Object.entries(o))It(i)&&((i.time%900!==0||i.time<0||i.time>=86400)&&e.push(`entry ${s}: time ${i.time} not a 15-minute step in a day`),t.has(i.time)&&e.push(`entry ${s}: duplicate time ${v(i.time)}`),t.add(i.time));return e}function Le(o){let e=Object.keys(o).map(Number).filter(Number.isFinite);return String(e.length?Math.max(...e)+1:0)}function gt(o,e,t){let s=o.days?.[e.day];if(!/^[0-6]$/.test(e.day)||!s)throw new O(`unknown day ${e.day}`);let i;if(e.op==="add"){let r=e.time;if(r!==nt(r))throw new O("time must be a 15-minute step");if(T(o,e.day).some(a=>a.entry.time===r))throw new O(`a setpoint already exists at ${v(r)}`);let p=le(e.temp),h=o.schedule_mode==="COOL"?"COOL":"HEAT";i={...s,[Le(s)]:{entry_type:"setpoint",temp:p,time:r,type:h,...t}}}else{let r=s[e.key];if(!r)throw new O(`no entry ${e.key} on day ${e.day}`);if(!It(r))throw new O("continuation entries cannot be edited");if(e.op==="delete"){let{[e.key]:p,...h}=s;i=h}else if(e.op==="move"){let[p,h]=pt(o,e.day,e.key);if(e.time!==nt(e.time)||e.time<p||e.time>h)throw new O(`time must stay between ${v(p)} and ${v(h)}`);i={...s,[e.key]:{...r,time:e.time,...t}}}else{if(r.type==="RANGE")throw new O("editing RANGE setpoints is not supported yet");i={...s,[e.key]:{...r,temp:le(e.temp),...t}}}}let n=qe(i);if(n.length)throw new O(n.join("; "));return{...o,days:{...o.days,[e.day]:i}}}function Lt(o,e,t){return e.reduce((s,i)=>gt(s,i,t),o)}function ce(o,e,t){let s=T(o,e),i=[];for(let n of t)if(n!==e){for(let r of T(o,n))i.push({op:"delete",day:n,key:r.key});for(let r of s){let p=X(r.entry);p!==void 0&&i.push({op:"add",day:n,time:r.entry.time,temp:p})}}return i}function de(o,e){let t=[];for(let s=0;s<7;s++){let i=String(s),n=o.days?.[i]??{},r=e.days?.[i]??{};if(n===r)continue;let p=ot[s];for(let h of new Set([...Object.keys(n),...Object.keys(r)])){let a=n[h],l=r[h];if(a!==l){if(a&&!l)t.push({day:i,kind:"removed",key:h,before:a,text:`${p} \u2212 ${v(a.time)} ${V(a)}`});else if(!a&&l)t.push({day:i,kind:"added",key:h,after:l,text:`${p} + ${v(l.time)} ${V(l)}`});else if(a&&l&&JSON.stringify(a)!==JSON.stringify(l)){let c=[];a.time!==l.time?c.push(`${v(a.time)} \u2192 ${v(l.time)}`):c.push(v(a.time)),(V(a)!==V(l)||X(a)!==X(l))&&c.push(`${V(a)} \u2192 ${V(l)}`),t.push({day:i,kind:"changed",key:h,before:a,after:l,text:`${p} ${c.join(" ")}`})}}}}return t}var bt=class{constructor(e){m(this,"onFrame",e);m(this,"m",new Map);m(this,"raf",0);m(this,"last",0);m(this,"reduced",!1);m(this,"slow",1);m(this,"step",e=>{let t=Math.min(.05,(e-this.last)/1e3)/this.slow;this.last=e;let s=!1,i=Math.max(1,Math.ceil(t*240)),n=t/i;for(let r of this.m.values())if(!(r.x===r.t&&r.v===0)){for(let p=0;p<i;p++){let h=-r.k*(r.x-r.t)-r.c*r.v;r.v+=h*n,r.x+=r.v*n}Math.abs(r.x-r.t)<r.eps&&Math.abs(r.v)<r.eps*20?(r.x=r.t,r.v=0):s=!0}this.raf=0,s&&(this.raf=requestAnimationFrame(this.step)),this.onFrame()})}has(e){return this.m.has(e)}get(e,t=0){return this.m.get(e)?.x??t}target(e){return this.m.get(e)?.t}to(e,t,s={},i){let n=this.m.get(e);if(n?(s.k&&(n.k=s.k),s.c&&(n.c=s.c)):(n={x:i??t,v:0,t,k:s.k??380,c:s.c??32,eps:s.eps??.001},this.m.set(e,n)),n.t=t,this.reduced){n.x=t,n.v=0;return}(n.x!==n.t||n.v!==0)&&this.kick()}jump(e,t){let s=this.m.get(e);s&&(s.x=s.t=t,s.v=0)}delete(e){this.m.delete(e)}get active(){return this.raf!==0}kick(){this.raf||(this.last=performance.now(),this.raf=requestAnimationFrame(this.step))}};var P=86400,dt=44,ue=24,me=60,C=(o,e,t)=>o+(e-o)*t,S=(o,e,t)=>Math.min(t,Math.max(e,o)),E=o=>qt(X(o)??20),k=o=>Number.isInteger(o)?`${o}\xB0`:`${o.toFixed(1)}\xB0`;function vt(o,e,t){for(let s=0;s<8;s++){let i=((e-s)%7+7)%7,n=T(o,String(i)).filter(r=>s>0||r.entry.time<=t);if(n.length)return E(n[n.length-1].entry)}return 20}function fe(o,e){let t=new Map;for(let s of T(o,String(e)))t.set(s.entry.time,[...t.get(s.entry.time)??[],s.key]);return new Set([...t.values()].filter(s=>s.length>1).flat())}var $t=class extends U{constructor(){super(...arguments);m(this,"original",{days:{}});m(this,"live");m(this,"title","Heating");m(this,"previewer",async t=>({ops:t}));m(this,"ops",[]);m(this,"draft",null);m(this,"open",null);m(this,"sel",null);m(this,"ghost",null);m(this,"copyMode",!1);m(this,"copyTo",new Set);m(this,"g",null);m(this,"lensOn",!1);m(this,"trayOpen",!1);m(this,"preview",{state:"idle"});m(this,"armDiscard",!1);m(this,"msg","");m(this,"announce","");m(this,"width",360);m(this,"known",new Map);m(this,"prevView",null);m(this,"dying",new Map);m(this,"sp",new bt(()=>this.requestUpdate()));m(this,"ro",new ResizeObserver(t=>{let s=Math.round(t[0].contentRect.width);s&&s!==this.width&&(this.width=s,this.requestUpdate())}));m(this,"mq",matchMedia("(prefers-reduced-motion: reduce)"));m(this,"onMq",()=>{this.sp.reduced=this.mq.matches,this.requestUpdate()});m(this,"_wKey",null);m(this,"_w",{days:{}});m(this,"lastItems",new Map);m(this,"lohi",[16,22])}setConfig(t){t?.title&&(this.title=t.title)}getCardSize(){return 6}connectedCallback(){super.connectedCallback(),this.ro.observe(this),this.sp.reduced=this.mq.matches,this.mq.addEventListener("change",this.onMq);let t=Number(new URLSearchParams(location.search).get("slow"));t>0&&(this.sp.slow=t)}disconnectedCallback(){super.disconnectedCallback(),this.ro.disconnect(),this.mq.removeEventListener("change",this.onMq)}touchStamp(){return{touched_at:Math.floor(Date.now()/1e3),touched_by:0,touched_tzo:this.live?.now.offset??0}}get working(){return this._wKey!==this.ops&&(this._w=Lt(this.original,this.ops,this.touchStamp()),this._wKey=this.ops),this._w}get view(){if(!this.draft)return this.working;try{return gt(this.working,this.draft,this.touchStamp())}catch{return this.working}}tryOp(t){try{return gt(this.working,t,this.touchStamp()),!0}catch(s){return this.say(s.message,!0),!1}}commit(t){if(!this.tryOp(t))return;let s=this.ops[this.ops.length-1],i=s&&s.op===t.op&&s.op!=="add"&&s.op!=="delete"&&s.day===t.day&&"key"in s&&"key"in t&&s.key===t.key;this.ops=i?[...this.ops.slice(0,-1),t]:[...this.ops,t],this.armDiscard=!1,this.preview={state:"idle"}}say(t,s=!1){this.announce=t,this.msg=s?t:"",s&&setTimeout(()=>(this.msg="",this.requestUpdate()),3200),this.requestUpdate()}get cw(){return Math.max(160,this.width-24-52)}get chartH(){return Math.round(S(this.cw*.5,190,300))}get narrow(){return this.width<440}get podH(){return this.narrow?124:68}zoom(t){return this.open===t?[this.sp.get("z0",0),this.sp.get("z1",P)]:[0,P]}pxPerStep(t){let[s,i]=this.zoom(t);return this.cw/(i-s)*900}domain(){let t=99,s=-99;for(let i=0;i<7;i++)for(let n of T(this.view,String(i))){let r=E(n.entry);t=Math.min(t,r),s=Math.max(s,r)}return t>s&&([t,s]=[16,22]),[Math.max(9,Math.floor(t)-1),Math.min(32,Math.ceil(s)+1)]}items(t,s){let i=this.view,n=String(t),r=new Set,p=this.original.days?.[n]??{},h=fe(i,t),a=[],l=new Map,c=T(i,n);for(let g of c)l.set(g.entry.time,(l.get(g.entry.time)??0)+1);let f=new Map,y=this.known.get(t),_={k:900,c:55};for(let g of c){r.add(g.key);let $=`${t}.${g.key}`,A=!s&&y&&!y.has(g.key),R=A&&this.prevView?vt(this.prevView,t,g.entry.time):void 0;this.sp.to(`t${$}`,g.entry.time,{..._,eps:2}),this.sp.to(`v${$}`,E(g.entry),{..._,eps:.004},R),this.sp.to(`a${$}`,1,{k:300,c:22},A?0:void 0);let J=l.get(g.entry.time),j=f.get(g.entry.time)??0;f.set(g.entry.time,j+1),a.push({id:g.key,key:g.key,t:this.sp.get(`t${$}`),v:this.sp.get(`v${$}`),a:this.sp.get(`a${$}`),dying:!1,edited:p[g.key]!==g.entry,clash:h.has(g.key),fan:J>1?(j-(J-1)/2)*34:0})}if(y&&!s){for(let g of y)if(!r.has(g)&&!this.dying.has(`${t}.${g}`)){let $=`${t}.${g}`,A=this.sp.get(`t${$}`);this.dying.set($,{day:t,t:A,v:this.sp.get(`v${$}`)}),this.sp.to(`v${$}`,vt(i,t,A)),this.sp.to(`a${$}`,0,{k:300,c:30,eps:.01})}}for(let[g,$]of this.dying){if($.day!==t)continue;let A=g.split(".")[1];if(r.has(A)){this.dying.delete(g);continue}if(this.sp.get(`a${g}`)<=.01){this.dying.delete(g);for(let R of"tva")this.sp.delete(`${R}${g}`);continue}a.push({id:`x${A}`,t:this.sp.get(`t${g}`),v:this.sp.get(`v${g}`),a:this.sp.get(`a${g}`),dying:!0,edited:!1,clash:!1,fan:0})}this.known.set(t,r),a.sort((g,$)=>g.t-$.t||g.fan-$.fan);let xt=vt(i,(t+6)%7,P);return this.sp.to(`c${t}`,xt,_),a.unshift({id:"carry",t:0,v:this.sp.get(`c${t}`),a:1,dying:!1,edited:!1,clash:!1,fan:0}),a}plotXY(t,s){let i=s.getBoundingClientRect();return{x:t.clientX-i.left,y:t.clientY-i.top}}bubblePos(t,s,i){let[n,r]=this.zoom(t);return{x:(s.t-n)/(r-n)*this.cw+s.fan,y:this.Y(s.v,i,this.chartH)}}Y(t,[s,i],n){let p=n-14;return 34+(i-t)/(i-s)*(p-34)}nearest(t,s,i){let n=(this.lastItems.get(t)??[]).filter(a=>a.key&&!a.dying),r,p=1e9,h=0;for(let a of n){let l=this.bubblePos(t,a,this.lohi),c=Math.hypot(l.x-s,(l.y-i)*.8);Math.abs(l.x-s)<30&&h++,c<p&&(p=c,r=a)}return{it:p<=30?r:void 0,crowd:h>=2}}onDown(t,s){if(this.open!==s||this.g)return;let i=t.currentTarget,{x:n,y:r}=this.plotXY(t,i),{it:p,crowd:h}=this.nearest(s,n,r),a=t.pointerType!=="mouse";if(p){i.setPointerCapture(t.pointerId),t.preventDefault();let l=this.working.days[String(s)][p.key],c=this.bubblePos(s,p,this.lohi);this.g={pid:t.pointerId,day:s,key:p.key,x0:n,y0:r,t0:l.time,v0:E(l),grab:c.x-p.fan-n,k:0,crowd:h,touch:a,x:n,y:r}}else this.g={pid:t.pointerId,day:s,x0:n,y0:r,t0:0,v0:0,grab:0,k:0,crowd:h,touch:a,x:n,y:r}}onMove(t){let s=this.g;if(!s||t.pointerId!==s.pid||!s.key)return;let{x:i,y:n}=this.plotXY(t,t.currentTarget);s.x=i,s.y=n;let r=i-s.x0,p=n-s.y0,h=s.touch?9:4;if(!s.axis){if(Math.hypot(r,p)<h)return;s.axis=Math.abs(r)>Math.abs(p)?"t":"v",this.sp.to("ro",1,{k:500,c:30},0),s.axis==="t"&&this.pxPerStep(s.day)<12&&this.lens(s.day,s.t0,s.x0+s.grab),this.ghost=null}let a=String(s.day);if(s.axis==="v"){let l=s.touch?22:14,c=(s.y0-n)/l,f=.2,y=s.k;for(;c>y+.5+f;)y++;for(;c<y-.5-f;)y--;let _=S(s.v0+y*.5,9,32);y=(_-s.v0)/.5,y!==s.k&&navigator.vibrate?.(4),s.k=y,this.draft=y===0?null:{op:"set_temp",day:a,key:s.key,temp:_}}else{let[l,c]=this.zoom(s.day),[f,y]=pt(this.working,a,s.key),_=S(nt(l+(i+s.grab)/this.cw*(c-l)),f,y);_!==(this.draft&&this.draft.op==="move"?this.draft.time:s.t0)&&navigator.vibrate?.(4),this.draft=_===s.t0?null:{op:"move",day:a,key:s.key,time:_}}this.draft&&!this.tryOp(this.draft)&&(this.draft=null),this.requestUpdate()}onUp(t,s=!1){let i=this.g;if(!i||t.pointerId!==i.pid)return;if(this.g=null,this.sp.to("ro",0,{k:500,c:40}),s)return this.draft=null,this.lensOn&&!this.sel&&this.unlens(),this.requestUpdate();if(i.key&&i.axis){if(this.draft){let a=this.draft;this.draft=null,this.commit(a),this.say(a.op==="set_temp"?`${k(a.temp)}`:`Moved to ${v(a.time)}`)}return this.lensOn&&!this.sel&&this.unlens(),this.requestUpdate()}if(Math.hypot(i.x-i.x0,i.y-i.y0)>10)return;if(i.crowd&&this.pxPerStep(i.day)<12){let[a,l]=this.zoom(i.day);this.lens(i.day,a+i.x0/this.cw*(l-a),i.x0),this.say("Zoomed in. Tap a setpoint.");return}if(i.key)return this.select(i.day,i.key);let[r,p]=this.zoom(i.day),h=nt(r+i.x0/this.cw*(p-r));this.sel=null,this.ghost={day:i.day,time:h,temp:vt(this.working,i.day,h)},this.sp.to(`q${i.day}`,1,{k:260,c:28}),this.sp.to("ga",1,{k:400,c:22},0),this.say(`New setpoint at ${v(h)}. Adjust, then Add.`),this.requestUpdate()}lens(t,s,i){let n=this.cw/18*900;if(n>=P)return;let r=S(s-i/this.cw*n,0,P-n);this.sp.to("z0",r,{k:260,c:30,eps:2}),this.sp.to("z1",r+n,{k:260,c:30,eps:2}),this.lensOn=!0}unlens(){this.sp.to("z0",0,{k:220,c:30,eps:2}),this.sp.to("z1",P,{k:220,c:30,eps:2}),this.lensOn=!1}select(t,s){this.sel={day:t,key:s},this.ghost=null,this.sp.to(`q${t}`,1,{k:260,c:28});let i=this.working.days[String(t)][s];if(this.narrow&&this.pxPerStep(t)<12){let[n,r]=this.zoom(t);this.lens(t,i.time,(i.time-n)/(r-n)*this.cw)}this.say(`${D[t]} ${v(i.time)}, ${k(E(i))}`),this.requestUpdate(),this.updateComplete.then(()=>this.renderRoot.querySelector(".pod button")?.focus({preventScroll:!0}))}closePod(t){let s=this.sel?.key;this.sel=null,this.ghost=null,this.sp.to(`q${t}`,0,{k:300,c:34}),this.lensOn&&this.unlens(),this.requestUpdate(),s&&this.updateComplete.then(()=>this.renderRoot.querySelector(`.bub[data-key="${s}"]`)?.focus({preventScroll:!0}))}toggleDay(t){let s=this.open!==t;this.open!==null&&this.closePod(this.open),this.open=s?t:null,this.copyMode=!1,this.sp.jump("z0",0),this.sp.jump("z1",P),this.sp.to("z0",0),this.sp.to("z1",P),this.lensOn=!1,this.say(s?`${D[t]} open. Tap a setpoint to edit or an empty spot to add one.`:`${D[t]} closed`),this.requestUpdate()}onKey(t,s,i){let n=String(s),r=this.working.days[n]?.[i];if(!r)return;let p=null,h=t.shiftKey;switch(t.key){case"ArrowUp":case"ArrowDown":{let a=S(E(r)+(t.key==="ArrowUp"?1:-1)*(h?1:.5),9,32);p={op:"set_temp",day:n,key:i,temp:a};break}case"ArrowLeft":case"ArrowRight":{let[a,l]=pt(this.working,n,i),c=S(r.time+(t.key==="ArrowRight"?1:-1)*(h?3600:900),a,l);c!==r.time&&(p={op:"move",day:n,key:i,time:c});break}case"Delete":case"Backspace":p={op:"delete",day:n,key:i};break;case"Enter":case" ":return t.preventDefault(),this.select(s,i);case"Escape":return this.closePod(s);default:return}if(t.preventDefault(),p){this.commit(p);let a=this.working.days[n]?.[i];this.say(a?`${v(a.time)}, ${k(E(a))}`:"Setpoint deleted")}}nudge(t,s){if(this.ghost){let p=this.ghost;this.ghost={...p,time:S(p.time+t,0,P-900),temp:S(p.temp+s,9,32)},this.say(`${v(this.ghost.time)}, ${k(this.ghost.temp)}`);return}if(!this.sel)return;let i=String(this.sel.day),n=this.working.days[i][this.sel.key];if(s&&this.commit({op:"set_temp",day:i,key:this.sel.key,temp:S(E(n)+s,9,32)}),t){let[p,h]=pt(this.working,i,this.sel.key),a=S(n.time+t,p,h);a!==n.time?this.commit({op:"move",day:i,key:this.sel.key,time:a}):this.say("Can't pass the neighbouring setpoint",!0)}let r=this.working.days[i][this.sel.key];this.say(`${v(r.time)}, ${k(E(r))}`)}addGhost(){let t=this.ghost,s={op:"add",day:String(t.day),time:t.time,temp:t.temp};if(!this.tryOp(s))return;this.commit(s);let i=T(this.working,String(t.day)).find(n=>n.entry.time===t.time)?.key;this.ghost=null,this.say(`Added ${v(t.time)} at ${k(t.temp)}`),i&&this.select(t.day,i)}remove(t,s){this.commit({op:"delete",day:String(t),key:s}),this.say("Setpoint deleted"),this.closePod(t)}applyCopy(t){let s=ce(this.working,String(t),[...this.copyTo].map(String));try{Lt(this.working,s,this.touchStamp())}catch(i){return this.say(i.message,!0)}this.ops=[...this.ops,...s],this.say(`Copied ${D[t]} to ${[...this.copyTo].map(i=>ot[i]).join(", ")}`),this.copyMode=!1,this.copyTo=new Set,this.preview={state:"idle"}}undo(){this.ops=this.ops.slice(0,-1),this.sel=null,this.ghost=null,this.preview={state:"idle"},this.say("Undone")}discard(){if(!this.armDiscard)return this.armDiscard=!0,this.requestUpdate();this.ops=[],this.armDiscard=!1,this.trayOpen=!1,this.sel=null,this.preview={state:"idle"},this.say("All changes discarded")}async runPreview(){this.preview={state:"busy"},this.requestUpdate();let t=await this.previewer(this.ops,this.working),s=JSON.stringify(t,(i,n)=>i==="ops"?"\xA7OPS\xA7":n,2).replace('"\xA7OPS\xA7"',`[
`+this.ops.map(i=>"    "+JSON.stringify(i)).join(`,
`)+`
  ]`);this.preview={state:"done",body:s},this.say("Preview ready")}render(){let t=!this.prevView,s=this.domain();this.sp.to("lo",s[0],{eps:.01}),this.sp.to("hi",s[1],{eps:.01}),this.lohi=[this.sp.get("lo"),this.sp.get("hi")];let i=[0,1,2,3,4,5,6].map(r=>{this.sp.to(`p${r}`,this.open===r?1:0,{k:240,c:28}),this.open!==r&&this.sp.to(`q${r}`,0);let p=this.items(r,t);return this.lastItems.set(r,p),this.row(r,p)});this.prevView=this.view;let n=de(this.original,this.working);return this.sp.to("tray",n.length?1:0,{k:320,c:30}),b`
      <ha-card>
        ${this.header()}
        ${this.msg?b`<div class="toast" role="status">${this.msg}</div>`:u}
        <div class="week" role="list" aria-label="Weekly schedule">${i}</div>
        ${this.tray(n)}
        <div class="sr" aria-live="polite">${this.announce}</div>
      </ha-card>
    `}header(){let t=this.live;if(!t)return b`<div class="head"><h2>${this.title}</h2></div>`;let{weekday:s,seconds:i}=t.now,n=at(this.working,s,1).find(h=>h.start<=i&&i<h.end),r=at(this.working,s,2).find(h=>h.start>i),p=n?E(n.entry):void 0;return b`<div class="head">
      <div>
        <h2>${this.title}</h2>
        <div class="sub">
          ${t.override?b`<span class="chip warn" title="Someone changed the temperature on the device or in an app">Manual ${k(t.target??0)}</span>
                <span>schedule says ${p!==void 0?k(p):"\u2013"}${r?b`, resumes ${v(r.start)}`:u}</span>`:b`<span>Heating to <b>${p!==void 0?k(p):"\u2013"}</b></span>${r?b`<span> · ${k(E(r.entry))} at ${v(r.start%P)}</span>`:u}`}
        </div>
      </div>
      ${t.room!==void 0?b`<div class="room" aria-label="Room temperature ${t.room} degrees"><span>${t.room.toFixed(1)}</span><small>°C now</small></div>`:u}
    </div>`}color(t,s=18){let[i,n]=this.lohi,r=S((t-i)/(n-i),0,1);return`color-mix(in srgb, var(--rr-warm) ${Math.round(s+(100-s)*r)}%, var(--rr-tint))`}row(t,s){let i=this.sp.get(`p${t}`),n=this.sp.get(`q${t}`),r=this.open===t,p=this.chartH,h=C(dt,p,i),a=this.cw,[l,c]=this.zoom(t),f=d=>(d-l)/(c-l)*a,y=10,_=dt-10,xt=d=>C(y,this.Y(d,this.lohi,p),i),g=C(_,p,i),$=this.live?.now.weekday===t,A=[],R="";for(let d=0;d<s.length;d++){let x=s[d],w=Math.max(0,f(x.t)),M=Math.min(a,d+1<s.length?f(s[d+1].t):f(P));if(M<=w)continue;let B=xt(x.v);A.push(z`<rect x=${w} y=${B} width=${M-w+.5} height=${Math.max(0,g-B)} fill=${this.color(x.v)} opacity=${C(1,.6,i)}/>`),R+=`${R?"L":"M"}${w},${B}L${M},${B}`,i<.5&&M-w>34&&this.width>=420&&!x.dying&&A.push(z`<text x=${(w+M)/2} y=${dt/2+4} class="bandtxt" opacity=${1-i*2}>${Math.round(x.v*2)/2}</text>`)}let J=u;if(i>.05&&this.working.days[String(t)]!==this.original.days[String(t)]){let d=at(this.original,t,1),x="";for(let w of d){let M=this.Y(E(w.entry),this.lohi,p);x+=`M${S(f(w.start),0,a)},${M}L${S(f(w.end),0,a)},${M}`}J=z`<path d=${x} class="orig" opacity=${i}/>`}let j=$?f(this.live.now.seconds):-1,jt=[];if(i>.02){let d=(c-l)/3600,x=[1,2,3,6].find(w=>a/d*w>=46)??6;for(let w=Math.ceil(l/3600/x)*x;w*3600<=c;w+=x){let M=f(w*3600);jt.push(z`<line x1=${M} x2=${M} y1=${28} y2=${p} class="grid" opacity=${i}/>`)}}let ge=i>.05?s.filter(d=>d.key||d.dying).map(d=>{let{x,y:w}=this.bubblePos(t,d,this.lohi),M=C(dt/2,w,i);if(x<-30||x>a+30)return u;let B=this.sel?.day===t&&this.sel.key===d.key,xe=this.g?.key===d.key&&this.g.day===t&&!!this.g.axis,_t=d.key?this.view.days[String(t)][d.key]:void 0,we=_t?`${v(_t.time)}, ${k(E(_t))}${d.clash?", clashes with another setpoint at the same time":""}${d.edited?", changed":""}`:"";return b`<button
                class="bub ${B?"sel":""} ${xe?"drag":""} ${d.edited?"edited":""} ${d.clash?"clash":""}"
                data-key=${d.key??""}
                tabindex=${r&&d.key?0:-1}
                aria-hidden=${d.dying?"true":"false"}
                aria-label=${we}
                aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Delete Enter"
                style="transform:translate(${x-22}px,${M-22}px) scale(${C(.4,1,i)*d.a});opacity:${Math.min(1,i*1.6)*d.a};--c:${this.color(d.v,45)}"
                @keydown=${_e=>d.key&&this.onKey(_e,t,d.key)}
              >
                <span>${k(Math.round(d.v*2)/2)}</span>
              </button>`}):u,Bt=u;if(this.ghost?.day===t&&i>.5){let d=this.sp.get("ga"),x=f(this.ghost.time),w=this.Y(this.ghost.temp,this.lohi,p);Bt=b`<div class="ghostline" style="transform:translateX(${x}px);opacity:${d}"></div>
        <div class="bub ghost" style="transform:translate(${x-22}px,${w-22}px) scale(${d})"><span>+${k(this.ghost.temp)}</span></div>`}let Wt=u,wt=this.sp.get("ro");if(this.g?.day===t&&this.g.key&&wt>.01){let d=this.view.days[String(t)][this.g.key],x=this.g.axis==="t",w=f(d.time);Wt=b`<div class="readout" style="transform:translate(${S(w,40,a-40)-50}px, ${Math.max(-6,this.Y(E(d),this.lohi,p)-96)}px) scale(${wt});opacity:${wt}">
        <b>${x?v(d.time):k(E(d))}</b><small>${x?k(E(d)):v(d.time)}</small>
      </div>`}let be=r&&(this.sel||this.ghost)?this.pod(t,f):u,ve=i*(ue+me)+n*this.podH,$e=r&&(l>1||c<P-1);return b`<div class="row ${r?"open":""} ${$?"today":""}" role="listitem" style="--p:${i}">
      <button class="day" aria-expanded=${r} aria-controls="plot${t}" @click=${()=>this.toggleDay(t)}>
        <span>${ot[t]}</span>${$?b`<i class="dot" aria-label="today"></i>`:u}
      </button>
      <div class="main">
        <div
          id="plot${t}"
          class="plot"
          style="height:${h}px"
          @click=${()=>!r&&this.toggleDay(t)}
          @pointerdown=${d=>this.onDown(d,t)}
          @pointermove=${d=>this.onMove(d)}
          @pointerup=${d=>this.onUp(d)}
          @pointercancel=${d=>this.onUp(d,!0)}
          @lostpointercapture=${d=>this.g?.key&&this.onUp(d,!0)}
        >
          <svg width=${a} height=${h} aria-hidden="true">
            <defs><clipPath id="clip${t}"><rect x="0" y=${C(y,0,i)} width=${a} height=${h} rx=${C(7,10,i)}/></clipPath></defs>
            <g clip-path="url(#clip${t})">
              ${jt}${A}
              <path d=${R} class="step" opacity=${i}/>
              ${J}
            </g>
            ${$?z`<line x1=${j} x2=${j} y1=${C(4,22,i)} y2=${C(dt-4,p,i)} class="now"/>`:u}
            ${$&&i>.3?z`<text x=${j} y=${16} class="nowtxt" opacity=${i}>now</text>`:u}
          </svg>
          ${ge}${Bt}${Wt}
          ${$e&&i>.9?b`<button class="mini zoomout" @pointerdown=${d=>d.stopPropagation()} @click=${()=>(this.unlens(),this.requestUpdate())}>⤢ 24 h</button>`:u}
        </div>
        ${i>.01?b`<div class="below" style="height:${ve}px">
              <svg class="axis" width=${a} height=${ue} aria-hidden="true" style="opacity:${i}">
                ${this.axisLabels(l,c,f)}
              </svg>
              <div class="podwrap" style="height:${n*this.podH}px;opacity:${n}">${be}</div>
              <div class="toolbar" style="opacity:${i}">${r?this.toolbar(t):u}</div>
            </div>`:u}
      </div>
    </div>`}axisLabels(t,s,i){let n=(s-t)/3600,r=[1,2,3,6].find(h=>this.cw/n*h>=46)??6,p=[];for(let h=Math.ceil(t/3600/r)*r;h*3600<=s;h+=r){let a=i(h*3600);a<12||a>this.cw-12||p.push(z`<text x=${a} y="15">${String(h%24).padStart(2,"0")}</text>`)}return p}pod(t,s){let i=String(t),n=this.ghost,r=this.sel?this.working.days[i]?.[this.sel.key]:void 0;if(!n&&!r)return u;let p=n?n.time:r.time,h=n?n.temp:E(r),a=S(s(p),14,this.cw-14);if(r&&fe(this.working,t).has(this.sel.key)){let f=T(this.working,i).filter(y=>y.entry.time===r.time);return b`<div class="pod" role="group" aria-label="Clashing setpoints" style="--caret:${a}px">
        <p>Two setpoints start at ${v(r.time)}; the thermostat can only honour one. Keep:</p>
        <div class="btns">
          ${f.map(y=>b`<button class="pill" @click=${()=>{for(let _ of f)_.key!==y.key&&this.remove(t,_.key)}}>${k(E(y.entry))}</button>`)}
          <button class="icon" aria-label="Close" @click=${()=>this.closePod(t)}>✕</button>
        </div>
      </div>`}let c=n?void 0:at(this.working,t,1).find(f=>f.key===this.sel.key&&f.day===i);return b`<div class="pod ${n?"new":""} ${this.narrow?"narrow":""}" role="group" aria-label=${n?"New setpoint":`Setpoint ${v(p)}`} style="--caret:${a}px">
      <div class="stepper" role="group" aria-label="Temperature">
        <button class="icon" aria-label="Cooler by half a degree" @click=${()=>this.nudge(0,-.5)}>−</button>
        <output aria-live="off">${k(h)}</output>
        <button class="icon" aria-label="Warmer by half a degree" @click=${()=>this.nudge(0,.5)}>+</button>
      </div>
      <div class="stepper" role="group" aria-label="Start time">
        <button class="icon" aria-label="15 minutes earlier" @click=${()=>this.nudge(-900,0)}>‹</button>
        <output>${v(p)}${c?b`<small>–${v(c.end)}</small>`:u}</output>
        <button class="icon" aria-label="15 minutes later" @click=${()=>this.nudge(900,0)}>›</button>
      </div>
      <div class="btns">
        ${n?b`<button class="pill primary" @click=${()=>this.addGhost()}>Add</button>`:b`<button class="icon danger" aria-label="Delete this setpoint" @click=${()=>this.remove(t,this.sel.key)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z" fill="currentColor"/></svg>
            </button>`}
        <button class="icon" aria-label=${n?"Cancel":"Done"} @click=${()=>this.closePod(t)}>${n?"\u2715":"\u2713"}</button>
      </div>
    </div>`}toolbar(t){return this.copyMode?b`<div class="copy" role="group" aria-label="Copy ${D[t]} to">
        <span class="lbl">Copy to</span>
        <div class="chips">
          ${ot.map((s,i)=>i===t?u:b`<button class="chip ${this.copyTo.has(i)?"on":""}" aria-pressed=${this.copyTo.has(i)} @click=${()=>{this.copyTo.has(i)?this.copyTo.delete(i):this.copyTo.add(i),this.requestUpdate()}}>${s}</button>`)}
        </div>
        <button class="pill primary" ?disabled=${!this.copyTo.size} @click=${()=>this.applyCopy(t)}>Copy</button>
        <button class="icon" aria-label="Cancel copy" @click=${()=>(this.copyMode=!1,this.requestUpdate())}>✕</button>
      </div>`:b`<div class="tools">
      <button class="icon" aria-label="Previous day, ${D[(t+6)%7]}" @click=${()=>this.toggleDay((t+6)%7)}>‹</button>
      ${this.narrow?u:b`<span class="dname">${D[t]}</span>`}
      <button class="icon" aria-label="Next day, ${D[(t+1)%7]}" @click=${()=>this.toggleDay((t+1)%7)}>›</button>
      <span class="grow"></span>
      <button class="pill" @click=${()=>(this.copyMode=!0,this.requestUpdate())}>Copy day…</button>
    </div>`}tray(t){let s=this.sp.get("tray");return s<.01&&!t.length?u:b`<div class="tray" style="transform:translateY(${(1-s)*24}px);opacity:${s}">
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
            ${t.map(i=>b`<li class=${i.kind}>${i.text}</li>`)}
          </ul>
          <div class="trayrow">
            <button class="pill ${this.armDiscard?"danger":""}" @click=${()=>this.discard()}>${this.armDiscard?"Tap again to discard":"Discard all"}</button>
          </div>
          ${this.preview.state!=="idle"?b`<div class="preview">
                <div class="ptitle">Would-be request <small>(preview only — nothing is sent to the thermostat)</small></div>
                ${this.preview.state==="busy"?b`<div class="busy">Asking Home Assistant…</div>`:b`<pre>${this.preview.body}</pre>`}
              </div>`:u}
        </div>
      </div>
    </div>`}};m($t,"styles",kt`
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
      height: ${me}px;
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
  `);customElements.define("rising-ribbons-card",$t);var ye={ver:2,name:"Sample",schedule_mode:"HEAT",days:{"0":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21.03},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:18.98},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17}},"1":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.53},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:48600,type:"HEAT",entry_type:"setpoint",temp:18.5},"4":{time:54900,type:"HEAT",entry_type:"setpoint",temp:20},"5":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"6":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:16.98}},"2":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:20.98},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:16.98}},"3":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:48600,type:"HEAT",entry_type:"setpoint",temp:18.5},"4":{time:54900,type:"HEAT",entry_type:"setpoint",temp:19.98},"5":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"6":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17}},"4":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19.03},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.48},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17},"5":{time:83700,type:"HEAT",entry_type:"setpoint",temp:16.5}},"5":{"0":{time:28800,type:"HEAT",entry_type:"setpoint",temp:21.03},"1":{time:43200,type:"HEAT",entry_type:"setpoint",temp:20.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17.03}},"6":{"0":{time:28800,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:43200,type:"HEAT",entry_type:"setpoint",temp:20.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:16.98}}}};var Yt=new URLSearchParams(location.search),G=document.querySelector("rising-ribbons-card"),[We,Ke]=(Yt.get("now")??"0:7.25").split(":").map(Number);G.original=structuredClone(ye);G.title="Living room";G.live={now:{weekday:We,seconds:Math.round(Ke*3600),offset:3600},room:20.4,target:Yt.get("override")?23:void 0,override:!!Yt.get("override")};G.previewer=async o=>(await new Promise(e=>setTimeout(e,350)),{service:"preview (mock)",data:{ops:o}});G.requestUpdate();window.card=G;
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
