import{b,c as wt,d as At,e as St,f as R,g as H,h as nt,i as ot,j as O,k as y,l as at,m as N,n as Et,o as z,p as lt,q as Tt,r as dt}from"./chunk-I2XPDN44.js";var W=globalThis,F=W.ShadowRoot&&(W.ShadyCSS===void 0||W.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ht=Symbol(),Ct=new WeakMap,I=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==ht)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(F&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Ct.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Ct.set(t,e))}return e}toString(){return this.cssText}},kt=o=>new I(typeof o=="string"?o:o+"",void 0,ht),j=(o,...e)=>{let t=o.length===1?o[0]:e.reduce((s,i,n)=>s+(r=>{if(r._$cssResult$===!0)return r.cssText;if(typeof r=="number")return r;throw Error("Value passed to 'css' function must be a 'css' function result: "+r+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+o[n+1],o[0]);return new I(t,o,ht)},Pt=(o,e)=>{if(F)o.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),i=W.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=t.cssText,o.appendChild(s)}},ct=F?o=>o:o=>o instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return kt(t)})(o):o;var{is:ne,defineProperty:oe,getOwnPropertyDescriptor:ae,getOwnPropertyNames:le,getOwnPropertySymbols:de,getPrototypeOf:he}=Object,J=globalThis,Mt=J.trustedTypes,ce=Mt?Mt.emptyScript:"",pe=J.reactiveElementPolyfillSupport,B=(o,e)=>o,pt={toAttribute(o,e){switch(e){case Boolean:o=o?ce:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,e){let t=o;switch(e){case Boolean:t=o!==null;break;case Number:t=o===null?null:Number(o);break;case Object:case Array:try{t=JSON.parse(o)}catch{t=null}}return t}},Ht=(o,e)=>!ne(o,e),Rt={attribute:!0,type:String,converter:pt,reflect:!1,useDefault:!1,hasChanged:Ht};Symbol.metadata??=Symbol("metadata"),J.litPropertyMetadata??=new WeakMap;var v=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Rt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(e,s,t);i!==void 0&&oe(this.prototype,e,i)}}static getPropertyDescriptor(e,t,s){let{get:i,set:n}=ae(this.prototype,e)??{get(){return this[t]},set(r){this[t]=r}};return{get:i,set(r){let l=i?.call(this);n?.call(this,r),this.requestUpdate(e,l,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Rt}static _$Ei(){if(this.hasOwnProperty(B("elementProperties")))return;let e=he(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(B("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(B("properties"))){let t=this.properties,s=[...le(t),...de(t)];for(let i of s)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,i]of t)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let i=this._$Eu(t,s);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let i of s)t.unshift(ct(i))}else e!==void 0&&t.push(ct(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Pt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:pt).toAttribute(t,s.type);this._$Em=e,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(e,t){let s=this.constructor,i=s._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:pt;this._$Em=i;let l=r.fromAttribute(t,n.type);this[i]=l??this._$Ej?.get(i)??l,this._$Em=null}}requestUpdate(e,t,s,i=!1,n){if(e!==void 0){let r=this.constructor;if(i===!1&&(n=this[e]),s??=r.getPropertyOptions(e),!((s.hasChanged??Ht)(n,t)||s.useDefault&&s.reflect&&n===this._$Ej?.get(e)&&!this.hasAttribute(r._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:i,wrapped:n},r){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,r??t??this[e]),n!==!0||r!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:r}=n,l=this[i];r!==!0||this._$AL.has(i)||l===void 0||this.C(i,void 0,n,l)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};v.elementStyles=[],v.shadowRootOptions={mode:"open"},v[B("elementProperties")]=new Map,v[B("finalized")]=new Map,pe?.({ReactiveElement:v}),(J.reactiveElementVersions??=[]).push("2.1.2");var mt=globalThis,Ot=o=>o,G=mt.trustedTypes,Ut=G?G.createPolicy("lit-html",{createHTML:o=>o}):void 0,gt="$lit$",x=`lit$${Math.random().toFixed(9).slice(2)}$`,_t="?"+x,ue=`<${_t}>`,C=document,q=()=>C.createComment(""),V=o=>o===null||typeof o!="object"&&typeof o!="function",yt=Array.isArray,jt=o=>yt(o)||typeof o?.[Symbol.iterator]=="function",ut=`[ 	
\f\r]`,K=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Dt=/-->/g,Lt=/>/g,E=RegExp(`>|${ut}(?:([^\\s"'>=/]+)(${ut}*=${ut}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Nt=/'/g,zt=/"/g,Bt=/^(?:script|style|textarea|title)$/i,ft=o=>(e,...t)=>({_$litType$:o,strings:e,values:t}),g=ft(1),we=ft(2),Ae=ft(3),w=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),It=new WeakMap,T=C.createTreeWalker(C,129);function Kt(o,e){if(!yt(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return Ut!==void 0?Ut.createHTML(e):e}var qt=(o,e)=>{let t=o.length-1,s=[],i,n=e===2?"<svg>":e===3?"<math>":"",r=K;for(let l=0;l<t;l++){let a=o[l],h,u,d=-1,m=0;for(;m<a.length&&(r.lastIndex=m,u=r.exec(a),u!==null);)m=r.lastIndex,r===K?u[1]==="!--"?r=Dt:u[1]!==void 0?r=Lt:u[2]!==void 0?(Bt.test(u[2])&&(i=RegExp("</"+u[2],"g")),r=E):u[3]!==void 0&&(r=E):r===E?u[0]===">"?(r=i??K,d=-1):u[1]===void 0?d=-2:(d=r.lastIndex-u[2].length,h=u[1],r=u[3]===void 0?E:u[3]==='"'?zt:Nt):r===zt||r===Nt?r=E:r===Dt||r===Lt?r=K:(r=E,i=void 0);let c=r===E&&o[l+1].startsWith("/>")?" ":"";n+=r===K?a+ue:d>=0?(s.push(h),a.slice(0,d)+gt+a.slice(d)+x+c):a+x+(d===-2?l:c)}return[Kt(o,n+(o[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},Y=class o{constructor({strings:e,_$litType$:t},s){let i;this.parts=[];let n=0,r=0,l=e.length-1,a=this.parts,[h,u]=qt(e,t);if(this.el=o.createElement(h,s),T.currentNode=this.el.content,t===2||t===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(i=T.nextNode())!==null&&a.length<l;){if(i.nodeType===1){if(i.hasAttributes())for(let d of i.getAttributeNames())if(d.endsWith(gt)){let m=u[r++],c=i.getAttribute(d).split(x),_=/([.?@])?(.*)/.exec(m);a.push({type:1,index:n,name:_[2],strings:c,ctor:_[1]==="."?X:_[1]==="?"?Z:_[1]==="@"?tt:P}),i.removeAttribute(d)}else d.startsWith(x)&&(a.push({type:6,index:n}),i.removeAttribute(d));if(Bt.test(i.tagName)){let d=i.textContent.split(x),m=d.length-1;if(m>0){i.textContent=G?G.emptyScript:"";for(let c=0;c<m;c++)i.append(d[c],q()),T.nextNode(),a.push({type:2,index:++n});i.append(d[m],q())}}}else if(i.nodeType===8)if(i.data===_t)a.push({type:2,index:n});else{let d=-1;for(;(d=i.data.indexOf(x,d+1))!==-1;)a.push({type:7,index:n}),d+=x.length-1}n++}}static createElement(e,t){let s=C.createElement("template");return s.innerHTML=e,s}};function k(o,e,t=o,s){if(e===w)return e;let i=s!==void 0?t._$Co?.[s]:t._$Cl,n=V(e)?void 0:e._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(o),i._$AT(o,t,s)),s!==void 0?(t._$Co??=[])[s]=i:t._$Cl=i),i!==void 0&&(e=k(o,i._$AS(o,e.values),i,s)),e}var Q=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,i=(e?.creationScope??C).importNode(t,!0);T.currentNode=i;let n=T.nextNode(),r=0,l=0,a=s[0];for(;a!==void 0;){if(r===a.index){let h;a.type===2?h=new U(n,n.nextSibling,this,e):a.type===1?h=new a.ctor(n,a.name,a.strings,this,e):a.type===6&&(h=new et(n,this,e)),this._$AV.push(h),a=s[++l]}r!==a?.index&&(n=T.nextNode(),r++)}return T.currentNode=C,i}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},U=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,i){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=k(this,e,t),V(e)?e===p||e==null||e===""?(this._$AH!==p&&this._$AR(),this._$AH=p):e!==this._$AH&&e!==w&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):jt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==p&&V(this._$AH)?this._$AA.nextSibling.data=e:this.T(C.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,i=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=Y.createElement(Kt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(t);else{let n=new Q(i,this),r=n.u(this.options);n.p(t),this.T(r),this._$AH=n}}_$AC(e){let t=It.get(e.strings);return t===void 0&&It.set(e.strings,t=new Y(e)),t}k(e){yt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,i=0;for(let n of e)i===t.length?t.push(s=new o(this.O(q()),this.O(q()),this,this.options)):s=t[i],s._$AI(n),i++;i<t.length&&(this._$AR(s&&s._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Ot(e).nextSibling;Ot(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},P=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,i,n){this.type=1,this._$AH=p,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=p}_$AI(e,t=this,s,i){let n=this.strings,r=!1;if(n===void 0)e=k(this,e,t,0),r=!V(e)||e!==this._$AH&&e!==w,r&&(this._$AH=e);else{let l=e,a,h;for(e=n[0],a=0;a<n.length-1;a++)h=k(this,l[s+a],t,a),h===w&&(h=this._$AH[a]),r||=!V(h)||h!==this._$AH[a],h===p?e=p:e!==p&&(e+=(h??"")+n[a+1]),this._$AH[a]=h}r&&!i&&this.j(e)}j(e){e===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},X=class extends P{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===p?void 0:e}},Z=class extends P{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==p)}},tt=class extends P{constructor(e,t,s,i,n){super(e,t,s,i,n),this.type=5}_$AI(e,t=this){if((e=k(this,e,t,0)??p)===w)return;let s=this._$AH,i=e===p&&s!==p||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,n=e!==p&&(s===p||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},et=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){k(this,e)}},Vt={M:gt,P:x,A:_t,C:1,L:qt,R:Q,D:jt,V:k,I:U,H:P,N:Z,U:tt,B:X,F:et},me=mt.litHtmlPolyfillSupport;me?.(Y,U),(mt.litHtmlVersions??=[]).push("3.3.3");var Yt=(o,e,t)=>{let s=t?.renderBefore??e,i=s._$litPart$;if(i===void 0){let n=t?.renderBefore??null;s._$litPart$=i=new U(e.insertBefore(q(),n),n,void 0,t??{})}return i._$AI(o),i};var bt=globalThis,A=class extends v{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Yt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return w}};A._$litElement$=!0,A.finalized=!0,bt.litElementHydrateSupport?.({LitElement:A});var ge=bt.litElementPolyfillSupport;ge?.({LitElement:A});(bt.litElementVersions??=[]).push("4.2.2");var Wt={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Ft=o=>(...e)=>({_$litDirective$:o,values:e}),st=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,s){this._$Ct=e,this._$AM=t,this._$Ci=s}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:_e}=Vt,Jt=o=>o;var Gt=()=>document.createComment(""),D=(o,e,t)=>{let s=o._$AA.parentNode,i=e===void 0?o._$AB:e._$AA;if(t===void 0){let n=s.insertBefore(Gt(),i),r=s.insertBefore(Gt(),i);t=new _e(n,r,o,o.options)}else{let n=t._$AB.nextSibling,r=t._$AM,l=r!==o;if(l){let a;t._$AQ?.(o),t._$AM=o,t._$AP!==void 0&&(a=o._$AU)!==r._$AU&&t._$AP(a)}if(n!==i||l){let a=t._$AA;for(;a!==n;){let h=Jt(a).nextSibling;Jt(s).insertBefore(a,i),a=h}}}return t},S=(o,e,t=o)=>(o._$AI(e,t),o),ye={},Qt=(o,e=ye)=>o._$AH=e,Xt=o=>o._$AH,it=o=>{o._$AR(),o._$AA.remove()};var Zt=(o,e,t)=>{let s=new Map;for(let i=e;i<=t;i++)s.set(o[i],i);return s},te=Ft(class extends st{constructor(o){if(super(o),o.type!==Wt.CHILD)throw Error("repeat() can only be used in text expressions")}dt(o,e,t){let s;t===void 0?t=e:e!==void 0&&(s=e);let i=[],n=[],r=0;for(let l of o)i[r]=s?s(l,r):r,n[r]=t(l,r),r++;return{values:n,keys:i}}render(o,e,t){return this.dt(o,e,t).values}update(o,[e,t,s]){let i=Xt(o),{values:n,keys:r}=this.dt(e,t,s);if(!Array.isArray(i))return this.ut=r,n;let l=this.ut??=[],a=[],h,u,d=0,m=i.length-1,c=0,_=n.length-1;for(;d<=m&&c<=_;)if(i[d]===null)d++;else if(i[m]===null)m--;else if(l[d]===r[c])a[c]=S(i[d],n[c]),d++,c++;else if(l[m]===r[_])a[_]=S(i[m],n[_]),m--,_--;else if(l[d]===r[_])a[_]=S(i[d],n[_]),D(o,a[_+1],i[d]),d++,_--;else if(l[m]===r[c])a[c]=S(i[m],n[c]),D(o,i[d],i[m]),m--,c++;else if(h===void 0&&(h=Zt(r,c,_),u=Zt(l,d,m)),h.has(l[d]))if(h.has(l[m])){let $=u.get(r[c]),rt=$!==void 0?i[$]:null;if(rt===null){let xt=D(o,i[d]);S(xt,n[c]),a[c]=xt}else a[c]=S(rt,n[c]),D(o,i[d],rt),i[$]=null;c++}else it(i[m]),m--;else it(i[d]),d++;for(;c<=_;){let $=D(o,a[_+1]);S($,n[c]),a[c++]=$}for(;d<=m;){let $=i[d++];$!==null&&it($)}return this.ut=r,Qt(o,a),w}});function $t(o){if(o===void 0)return"var(--disabled-color, #bbb)";let e=Math.min(1,Math.max(0,(o-17)/6));return`hsl(${(215-e*205).toFixed(0)} ${(62+e*18).toFixed(0)}% ${(76-e*8).toFixed(0)}%)`}var se=()=>typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;function L(o,e){let t=o?.querySelector("[data-live]");t&&(t.textContent="",requestAnimationFrame(()=>t.textContent=e))}var ie=j`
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
`;var M=64,re=2700,vt=class extends A{constructor(){super();this._rects=new Map;this._groups=[],this._redo=[],this._day="0",this._view="list",this._sheetKey=null,this._error="",this._review=null,this._copyOpen=!1,this._copyTargets=[],this._deviceChanged=!1}static{this.properties={_original:{state:!0},_groups:{state:!0},_redo:{state:!0},_day:{state:!0},_view:{state:!0},_sheetKey:{state:!0},_error:{state:!0},_review:{state:!0},_copyOpen:{state:!0},_copyTargets:{state:!0},_deviceChanged:{state:!0}}}open(t){this._opts=t,this._hass=t.hass,this._loadFromSensor();let s=N(new Date,t.tz).weekday;this._day=String(t.day??s),this._error="",this._review=null,this.updateComplete.then(()=>{let i=this._dlg("main");i.open||i.showModal(),this.renderRoot.querySelector("#ttl")?.focus(),this._scrollTimeline()})}updateHass(t){this._hass=t;let s=t.states[this._opts?.sensorEntity??""]?.attributes?.sha256;this._baseSha&&s&&s!==this._baseSha&&(this._groups.length?this._deviceChanged=!0:this._loadFromSensor())}_loadFromSensor(){let t=this._hass.states[this._opts.sensorEntity]?.attributes??{};this._original={ver:t.ver,name:t.name,schedule_mode:t.schedule_mode,days:t.days??{}},this._baseSha=t.sha256,this._entryId=t.config_entry_id,this._groups=[],this._redo=[],this._deviceChanged=!1}_dlg(t){return this.renderRoot.querySelector(`dialog[data-name=${t}]`)}_touch(){return{touched_at:Math.floor(Date.now()/1e3),touched_by:1,touched_tzo:N(new Date,this._opts?.tz??"UTC").offset}}get _ops(){return this._groups.flat()}get _current(){return lt(this._original,this._ops,this._touch())}_do(t,s){try{lt(this._current,t,this._touch())}catch(i){return this._error=i instanceof At?i.message:String(i),!1}return this._error="",this._groups=[...this._groups,t],this._redo=[],L(this.renderRoot,s),!0}_undo(){this._groups.length&&(this._redo=[...this._redo,this._groups.at(-1)],this._groups=this._groups.slice(0,-1),this._error="",L(this.renderRoot,"Undone"))}_redoOne(){this._redo.length&&(this._groups=[...this._groups,this._redo.at(-1)],this._redo=this._redo.slice(0,-1),L(this.renderRoot,"Redone"))}_discard(){this._groups.length&&!confirm("Discard all changes?")||(this._groups=[],this._redo=[],this._error="",L(this.renderRoot,"All changes discarded"))}_stepTemp(t,s){let i=this._current.days[this._day][t],n=H(i);if(n===void 0)return;let r=Et(nt(n)+s*.5);r!==n&&this._do([{op:"set_temp",day:this._day,key:t,temp:r}],`${y(i.time)} set to ${ot(r).replace("\xB0"," degrees")}`)}_stepTime(t,s){let i=this._current.days[this._day][t],[n,r]=z(this._current,this._day,t),l=Math.min(r,Math.max(n,i.time+s));if(l===i.time){this._error=`Can't move past ${s<0?y(n-900):y(r+900)}: another setpoint is there.`;return}this._do([{op:"move",day:this._day,key:t,time:l}],`${y(i.time)} moved to ${y(l)}`)}_delete(t){let s=this._current.days[this._day][t],i=R(this._current,this._day),n=i.findIndex(r=>r.key===t);this._do([{op:"delete",day:this._day,key:t}],`${y(s.time)} setpoint deleted`)&&(this._sheetKey=null,this.updateComplete.then(()=>{let r=i[n+1]?.key??i[n-1]?.key;(r?this.renderRoot.querySelector(`[data-row="${r}"] [role=spinbutton]`):this.renderRoot.querySelector("#add"))?.focus()}))}_add(){let t=R(this._current,this._day),s=[0,...t.map(a=>a.entry.time),86400],i=0,n=6*3600;for(let a=0;a<s.length-1;a++){let h=s[a+1]-s[a];h>i&&(i=h,n=s[a]+Math.floor(h/2/900)*900)}t.some(a=>a.entry.time===n)&&(n+=900);let r=[...t].reverse().find(a=>a.entry.time<n),l=r?nt(H(r.entry)??20):20;this._do([{op:"add",day:this._day,time:n,temp:l}],`Setpoint added at ${y(n)}`)&&this.updateComplete.then(()=>{let a=R(this._current,this._day).find(h=>h.entry.time===n)?.key;this.renderRoot.querySelector(`[data-row="${a}"] [role=spinbutton]`)?.focus()})}_applyCopy(){let t=this._copyTargets.filter(i=>i!==this._day);if(!t.length)return;let s=Tt(this._current,this._day,t);this._do(s,`${b[+this._day]} copied to ${t.map(i=>b[+i]).join(", ")}`)&&(this._copyOpen=!1,this._copyTargets=[])}_close(){this._groups.length&&!confirm("Close and discard your unsaved changes?")||(this._groups=[],this._redo=[],this._dlg("main").close(),this._opts?.opener?.focus())}async _reviewChanges(){let t=dt(this._original,this._current),s=t.map(i=>`${i.day}/${i.key}`).sort();this._review={state:"loading"},await this.updateComplete,this._dlg("review").showModal(),this.renderRoot.querySelector("#review-ttl")?.focus();try{let i=await this._hass.callWS({type:"call_service",domain:"nle_schedule",service:"preview_set_schedule",service_data:{config_entry_id:this._entryId,changes:this._ops,...this._baseSha?{base_sha256:this._baseSha}:{}},return_response:!0});this._review={state:"done",result:i.response,localKeys:s,changes:t}}catch(i){this._review={state:"error",message:i?.message??String(i)}}}_startOver(){this._loadFromSensor(),this._dlg("review").close(),L(this.renderRoot,"Reloaded the latest schedule; your edits were cleared")}_onHandleDown(t,s){let i=t.currentTarget.closest(".block"),[n,r]=z(this._current,this._day,s),l=this._current.days[this._day][s].time;t.currentTarget.setPointerCapture(t.pointerId),t.preventDefault();let a=i.querySelector(".bubble");this._drag={key:s,el:i,bubble:a,y0:t.clientY,t0:l,lo:n,hi:r,t:l,id:t.pointerId},i.classList.add("dragging")}_onHandleMove(t){let s=this._drag;if(!s||t.pointerId!==s.id)return;let i=s.t0+(t.clientY-s.y0)/M*3600,n=Math.min(s.hi,Math.max(s.lo,Math.round(i/900)*900));n!==s.t&&(s.t=n,s.el.style.transform=`translateY(${(n-s.t0)/3600*M}px)`,s.bubble.textContent=y(n))}_onHandleUp(t,s=!1){let i=this._drag;!i||t.pointerId!==i.id||(this._drag=void 0,i.el.classList.remove("dragging"),i.el.style.transform="",!s&&i.t!==i.t0&&this._do([{op:"move",day:this._day,key:i.key,time:i.t}],`${y(i.t0)} moved to ${y(i.t)}`))}_scrollTimeline(){let t=this.renderRoot.querySelector(".tl-scroll");if(!t)return;let s=N(new Date,this._opts?.tz??"UTC"),i=String(s.weekday)===this._day?Math.max(0,s.seconds-3600):6*3600;t.scrollTop=i/3600*M}_spinKeys(t,s,i){let n=s==="time"?{ArrowUp:900,ArrowDown:-900,PageUp:3600,PageDown:-3600}:{ArrowUp:1,ArrowDown:-1,PageUp:2,PageDown:-2};if(s==="time"&&(t.key==="Home"||t.key==="End")){t.preventDefault();let[l,a]=z(this._current,this._day,i),h=this._current.days[this._day][i].time,u=t.key==="Home"?l:a;u!==h&&this._do([{op:"move",day:this._day,key:i,time:u}],`${y(h)} moved to ${y(u)}`);return}let r=n[t.key];if(r!==void 0)if(t.preventDefault(),s==="time")this._stepTime(i,r);else for(let l=0;l<Math.abs(r);l++)this._stepTemp(i,r>0?1:-1)}willUpdate(t){se()||!this.hasUpdated||(this._rects.clear(),this.renderRoot.querySelectorAll(".list [data-row]").forEach(s=>this._rects.set(s.dataset.row,s.getBoundingClientRect())))}updated(t){(t.has("_day")||t.has("_view"))&&this._scrollTimeline(),this._rects.size&&(this.renderRoot.querySelectorAll(".list [data-row]").forEach(s=>{let i=this._rects.get(s.dataset.row);if(!i){s.animate([{opacity:0,transform:"scale(0.96)"},{opacity:1,transform:"none"}],{duration:200,easing:"ease-out"});return}let n=i.top-s.getBoundingClientRect().top;Math.abs(n)>1&&s.animate([{transform:`translateY(${n}px)`},{transform:"none"}],{duration:220,easing:"cubic-bezier(0.2,0.8,0.2,1)"})}),this._rects.clear())}render(){if(!this._original)return g`<dialog data-name="main"></dialog>`;let t=this._current,s=N(new Date,this._opts?.tz??"UTC").weekday,i=Array.from({length:7},(a,h)=>String((s+h)%7)),n=+this._day,r=this._groups.length,l=dt(this._original,t).length;return g`
      <dialog data-name="main" aria-labelledby="ttl" @cancel=${a=>{a.preventDefault(),this._close()}}>
        <div class="sheet">
          <header class="top">
            <h2 id="ttl" tabindex="-1">Edit ${b[n]}</h2>
            <button class="btn icon" aria-label="Close editor" @click=${this._close}>✕</button>
          </header>
          ${this._deviceChanged?g`<p class="warn" role="status">The schedule changed on the thermostat while you were editing. Your review will be checked against the latest version.</p>`:p}
          <nav class="days" aria-label="Day">
            <button class="btn icon" aria-label="Previous day" @click=${()=>this._day=String((n+6)%7)}>‹</button>
            <div class="chips">
              ${i.map(a=>g`<button class="chip ${a===this._day?"on":""}" aria-pressed=${a===this._day} aria-label=${b[+a]} @click=${()=>this._day=a}>
                ${wt[+a]}${t.days[a]!==this._original.days[a]?g`<span class="edited-dot" aria-hidden="true"></span>`:p}
              </button>`)}
            </div>
            <button class="btn icon" aria-label="Next day" @click=${()=>this._day=String((n+1)%7)}>›</button>
          </nav>
          <div class="toolbar">
            <button class="btn icon" aria-label="Undo" ?disabled=${!r} @click=${this._undo}>↶</button>
            <button class="btn icon" aria-label="Redo" ?disabled=${!this._redo.length} @click=${this._redoOne}>↷</button>
            <div class="seg" role="group" aria-label="View">
              <button class="segbtn ${this._view==="list"?"on":""}" aria-pressed=${this._view==="list"} @click=${()=>this._view="list"}>List</button>
              <button class="segbtn ${this._view==="timeline"?"on":""}" aria-pressed=${this._view==="timeline"} @click=${()=>this._view="timeline"}>Timeline</button>
            </div>
            <button class="btn" @click=${()=>{this._copyTargets=[],this._copyOpen=!this._copyOpen}} aria-expanded=${this._copyOpen}>Copy…</button>
          </div>
          ${this._copyOpen?this._renderCopy():p}
          <div class="panes" data-view=${this._view}>
            ${this._renderList(t)}
            ${this._renderTimeline(t)}
          </div>
          <p class="err" role="alert">${this._error}</p>
          <footer>
            <button class="btn" id="add" @click=${this._add}>＋ Add setpoint</button>
            <span class="spacer"></span>
            <button class="btn" ?disabled=${!r} @click=${this._discard}>Discard</button>
            <button class="btn primary" ?disabled=${!l} @click=${this._reviewChanges}>Review changes${l?` (${l})`:""}</button>
          </footer>
          <div class="sr-only" aria-live="polite" data-live></div>
        </div>
        ${this._renderEntrySheet(t)}
        ${this._renderReview()}
      </dialog>
    `}_renderCopy(){return g`<fieldset class="copy">
      <legend>Copy ${b[+this._day]}'s setpoints to</legend>
      <div class="copy-days">
        ${b.map((t,s)=>String(s)===this._day?p:g`<label class="check">
          <input type="checkbox" .checked=${this._copyTargets.includes(String(s))}
            @change=${i=>{let n=i.target.checked;this._copyTargets=n?[...this._copyTargets,String(s)]:this._copyTargets.filter(r=>r!==String(s))}} />${t}</label>`)}
      </div>
      <div class="copy-actions">
        <button class="btn" @click=${()=>this._copyOpen=!1}>Cancel</button>
        <button class="btn primary" ?disabled=${!this._copyTargets.length} @click=${this._applyCopy}>Copy</button>
      </div>
    </fieldset>`}_renderList(t){let s=t.days[this._day]??{},i=at(t,+this._day,1)[0],n=R(t,this._day);return g`<section class="list" aria-label="Setpoints for ${b[+this._day]}">
      ${i&&(!n.length||n[0].entry.time>0)?g`<div class="carry num">00:00 · ${O(i.entry)} <span>carried over from the day before</span></div>`:p}
      <ol>
        ${te(n,r=>r.key,r=>this._renderRow(r.key,r.entry,s))}
      </ol>
      ${n.length?p:g`<p class="empty">No setpoints on this day.</p>`}
    </section>`}_renderRow(t,s,i){let[n,r]=z(this._current,this._day,t),l=H(s),a=this._original.days[this._day]?.[t]!==i[t],h=y(s.time),u=l===void 0?"":`${ot(l).replace("\xB0","")} degrees`;return g`<li class="row ${a?"edited":""}" data-row=${t}>
      <div class="ctl time" role="group" aria-label="Time of ${h} setpoint">
        <button class="btn icon" aria-label="15 minutes earlier" ?disabled=${s.time<=n} @click=${()=>this._stepTime(t,-900)}>−</button>
        <span class="val num" role="spinbutton" tabindex="0" aria-label="Time" aria-valuemin=${n} aria-valuemax=${r} aria-valuenow=${s.time}
          aria-valuetext=${h} @keydown=${d=>this._spinKeys(d,"time",t)}>${h}</span>
        <button class="btn icon" aria-label="15 minutes later" ?disabled=${s.time>=r} @click=${()=>this._stepTime(t,900)}>+</button>
      </div>
      <div class="ctl temp" role="group" aria-label="Temperature at ${h}">
        <button class="btn icon" aria-label="Half a degree cooler" ?disabled=${s.type==="RANGE"} @click=${()=>this._stepTemp(t,-1)}>−</button>
        <span class="val num tempval" role="spinbutton" tabindex="0" aria-label="Temperature" aria-valuemin="9" aria-valuemax="32"
          aria-valuenow=${l??0} aria-valuetext=${u} title=${l!==void 0?`Stored: ${l}`:""}
          style="--sw:${$t(l)}" @keydown=${d=>this._spinKeys(d,"temp",t)}>${O(s)}</span>
        <button class="btn icon" aria-label="Half a degree warmer" ?disabled=${s.type==="RANGE"} @click=${()=>this._stepTemp(t,1)}>+</button>
      </div>
      <button class="btn icon del" aria-label="Delete ${h} setpoint" @click=${()=>this._delete(t)}>🗑</button>
    </li>`}_renderTimeline(t){let s=at(t,+this._day,1),i=R(t,this._day),n=new Map;return i.forEach((r,l)=>{let a=l>0?i[l-1].entry.time:-1/0,h=l<i.length-1?i[l+1].entry.time:1/0;n.set(r.key,r.entry.time-a>=re&&h-r.entry.time>=re)}),g`<section class="timeline" aria-label="Timeline for ${b[+this._day]}">
      <div class="tl-scroll">
        <div class="track" style="height:${24*M}px">
          ${Array.from({length:24},(r,l)=>g`<div class="hour num" style="top:${l*M}px" aria-hidden="true">${String(l).padStart(2,"0")}</div>`)}
          ${s.map(r=>{let l=r.day===this._day&&St(t.days[this._day]?.[r.key])&&r.start===r.entry.time,a=r.start/3600*M,h=Math.max((r.end-r.start)/3600*M,4),u=l&&this._original.days[this._day]?.[r.key]!==t.days[this._day][r.key];return g`<div class="block ${u?"edited":""}" style="top:${a}px;height:${h}px;--c:${$t(H(r.entry))}">
              <button class="block-btn num" ?disabled=${!l}
                aria-label=${l?`${y(r.start)}, ${O(r.entry)}. Edit`:`Carried over: ${O(r.entry)}`}
                @click=${()=>{l&&(this._sheetKey=r.key,this.updateComplete.then(()=>this._dlg("entry").showModal()))}}>
                <span class="b-time">${y(r.start)}</span><span class="b-temp">${O(r.entry)}</span>
              </button>
              ${l&&n.get(r.key)?g`<div class="handle" aria-hidden="true"
                @pointerdown=${d=>this._onHandleDown(d,r.key)}
                @pointermove=${this._onHandleMove}
                @pointerup=${d=>this._onHandleUp(d)}
                @pointercancel=${d=>this._onHandleUp(d,!0)}
                @lostpointercapture=${d=>this._onHandleUp(d,!0)}><span class="grip"></span><span class="bubble num"></span></div>`:p}
            </div>`})}
        </div>
      </div>
    </section>`}_renderEntrySheet(t){let s=this._sheetKey,i=s?t.days[this._day]?.[s]:void 0;return g`<dialog data-name="entry" class="entry" aria-labelledby="entry-ttl"
      @close=${()=>{let n=this._sheetKey;this._sheetKey=null,n&&this.renderRoot.querySelector(`.block-btn[aria-label^="${i?y(i.time):""}"]`)?.focus()}}>
      ${i&&s?g`<h3 id="entry-ttl">${b[+this._day]} · ${y(i.time)}</h3>
        <ol class="list single">${this._renderRow(s,i,t.days[this._day])}</ol>
        <p class="err" role="alert">${this._error}</p>
        <div class="entry-actions"><button class="btn primary" @click=${()=>this._dlg("entry").close()}>Done</button></div>`:p}
    </dialog>`}_renderReview(){let t=this._review,s=p;if(t?.state==="loading")s=g`<p role="status">Asking Home Assistant to prepare the request…</p>`;else if(t?.state==="error")s=g`<p class="err" role="alert">Preview failed: ${t.message}</p>`;else if(t?.state==="done"){let i=t.result??{};if(i.stale)s=g`<p class="warn" role="status">The schedule on the thermostat changed since you started editing. Nothing was applied or sent.</p>
          <div class="entry-actions"><button class="btn primary" @click=${this._startOver}>Start over from the latest schedule</button></div>`;else{let n=[...i.changed_entries??[]].sort(),r=JSON.stringify(n)===JSON.stringify(t.localKeys),l=i.would_send?.body??"";try{l=JSON.stringify(JSON.parse(l),null,1)}catch{}s=g`
          <p class="ok" role="status"><strong>Preview only: nothing was sent to the thermostat.</strong> Writing is not enabled in this version.</p>
          <h4>${t.changes.length} change${t.changes.length===1?"":"s"}</h4>
          <ol class="diff num">${t.changes.map(a=>g`<li class=${a.kind}>${a.text}</li>`)}</ol>
          <p class=${r?"ok small":"warn small"}>${r?`Every other entry is byte-identical to the current schedule (${n.length} entr${n.length===1?"y":"ies"} changed).`:`Check failed: the integration reports changes to ${n.join(", ")||"nothing"}, but you edited ${t.localKeys.join(", ")}.`}</p>
          <details>
            <summary>Request that would be sent</summary>
            <p class="small num">${i.would_send?.method} ${i.would_send?.path} · ${i.would_send_bytes} bytes · sha256 ${String(i.would_send_sha256).slice(0,12)}…</p>
            <pre>${l}</pre>
          </details>`}}return g`<dialog data-name="review" class="review" aria-labelledby="review-ttl">
      <h3 id="review-ttl" tabindex="-1">Review changes</h3>
      ${s}
      <div class="entry-actions"><button class="btn" @click=${()=>this._dlg("review").close()}>Back to editing</button></div>
    </dialog>`}static{this.styles=[ie,j`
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
    `]}};customElements.get("nle-schedule-editor")||customElements.define("nle-schedule-editor",vt);export{vt as NleScheduleEditor};
