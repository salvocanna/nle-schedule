var ke=Object.defineProperty;var Ae=(r,s,t)=>s in r?ke(r,s,{enumerable:!0,configurable:!0,writable:!0,value:t}):r[s]=t;var y=(r,s,t)=>Ae(r,typeof s!="symbol"?s+"":s,t);var at=globalThis,lt=at.ShadowRoot&&(at.ShadyCSS===void 0||at.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,St=Symbol(),qt=new WeakMap,tt=class{constructor(s,t,e){if(this._$cssResult$=!0,e!==St)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=s,this.t=t}get styleSheet(){let s=this.o,t=this.t;if(lt&&s===void 0){let e=t!==void 0&&t.length===1;e&&(s=qt.get(t)),s===void 0&&((this.o=s=new CSSStyleSheet).replaceSync(this.cssText),e&&qt.set(t,s))}return s}toString(){return this.cssText}},Bt=r=>new tt(typeof r=="string"?r:r+"",void 0,St),Et=(r,...s)=>{let t=r.length===1?r[0]:s.reduce((e,i,n)=>e+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[n+1],r[0]);return new tt(t,r,St)},Wt=(r,s)=>{if(lt)r.adoptedStyleSheets=s.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of s){let e=document.createElement("style"),i=at.litNonce;i!==void 0&&e.setAttribute("nonce",i),e.textContent=t.cssText,r.appendChild(e)}},Tt=lt?r=>r:r=>r instanceof CSSStyleSheet?(s=>{let t="";for(let e of s.cssRules)t+=e.cssText;return Bt(t)})(r):r;var{is:Se,defineProperty:Ee,getOwnPropertyDescriptor:Te,getOwnPropertyNames:Me,getOwnPropertySymbols:Pe,getPrototypeOf:Ce}=Object,pt=globalThis,Yt=pt.trustedTypes,Oe=Yt?Yt.emptyScript:"",De=pt.reactiveElementPolyfillSupport,et=(r,s)=>r,Mt={toAttribute(r,s){switch(s){case Boolean:r=r?Oe:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,s){let t=r;switch(s){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},Vt=(r,s)=>!Se(r,s),Ft={attribute:!0,type:String,converter:Mt,reflect:!1,useDefault:!1,hasChanged:Vt};Symbol.metadata??=Symbol("metadata"),pt.litPropertyMetadata??=new WeakMap;var P=class extends HTMLElement{static addInitializer(s){this._$Ei(),(this.l??=[]).push(s)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(s,t=Ft){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(s)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(s,t),!t.noAccessor){let e=Symbol(),i=this.getPropertyDescriptor(s,e,t);i!==void 0&&Ee(this.prototype,s,i)}}static getPropertyDescriptor(s,t,e){let{get:i,set:n}=Te(this.prototype,s)??{get(){return this[t]},set(o){this[t]=o}};return{get:i,set(o){let l=i?.call(this);n?.call(this,o),this.requestUpdate(s,l,e)},configurable:!0,enumerable:!0}}static getPropertyOptions(s){return this.elementProperties.get(s)??Ft}static _$Ei(){if(this.hasOwnProperty(et("elementProperties")))return;let s=Ce(this);s.finalize(),s.l!==void 0&&(this.l=[...s.l]),this.elementProperties=new Map(s.elementProperties)}static finalize(){if(this.hasOwnProperty(et("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(et("properties"))){let t=this.properties,e=[...Me(t),...Pe(t)];for(let i of e)this.createProperty(i,t[i])}let s=this[Symbol.metadata];if(s!==null){let t=litPropertyMetadata.get(s);if(t!==void 0)for(let[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(let[t,e]of this.elementProperties){let i=this._$Eu(t,e);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(s){let t=[];if(Array.isArray(s)){let e=new Set(s.flat(1/0).reverse());for(let i of e)t.unshift(Tt(i))}else s!==void 0&&t.push(Tt(s));return t}static _$Eu(s,t){let e=t.attribute;return e===!1?void 0:typeof e=="string"?e:typeof s=="string"?s.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(s=>this.enableUpdating=s),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(s=>s(this))}addController(s){(this._$EO??=new Set).add(s),this.renderRoot!==void 0&&this.isConnected&&s.hostConnected?.()}removeController(s){this._$EO?.delete(s)}_$E_(){let s=new Map,t=this.constructor.elementProperties;for(let e of t.keys())this.hasOwnProperty(e)&&(s.set(e,this[e]),delete this[e]);s.size>0&&(this._$Ep=s)}createRenderRoot(){let s=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Wt(s,this.constructor.elementStyles),s}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(s=>s.hostConnected?.())}enableUpdating(s){}disconnectedCallback(){this._$EO?.forEach(s=>s.hostDisconnected?.())}attributeChangedCallback(s,t,e){this._$AK(s,e)}_$ET(s,t){let e=this.constructor.elementProperties.get(s),i=this.constructor._$Eu(s,e);if(i!==void 0&&e.reflect===!0){let n=(e.converter?.toAttribute!==void 0?e.converter:Mt).toAttribute(t,e.type);this._$Em=s,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(s,t){let e=this.constructor,i=e._$Eh.get(s);if(i!==void 0&&this._$Em!==i){let n=e.getPropertyOptions(i),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:Mt;this._$Em=i;let l=o.fromAttribute(t,n.type);this[i]=l??this._$Ej?.get(i)??l,this._$Em=null}}requestUpdate(s,t,e,i=!1,n){if(s!==void 0){let o=this.constructor;if(i===!1&&(n=this[s]),e??=o.getPropertyOptions(s),!((e.hasChanged??Vt)(n,t)||e.useDefault&&e.reflect&&n===this._$Ej?.get(s)&&!this.hasAttribute(o._$Eu(s,e))))return;this.C(s,t,e)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(s,t,{useDefault:e,reflect:i,wrapped:n},o){e&&!(this._$Ej??=new Map).has(s)&&(this._$Ej.set(s,o??t??this[s]),n!==!0||o!==void 0)||(this._$AL.has(s)||(this.hasUpdated||e||(t=void 0),this._$AL.set(s,t)),i===!0&&this._$Em!==s&&(this._$Eq??=new Set).add(s))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let s=this.scheduleUpdate();return s!=null&&await s,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[i,n]of e){let{wrapped:o}=n,l=this[i];o!==!0||this._$AL.has(i)||l===void 0||this.C(i,void 0,n,l)}}let s=!1,t=this._$AL;try{s=this.shouldUpdate(t),s?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(e){throw s=!1,this._$EM(),e}s&&this._$AE(t)}willUpdate(s){}_$AE(s){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(s)),this.updated(s)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(s){return!0}update(s){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(s){}firstUpdated(s){}};P.elementStyles=[],P.shadowRootOptions={mode:"open"},P[et("elementProperties")]=new Map,P[et("finalized")]=new Map,De?.({ReactiveElement:P}),(pt.reactiveElementVersions??=[]).push("2.1.2");var Ct=globalThis,Xt=r=>r,ht=Ct.trustedTypes,Kt=ht?ht.createPolicy("lit-html",{createHTML:r=>r}):void 0,Ot="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,Dt="?"+C,Ue=`<${Dt}>`,j=document,it=()=>j.createComment(""),nt=r=>r===null||typeof r!="object"&&typeof r!="function",Ut=Array.isArray,ee=r=>Ut(r)||typeof r?.[Symbol.iterator]=="function",Pt=`[ 	
\f\r]`,st=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Gt=/-->/g,Zt=/>/g,z=RegExp(`>|${Pt}(?:([^\\s"'>=/]+)(${Pt}*=${Pt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Jt=/'/g,Qt=/"/g,se=/^(?:script|style|textarea|title)$/i,Nt=r=>(s,...t)=>({_$litType$:r,strings:s,values:t}),v=Nt(1),W=Nt(2),Xe=Nt(3),O=Symbol.for("lit-noChange"),f=Symbol.for("lit-nothing"),te=new WeakMap,I=j.createTreeWalker(j,129);function ie(r,s){if(!Ut(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Kt!==void 0?Kt.createHTML(s):s}var ne=(r,s)=>{let t=r.length-1,e=[],i,n=s===2?"<svg>":s===3?"<math>":"",o=st;for(let l=0;l<t;l++){let a=r[l],p,d,h=-1,u=0;for(;u<a.length&&(o.lastIndex=u,d=o.exec(a),d!==null);)u=o.lastIndex,o===st?d[1]==="!--"?o=Gt:d[1]!==void 0?o=Zt:d[2]!==void 0?(se.test(d[2])&&(i=RegExp("</"+d[2],"g")),o=z):d[3]!==void 0&&(o=z):o===z?d[0]===">"?(o=i??st,h=-1):d[1]===void 0?h=-2:(h=o.lastIndex-d[2].length,p=d[1],o=d[3]===void 0?z:d[3]==='"'?Qt:Jt):o===Qt||o===Jt?o=z:o===Gt||o===Zt?o=st:(o=z,i=void 0);let c=o===z&&r[l+1].startsWith("/>")?" ":"";n+=o===st?a+Ue:h>=0?(e.push(p),a.slice(0,h)+Ot+a.slice(h)+C+c):a+C+(h===-2?l:c)}return[ie(r,n+(r[t]||"<?>")+(s===2?"</svg>":s===3?"</math>":"")),e]},rt=class r{constructor({strings:s,_$litType$:t},e){let i;this.parts=[];let n=0,o=0,l=s.length-1,a=this.parts,[p,d]=ne(s,t);if(this.el=r.createElement(p,e),I.currentNode=this.el.content,t===2||t===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=I.nextNode())!==null&&a.length<l;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(Ot)){let u=d[o++],c=i.getAttribute(h).split(C),b=/([.?@])?(.*)/.exec(u);a.push({type:1,index:n,name:b[2],strings:c,ctor:b[1]==="."?ct:b[1]==="?"?ut:b[1]==="@"?mt:B}),i.removeAttribute(h)}else h.startsWith(C)&&(a.push({type:6,index:n}),i.removeAttribute(h));if(se.test(i.tagName)){let h=i.textContent.split(C),u=h.length-1;if(u>0){i.textContent=ht?ht.emptyScript:"";for(let c=0;c<u;c++)i.append(h[c],it()),I.nextNode(),a.push({type:2,index:++n});i.append(h[u],it())}}}else if(i.nodeType===8)if(i.data===Dt)a.push({type:2,index:n});else{let h=-1;for(;(h=i.data.indexOf(C,h+1))!==-1;)a.push({type:7,index:n}),h+=C.length-1}n++}}static createElement(s,t){let e=j.createElement("template");return e.innerHTML=s,e}};function q(r,s,t=r,e){if(s===O)return s;let i=e!==void 0?t._$Co?.[e]:t._$Cl,n=nt(s)?void 0:s._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(r),i._$AT(r,t,e)),e!==void 0?(t._$Co??=[])[e]=i:t._$Cl=i),i!==void 0&&(s=q(r,i._$AS(r,s.values),i,e)),s}var dt=class{constructor(s,t){this._$AV=[],this._$AN=void 0,this._$AD=s,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(s){let{el:{content:t},parts:e}=this._$AD,i=(s?.creationScope??j).importNode(t,!0);I.currentNode=i;let n=I.nextNode(),o=0,l=0,a=e[0];for(;a!==void 0;){if(o===a.index){let p;a.type===2?p=new X(n,n.nextSibling,this,s):a.type===1?p=new a.ctor(n,a.name,a.strings,this,s):a.type===6&&(p=new ft(n,this,s)),this._$AV.push(p),a=e[++l]}o!==a?.index&&(n=I.nextNode(),o++)}return I.currentNode=j,i}p(s){let t=0;for(let e of this._$AV)e!==void 0&&(e.strings!==void 0?(e._$AI(s,e,t),t+=e.strings.length-2):e._$AI(s[t])),t++}},X=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(s,t,e,i){this.type=2,this._$AH=f,this._$AN=void 0,this._$AA=s,this._$AB=t,this._$AM=e,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let s=this._$AA.parentNode,t=this._$AM;return t!==void 0&&s?.nodeType===11&&(s=t.parentNode),s}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(s,t=this){s=q(this,s,t),nt(s)?s===f||s==null||s===""?(this._$AH!==f&&this._$AR(),this._$AH=f):s!==this._$AH&&s!==O&&this._(s):s._$litType$!==void 0?this.$(s):s.nodeType!==void 0?this.T(s):ee(s)?this.k(s):this._(s)}O(s){return this._$AA.parentNode.insertBefore(s,this._$AB)}T(s){this._$AH!==s&&(this._$AR(),this._$AH=this.O(s))}_(s){this._$AH!==f&&nt(this._$AH)?this._$AA.nextSibling.data=s:this.T(j.createTextNode(s)),this._$AH=s}$(s){let{values:t,_$litType$:e}=s,i=typeof e=="number"?this._$AC(s):(e.el===void 0&&(e.el=rt.createElement(ie(e.h,e.h[0]),this.options)),e);if(this._$AH?._$AD===i)this._$AH.p(t);else{let n=new dt(i,this),o=n.u(this.options);n.p(t),this.T(o),this._$AH=n}}_$AC(s){let t=te.get(s.strings);return t===void 0&&te.set(s.strings,t=new rt(s)),t}k(s){Ut(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,e,i=0;for(let n of s)i===t.length?t.push(e=new r(this.O(it()),this.O(it()),this,this.options)):e=t[i],e._$AI(n),i++;i<t.length&&(this._$AR(e&&e._$AB.nextSibling,i),t.length=i)}_$AR(s=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);s!==this._$AB;){let e=Xt(s).nextSibling;Xt(s).remove(),s=e}}setConnected(s){this._$AM===void 0&&(this._$Cv=s,this._$AP?.(s))}},B=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(s,t,e,i,n){this.type=1,this._$AH=f,this._$AN=void 0,this.element=s,this.name=t,this._$AM=i,this.options=n,e.length>2||e[0]!==""||e[1]!==""?(this._$AH=Array(e.length-1).fill(new String),this.strings=e):this._$AH=f}_$AI(s,t=this,e,i){let n=this.strings,o=!1;if(n===void 0)s=q(this,s,t,0),o=!nt(s)||s!==this._$AH&&s!==O,o&&(this._$AH=s);else{let l=s,a,p;for(s=n[0],a=0;a<n.length-1;a++)p=q(this,l[e+a],t,a),p===O&&(p=this._$AH[a]),o||=!nt(p)||p!==this._$AH[a],p===f?s=f:s!==f&&(s+=(p??"")+n[a+1]),this._$AH[a]=p}o&&!i&&this.j(s)}j(s){s===f?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,s??"")}},ct=class extends B{constructor(){super(...arguments),this.type=3}j(s){this.element[this.name]=s===f?void 0:s}},ut=class extends B{constructor(){super(...arguments),this.type=4}j(s){this.element.toggleAttribute(this.name,!!s&&s!==f)}},mt=class extends B{constructor(s,t,e,i,n){super(s,t,e,i,n),this.type=5}_$AI(s,t=this){if((s=q(this,s,t,0)??f)===O)return;let e=this._$AH,i=s===f&&e!==f||s.capture!==e.capture||s.once!==e.once||s.passive!==e.passive,n=s!==f&&(e===f||i);i&&this.element.removeEventListener(this.name,this,e),n&&this.element.addEventListener(this.name,this,s),this._$AH=s}handleEvent(s){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,s):this._$AH.handleEvent(s)}},ft=class{constructor(s,t,e){this.element=s,this.type=6,this._$AN=void 0,this._$AM=t,this.options=e}get _$AU(){return this._$AM._$AU}_$AI(s){q(this,s)}},re={M:Ot,P:C,A:Dt,C:1,L:ne,R:dt,D:ee,V:q,I:X,H:B,N:ut,U:mt,B:ct,F:ft},Ne=Ct.litHtmlPolyfillSupport;Ne?.(rt,X),(Ct.litHtmlVersions??=[]).push("3.3.3");var oe=(r,s,t)=>{let e=t?.renderBefore??s,i=e._$litPart$;if(i===void 0){let n=t?.renderBefore??null;e._$litPart$=i=new X(s.insertBefore(it(),n),n,void 0,t??{})}return i._$AI(r),i};var Rt=globalThis,U=class extends P{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let s=super.createRenderRoot();return this.renderOptions.renderBefore??=s.firstChild,s}update(s){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(s),this._$Do=oe(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return O}};U._$litElement$=!0,U.finalized=!0,Rt.litElementHydrateSupport?.({LitElement:U});var Re=Rt.litElementPolyfillSupport;Re?.({LitElement:U});(Rt.litElementVersions??=[]).push("4.2.2");var ae={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},le=r=>(...s)=>({_$litDirective$:r,values:s}),yt=class{constructor(s){}get _$AU(){return this._$AM._$AU}_$AT(s,t,e){this._$Ct=s,this._$AM=t,this._$Ci=e}_$AS(s,t){return this.update(s,t)}update(s,t){return this.render(...t)}};var{I:He}=re,pe=r=>r;var he=()=>document.createComment(""),K=(r,s,t)=>{let e=r._$AA.parentNode,i=s===void 0?r._$AB:s._$AA;if(t===void 0){let n=e.insertBefore(he(),i),o=e.insertBefore(he(),i);t=new He(n,o,r,r.options)}else{let n=t._$AB.nextSibling,o=t._$AM,l=o!==r;if(l){let a;t._$AQ?.(r),t._$AM=r,t._$AP!==void 0&&(a=r._$AU)!==o._$AU&&t._$AP(a)}if(n!==i||l){let a=t._$AA;for(;a!==n;){let p=pe(a).nextSibling;pe(e).insertBefore(a,i),a=p}}}return t},N=(r,s,t=r)=>(r._$AI(s,t),r),Le={},de=(r,s=Le)=>r._$AH=s,ce=r=>r._$AH,gt=r=>{r._$AR(),r._$AA.remove()};var ue=(r,s,t)=>{let e=new Map;for(let i=s;i<=t;i++)e.set(r[i],i);return e},me=le(class extends yt{constructor(r){if(super(r),r.type!==ae.CHILD)throw Error("repeat() can only be used in text expressions")}dt(r,s,t){let e;t===void 0?t=s:s!==void 0&&(e=s);let i=[],n=[],o=0;for(let l of r)i[o]=e?e(l,o):o,n[o]=t(l,o),o++;return{values:n,keys:i}}render(r,s,t){return this.dt(r,s,t).values}update(r,[s,t,e]){let i=ce(r),{values:n,keys:o}=this.dt(s,t,e);if(!Array.isArray(i))return this.ut=o,n;let l=this.ut??=[],a=[],p,d,h=0,u=i.length-1,c=0,b=n.length-1;for(;h<=u&&c<=b;)if(i[h]===null)h++;else if(i[u]===null)u--;else if(l[h]===o[c])a[c]=N(i[h],n[c]),h++,c++;else if(l[u]===o[b])a[b]=N(i[u],n[b]),u--,b--;else if(l[h]===o[b])a[b]=N(i[h],n[b]),K(r,a[b+1],i[h]),h++,b--;else if(l[u]===o[c])a[c]=N(i[u],n[c]),K(r,i[h],i[u]),u--,c++;else if(p===void 0&&(p=ue(o,c,b),d=ue(l,h,u)),p.has(l[h]))if(p.has(l[u])){let k=d.get(o[c]),L=k!==void 0?i[k]:null;if(L===null){let T=K(r,i[h]);N(T,n[c]),a[c]=T}else a[c]=N(L,n[c]),K(r,i[h],L),i[k]=null;c++}else gt(i[u]),u--;else gt(i[h]),h++;for(;c<=b;){let k=K(r,a[b+1]);N(k,n[c]),a[c++]=k}for(;h<=u;){let k=i[h++];k!==null&&gt(k)}return this.ut=o,de(r,a),O}});var H=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],ot=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],S=class extends Error{},Ht=r=>!!r&&r.entry_type!=="continuation";function x(r,s){let t=r.days?.[s]??{};return Object.entries(t).filter(([,e])=>Ht(e)).map(([e,i])=>({day:s,key:e,entry:i})).sort((e,i)=>e.entry.time-i.entry.time)}function R(r){if(typeof r.temp=="number")return r.temp;if(typeof r["temp-min"]=="number")return r["temp-min"]}function vt(r){let s=r*2,t=Math.floor(s),e=s-t,i;return Math.abs(e-.5)<1e-9?i=t%2===0?t:t+1:i=Math.round(s),i/2}function E(r){if(r===void 0)return"\u2013";let s=vt(r);return Number.isInteger(s)?`${s}\xB0`:`${s.toFixed(1)}\xB0`}function G(r){return r.type==="RANGE"&&typeof r["temp-min"]=="number"&&typeof r["temp-max"]=="number"?`${E(r["temp-min"])}\u2013${E(r["temp-max"])}`:E(R(r))}function g(r){let s=(r%86400+86400)%86400,t=Math.floor(s/3600),e=Math.floor(s%3600/60);return`${String(t).padStart(2,"0")}:${String(e).padStart(2,"0")}`}var ze=(r,s)=>Number(r)*86400+s;function J(r,s,t=7){let e=[];for(let p=0;p<7;p++)for(let d of x(r,String(p)))e.push({off:ze(String(p),d.entry.time),sp:d});if(!e.length)return[];e.sort((p,d)=>p.off-d.off);let i=7*86400,n=s*86400,o=n+t*86400,l=[];for(let p=-1;p*i<o+i;p++)for(let d of e)l.push({abs:d.off+p*i,sp:d.sp});let a=[];for(let p=0;p<l.length-1;p++){let d=l[p].abs,h=l[p+1].abs;if(h<=n||d>=o)continue;let u=Math.max(d,n),c=Math.min(h,o);a.push({day:l[p].sp.day,start:u-n,end:c-n,key:l[p].sp.key,entry:l[p].sp.entry})}return a}var fe=r=>Math.min(85500,Math.max(0,Math.round(r/900)*900)),Z=r=>Math.min(32,Math.max(9,Math.round(r/.5)*.5));function bt(r,s,t){let e=x(r,s),i=e.findIndex(l=>l.key===t),n=i>0?e[i-1].entry.time+900:0,o=i>=0&&i<e.length-1?e[i+1].entry.time-900:85500;return[n,o]}function Lt(r){let s=[],t=new Set;for(let[e,i]of Object.entries(r))Ht(i)&&((i.time%900!==0||i.time<0||i.time>=86400)&&s.push(`entry ${e}: time ${i.time} not a 15-minute step in a day`),t.has(i.time)&&s.push(`entry ${e}: duplicate time ${g(i.time)}`),t.add(i.time));return s}function Ie(r){let s=Object.keys(r).map(Number).filter(Number.isFinite);return String(s.length?Math.max(...s)+1:0)}function $t(r,s,t){let e=r.days?.[s.day];if(!/^[0-6]$/.test(s.day)||!e)throw new S(`unknown day ${s.day}`);let i;if(s.op==="add"){let o=s.time;if(o!==fe(o))throw new S("time must be a 15-minute step");if(x(r,s.day).some(p=>p.entry.time===o))throw new S(`a setpoint already exists at ${g(o)}`);let l=Z(s.temp),a=r.schedule_mode==="COOL"?"COOL":"HEAT";i={...e,[Ie(e)]:{entry_type:"setpoint",temp:l,time:o,type:a,...t}}}else{let o=e[s.key];if(!o)throw new S(`no entry ${s.key} on day ${s.day}`);if(!Ht(o))throw new S("continuation entries cannot be edited");if(s.op==="delete"){let{[s.key]:l,...a}=e;i=a}else if(s.op==="move"){let[l,a]=bt(r,s.day,s.key);if(s.time!==fe(s.time)||s.time<l||s.time>a)throw new S(`time must stay between ${g(l)} and ${g(a)}`);i={...e,[s.key]:{...o,time:s.time,...t}}}else{if(o.type==="RANGE")throw new S("editing RANGE setpoints is not supported yet");i={...e,[s.key]:{...o,temp:Z(s.temp),...t}}}}let n=Lt(i);if(n.length)throw new S(n.join("; "));return{...r,days:{...r.days,[s.day]:i}}}function zt(r,s,t){return s.reduce((e,i)=>$t(e,i,t),r)}function ye(r,s,t){let e=x(r,s),i=[];for(let n of t)if(n!==s){for(let o of x(r,n))i.push({op:"delete",day:n,key:o.key});for(let o of e){let l=R(o.entry);l!==void 0&&i.push({op:"add",day:n,time:o.entry.time,temp:l})}}return i}function ge(r,s){let t=[];for(let e=0;e<7;e++){let i=String(e),n=r.days?.[i]??{},o=s.days?.[i]??{};if(n===o)continue;let l=ot[e];for(let a of new Set([...Object.keys(n),...Object.keys(o)])){let p=n[a],d=o[a];if(p!==d){if(p&&!d)t.push({day:i,kind:"removed",key:a,before:p,text:`${l} \u2212 ${g(p.time)} ${G(p)}`});else if(!p&&d)t.push({day:i,kind:"added",key:a,after:d,text:`${l} + ${g(d.time)} ${G(d)}`});else if(p&&d&&JSON.stringify(p)!==JSON.stringify(d)){let h=[];p.time!==d.time?h.push(`${g(p.time)} \u2192 ${g(d.time)}`):h.push(g(p.time)),(G(p)!==G(d)||R(p)!==R(d))&&h.push(`${G(p)} \u2192 ${G(d)}`),t.push({day:i,kind:"changed",key:a,before:p,after:d,text:`${l} ${h.join(" ")}`})}}}}return t}var ve=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,xt=class{constructor(s){y(this,"onFrame",s);y(this,"m",new Map);y(this,"raf",0);y(this,"last",0);y(this,"tick",s=>{let t=globalThis.__motionScale??1,e=Math.min(.05,(s-this.last)/1e3)*t;this.last=s;let i=!1;for(let n of this.m.values()){if(n.v===n.to&&n.vel===0)continue;let o=Math.max(1,Math.ceil(e/.006)),l=e/o;for(let p=0;p<o;p++)n.vel+=(-n.k*(n.v-n.to)-n.c*n.vel)*l,n.v+=n.vel*l;let a=n.eps*Math.max(1,Math.abs(n.to));Math.abs(n.v-n.to)<a&&Math.abs(n.vel)<a*20?(n.v=n.to,n.vel=0):i=!0}this.raf=i?requestAnimationFrame(this.tick):0,this.onFrame()})}has(s){return this.m.has(s)}val(s,t=0){return this.m.get(s)?.v??t}target(s,t=0){return this.m.get(s)?.to??t}settled(s){let t=this.m.get(s);return!t||t.v===t.to&&t.vel===0}to(s,t,e=t,i=380,n=32,o=.002){let l=this.m.get(s);l||this.m.set(s,l={v:e,to:t,vel:0,k:i,c:n,eps:o}),l.to=t,l.k=i,l.c=n,ve()&&(l.v=t,l.vel=0),l.v!==l.to&&this.kick()}jump(s,t){let e=this.m.get(s);e?(e.v=e.to=t,e.vel=0):this.to(s,t)}drop(s){this.m.delete(s)}kick(){this.raf||(this.last=performance.now(),this.raf=requestAnimationFrame(this.tick))}};var wt={touched_at:0,touched_by:0,touched_tzo:0},je=26,qe=14,be=.65,$e=18,Y=[[12,[58,123,213]],[17,[122,167,217]],[19,[232,176,75]],[21,[240,138,60]],[24,[224,83,58]]];function F(r){if(r<=Y[0][0])return`rgb(${Y[0][1]})`;for(let s=1;s<Y.length;s++){let[t,e]=Y[s],[i,n]=Y[s-1];if(r<=t){let o=(r-i)/(t-i);return`rgb(${n.map((l,a)=>Math.round(l+(e[a]-l)*o))})`}}return`rgb(${Y[Y.length-1][1]})`}var D=(r,s)=>`${r}:${s}`,$=r=>vt(R(r)??0),V=r=>`${vt(r)} degrees`,M=(r,s,t)=>Math.min(t,Math.max(s,r)),_t=class extends U{constructor(){super(...arguments);y(this,"base",{days:{}});y(this,"live",{weekday:0,seconds:0});y(this,"preview",async()=>({}));y(this,"ops",[]);y(this,"marks",[]);y(this,"working",{days:{}});y(this,"open",null);y(this,"sel",null);y(this,"ghost",null);y(this,"drag",null);y(this,"copyTo",null);y(this,"sheet",!1);y(this,"previewOut",null);y(this,"error",null);y(this,"width",400);y(this,"said","");y(this,"dying",new Map);y(this,"sp",new xt(()=>this.frame()));y(this,"ro",new ResizeObserver(([t])=>{let e=Math.round(t.contentRect.width);e!==this.width&&(this.width=e,this.requestUpdate())}));y(this,"bg");y(this,"_hold",0)}connectedCallback(){super.connectedCallback(),this.ro.observe(this)}disconnectedCallback(){super.disconnectedCallback(),this.ro.disconnect()}setSchedule(t){this.base=t,this.ops=[],this.marks=[],this.recompute()}recompute(){this.working=zt(this.base,this.ops,wt),this.sync(),this.requestUpdate()}view(){if(this.drag?.op)try{return $t(this.working,this.drag.op,wt)}catch{}return this.working}push(t){try{$t(this.working,t,wt)}catch(i){let n=i instanceof S?i.message:String(i),o=/duplicate time (\d\d:\d\d)/.exec(n);return this.flash(o?`${H[Number(t.day)]} has two setpoints at ${o[1]}. Tap the doubled dot and keep one first.`:n),!1}let e=this.ops[this.ops.length-1];return e&&t.op!=="add"&&e.op===t.op&&t.op!=="delete"&&e.day===t.day&&"key"in e&&e.key===t.key?this.ops[this.ops.length-1]=t:(this.marks.push(this.ops.length),this.ops.push(t)),this.previewOut=null,this.recompute(),!0}flash(t){this.error=t,this.say(t),this.requestUpdate(),clearTimeout(this._ft),this._ft=window.setTimeout(()=>{this.error=null,this.requestUpdate()},3200)}say(t){this.said=this.said.endsWith("\u200B")?t:t+"\u200B"}frame(){for(let[t]of this.dying)this.sp.settled(`T${t}`)&&this.sp.settled(`O${t}`)&&this.dying.delete(t);this.requestUpdate()}sync(){if(this.open===null)return;let t=this.view(),e=String(this.open),i=[];for(let a of Object.keys(t.days))for(let p of x(t,a))i.push($(p.entry));let n=Math.floor(Math.min(...i))-1,o=Math.ceil(Math.max(...i))+1;o-n<6&&(o=n+6),this.sp.to("ylo",M(n,9,32),void 0,200,26),this.sp.to("yhi",M(o,9,32),void 0,200,26);let l=x(t,e);l.forEach((a,p)=>{let d=D(e,a.key),h=p>0?$(l[p-1].entry):$(a.entry);this.sp.to(`T${d}`,$(a.entry),h),this.sp.to(`X${d}`,a.entry.time,a.entry.time,420,34,5e-4)})}openDay(t,e){let i=this.open;if(this.open=t,this.sel=null,this.ghost=null,this.copyTo=null,t!==null){if(i===null&&this.sp.to("unfold",1,0,170,17,.001),i!==null&&e!==void 0){let n=x(this.working,String(i));x(this.working,String(t)).forEach((o,l)=>{let a=n[Math.min(l,n.length-1)],p=D(t,o.key);a&&(this.sp.drop(`T${p}`),this.sp.drop(`X${p}`),this.sp.to(`T${p}`,$(o.entry),$(a.entry)),this.sp.to(`X${p}`,o.entry.time,a.entry.time,300,30,5e-4))})}this.sp.to("vx0",0),this.sp.to("vx1",86400),this.sync(),this.say(`${H[t]} opened. ${x(this.working,String(t)).length} setpoints.`)}else this.sp.jump("unfold",0);this.requestUpdate()}get compact(){return this.width<460}get chartH(){return this.width<460?210:this.width<800?250:290}plot(){let o=Math.max(200,this.width-24),l=this.chartH,a=this.sp.val("vx0",0),p=this.sp.val("vx1",86400),d=this.sp.val("ylo",14),h=this.sp.val("yhi",24),u=this.sp.val("unfold",1),c=44+(l-44-24)/2;return{L:34,R:14,T:44,B:24,W:o,H:l,x:T=>34+(T-a)/(p-a)*(o-34-14),y:T=>c+(44+(h-T)/(h-d)*(l-44-24)-c)*u,tAt:T=>a+(T-34)/(o-34-14)*(p-a),vx0:a,vx1:p,ylo:d,yhi:h,plotW:o-34-14}}down(t,e,i){if(t.button>0)return;t.preventDefault(),t.stopPropagation();let n=t.currentTarget;n.setPointerCapture(t.pointerId);let o=this.working.days[e][i];this.ghost=null,this.drag={pid:t.pointerId,id:D(e,i),day:e,key:i,x0:t.clientX,y0:t.clientY,t0:o.time,temp0:$(o),gear:t.pointerType==="mouse"?qe:je,axis:null,step:0,at:performance.now(),op:null},n.focus({preventScroll:!0}),this.requestUpdate()}move(t){let e=this.drag;if(!e||t.pointerId!==e.pid)return;let i=t.clientX-e.x0,n=t.clientY-e.y0;if(!e.axis){if(Math.hypot(i,n)<9)return;e.axis=Math.abs(i)>Math.abs(n)*1.2?"time":"temp",e.axis==="time"&&this.zoomAround(e.t0),this.sel=e.id,this.ghost=null}let o=this.plot(),l=e.axis==="temp"?e.gear:o.plotW*900/(this.sp.target("vx1",86400)-this.sp.target("vx0",0)),a=e.axis==="temp"?-n/l:i/l,p=e.step;for(;a>p+be;)p++;for(;a<p-be;)p--;if(p===e.step&&e.op)return;let d=null;if(e.axis==="temp"){let h=Z(e.temp0+p*.5);p=(h-e.temp0)/.5,h!==e.temp0&&(d={op:"set_temp",day:e.day,key:e.key,temp:h}),p!==e.step&&this.say(V(h))}else{let[h,u]=bt(this.working,e.day,e.key),c=M(e.t0+p*900,h,u);p=(c-e.t0)/900,c!==e.t0&&(d={op:"move",day:e.day,key:e.key,time:c}),p!==e.step&&this.say(g(c)),this.followZoom(c)}p!==e.step&&navigator.vibrate?.(4),e.step=p,e.op=d,this.sync(),this.requestUpdate()}up(t,e=!1){let i=this.drag;if(!(!i||t.pointerId!==i.pid)){if(t.stopPropagation(),this.drag=null,this.zoomOut(),!i.axis&&!e)this.sel=this.sel===i.id?null:i.id;else if(i.op&&!e){this.sel=i.id,this.push(i.op);return}this.sync(),this.requestUpdate()}}zoomAround(t){let e=this.plot();if(e.plotW/96>=$e)return;let i=e.plotW/$e*900,n=M(t-i/2,0,86400-i);this.sp.to("vx0",n,void 0,260,30),this.sp.to("vx1",n+i,void 0,260,30)}followZoom(t){let e=this.sp.target("vx0",0),i=this.sp.target("vx1",86400),n=i-e,o=n*.18,l=e;t<e+o?l=t-o:t>i-o&&(l=t+o-n),l=M(l,0,86400-n),l!==e&&(this.sp.to("vx0",l,void 0,260,30),this.sp.to("vx1",l+n,void 0,260,30))}zoomOut(){this.sp.to("vx0",0,void 0,240,28),this.sp.to("vx1",86400,void 0,240,28)}bgDown(t){t.button>0||(this.bg={x:t.clientX,y:t.clientY,id:t.pointerId,t:performance.now()})}bgUp(t){let e=this.bg;if(this.bg=void 0,!e||e.id!==t.pointerId||this.open===null)return;let i=t.clientX-e.x,n=t.clientY-e.y;if(Math.abs(i)>60&&Math.abs(i)>2*Math.abs(n)){this.openDay((this.open+(i<0?1:6))%7,this.open);return}if(Math.hypot(i,n)>10)return;let o=this.plot(),l=t.currentTarget.getBoundingClientRect(),a=t.clientX-l.left;if(a<o.L||a>o.W-o.R)return;let p=M(Math.round(o.tAt(a)/900)*900,0,85500),d=String(this.open),h=x(this.working,d).find(u=>u.entry.time===p);h?(this.sel=D(d,h.key),this.ghost=null):(this.sel=null,this.ghost={time:p,temp:this.tempAt(this.open,p)},this.say(`New setpoint at ${g(p)}, ${V(this.ghost.temp)}. Press Add to keep it.`)),this.requestUpdate()}ghostInLongest(t){let e=J(this.working,t,1),i=e.reduce((o,l)=>l.end-l.start>o.end-o.start?l:o,e[0]),n=M(Math.round((i.start+i.end)/2/3600)*3600,0,85500);this.sel=null,this.ghost={time:n,temp:$(i.entry)},this.say(`New setpoint at ${g(n)}, ${V(this.ghost.temp)}. Adjust it, then press Add.`),this.requestUpdate()}tempAt(t,e){let i=J(this.working,t,1).find(n=>n.start<=e&&n.end>e);return i?$(i.entry):19}selected(){if(!this.sel)return null;let[t,e]=this.sel.split(":"),i=this.working.days[t]?.[e];return i?{day:t,key:e,entry:i}:null}nudgeTemp(t){if(this.ghost){this.ghost={...this.ghost,temp:Z(this.ghost.temp+t)},this.say(V(this.ghost.temp)),this.requestUpdate();return}let e=this.selected();if(!e)return;let i=Z($(e.entry)+t);this.push({op:"set_temp",day:e.day,key:e.key,temp:i})&&this.say(V(i))}nudgeTime(t){if(this.ghost){let l=M(this.ghost.time+t,0,85500);this.ghost={...this.ghost,time:l},this.say(g(l)),this.requestUpdate();return}let e=this.selected();if(!e)return;let[i,n]=bt(this.working,e.day,e.key),o=M(e.entry.time+t,i,n);if(o===e.entry.time)return this.flash(`Can't pass the neighbouring setpoint (${g(i)}\u2013${g(n)}).`);this.push({op:"move",day:e.day,key:e.key,time:o})&&this.say(g(o))}removeSp(t,e){let i=t&&e?{day:t,key:e,entry:this.working.days[t][e]}:this.selected();if(!i)return;let n=D(i.day,i.key),o=x(this.working,i.day),l=o.findIndex(p=>p.key===i.key),a=l>0?$(o[l-1].entry):this.tempAt(Number(i.day),0);this.push({op:"delete",day:i.day,key:i.key})&&(this.dying.set(n,{time:i.entry.time,temp:$(i.entry)}),this.sp.to(`T${n}`,a,$(i.entry)),this.sp.to(`O${n}`,0,1,200,28,.01),this.sel===n&&(this.sel=null),this.say(`Removed ${g(i.entry.time)}.`),this.requestUpdate())}addGhost(){if(!this.ghost||this.open===null)return;let t=String(this.open),e=this.working.days[t],i=Object.keys(e).map(Number).filter(Number.isFinite),n=String(i.length?Math.max(...i)+1:0),{time:o,temp:l}=this.ghost;this.push({op:"add",day:t,time:o,temp:l})&&(this.ghost=null,this.sel=D(t,n),this.say(`Added ${g(o)}, ${V(l)}.`))}undo(){this.ops.length=this.marks.pop()??0,this.previewOut=null,this.recompute(),this.say("Undone.")}discard(){this.ops=[],this.marks=[],this.sheet=!1,this.previewOut=null,this.recompute()}applyCopy(){if(this.open===null||!this.copyTo?.size)return;let t=n=>{if(n.op!=="delete")return 2;let o=this.working.days[n.day][n.key].time;return x(this.working,n.day).filter(l=>l.entry.time===o).length>1?0:1},e=ye(this.working,String(this.open),[...this.copyTo].map(String)).sort((n,o)=>Number(n.day)-Number(o.day)||t(n)-t(o));try{zt(this.working,e,wt)}catch(n){return this.flash(String(n.message))}this.marks.push(this.ops.length),this.ops.push(...e);let i=this.copyTo.size;this.copyTo=null,this.recompute(),this.say(`Copied to ${i} day${i>1?"s":""}.`)}async runPreview(){this.previewOut="\u2026",this.requestUpdate();try{this.previewOut=JSON.stringify(await this.preview(this.ops),null,2)}catch(t){this.previewOut=`Preview failed: ${t.message}`}this.requestUpdate()}dotKey(t,e,i){let n=D(e,i);this.sel=n,this.ghost=null;let o=t.shiftKey?4:1,l={ArrowUp:()=>this.nudgeTemp(.5),ArrowDown:()=>this.nudgeTemp(-.5),ArrowRight:()=>this.nudgeTime(900*o),ArrowLeft:()=>this.nudgeTime(-900*o),Delete:()=>this.removeSp(),Backspace:()=>this.removeSp(),Escape:()=>{this.sel=null,this.requestUpdate()}};l[t.key]&&(t.preventDefault(),l[t.key]())}hold(t){return{down:e=>{if(e.button>0)return;e.preventDefault(),t();let i=480,n=()=>{t(),i=Math.max(160,i*.8),this._hold=window.setTimeout(n,i)};this._hold=window.setTimeout(n,i)},stop:()=>clearTimeout(this._hold),key:e=>{(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),t())}}}changedDays(){return new Set(this.ops.map(t=>Number(t.day)))}conflict(t){return Lt(this.working.days[String(t)]??{}).length>0}render(){let t=this.changedDays(),e=this.live.weekday,i=`--chart-h:${this.chartH}px`;return v`
      <div class="card ${this.compact?"compact":""} ${this.open!==null?"is-open":""}" style=${i}>
        ${this.renderHeader()}
        <div class="week" role="list">
          ${[0,1,2,3,4,5,6].map(n=>this.renderRow(n,n===e,t.has(n)))}
        </div>
        ${this.renderInspector()} ${this.renderReview()}
        <div class="sr" aria-live="polite">${this.said}</div>
        <div class="toast ${this.error?"show":""}" role="status">${this.error??""}</div>
      </div>
    `}renderHeader(){let{room:t,target:e,override:i,weekday:n,seconds:o}=this.live,l=J(this.working,n,2),a=l.find(h=>h.start<=o&&h.end>o),p=l.find(h=>h.start>o),d=a?$(a.entry):void 0;return v`
      <header>
        <div class="now">
          <span class="big">${t!==void 0?`${t.toFixed(1)}\xB0`:"\u2013"}</span>
          <span class="lbl">in the room</span>
        </div>
        <div class="goal ${i?"ovr":""}">
          <span class="chip" style="--c:${F(e??d??19)}">
            ${i?"Held at":"Heating to"} <b>${E(e??d)}</b>
          </span>
          <span class="lbl">
            ${i?v`Manual override · schedule says ${E(d)}`:p?v`then ${E($(p.entry))} at ${g(p.start)}`:f}
          </span>
        </div>
      </header>
    `}renderRow(t,e,i){let n=this.open===t,o=J(this.working,t,1),l=this.width-24-52,a=this.open===null?44:n?44+this.chartH:14,p=this.conflict(t);return v`
      <div class="row ${n?"open":""} ${this.open!==null&&!n?"mini":""}" style="height:${a}px" role="listitem">
        <button
          class="rowbtn"
          aria-expanded=${n}
          aria-label="${H[t]}${i?", edited":""}${p?", has a conflict":""}. ${o.filter(d=>d.day===String(t)).map(d=>`${g(d.start)} ${E(R(d.entry))}`).join(", ")}"
          tabindex=${this.open!==null&&!n?-1:0}
          @click=${()=>this.openDay(n?null:t,this.open??void 0)}
        >
          <span class="dl">${this.compact?ot[t]:ot[t]}${i?v`<i class="dot"></i>`:f}${p?v`<i class="warn">!</i>`:f}</span>
          <span class="strip">
            ${o.map(d=>{let h=$(d.entry),u=(d.end-d.start)/86400*l;return v`<span class="blk" style="flex-grow:${d.end-d.start};background:${F(h)}"
                >${u>34&&this.open===null?E(h):""}</span
              >`})}
            ${e?v`<span class="nowline" style="left:${this.live.seconds/86400*100}%"></span>`:f}
          </span>
        </button>
        ${n?this.renderEditor(t):f}
      </div>
    `}renderEditor(t){let e=this.plot(),i=String(t),n=this.view(),o=x(n,i),l=J(n,t,1)[0],a=[];l&&l.day!==i&&a.push({t:0,c:$(l.entry),id:"carry"});for(let m of o){let _=D(i,m.key);a.push({t:this.sp.val(`X${_}`,m.entry.time),c:this.sp.val(`T${_}`,$(m.entry)),id:_})}for(let[m,_]of this.dying)m.startsWith(i+":")&&a.push({t:_.time,c:this.sp.val(`T${m}`,_.temp),id:m,dying:!0});if(a.sort((m,_)=>m.t-_.t),!a.length||a[0].t>0){let m=a[a.length-1];m&&a.unshift({t:0,c:m.c,id:"carry"})}let p=[];a.forEach((m,_)=>{let kt=e.x(Math.max(m.t,e.vx0-3600)),At=e.x(Math.min(_+1<a.length?a[_+1].t:86400,e.vx1+3600)),Q=e.y(m.c);p.push(`${_?"L":"M"}${kt.toFixed(1)},${Q.toFixed(1)}L${At.toFixed(1)},${Q.toFixed(1)}`)});let d=p.join(""),h=e.H-e.B,u=`${d}L${e.x(Math.min(86400,e.vx1+3600)).toFixed(1)},${h}L${e.x(Math.max(0,e.vx0-3600)).toFixed(1)},${h}Z`,c=a.flatMap((m,_)=>{let kt=M(e.x(m.t)/e.W,0,1),At=M(e.x(_+1<a.length?a[_+1].t:86400)/e.W,0,1),Q=F(m.c);return[W`<stop offset=${kt} stop-color=${Q}></stop>`,W`<stop offset=${At} stop-color=${Q}></stop>`]}),b=e.vx1-e.vx0,k=b<=4*3600?1800:b<=8*3600?3600:e.plotW<320?6*3600:3*3600,L=[];for(let m=Math.ceil(e.vx0/k)*k;m<=e.vx1;m+=k)L.push(m);let T=[];for(let m=Math.ceil(e.ylo);m<=e.yhi;m+=e.yhi-e.ylo>9?3:2)T.push(m);let xe=this.drag,we=t===this.live.weekday,_e=this.sp.val("unfold",1);return v`
      <div class="editor" style="opacity:${Math.min(1,_e*1.6)}">
        <div class="ehead">
          <button class="icon" aria-label="Previous day" @click=${()=>this.openDay((t+6)%7,t)}>‹</button>
          <h3>${H[t]}</h3>
          <button class="icon" aria-label="Next day" @click=${()=>this.openDay((t+1)%7,t)}>›</button>
          <span class="grow"></span>
          <button class="icon" aria-label="Close ${H[t]}" @click=${()=>this.openDay(null)}>✕</button>
        </div>
        <div
          class="plot"
          style="height:${e.H}px"
          @pointerdown=${this.bgDown}
          @pointerup=${this.bgUp}
          @pointercancel=${()=>this.bg=void 0}
        >
          <svg width=${e.W} height=${e.H} aria-hidden="true">
            <defs>
              <linearGradient id="g${t}" x1="0" x2=${e.W} y1="0" y2="0" gradientUnits="userSpaceOnUse">${c}</linearGradient>
              <clipPath id="c${t}"><rect x=${e.L} y="0" width=${e.plotW} height=${e.H}></rect></clipPath>
            </defs>
            ${L.map(m=>W`<line class="grid" x1=${e.x(m)} x2=${e.x(m)} y1=${e.T-6} y2=${h}></line>
                <text class="tick" x=${e.x(m)} y=${e.H-6} text-anchor=${m-e.vx0<b*.03?"start":e.vx1-m<b*.03?"end":"middle"}>${m>=86400?"24:00":g(m)}</text>`)}
            ${T.map(m=>W`<line class="grid h" x1=${e.L} x2=${e.W-e.R} y1=${e.y(m)} y2=${e.y(m)}></line>
                <text class="tick" x=${e.L-6} y=${e.y(m)+4} text-anchor="end">${m}°</text>`)}
            <g clip-path="url(#c${t})"><path d=${u} fill="url(#g${t})" class="area"></path>
            <path d=${d} stroke="url(#g${t})" class="line"></path></g>
            ${we&&this.live.seconds>=e.vx0&&this.live.seconds<=e.vx1?W`<line class="now" x1=${e.x(this.live.seconds)} x2=${e.x(this.live.seconds)} y1=${e.T-10} y2=${h}></line>
                 <text class="nowt" x=${e.x(this.live.seconds)+4} y=${e.T-2}>now</text>`:f}
            ${this.ghost?W`<line class="ghostl" x1=${e.x(this.ghost.time)} x2=${e.x(this.ghost.time)} y1=${e.y(this.ghost.temp)} y2=${h}></line>`:f}
          </svg>
          ${me(a.filter(m=>m.id!=="carry"),m=>m.id,m=>this.renderDot(m,e,i,xe))}
          ${this.ghost?v`<div class="dot ghost" style="left:${e.x(this.ghost.time)}px;top:${e.y(this.ghost.temp)}px"><span></span></div>`:f}
        </div>
      </div>
    `}renderDot(t,e,i,n){let o=t.id.split(":")[1],l=this.working.days[i]?.[o];if(t.dying||!l)return v`<div class="dot dying" style="left:${e.x(t.t)}px;top:${e.y(t.c)}px;--c:${F(t.c)};opacity:${this.sp.val(`O${t.id}`,0)}"><span></span></div>`;let a=n?.id===t.id,p=a&&n.op?.op==="set_temp"?n.op.temp:$(l),d=a&&n.op?.op==="move"?n.op.time:l.time,h=x(this.working,i).filter(c=>c.entry.time===l.time).length>1,u=["dot",this.sel===t.id?"sel":"",a?"drag":"",a&&n.axis?`ax-${n.axis}`:"",h?"twin":""].join(" ");return v`<button
      class=${u}
      style="left:${e.x(t.t)}px;top:${e.y(t.c)}px;--c:${F(p)}"
      role="slider"
      aria-roledescription="setpoint"
      aria-label="${g(d)}"
      aria-valuemin=${9}
      aria-valuemax=${32}
      aria-valuenow=${p}
      aria-valuetext="From ${g(d)}, ${V(p)}. Up and down change temperature, left and right move the time, Delete removes it."
      @pointerdown=${c=>this.down(c,i,o)}
      @pointermove=${this.move}
      @pointerup=${this.up}
      @pointercancel=${c=>this.up(c,!0)}
      @lostpointercapture=${c=>this.up(c,!0)}
      @keydown=${c=>this.dotKey(c,i,o)}
      @focus=${()=>{this.sel!==t.id&&!this.drag&&(this.sel=t.id,this.ghost=null,this.requestUpdate())}}
    >
      <span></span>
      <em class="bubble" aria-hidden="true"
        ><b>${E(p)}</b><small>${g(d)}</small></em
      >
    </button>`}renderInspector(){let t=this.open!==null,e=this.selected(),i=this.open??0,n=e?x(this.working,e.day).filter(u=>u.entry.time===e.entry.time):[],o=this.hold(()=>this.nudgeTemp(-.5)),l=this.hold(()=>this.nudgeTemp(.5)),a=this.hold(()=>this.nudgeTime(-900)),p=this.hold(()=>this.nudgeTime(900)),d=(u,c)=>v`
      <div class="steppers">
        <div class="stp" role="group" aria-label="Time">
          <button class="icon" aria-label="15 minutes earlier" @pointerdown=${a.down} @pointerup=${a.stop} @pointerleave=${a.stop} @pointercancel=${a.stop} @keydown=${a.key}>−</button>
          <span class="val">${g(c)}</span>
          <button class="icon" aria-label="15 minutes later" @pointerdown=${p.down} @pointerup=${p.stop} @pointerleave=${p.stop} @pointercancel=${p.stop} @keydown=${p.key}>+</button>
        </div>
        <div class="stp temp" role="group" aria-label="Temperature" style="--c:${F(u)}">
          <button class="icon" aria-label="Half a degree cooler" @pointerdown=${o.down} @pointerup=${o.stop} @pointerleave=${o.stop} @pointercancel=${o.stop} @keydown=${o.key}>−</button>
          <span class="val">${E(u)}</span>
          <button class="icon" aria-label="Half a degree warmer" @pointerdown=${l.down} @pointerup=${l.stop} @pointerleave=${l.stop} @pointercancel=${l.stop} @keydown=${l.key}>+</button>
        </div>
      </div>
    `,h;return this.ghost?h=v`<p class="hint">New setpoint</p>
        ${d(this.ghost.temp,this.ghost.time)}
        <div class="acts">
          <button class="pill" @click=${()=>(this.ghost=null,this.requestUpdate())}>Cancel</button>
          <button class="pill primary" @click=${this.addGhost}>Add</button>
        </div>`:e&&n.length>1?h=v`<p class="hint warnp">
          ${n.length} setpoints share ${g(e.entry.time)} on ${H[Number(e.day)]}. Keep one to edit this day.
        </p>
        <div class="acts">
          ${n.map(u=>v`<button class="pill" style="--c:${F($(u.entry))}" @click=${()=>{for(let c of n)c.key!==u.key&&this.removeSp(c.day,c.key);this.sel=D(u.day,u.key)}}>Keep ${E(R(u.entry))}</button>`)}
        </div>`:e?h=v`${d($(e.entry),e.entry.time)}
        <div class="acts">
          <button class="pill danger" @click=${()=>this.removeSp()}>Delete</button>
          <button class="pill" @click=${()=>(this.sel=null,this.requestUpdate())}>Done</button>
        </div>`:this.copyTo?h=v`<p class="hint">Copy ${H[i]} to…</p>
        <div class="days" role="group" aria-label="Target days">
          ${ot.map((u,c)=>c===i?f:v`<button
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
        </div>`,v`<div class="fold ${t?"in":""}"><div class="inspector">${t?h:f}</div></div>`}renderReview(){let t=this.ops.length,e=t?ge(this.base,this.working):[];return v`
      <div class="fold ${t?"in":""}">
        <div class="review ${this.sheet?"sheet":""}">
          <div class="bar">
            <span class="count">${e.length} change${e.length===1?"":"s"}</span>
            <span class="grow"></span>
            <button class="pill" @click=${this.undo} ?disabled=${!t}>Undo</button>
            <button class="pill primary" aria-expanded=${this.sheet} @click=${()=>(this.sheet=!this.sheet,this.requestUpdate())}>
              ${this.sheet?"Hide":"Review"}
            </button>
          </div>
          <div class="fold ${this.sheet?"in":""}">
            <div class="sheetbody">
              <ul>
                ${e.map(i=>v`<li class=${i.kind}>${i.text}</li>`)}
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
    `}};y(_t,"styles",Et`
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
  `);customElements.define("loupe-schedule-card",_t);export{_t as LoupeScheduleCard,F as heat};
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
