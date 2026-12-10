var Pe=Object.defineProperty;var Ce=(r,s,e)=>s in r?Pe(r,s,{enumerable:!0,configurable:!0,writable:!0,value:e}):r[s]=e;var y=(r,s,e)=>Ce(r,typeof s!="symbol"?s+"":s,e);var lt=globalThis,ht=lt.ShadowRoot&&(lt.ShadyCSS===void 0||lt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Pt=Symbol(),Vt=new WeakMap,et=class{constructor(s,e,t){if(this._$cssResult$=!0,t!==Pt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=s,this.t=e}get styleSheet(){let s=this.o,e=this.t;if(ht&&s===void 0){let t=e!==void 0&&e.length===1;t&&(s=Vt.get(e)),s===void 0&&((this.o=s=new CSSStyleSheet).replaceSync(this.cssText),t&&Vt.set(e,s))}return s}toString(){return this.cssText}},Xt=r=>new et(typeof r=="string"?r:r+"",void 0,Pt),Ct=(r,...s)=>{let e=r.length===1?r[0]:s.reduce((t,i,n)=>t+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[n+1],r[0]);return new et(e,r,Pt)},Kt=(r,s)=>{if(ht)r.adoptedStyleSheets=s.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of s){let t=document.createElement("style"),i=lt.litNonce;i!==void 0&&t.setAttribute("nonce",i),t.textContent=e.cssText,r.appendChild(t)}},Ot=ht?r=>r:r=>r instanceof CSSStyleSheet?(s=>{let e="";for(let t of s.cssRules)e+=t.cssText;return Xt(e)})(r):r;var{is:Oe,defineProperty:He,getOwnPropertyDescriptor:De,getOwnPropertyNames:Ue,getOwnPropertySymbols:Ne,getPrototypeOf:Re}=Object,dt=globalThis,Gt=dt.trustedTypes,Le=Gt?Gt.emptyScript:"",ze=dt.reactiveElementPolyfillSupport,st=(r,s)=>r,Ht={toAttribute(r,s){switch(s){case Boolean:r=r?Le:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,s){let e=r;switch(s){case Boolean:e=r!==null;break;case Number:e=r===null?null:Number(r);break;case Object:case Array:try{e=JSON.parse(r)}catch{e=null}}return e}},Jt=(r,s)=>!Oe(r,s),Zt={attribute:!0,type:String,converter:Ht,reflect:!1,useDefault:!1,hasChanged:Jt};Symbol.metadata??=Symbol("metadata"),dt.litPropertyMetadata??=new WeakMap;var P=class extends HTMLElement{static addInitializer(s){this._$Ei(),(this.l??=[]).push(s)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(s,e=Zt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(s)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(s,e),!e.noAccessor){let t=Symbol(),i=this.getPropertyDescriptor(s,t,e);i!==void 0&&He(this.prototype,s,i)}}static getPropertyDescriptor(s,e,t){let{get:i,set:n}=De(this.prototype,s)??{get(){return this[e]},set(o){this[e]=o}};return{get:i,set(o){let p=i?.call(this);n?.call(this,o),this.requestUpdate(s,p,t)},configurable:!0,enumerable:!0}}static getPropertyOptions(s){return this.elementProperties.get(s)??Zt}static _$Ei(){if(this.hasOwnProperty(st("elementProperties")))return;let s=Re(this);s.finalize(),s.l!==void 0&&(this.l=[...s.l]),this.elementProperties=new Map(s.elementProperties)}static finalize(){if(this.hasOwnProperty(st("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(st("properties"))){let e=this.properties,t=[...Ue(e),...Ne(e)];for(let i of t)this.createProperty(i,e[i])}let s=this[Symbol.metadata];if(s!==null){let e=litPropertyMetadata.get(s);if(e!==void 0)for(let[t,i]of e)this.elementProperties.set(t,i)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let i=this._$Eu(e,t);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(s){let e=[];if(Array.isArray(s)){let t=new Set(s.flat(1/0).reverse());for(let i of t)e.unshift(Ot(i))}else s!==void 0&&e.push(Ot(s));return e}static _$Eu(s,e){let t=e.attribute;return t===!1?void 0:typeof t=="string"?t:typeof s=="string"?s.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(s=>this.enableUpdating=s),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(s=>s(this))}addController(s){(this._$EO??=new Set).add(s),this.renderRoot!==void 0&&this.isConnected&&s.hostConnected?.()}removeController(s){this._$EO?.delete(s)}_$E_(){let s=new Map,e=this.constructor.elementProperties;for(let t of e.keys())this.hasOwnProperty(t)&&(s.set(t,this[t]),delete this[t]);s.size>0&&(this._$Ep=s)}createRenderRoot(){let s=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Kt(s,this.constructor.elementStyles),s}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(s=>s.hostConnected?.())}enableUpdating(s){}disconnectedCallback(){this._$EO?.forEach(s=>s.hostDisconnected?.())}attributeChangedCallback(s,e,t){this._$AK(s,t)}_$ET(s,e){let t=this.constructor.elementProperties.get(s),i=this.constructor._$Eu(s,t);if(i!==void 0&&t.reflect===!0){let n=(t.converter?.toAttribute!==void 0?t.converter:Ht).toAttribute(e,t.type);this._$Em=s,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(s,e){let t=this.constructor,i=t._$Eh.get(s);if(i!==void 0&&this._$Em!==i){let n=t.getPropertyOptions(i),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Ht;this._$Em=i;let p=o.fromAttribute(e,n.type);this[i]=p??this._$Ej?.get(i)??p,this._$Em=null}}requestUpdate(s,e,t,i=!1,n){if(s!==void 0){let o=this.constructor;if(i===!1&&(n=this[s]),t??=o.getPropertyOptions(s),!((t.hasChanged??Jt)(n,e)||t.useDefault&&t.reflect&&n===this._$Ej?.get(s)&&!this.hasAttribute(o._$Eu(s,t))))return;this.C(s,e,t)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(s,e,{useDefault:t,reflect:i,wrapped:n},o){t&&!(this._$Ej??=new Map).has(s)&&(this._$Ej.set(s,o??e??this[s]),n!==!0||o!==void 0)||(this._$AL.has(s)||(this.hasUpdated||t||(e=void 0),this._$AL.set(s,e)),i===!0&&this._$Em!==s&&(this._$Eq??=new Set).add(s))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let s=this.scheduleUpdate();return s!=null&&await s,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let t=this.constructor.elementProperties;if(t.size>0)for(let[i,n]of t){let{wrapped:o}=n,p=this[i];o!==!0||this._$AL.has(i)||p===void 0||this.C(i,void 0,n,p)}}let s=!1,e=this._$AL;try{s=this.shouldUpdate(e),s?(this.willUpdate(e),this._$EO?.forEach(t=>t.hostUpdate?.()),this.update(e)):this._$EM()}catch(t){throw s=!1,this._$EM(),t}s&&this._$AE(e)}willUpdate(s){}_$AE(s){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(s)),this.updated(s)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(s){return!0}update(s){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(s){}firstUpdated(s){}};P.elementStyles=[],P.shadowRootOptions={mode:"open"},P[st("elementProperties")]=new Map,P[st("finalized")]=new Map,ze?.({ReactiveElement:P}),(dt.reactiveElementVersions??=[]).push("2.1.2");var Ut=globalThis,Qt=r=>r,ct=Ut.trustedTypes,te=ct?ct.createPolicy("lit-html",{createHTML:r=>r}):void 0,Nt="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,Rt="?"+C,Ie=`<${Rt}>`,j=document,nt=()=>j.createComment(""),rt=r=>r===null||typeof r!="object"&&typeof r!="function",Lt=Array.isArray,oe=r=>Lt(r)||typeof r?.[Symbol.iterator]=="function",Dt=`[ 	
\f\r]`,it=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ee=/-->/g,se=/>/g,z=RegExp(`>|${Dt}(?:([^\\s"'>=/]+)(${Dt}*=${Dt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ie=/'/g,ne=/"/g,ae=/^(?:script|style|textarea|title)$/i,zt=r=>(s,...e)=>({_$litType$:r,strings:s,values:e}),v=zt(1),W=zt(2),ss=zt(3),O=Symbol.for("lit-noChange"),f=Symbol.for("lit-nothing"),re=new WeakMap,I=j.createTreeWalker(j,129);function pe(r,s){if(!Lt(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return te!==void 0?te.createHTML(s):s}var le=(r,s)=>{let e=r.length-1,t=[],i,n=s===2?"<svg>":s===3?"<math>":"",o=it;for(let p=0;p<e;p++){let a=r[p],l,d,h=-1,u=0;for(;u<a.length&&(o.lastIndex=u,d=o.exec(a),d!==null);)u=o.lastIndex,o===it?d[1]==="!--"?o=ee:d[1]!==void 0?o=se:d[2]!==void 0?(ae.test(d[2])&&(i=RegExp("</"+d[2],"g")),o=z):d[3]!==void 0&&(o=z):o===z?d[0]===">"?(o=i??it,h=-1):d[1]===void 0?h=-2:(h=o.lastIndex-d[2].length,l=d[1],o=d[3]===void 0?z:d[3]==='"'?ne:ie):o===ne||o===ie?o=z:o===ee||o===se?o=it:(o=z,i=void 0);let c=o===z&&r[p+1].startsWith("/>")?" ":"";n+=o===it?a+Ie:h>=0?(t.push(l),a.slice(0,h)+Nt+a.slice(h)+C+c):a+C+(h===-2?p:c)}return[pe(r,n+(r[e]||"<?>")+(s===2?"</svg>":s===3?"</math>":"")),t]},ot=class r{constructor({strings:s,_$litType$:e},t){let i;this.parts=[];let n=0,o=0,p=s.length-1,a=this.parts,[l,d]=le(s,e);if(this.el=r.createElement(l,t),I.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=I.nextNode())!==null&&a.length<p;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(Nt)){let u=d[o++],c=i.getAttribute(h).split(C),b=/([.?@])?(.*)/.exec(u);a.push({type:1,index:n,name:b[2],strings:c,ctor:b[1]==="."?mt:b[1]==="?"?yt:b[1]==="@"?ft:B}),i.removeAttribute(h)}else h.startsWith(C)&&(a.push({type:6,index:n}),i.removeAttribute(h));if(ae.test(i.tagName)){let h=i.textContent.split(C),u=h.length-1;if(u>0){i.textContent=ct?ct.emptyScript:"";for(let c=0;c<u;c++)i.append(h[c],nt()),I.nextNode(),a.push({type:2,index:++n});i.append(h[u],nt())}}}else if(i.nodeType===8)if(i.data===Rt)a.push({type:2,index:n});else{let h=-1;for(;(h=i.data.indexOf(C,h+1))!==-1;)a.push({type:7,index:n}),h+=C.length-1}n++}}static createElement(s,e){let t=j.createElement("template");return t.innerHTML=s,t}};function q(r,s,e=r,t){if(s===O)return s;let i=t!==void 0?e._$Co?.[t]:e._$Cl,n=rt(s)?void 0:s._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(r),i._$AT(r,e,t)),t!==void 0?(e._$Co??=[])[t]=i:e._$Cl=i),i!==void 0&&(s=q(r,i._$AS(r,s.values),i,t)),s}var ut=class{constructor(s,e){this._$AV=[],this._$AN=void 0,this._$AD=s,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(s){let{el:{content:e},parts:t}=this._$AD,i=(s?.creationScope??j).importNode(e,!0);I.currentNode=i;let n=I.nextNode(),o=0,p=0,a=t[0];for(;a!==void 0;){if(o===a.index){let l;a.type===2?l=new X(n,n.nextSibling,this,s):a.type===1?l=new a.ctor(n,a.name,a.strings,this,s):a.type===6&&(l=new gt(n,this,s)),this._$AV.push(l),a=t[++p]}o!==a?.index&&(n=I.nextNode(),o++)}return I.currentNode=j,i}p(s){let e=0;for(let t of this._$AV)t!==void 0&&(t.strings!==void 0?(t._$AI(s,t,e),e+=t.strings.length-2):t._$AI(s[e])),e++}},X=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(s,e,t,i){this.type=2,this._$AH=f,this._$AN=void 0,this._$AA=s,this._$AB=e,this._$AM=t,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let s=this._$AA.parentNode,e=this._$AM;return e!==void 0&&s?.nodeType===11&&(s=e.parentNode),s}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(s,e=this){s=q(this,s,e),rt(s)?s===f||s==null||s===""?(this._$AH!==f&&this._$AR(),this._$AH=f):s!==this._$AH&&s!==O&&this._(s):s._$litType$!==void 0?this.$(s):s.nodeType!==void 0?this.T(s):oe(s)?this.k(s):this._(s)}O(s){return this._$AA.parentNode.insertBefore(s,this._$AB)}T(s){this._$AH!==s&&(this._$AR(),this._$AH=this.O(s))}_(s){this._$AH!==f&&rt(this._$AH)?this._$AA.nextSibling.data=s:this.T(j.createTextNode(s)),this._$AH=s}$(s){let{values:e,_$litType$:t}=s,i=typeof t=="number"?this._$AC(s):(t.el===void 0&&(t.el=ot.createElement(pe(t.h,t.h[0]),this.options)),t);if(this._$AH?._$AD===i)this._$AH.p(e);else{let n=new ut(i,this),o=n.u(this.options);n.p(e),this.T(o),this._$AH=n}}_$AC(s){let e=re.get(s.strings);return e===void 0&&re.set(s.strings,e=new ot(s)),e}k(s){Lt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,t,i=0;for(let n of s)i===e.length?e.push(t=new r(this.O(nt()),this.O(nt()),this,this.options)):t=e[i],t._$AI(n),i++;i<e.length&&(this._$AR(t&&t._$AB.nextSibling,i),e.length=i)}_$AR(s=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);s!==this._$AB;){let t=Qt(s).nextSibling;Qt(s).remove(),s=t}}setConnected(s){this._$AM===void 0&&(this._$Cv=s,this._$AP?.(s))}},B=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(s,e,t,i,n){this.type=1,this._$AH=f,this._$AN=void 0,this.element=s,this.name=e,this._$AM=i,this.options=n,t.length>2||t[0]!==""||t[1]!==""?(this._$AH=Array(t.length-1).fill(new String),this.strings=t):this._$AH=f}_$AI(s,e=this,t,i){let n=this.strings,o=!1;if(n===void 0)s=q(this,s,e,0),o=!rt(s)||s!==this._$AH&&s!==O,o&&(this._$AH=s);else{let p=s,a,l;for(s=n[0],a=0;a<n.length-1;a++)l=q(this,p[t+a],e,a),l===O&&(l=this._$AH[a]),o||=!rt(l)||l!==this._$AH[a],l===f?s=f:s!==f&&(s+=(l??"")+n[a+1]),this._$AH[a]=l}o&&!i&&this.j(s)}j(s){s===f?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,s??"")}},mt=class extends B{constructor(){super(...arguments),this.type=3}j(s){this.element[this.name]=s===f?void 0:s}},yt=class extends B{constructor(){super(...arguments),this.type=4}j(s){this.element.toggleAttribute(this.name,!!s&&s!==f)}},ft=class extends B{constructor(s,e,t,i,n){super(s,e,t,i,n),this.type=5}_$AI(s,e=this){if((s=q(this,s,e,0)??f)===O)return;let t=this._$AH,i=s===f&&t!==f||s.capture!==t.capture||s.once!==t.once||s.passive!==t.passive,n=s!==f&&(t===f||i);i&&this.element.removeEventListener(this.name,this,t),n&&this.element.addEventListener(this.name,this,s),this._$AH=s}handleEvent(s){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,s):this._$AH.handleEvent(s)}},gt=class{constructor(s,e,t){this.element=s,this.type=6,this._$AN=void 0,this._$AM=e,this.options=t}get _$AU(){return this._$AM._$AU}_$AI(s){q(this,s)}},he={M:Nt,P:C,A:Rt,C:1,L:le,R:ut,D:oe,V:q,I:X,H:B,N:yt,U:ft,B:mt,F:gt},je=Ut.litHtmlPolyfillSupport;je?.(ot,X),(Ut.litHtmlVersions??=[]).push("3.3.3");var de=(r,s,e)=>{let t=e?.renderBefore??s,i=t._$litPart$;if(i===void 0){let n=e?.renderBefore??null;t._$litPart$=i=new X(s.insertBefore(nt(),n),n,void 0,e??{})}return i._$AI(r),i};var It=globalThis,D=class extends P{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let s=super.createRenderRoot();return this.renderOptions.renderBefore??=s.firstChild,s}update(s){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(s),this._$Do=de(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return O}};D._$litElement$=!0,D.finalized=!0,It.litElementHydrateSupport?.({LitElement:D});var qe=It.litElementPolyfillSupport;qe?.({LitElement:D});(It.litElementVersions??=[]).push("4.2.2");var ce={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ue=r=>(...s)=>({_$litDirective$:r,values:s}),vt=class{constructor(s){}get _$AU(){return this._$AM._$AU}_$AT(s,e,t){this._$Ct=s,this._$AM=e,this._$Ci=t}_$AS(s,e){return this.update(s,e)}update(s,e){return this.render(...e)}};var{I:Be}=he,me=r=>r;var ye=()=>document.createComment(""),K=(r,s,e)=>{let t=r._$AA.parentNode,i=s===void 0?r._$AB:s._$AA;if(e===void 0){let n=t.insertBefore(ye(),i),o=t.insertBefore(ye(),i);e=new Be(n,o,r,r.options)}else{let n=e._$AB.nextSibling,o=e._$AM,p=o!==r;if(p){let a;e._$AQ?.(r),e._$AM=r,e._$AP!==void 0&&(a=r._$AU)!==o._$AU&&e._$AP(a)}if(n!==i||p){let a=e._$AA;for(;a!==n;){let l=me(a).nextSibling;me(t).insertBefore(a,i),a=l}}}return e},U=(r,s,e=r)=>(r._$AI(s,e),r),We={},fe=(r,s=We)=>r._$AH=s,ge=r=>r._$AH,bt=r=>{r._$AR(),r._$AA.remove()};var ve=(r,s,e)=>{let t=new Map;for(let i=s;i<=e;i++)t.set(r[i],i);return t},be=ue(class extends vt{constructor(r){if(super(r),r.type!==ce.CHILD)throw Error("repeat() can only be used in text expressions")}dt(r,s,e){let t;e===void 0?e=s:s!==void 0&&(t=s);let i=[],n=[],o=0;for(let p of r)i[o]=t?t(p,o):o,n[o]=e(p,o),o++;return{values:n,keys:i}}render(r,s,e){return this.dt(r,s,e).values}update(r,[s,e,t]){let i=ge(r),{values:n,keys:o}=this.dt(s,e,t);if(!Array.isArray(i))return this.ut=o,n;let p=this.ut??=[],a=[],l,d,h=0,u=i.length-1,c=0,b=n.length-1;for(;h<=u&&c<=b;)if(i[h]===null)h++;else if(i[u]===null)u--;else if(p[h]===o[c])a[c]=U(i[h],n[c]),h++,c++;else if(p[u]===o[b])a[b]=U(i[u],n[b]),u--,b--;else if(p[h]===o[b])a[b]=U(i[h],n[b]),K(r,a[b+1],i[h]),h++,b--;else if(p[u]===o[c])a[c]=U(i[u],n[c]),K(r,i[h],i[u]),u--,c++;else if(l===void 0&&(l=ve(o,c,b),d=ve(p,h,u)),l.has(p[h]))if(l.has(p[u])){let A=d.get(o[c]),L=A!==void 0?i[A]:null;if(L===null){let T=K(r,i[h]);U(T,n[c]),a[c]=T}else a[c]=U(L,n[c]),K(r,i[h],L),i[A]=null;c++}else bt(i[u]),u--;else bt(i[h]),h++;for(;c<=b;){let A=K(r,a[b+1]);U(A,n[c]),a[c++]=A}for(;h<=u;){let A=i[h++];A!==null&&bt(A)}return this.ut=o,fe(r,a),O}});var R=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],at=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],k=class extends Error{},jt=r=>!!r&&r.entry_type!=="continuation";function x(r,s){let e=r.days?.[s]??{};return Object.entries(e).filter(([,t])=>jt(t)).map(([t,i])=>({day:s,key:t,entry:i})).sort((t,i)=>t.entry.time-i.entry.time)}function N(r){if(typeof r.temp=="number")return r.temp;if(typeof r["temp-min"]=="number")return r["temp-min"]}function $t(r){let s=r*2,e=Math.floor(s),t=s-e,i;return Math.abs(t-.5)<1e-9?i=e%2===0?e:e+1:i=Math.round(s),i/2}function S(r){if(r===void 0)return"\u2013";let s=$t(r);return Number.isInteger(s)?`${s}\xB0`:`${s.toFixed(1)}\xB0`}function G(r){return r.type==="RANGE"&&typeof r["temp-min"]=="number"&&typeof r["temp-max"]=="number"?`${S(r["temp-min"])}\u2013${S(r["temp-max"])}`:S(N(r))}function g(r){let s=(r%86400+86400)%86400,e=Math.floor(s/3600),t=Math.floor(s%3600/60);return`${String(e).padStart(2,"0")}:${String(t).padStart(2,"0")}`}var Ye=(r,s)=>Number(r)*86400+s;function J(r,s,e=7){let t=[];for(let l=0;l<7;l++)for(let d of x(r,String(l)))t.push({off:Ye(String(l),d.entry.time),sp:d});if(!t.length)return[];t.sort((l,d)=>l.off-d.off);let i=7*86400,n=s*86400,o=n+e*86400,p=[];for(let l=-1;l*i<o+i;l++)for(let d of t)p.push({abs:d.off+l*i,sp:d.sp});let a=[];for(let l=0;l<p.length-1;l++){let d=p[l].abs,h=p[l+1].abs;if(h<=n||d>=o)continue;let u=Math.max(d,n),c=Math.min(h,o);a.push({day:p[l].sp.day,start:u-n,end:c-n,key:p[l].sp.key,entry:p[l].sp.entry})}return a}var $e=r=>Math.min(85500,Math.max(0,Math.round(r/900)*900)),Z=r=>Math.min(32,Math.max(9,Math.round(r/.5)*.5));function xt(r,s,e){let t=x(r,s),i=t.findIndex(p=>p.key===e),n=i>0?t[i-1].entry.time+900:0,o=i>=0&&i<t.length-1?t[i+1].entry.time-900:85500;return[n,o]}function qt(r){let s=[],e=new Set;for(let[t,i]of Object.entries(r))jt(i)&&((i.time%900!==0||i.time<0||i.time>=86400)&&s.push(`entry ${t}: time ${i.time} not a 15-minute step in a day`),e.has(i.time)&&s.push(`entry ${t}: duplicate time ${g(i.time)}`),e.add(i.time));return s}function Fe(r){let s=Object.keys(r).map(Number).filter(Number.isFinite);return String(s.length?Math.max(...s)+1:0)}function wt(r,s,e){let t=r.days?.[s.day];if(!/^[0-6]$/.test(s.day)||!t)throw new k(`unknown day ${s.day}`);let i;if(s.op==="add"){let o=s.time;if(o!==$e(o))throw new k("time must be a 15-minute step");if(x(r,s.day).some(l=>l.entry.time===o))throw new k(`a setpoint already exists at ${g(o)}`);let p=Z(s.temp),a=r.schedule_mode==="COOL"?"COOL":"HEAT";i={...t,[Fe(t)]:{entry_type:"setpoint",temp:p,time:o,type:a,...e}}}else{let o=t[s.key];if(!o)throw new k(`no entry ${s.key} on day ${s.day}`);if(!jt(o))throw new k("continuation entries cannot be edited");if(s.op==="delete"){let{[s.key]:p,...a}=t;i=a}else if(s.op==="move"){let[p,a]=xt(r,s.day,s.key);if(s.time!==$e(s.time)||s.time<p||s.time>a)throw new k(`time must stay between ${g(p)} and ${g(a)}`);i={...t,[s.key]:{...o,time:s.time,...e}}}else{if(o.type==="RANGE")throw new k("editing RANGE setpoints is not supported yet");i={...t,[s.key]:{...o,temp:Z(s.temp),...e}}}}let n=qt(i);if(n.length)throw new k(n.join("; "));return{...r,days:{...r.days,[s.day]:i}}}function pt(r,s,e){return s.reduce((t,i)=>wt(t,i,e),r)}function xe(r,s,e){let t=x(r,s),i=[];for(let n of e)if(n!==s){for(let o of x(r,n))i.push({op:"delete",day:n,key:o.key});for(let o of t){let p=N(o.entry);p!==void 0&&i.push({op:"add",day:n,time:o.entry.time,temp:p})}}return i}function _t(r,s){let e=[];for(let t=0;t<7;t++){let i=String(t),n=r.days?.[i]??{},o=s.days?.[i]??{};if(n===o)continue;let p=at[t];for(let a of new Set([...Object.keys(n),...Object.keys(o)])){let l=n[a],d=o[a];if(l!==d){if(l&&!d)e.push({day:i,kind:"removed",key:a,before:l,text:`${p} \u2212 ${g(l.time)} ${G(l)}`});else if(!l&&d)e.push({day:i,kind:"added",key:a,after:d,text:`${p} + ${g(d.time)} ${G(d)}`});else if(l&&d&&JSON.stringify(l)!==JSON.stringify(d)){let h=[];l.time!==d.time?h.push(`${g(l.time)} \u2192 ${g(d.time)}`):h.push(g(l.time)),(G(l)!==G(d)||N(l)!==N(d))&&h.push(`${G(l)} \u2192 ${G(d)}`),e.push({day:i,kind:"changed",key:a,before:l,after:d,text:`${p} ${h.join(" ")}`})}}}}return e}var we=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,At=class{constructor(s){y(this,"onFrame",s);y(this,"m",new Map);y(this,"raf",0);y(this,"last",0);y(this,"tick",s=>{let e=globalThis.__motionScale??1,t=Math.min(.05,(s-this.last)/1e3)*e;this.last=s;let i=!1;for(let n of this.m.values()){if(n.v===n.to&&n.vel===0)continue;let o=Math.max(1,Math.ceil(t/.006)),p=t/o;for(let l=0;l<o;l++)n.vel+=(-n.k*(n.v-n.to)-n.c*n.vel)*p,n.v+=n.vel*p;let a=n.eps*Math.max(1,Math.abs(n.to));Math.abs(n.v-n.to)<a&&Math.abs(n.vel)<a*20?(n.v=n.to,n.vel=0):i=!0}this.raf=i?requestAnimationFrame(this.tick):0,this.onFrame()})}has(s){return this.m.has(s)}val(s,e=0){return this.m.get(s)?.v??e}target(s,e=0){return this.m.get(s)?.to??e}settled(s){let e=this.m.get(s);return!e||e.v===e.to&&e.vel===0}to(s,e,t=e,i=380,n=32,o=.002){let p=this.m.get(s);p||this.m.set(s,p={v:t,to:e,vel:0,k:i,c:n,eps:o}),p.to=e,p.k=i,p.c=n,we()&&(p.v=e,p.vel=0),p.v!==p.to&&this.kick()}jump(s,e){let t=this.m.get(s);t?(t.v=t.to=e,t.vel=0):this.to(s,e)}drop(s){this.m.delete(s)}kick(){this.raf||(this.last=performance.now(),this.raf=requestAnimationFrame(this.tick))}};var Et={touched_at:0,touched_by:0,touched_tzo:0},Ve=26,Xe=14,_e=.65,Ae=18,Y=[[12,[58,123,213]],[17,[122,167,217]],[19,[232,176,75]],[21,[240,138,60]],[24,[224,83,58]]];function F(r){if(r<=Y[0][0])return`rgb(${Y[0][1]})`;for(let s=1;s<Y.length;s++){let[e,t]=Y[s],[i,n]=Y[s-1];if(r<=e){let o=(r-i)/(e-i);return`rgb(${n.map((p,a)=>Math.round(p+(t[a]-p)*o))})`}}return`rgb(${Y[Y.length-1][1]})`}var H=(r,s)=>`${r}:${s}`,$=r=>$t(N(r)??0),V=r=>`${$t(r)} degrees`,M=(r,s,e)=>Math.min(e,Math.max(s,r)),kt=class extends D{constructor(){super(...arguments);y(this,"base",{days:{}});y(this,"live",{weekday:0,seconds:0});y(this,"preview",async()=>({}));y(this,"ops",[]);y(this,"marks",[]);y(this,"working",{days:{}});y(this,"open",null);y(this,"sel",null);y(this,"ghost",null);y(this,"drag",null);y(this,"copyTo",null);y(this,"sheet",!1);y(this,"previewOut",null);y(this,"error",null);y(this,"width",400);y(this,"said","");y(this,"dying",new Map);y(this,"sp",new At(()=>this.frame()));y(this,"ro",new ResizeObserver(([e])=>{let t=Math.round(e.contentRect.width);t!==this.width&&(this.width=t,this.requestUpdate())}));y(this,"bg");y(this,"_hold",0)}connectedCallback(){super.connectedCallback(),this.ro.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this.ro.disconnect()}setSchedule(e){this.base=e,this.ops=[],this.marks=[],this.recompute()}recompute(){this.working=pt(this.base,this.ops,Et),this.sync(),this.requestUpdate()}view(){if(this.drag?.op)try{return wt(this.working,this.drag.op,Et)}catch{}return this.working}push(e){try{wt(this.working,e,Et)}catch(i){let n=i instanceof k?i.message:String(i),o=/duplicate time (\d\d:\d\d)/.exec(n);return this.flash(o?`${R[Number(e.day)]} has two setpoints at ${o[1]}. Tap the doubled dot and keep one first.`:n),!1}let t=this.ops[this.ops.length-1];return t&&e.op!=="add"&&t.op===e.op&&e.op!=="delete"&&t.day===e.day&&"key"in t&&t.key===e.key?this.ops[this.ops.length-1]=e:(this.marks.push(this.ops.length),this.ops.push(e)),this.previewOut=null,this.recompute(),!0}flash(e){this.error=e,this.say(e),this.requestUpdate(),clearTimeout(this._ft),this._ft=window.setTimeout(()=>{this.error=null,this.requestUpdate()},3200)}say(e){this.said=this.said.endsWith("\u200B")?e:e+"\u200B"}frame(){for(let[e]of this.dying)this.sp.settled(`T${e}`)&&this.sp.settled(`O${e}`)&&this.dying.delete(e);this.requestUpdate()}sync(){if(this.open===null)return;let e=this.view(),t=String(this.open),i=[];for(let a of Object.keys(e.days))for(let l of x(e,a))i.push($(l.entry));let n=Math.floor(Math.min(...i))-1,o=Math.ceil(Math.max(...i))+1;o-n<6&&(o=n+6),this.sp.to("ylo",M(n,9,32),void 0,200,26),this.sp.to("yhi",M(o,9,32),void 0,200,26);let p=x(e,t);p.forEach((a,l)=>{let d=H(t,a.key),h=l>0?$(p[l-1].entry):$(a.entry);this.sp.to(`T${d}`,$(a.entry),h),this.sp.to(`X${d}`,a.entry.time,a.entry.time,420,34,5e-4)})}openDay(e,t){let i=this.open;if(this.open=e,this.sel=null,this.ghost=null,this.copyTo=null,e!==null){if(i===null&&this.sp.to("unfold",1,0,170,17,.001),i!==null&&t!==void 0){let n=x(this.working,String(i));x(this.working,String(e)).forEach((o,p)=>{let a=n[Math.min(p,n.length-1)],l=H(e,o.key);a&&(this.sp.drop(`T${l}`),this.sp.drop(`X${l}`),this.sp.to(`T${l}`,$(o.entry),$(a.entry)),this.sp.to(`X${l}`,o.entry.time,a.entry.time,300,30,5e-4))})}this.sp.to("vx0",0),this.sp.to("vx1",86400),this.sync(),this.say(`${R[e]} opened. ${x(this.working,String(e)).length} setpoints.`)}else this.sp.jump("unfold",0);this.requestUpdate()}get compact(){return this.width<460}get chartH(){return this.width<460?210:this.width<800?250:290}plot(){let o=Math.max(200,this.width-24),p=this.chartH,a=this.sp.val("vx0",0),l=this.sp.val("vx1",86400),d=this.sp.val("ylo",14),h=this.sp.val("yhi",24),u=this.sp.val("unfold",1),c=44+(p-44-24)/2;return{L:34,R:14,T:44,B:24,W:o,H:p,x:T=>34+(T-a)/(l-a)*(o-34-14),y:T=>c+(44+(h-T)/(h-d)*(p-44-24)-c)*u,tAt:T=>a+(T-34)/(o-34-14)*(l-a),vx0:a,vx1:l,ylo:d,yhi:h,plotW:o-34-14}}down(e,t,i){if(e.button>0)return;e.preventDefault(),e.stopPropagation();let n=e.currentTarget;n.setPointerCapture(e.pointerId);let o=this.working.days[t][i];this.ghost=null,this.drag={pid:e.pointerId,id:H(t,i),day:t,key:i,x0:e.clientX,y0:e.clientY,t0:o.time,temp0:$(o),gear:e.pointerType==="mouse"?Xe:Ve,axis:null,step:0,at:performance.now(),op:null},n.focus({preventScroll:!0}),this.requestUpdate()}move(e){let t=this.drag;if(!t||e.pointerId!==t.pid)return;let i=e.clientX-t.x0,n=e.clientY-t.y0;if(!t.axis){if(Math.hypot(i,n)<9)return;t.axis=Math.abs(i)>Math.abs(n)*1.2?"time":"temp",t.axis==="time"&&this.zoomAround(t.t0),this.sel=t.id,this.ghost=null}let o=this.plot(),p=t.axis==="temp"?t.gear:o.plotW*900/(this.sp.target("vx1",86400)-this.sp.target("vx0",0)),a=t.axis==="temp"?-n/p:i/p,l=t.step;for(;a>l+_e;)l++;for(;a<l-_e;)l--;if(l===t.step&&t.op)return;let d=null;if(t.axis==="temp"){let h=Z(t.temp0+l*.5);l=(h-t.temp0)/.5,h!==t.temp0&&(d={op:"set_temp",day:t.day,key:t.key,temp:h}),l!==t.step&&this.say(V(h))}else{let[h,u]=xt(this.working,t.day,t.key),c=M(t.t0+l*900,h,u);l=(c-t.t0)/900,c!==t.t0&&(d={op:"move",day:t.day,key:t.key,time:c}),l!==t.step&&this.say(g(c)),this.followZoom(c)}l!==t.step&&navigator.vibrate?.(4),t.step=l,t.op=d,this.sync(),this.requestUpdate()}up(e,t=!1){let i=this.drag;if(!(!i||e.pointerId!==i.pid)){if(e.stopPropagation(),this.drag=null,this.zoomOut(),!i.axis&&!t)this.sel=this.sel===i.id?null:i.id;else if(i.op&&!t){this.sel=i.id,this.push(i.op);return}this.sync(),this.requestUpdate()}}zoomAround(e){let t=this.plot();if(t.plotW/96>=Ae)return;let i=t.plotW/Ae*900,n=M(e-i/2,0,86400-i);this.sp.to("vx0",n,void 0,260,30),this.sp.to("vx1",n+i,void 0,260,30)}followZoom(e){let t=this.sp.target("vx0",0),i=this.sp.target("vx1",86400),n=i-t,o=n*.18,p=t;e<t+o?p=e-o:e>i-o&&(p=e+o-n),p=M(p,0,86400-n),p!==t&&(this.sp.to("vx0",p,void 0,260,30),this.sp.to("vx1",p+n,void 0,260,30))}zoomOut(){this.sp.to("vx0",0,void 0,240,28),this.sp.to("vx1",86400,void 0,240,28)}bgDown(e){e.button>0||(this.bg={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()})}bgUp(e){let t=this.bg;if(this.bg=void 0,!t||t.id!==e.pointerId||this.open===null)return;let i=e.clientX-t.x,n=e.clientY-t.y;if(Math.abs(i)>60&&Math.abs(i)>2*Math.abs(n)){this.openDay((this.open+(i<0?1:6))%7,this.open);return}if(Math.hypot(i,n)>10)return;let o=this.plot(),p=e.currentTarget.getBoundingClientRect(),a=e.clientX-p.left;if(a<o.L||a>o.W-o.R)return;let l=M(Math.round(o.tAt(a)/900)*900,0,85500),d=String(this.open),h=x(this.working,d).find(u=>u.entry.time===l);h?(this.sel=H(d,h.key),this.ghost=null):(this.sel=null,this.ghost={time:l,temp:this.tempAt(this.open,l)},this.say(`New setpoint at ${g(l)}, ${V(this.ghost.temp)}. Press Add to keep it.`)),this.requestUpdate()}ghostInLongest(e){let t=J(this.working,e,1),i=t.reduce((o,p)=>p.end-p.start>o.end-o.start?p:o,t[0]),n=M(Math.round((i.start+i.end)/2/3600)*3600,0,85500);this.sel=null,this.ghost={time:n,temp:$(i.entry)},this.say(`New setpoint at ${g(n)}, ${V(this.ghost.temp)}. Adjust it, then press Add.`),this.requestUpdate()}tempAt(e,t){let i=J(this.working,e,1).find(n=>n.start<=t&&n.end>t);return i?$(i.entry):19}selected(){if(!this.sel)return null;let[e,t]=this.sel.split(":"),i=this.working.days[e]?.[t];return i?{day:e,key:t,entry:i}:null}nudgeTemp(e){if(this.ghost){this.ghost={...this.ghost,temp:Z(this.ghost.temp+e)},this.say(V(this.ghost.temp)),this.requestUpdate();return}let t=this.selected();if(!t)return;let i=Z($(t.entry)+e);this.push({op:"set_temp",day:t.day,key:t.key,temp:i})&&this.say(V(i))}nudgeTime(e){if(this.ghost){let p=M(this.ghost.time+e,0,85500);this.ghost={...this.ghost,time:p},this.say(g(p)),this.requestUpdate();return}let t=this.selected();if(!t)return;let[i,n]=xt(this.working,t.day,t.key),o=M(t.entry.time+e,i,n);if(o===t.entry.time)return this.flash(`Can't pass the neighbouring setpoint (${g(i)}\u2013${g(n)}).`);this.push({op:"move",day:t.day,key:t.key,time:o})&&this.say(g(o))}removeSp(e,t){let i=e&&t?{day:e,key:t,entry:this.working.days[e][t]}:this.selected();if(!i)return;let n=H(i.day,i.key),o=x(this.working,i.day),p=o.findIndex(l=>l.key===i.key),a=p>0?$(o[p-1].entry):this.tempAt(Number(i.day),0);this.push({op:"delete",day:i.day,key:i.key})&&(this.dying.set(n,{time:i.entry.time,temp:$(i.entry)}),this.sp.to(`T${n}`,a,$(i.entry)),this.sp.to(`O${n}`,0,1,200,28,.01),this.sel===n&&(this.sel=null),this.say(`Removed ${g(i.entry.time)}.`),this.requestUpdate())}addGhost(){if(!this.ghost||this.open===null)return;let e=String(this.open),t=this.working.days[e],i=Object.keys(t).map(Number).filter(Number.isFinite),n=String(i.length?Math.max(...i)+1:0),{time:o,temp:p}=this.ghost;this.push({op:"add",day:e,time:o,temp:p})&&(this.ghost=null,this.sel=H(e,n),this.say(`Added ${g(o)}, ${V(p)}.`))}undo(){this.ops.length=this.marks.pop()??0,this.previewOut=null,this.recompute(),this.say("Undone.")}discard(){this.ops=[],this.marks=[],this.sheet=!1,this.previewOut=null,this.recompute()}applyCopy(){if(this.open===null||!this.copyTo?.size)return;let e=n=>{if(n.op!=="delete")return 2;let o=this.working.days[n.day][n.key].time;return x(this.working,n.day).filter(p=>p.entry.time===o).length>1?0:1},t=xe(this.working,String(this.open),[...this.copyTo].map(String)).sort((n,o)=>Number(n.day)-Number(o.day)||e(n)-e(o));try{pt(this.working,t,Et)}catch(n){return this.flash(String(n.message))}this.marks.push(this.ops.length),this.ops.push(...t);let i=this.copyTo.size;this.copyTo=null,this.recompute(),this.say(`Copied to ${i} day${i>1?"s":""}.`)}async runPreview(){this.previewOut="\u2026",this.requestUpdate();try{this.previewOut=JSON.stringify(await this.preview(this.ops),null,2)}catch(e){this.previewOut=`Preview failed: ${e.message}`}this.requestUpdate()}dotKey(e,t,i){let n=H(t,i);this.sel=n,this.ghost=null;let o=e.shiftKey?4:1,p={ArrowUp:()=>this.nudgeTemp(.5),ArrowDown:()=>this.nudgeTemp(-.5),ArrowRight:()=>this.nudgeTime(900*o),ArrowLeft:()=>this.nudgeTime(-900*o),Delete:()=>this.removeSp(),Backspace:()=>this.removeSp(),Escape:()=>{this.sel=null,this.requestUpdate()}};p[e.key]&&(e.preventDefault(),p[e.key]())}hold(e){return{down:t=>{if(t.button>0)return;t.preventDefault(),e();let i=480,n=()=>{e(),i=Math.max(160,i*.8),this._hold=window.setTimeout(n,i)};this._hold=window.setTimeout(n,i)},stop:()=>clearTimeout(this._hold),key:t=>{(t.key==="Enter"||t.key===" ")&&(t.preventDefault(),e())}}}changedDays(){return new Set(this.ops.map(e=>Number(e.day)))}conflict(e){return qt(this.working.days[String(e)]??{}).length>0}render(){let e=this.changedDays(),t=this.live.weekday,i=`--chart-h:${this.chartH}px`;return v`
      <div class="card ${this.compact?"compact":""} ${this.open!==null?"is-open":""}" style=${i}>
        ${this.renderHeader()}
        <div class="week" role="list">
          ${[0,1,2,3,4,5,6].map(n=>this.renderRow(n,n===t,e.has(n)))}
        </div>
        ${this.renderInspector()} ${this.renderReview()}
        <div class="sr" aria-live="polite">${this.said}</div>
        <div class="toast ${this.error?"show":""}" role="status">${this.error??""}</div>
      </div>
    `}renderHeader(){let{room:e,target:t,override:i,weekday:n,seconds:o}=this.live,p=J(this.working,n,2),a=p.find(h=>h.start<=o&&h.end>o),l=p.find(h=>h.start>o),d=a?$(a.entry):void 0;return v`
      <header>
        <div class="now">
          <span class="big">${e!==void 0?`${e.toFixed(1)}\xB0`:"\u2013"}</span>
          <span class="lbl">in the room</span>
        </div>
        <div class="goal ${i?"ovr":""}">
          <span class="chip" style="--c:${F(t??d??19)}">
            ${i?"Held at":"Heating to"} <b>${S(t??d)}</b>
          </span>
          <span class="lbl">
            ${i?v`Manual override · schedule says ${S(d)}`:l?v`then ${S($(l.entry))} at ${g(l.start)}`:f}
          </span>
        </div>
      </header>
    `}renderRow(e,t,i){let n=this.open===e,o=J(this.working,e,1),p=this.width-24-52,a=this.open===null?44:n?44+this.chartH:14,l=this.conflict(e);return v`
      <div class="row ${n?"open":""} ${this.open!==null&&!n?"mini":""}" style="height:${a}px" role="listitem">
        <button
          class="rowbtn"
          aria-expanded=${n}
          aria-label="${R[e]}${i?", edited":""}${l?", has a conflict":""}. ${o.filter(d=>d.day===String(e)).map(d=>`${g(d.start)} ${S(N(d.entry))}`).join(", ")}"
          tabindex=${this.open!==null&&!n?-1:0}
          @click=${()=>this.openDay(n?null:e,this.open??void 0)}
        >
          <span class="dl">${this.compact?at[e]:at[e]}${i?v`<i class="dot"></i>`:f}${l?v`<i class="warn">!</i>`:f}</span>
          <span class="strip">
            ${o.map(d=>{let h=$(d.entry),u=(d.end-d.start)/86400*p;return v`<span class="blk" style="flex-grow:${d.end-d.start};background:${F(h)}"
                >${u>34&&this.open===null?S(h):""}</span
              >`})}
            ${t?v`<span class="nowline" style="left:${this.live.seconds/86400*100}%"></span>`:f}
          </span>
        </button>
        ${n?this.renderEditor(e):f}
      </div>
    `}renderEditor(e){let t=this.plot(),i=String(e),n=this.view(),o=x(n,i),p=J(n,e,1)[0],a=[];p&&p.day!==i&&a.push({t:0,c:$(p.entry),id:"carry"});for(let m of o){let _=H(i,m.key);a.push({t:this.sp.val(`X${_}`,m.entry.time),c:this.sp.val(`T${_}`,$(m.entry)),id:_})}for(let[m,_]of this.dying)m.startsWith(i+":")&&a.push({t:_.time,c:this.sp.val(`T${m}`,_.temp),id:m,dying:!0});if(a.sort((m,_)=>m.t-_.t),!a.length||a[0].t>0){let m=a[a.length-1];m&&a.unshift({t:0,c:m.c,id:"carry"})}let l=[];a.forEach((m,_)=>{let Tt=t.x(Math.max(m.t,t.vx0-3600)),Mt=t.x(Math.min(_+1<a.length?a[_+1].t:86400,t.vx1+3600)),tt=t.y(m.c);l.push(`${_?"L":"M"}${Tt.toFixed(1)},${tt.toFixed(1)}L${Mt.toFixed(1)},${tt.toFixed(1)}`)});let d=l.join(""),h=t.H-t.B,u=`${d}L${t.x(Math.min(86400,t.vx1+3600)).toFixed(1)},${h}L${t.x(Math.max(0,t.vx0-3600)).toFixed(1)},${h}Z`,c=a.flatMap((m,_)=>{let Tt=M(t.x(m.t)/t.W,0,1),Mt=M(t.x(_+1<a.length?a[_+1].t:86400)/t.W,0,1),tt=F(m.c);return[W`<stop offset=${Tt} stop-color=${tt}></stop>`,W`<stop offset=${Mt} stop-color=${tt}></stop>`]}),b=t.vx1-t.vx0,A=b<=4*3600?1800:b<=8*3600?3600:t.plotW<320?6*3600:3*3600,L=[];for(let m=Math.ceil(t.vx0/A)*A;m<=t.vx1;m+=A)L.push(m);let T=[];for(let m=Math.ceil(t.ylo);m<=t.yhi;m+=t.yhi-t.ylo>9?3:2)T.push(m);let Se=this.drag,Te=e===this.live.weekday,Me=this.sp.val("unfold",1);return v`
      <div class="editor" style="opacity:${Math.min(1,Me*1.6)}">
        <div class="ehead">
          <button class="icon" aria-label="Previous day" @click=${()=>this.openDay((e+6)%7,e)}>‹</button>
          <h3>${R[e]}</h3>
          <button class="icon" aria-label="Next day" @click=${()=>this.openDay((e+1)%7,e)}>›</button>
          <span class="grow"></span>
          <button class="icon" aria-label="Close ${R[e]}" @click=${()=>this.openDay(null)}>✕</button>
        </div>
        <div
          class="plot"
          style="height:${t.H}px"
          @pointerdown=${this.bgDown}
          @pointerup=${this.bgUp}
          @pointercancel=${()=>this.bg=void 0}
        >
          <svg width=${t.W} height=${t.H} aria-hidden="true">
            <defs>
              <linearGradient id="g${e}" x1="0" x2=${t.W} y1="0" y2="0" gradientUnits="userSpaceOnUse">${c}</linearGradient>
              <clipPath id="c${e}"><rect x=${t.L} y="0" width=${t.plotW} height=${t.H}></rect></clipPath>
            </defs>
            ${L.map(m=>W`<line class="grid" x1=${t.x(m)} x2=${t.x(m)} y1=${t.T-6} y2=${h}></line>
                <text class="tick" x=${t.x(m)} y=${t.H-6} text-anchor=${m-t.vx0<b*.03?"start":t.vx1-m<b*.03?"end":"middle"}>${m>=86400?"24:00":g(m)}</text>`)}
            ${T.map(m=>W`<line class="grid h" x1=${t.L} x2=${t.W-t.R} y1=${t.y(m)} y2=${t.y(m)}></line>
                <text class="tick" x=${t.L-6} y=${t.y(m)+4} text-anchor="end">${m}°</text>`)}
            <g clip-path="url(#c${e})"><path d=${u} fill="url(#g${e})" class="area"></path>
            <path d=${d} stroke="url(#g${e})" class="line"></path></g>
            ${Te&&this.live.seconds>=t.vx0&&this.live.seconds<=t.vx1?W`<line class="now" x1=${t.x(this.live.seconds)} x2=${t.x(this.live.seconds)} y1=${t.T-10} y2=${h}></line>
                 <text class="nowt" x=${t.x(this.live.seconds)+4} y=${t.T-2}>now</text>`:f}
            ${this.ghost?W`<line class="ghostl" x1=${t.x(this.ghost.time)} x2=${t.x(this.ghost.time)} y1=${t.y(this.ghost.temp)} y2=${h}></line>`:f}
          </svg>
          ${be(a.filter(m=>m.id!=="carry"),m=>m.id,m=>this.renderDot(m,t,i,Se))}
          ${this.ghost?v`<div class="dot ghost" style="left:${t.x(this.ghost.time)}px;top:${t.y(this.ghost.temp)}px"><span></span></div>`:f}
        </div>
      </div>
    `}renderDot(e,t,i,n){let o=e.id.split(":")[1],p=this.working.days[i]?.[o];if(e.dying||!p)return v`<div class="dot dying" style="left:${t.x(e.t)}px;top:${t.y(e.c)}px;--c:${F(e.c)};opacity:${this.sp.val(`O${e.id}`,0)}"><span></span></div>`;let a=n?.id===e.id,l=a&&n.op?.op==="set_temp"?n.op.temp:$(p),d=a&&n.op?.op==="move"?n.op.time:p.time,h=x(this.working,i).filter(c=>c.entry.time===p.time).length>1,u=["dot",this.sel===e.id?"sel":"",a?"drag":"",a&&n.axis?`ax-${n.axis}`:"",h?"twin":""].join(" ");return v`<button
      class=${u}
      style="left:${t.x(e.t)}px;top:${t.y(e.c)}px;--c:${F(l)}"
      role="slider"
      aria-roledescription="setpoint"
      aria-label="${g(d)}"
      aria-valuemin=${9}
      aria-valuemax=${32}
      aria-valuenow=${l}
      aria-valuetext="From ${g(d)}, ${V(l)}. Up and down change temperature, left and right move the time, Delete removes it."
      @pointerdown=${c=>this.down(c,i,o)}
      @pointermove=${this.move}
      @pointerup=${this.up}
      @pointercancel=${c=>this.up(c,!0)}
      @lostpointercapture=${c=>this.up(c,!0)}
      @keydown=${c=>this.dotKey(c,i,o)}
      @focus=${()=>{this.sel!==e.id&&!this.drag&&(this.sel=e.id,this.ghost=null,this.requestUpdate())}}
    >
      <span></span>
      <em class="bubble" aria-hidden="true"
        ><b>${S(l)}</b><small>${g(d)}</small></em
      >
    </button>`}renderInspector(){let e=this.open!==null,t=this.selected(),i=this.open??0,n=t?x(this.working,t.day).filter(u=>u.entry.time===t.entry.time):[],o=this.hold(()=>this.nudgeTemp(-.5)),p=this.hold(()=>this.nudgeTemp(.5)),a=this.hold(()=>this.nudgeTime(-900)),l=this.hold(()=>this.nudgeTime(900)),d=(u,c)=>v`
      <div class="steppers">
        <div class="stp" role="group" aria-label="Time">
          <button class="icon" aria-label="15 minutes earlier" @pointerdown=${a.down} @pointerup=${a.stop} @pointerleave=${a.stop} @pointercancel=${a.stop} @keydown=${a.key}>−</button>
          <span class="val">${g(c)}</span>
          <button class="icon" aria-label="15 minutes later" @pointerdown=${l.down} @pointerup=${l.stop} @pointerleave=${l.stop} @pointercancel=${l.stop} @keydown=${l.key}>+</button>
        </div>
        <div class="stp temp" role="group" aria-label="Temperature" style="--c:${F(u)}">
          <button class="icon" aria-label="Half a degree cooler" @pointerdown=${o.down} @pointerup=${o.stop} @pointerleave=${o.stop} @pointercancel=${o.stop} @keydown=${o.key}>−</button>
          <span class="val">${S(u)}</span>
          <button class="icon" aria-label="Half a degree warmer" @pointerdown=${p.down} @pointerup=${p.stop} @pointerleave=${p.stop} @pointercancel=${p.stop} @keydown=${p.key}>+</button>
        </div>
      </div>
    `,h;return this.ghost?h=v`<p class="hint">New setpoint</p>
        ${d(this.ghost.temp,this.ghost.time)}
        <div class="acts">
          <button class="pill" @click=${()=>(this.ghost=null,this.requestUpdate())}>Cancel</button>
          <button class="pill primary" @click=${this.addGhost}>Add</button>
        </div>`:t&&n.length>1?h=v`<p class="hint warnp">
          ${n.length} setpoints share ${g(t.entry.time)} on ${R[Number(t.day)]}. Keep one to edit this day.
        </p>
        <div class="acts">
          ${n.map(u=>v`<button class="pill" style="--c:${F($(u.entry))}" @click=${()=>{for(let c of n)c.key!==u.key&&this.removeSp(c.day,c.key);this.sel=H(u.day,u.key)}}>Keep ${S(N(u.entry))}</button>`)}
        </div>`:t?h=v`${d($(t.entry),t.entry.time)}
        <div class="acts">
          <button class="pill danger" @click=${()=>this.removeSp()}>Delete</button>
          <button class="pill" @click=${()=>(this.sel=null,this.requestUpdate())}>Done</button>
        </div>`:this.copyTo?h=v`<p class="hint">Copy ${R[i]} to…</p>
        <div class="days" role="group" aria-label="Target days">
          ${at.map((u,c)=>c===i?f:v`<button
                  class="pill ${this.copyTo.has(c)?"on":""}"
                  aria-pressed=${this.copyTo.has(c)}
                  @click=${()=>{this.copyTo.has(c)?this.copyTo.delete(c):this.copyTo.add(c),this.requestUpdate()}}
                >${u}</button>`)}
        </div>
        <div class="acts">
          <button class="pill" @click=${()=>(this.copyTo=null,this.requestUpdate())}>Cancel</button>
          <button class="pill primary" ?disabled=${!this.copyTo.size} @click=${this.applyCopy}>Copy</button>
        </div>`:h=v`<p class="hint">
          Hold a dot and slide: up and down for temperature, sideways for time. Tap the chart to add one. Swipe to change day.
        </p>
        <div class="acts">
          <button class="pill" @click=${()=>(this.copyTo=new Set,this.requestUpdate())}>Copy day to…</button>
          <button class="pill" @click=${()=>this.ghostInLongest(i)}>Add setpoint</button>
        </div>`,v`<div class="fold ${e?"in":""}"><div class="inspector">${e?h:f}</div></div>`}renderReview(){let e=this.ops.length,t=e?_t(this.base,this.working):[];return v`
      <div class="fold ${e?"in":""}">
        <div class="review ${this.sheet?"sheet":""}">
          <div class="bar">
            <span class="count">${t.length} change${t.length===1?"":"s"}</span>
            <span class="grow"></span>
            <button class="pill" @click=${this.undo} ?disabled=${!e}>Undo</button>
            <button class="pill primary" aria-expanded=${this.sheet} @click=${()=>(this.sheet=!this.sheet,this.requestUpdate())}>
              ${this.sheet?"Hide":"Review"}
            </button>
          </div>
          <div class="fold ${this.sheet?"in":""}">
            <div class="sheetbody">
              <ul>
                ${t.map(i=>v`<li class=${i.kind}>${i.text}</li>`)}
              </ul>
              <p class="hint">Nothing is sent to the thermostat. This shows the request it would receive.</p>
              <div class="acts">
                <button class="pill danger" @click=${this.discard}>Discard all</button>
                <button class="pill primary" @click=${this.runPreview}>Preview request</button>
              </div>
              ${this.previewOut?v`<pre tabindex="0" aria-label="Preview of the request">${this.previewOut}</pre>`:f}
            </div>
          </div>
        </div>
      </div>
    `}};y(kt,"styles",Ct`
    :host {
      display: block;
      --r: var(--ha-card-border-radius, 12px);
      --fg: var(--primary-text-color, #1c1c1c);
      --fg2: var(--secondary-text-color, #6b6b6b);
      --bg: var(--ha-card-background, var(--card-background-color, #fff));
      --line: var(--divider-color, rgba(127, 127, 127, 0.25));
      --acc: var(--primary-color, #03a9f4);
      --ease: cubic-bezier(0.22, 1.25, 0.36, 1); /* slight overshoot: the "Flash" pop */
      --ms: var(--motion-scale, 1);
      --dur: calc(var(--ms) * 460ms);
      font-family: var(--paper-font-body1_-_font-family, system-ui, sans-serif);
      color: var(--fg);
    }
    .card {
      background: var(--bg);
      border-radius: var(--r);
      box-shadow: var(--ha-card-box-shadow, none);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--line));
      padding: 12px;
      position: relative;
      overflow: hidden;
      -webkit-tap-highlight-color: transparent;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: 0;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--acc);
      outline-offset: 2px;
    }
    header {
      display: flex;
      align-items: flex-end;
      gap: 16px;
      padding: 4px 4px 12px;
      flex-wrap: wrap;
    }
    .now .big {
      font-size: 34px;
      font-weight: 300;
      letter-spacing: -1px;
      line-height: 1;
      display: block;
    }
    .lbl {
      font-size: 12px;
      color: var(--fg2);
      display: block;
      margin-top: 4px;
    }
    .goal {
      margin-left: auto;
      text-align: right;
    }
    .compact .goal {
      margin-left: 0;
      text-align: left;
    }
    .chip {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 13px;
      background: color-mix(in srgb, var(--c) 22%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 55%, transparent);
    }
    .ovr .chip {
      animation: breathe calc(var(--ms) * 2.4s) ease-in-out infinite;
    }
    @keyframes breathe {
      50% {
        box-shadow: inset 0 0 0 2px var(--c);
      }
    }
    .week {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .row {
      position: relative;
      transition: height var(--dur) var(--ease);
      overflow: hidden;
      border-radius: 10px;
    }
    .rowbtn {
      display: flex;
      align-items: stretch;
      width: 100%;
      height: 44px;
      padding: 0;
      gap: 8px;
      text-align: left;
      transition: height var(--dur) var(--ease);
    }
    .mini .rowbtn {
      height: 14px;
    }
    .dl {
      width: 44px;
      flex: none;
      font-size: 13px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 4px;
      color: var(--fg2);
      transition: opacity var(--dur);
    }
    .mini .dl {
      font-size: 10px;
    }
    i.dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--acc);
    }
    i.warn {
      font-style: normal;
      font-size: 11px;
      color: var(--error-color, #db4437);
      font-weight: 700;
    }
    .strip {
      flex: 1;
      display: flex;
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      transition: opacity var(--dur), transform var(--dur) var(--ease);
    }
    .open .dl {
      opacity: 0;
    }
    .open .strip {
      opacity: 0;
      transform: scaleY(0.2);
    }
    .blk {
      height: 100%;
      min-width: 0;
      flex-basis: 0;
      font-size: 11px;
      font-weight: 600;
      color: rgba(0, 0, 0, 0.62);
      display: flex;
      align-items: center;
      padding-left: 5px;
      overflow: hidden;
      white-space: nowrap;
      transition: flex-grow var(--dur) var(--ease), background-color var(--dur);
      box-shadow: inset -1px 0 0 var(--bg);
    }
    .nowline {
      position: absolute;
      top: -2px;
      bottom: -2px;
      width: 2px;
      margin-left: -1px;
      background: var(--fg);
      border-radius: 1px;
    }
    .rowbtn:hover .strip {
      filter: brightness(1.06);
    }
    .open .rowbtn {
      position: absolute;
      inset: 0 0 auto 0;
      pointer-events: none;
    }
    .editor {
      position: absolute;
      inset: 0;
    }
    .ehead {
      display: flex;
      align-items: center;
      height: 44px;
    }
    .ehead h3 {
      margin: 0 4px;
      font-size: 16px;
      font-weight: 500;
    }
    .grow {
      flex: 1;
    }
    .icon {
      min-width: 44px;
      height: 44px;
      border-radius: 22px;
      font-size: 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .icon:active {
      background: color-mix(in srgb, var(--fg) 10%, transparent);
    }
    .plot {
      position: relative;
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
    }
    svg {
      display: block;
      overflow: visible;
    }
    .grid {
      stroke: var(--line);
      stroke-width: 1;
    }
    .grid.h {
      stroke-dasharray: 2 4;
    }
    .tick {
      fill: var(--fg2);
      font-size: 10px;
      font-variant-numeric: tabular-nums;
    }
    .area {
      opacity: 0.28;
    }
    .line {
      fill: none;
      stroke-width: 3;
      stroke-linejoin: round;
    }
    .now {
      stroke: var(--fg);
      stroke-width: 1.5;
      stroke-dasharray: 3 3;
    }
    .nowt {
      fill: var(--fg);
      font-size: 10px;
    }
    .ghostl {
      stroke: var(--fg2);
      stroke-dasharray: 2 3;
    }
    /* Setpoint dots: 44 px hit area, small visual, swell into a bubble when held. */
    .plot .dot {
      position: absolute;
      width: 44px;
      height: 44px;
      margin: -22px 0 0 -22px;
      padding: 0;
      touch-action: none;
      display: grid;
      place-items: center;
      z-index: 1;
    }
    .plot .dot > span {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--c, var(--fg2));
      box-shadow: 0 0 0 3px var(--bg), 0 1px 4px 3px rgba(0, 0, 0, 0.18);
      transition: transform var(--dur) var(--ease), background-color calc(var(--dur) / 2);
    }
    .plot .dot.sel > span {
      transform: scale(1.35);
      box-shadow: 0 0 0 3px var(--bg), 0 0 0 5px var(--c);
    }
    .plot .dot:focus-visible {
      outline: none;
    }
    .plot .dot:focus-visible > span {
      outline: 2px solid var(--acc);
      outline-offset: 5px;
    }
    .plot .dot.drag {
      z-index: 3;
    }
    .plot .dot.drag > span {
      transform: scale(1.9);
    }
    .plot .dot.twin > span {
      box-shadow: 0 0 0 3px var(--bg), 4px -4px 0 0 var(--c), 4px -4px 0 3px var(--bg);
    }
    .plot .dot.ghost > span {
      background: transparent;
      box-shadow: 0 0 0 2px var(--fg2);
      animation: pop calc(var(--ms) * 380ms) var(--ease);
    }
    .plot .dot.dying {
      pointer-events: none;
    }
    @keyframes pop {
      from {
        transform: scale(0);
      }
    }
    .bubble {
      position: absolute;
      bottom: 40px;
      left: 50%;
      font-style: normal;
      background: var(--c);
      color: #fff;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      border-radius: 16px;
      padding: 6px 12px 5px;
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1.05;
      pointer-events: none;
      transform: translateX(-50%) translateY(12px) scale(0.3);
      transform-origin: 50% 100%;
      opacity: 0;
      transition: transform var(--dur) var(--ease), opacity calc(var(--dur) / 2), background-color calc(var(--dur) / 2);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
      white-space: nowrap;
    }
    .bubble b {
      font-size: 22px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .bubble small {
      font-size: 11px;
      opacity: 0.9;
      font-variant-numeric: tabular-nums;
    }
    .dot.drag .bubble {
      opacity: 1;
      transform: translateX(-50%) translateY(-8px) scale(1);
    }
    .dot.sel:not(.drag) .bubble {
      opacity: 1;
      transform: translateX(-50%) translateY(2px) scale(0.62);
    }
    .dot.ax-time .bubble small,
    .dot.ax-temp .bubble b {
      text-decoration: underline 2px;
      text-underline-offset: 3px;
    }
    /* Generic fold: grid 0fr -> 1fr animates to the content's natural height. */
    .fold {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows var(--dur) var(--ease), opacity var(--dur);
      opacity: 0;
    }
    .fold.in {
      grid-template-rows: 1fr;
      opacity: 1;
    }
    .fold > * {
      overflow: hidden;
      min-height: 0;
    }
    .inspector {
      padding: 0 2px;
    }
    .hint {
      font-size: 13px;
      color: var(--fg2);
      margin: 10px 2px 6px;
    }
    .warnp {
      color: var(--error-color, #db4437);
    }
    .steppers {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }
    .stp {
      display: flex;
      align-items: center;
      border-radius: 24px;
      background: color-mix(in srgb, var(--fg) 6%, transparent);
      flex: 1 1 160px;
      justify-content: space-between;
    }
    .stp.temp {
      background: color-mix(in srgb, var(--c) 22%, transparent);
    }
    .val {
      font-size: 20px;
      font-variant-numeric: tabular-nums;
      min-width: 64px;
      text-align: center;
    }
    .acts,
    .days {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
      padding: 10px 0 4px;
    }
    .days {
      justify-content: flex-start;
    }
    .pill {
      min-height: 44px;
      min-width: 44px;
      padding: 0 16px;
      border-radius: 22px;
      box-shadow: inset 0 0 0 1px var(--line);
      transition: background-color calc(var(--dur) / 2), transform calc(var(--dur) / 2) var(--ease);
    }
    .pill:active {
      transform: scale(0.95);
    }
    .pill[disabled] {
      opacity: 0.4;
    }
    .pill.primary,
    .pill.on {
      background: var(--acc);
      color: var(--text-primary-color, #fff);
      box-shadow: none;
    }
    .pill.danger {
      color: var(--error-color, #db4437);
    }
    .review {
      margin-top: 10px;
      border-top: 1px solid var(--line);
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
    }
    .count {
      font-size: 14px;
      font-weight: 500;
    }
    .sheetbody ul {
      margin: 8px 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
    }
    .sheetbody li {
      padding: 4px 0;
    }
    .sheetbody li.added {
      color: var(--success-color, #43a047);
    }
    .sheetbody li.removed {
      color: var(--error-color, #db4437);
    }
    pre {
      font-size: 11px;
      max-height: 220px;
      overflow: auto;
      background: color-mix(in srgb, var(--fg) 6%, transparent);
      border-radius: 8px;
      padding: 8px;
      margin: 6px 0 0;
    }
    .toast {
      position: absolute;
      left: 12px;
      right: 12px;
      top: 12px;
      padding: 10px 14px;
      border-radius: 10px;
      background: var(--error-color, #db4437);
      color: #fff;
      font-size: 13px;
      transform: translateY(calc(-100% - 24px));
      visibility: hidden;
      transition: transform var(--dur) var(--ease), visibility 0s var(--dur);
      z-index: 5;
    }
    .toast.show {
      transform: none;
      visibility: visible;
      transition: transform var(--dur) var(--ease);
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        transition-duration: 0s !important;
        animation-duration: 0s !important;
        animation-iteration-count: 1 !important;
      }
    }
  `);customElements.define("loupe-schedule-card",kt);var Ee={ver:2,name:"Sample",schedule_mode:"HEAT",days:{"0":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21.03},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:18.98},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17}},"1":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.53},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:48600,type:"HEAT",entry_type:"setpoint",temp:18.5},"4":{time:54900,type:"HEAT",entry_type:"setpoint",temp:20},"5":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"6":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:16.98}},"2":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:20.98},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:16.98}},"3":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:48600,type:"HEAT",entry_type:"setpoint",temp:18.5},"4":{time:54900,type:"HEAT",entry_type:"setpoint",temp:19.98},"5":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"6":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17}},"4":{"0":{time:23400,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:30600,type:"HEAT",entry_type:"setpoint",temp:18.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19.03},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.48},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17},"5":{time:83700,type:"HEAT",entry_type:"setpoint",temp:16.5}},"5":{"0":{time:28800,type:"HEAT",entry_type:"setpoint",temp:21.03},"1":{time:43200,type:"HEAT",entry_type:"setpoint",temp:20.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:17.03}},"6":{"0":{time:28800,type:"HEAT",entry_type:"setpoint",temp:21},"1":{time:43200,type:"HEAT",entry_type:"setpoint",temp:20.5},"2":{time:43200,type:"HEAT",entry_type:"setpoint",temp:19},"3":{time:61200,type:"HEAT",entry_type:"setpoint",temp:21.5},"4":{time:81e3,type:"HEAT",entry_type:"setpoint",temp:16.98}}}};var Yt=Ee,Q=new URLSearchParams(location.search);async function Ge(r){await new Promise(t=>setTimeout(t,250));let s=pt(Yt,r,{touched_at:0,touched_by:0,touched_tzo:0}),e=[...new Set(r.map(t=>t.day))].sort();return{mock:"stand-in for the HA preview service; nothing was sent",service:"preview_schedule_edit",ops:r,summary:_t(Yt,s).map(t=>t.text),would_send:{method:"PUT",body:{days:Object.fromEntries(e.map(t=>[t,s.days[t]]))}}}}var Ft=class extends HTMLElement{constructor(){super();y(this,"card");let e=this.attachShadow({mode:"open"}),t=document.createElement("div");t.className="col",e.innerHTML="<style>.col{width:var(--col,100%);margin:0 auto;transition:width .4s}</style>",e.append(t),this.card=document.createElement("loupe-schedule-card"),t.append(this.card)}};customElements.define("mock-dashboard",Ft);var ke=document.querySelector("mock-dashboard"),St=ke.card;St.live={weekday:Number(Q.get("wd")??2),seconds:Number(Q.get("t")??18*3600+2400),room:20.4,target:Q.has("override")?23:21.5,override:Q.has("override")};St.preview=Ge;St.setSchedule(Yt);Q.get("w")&&ke.style.setProperty("--col",Q.get("w")+"px");window.card=St;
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
lit-html/directive.js:
lit-html/directives/repeat.js:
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

lit-html/directive-helpers.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
