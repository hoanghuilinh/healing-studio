/* eslint-disable */
// @ts-nocheck
// Kasane (the original calls it Bokashi), from Gradient Builder (feralui.dev/gradients), by Linh
// and Sarthak Navalekar. The original repository was lost; this is the original drawing code
// recovered from the site's production bundle (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026),
// kept exactly as it was, so pictures match the original pixel for pixel. Names are the bundle's
// own; see kasane.ts for a typed entry point. Do not reformat or "tidy" the maths: compare against
// the original first.
// Ft
const Ft=(e,t,s=0,o=100)=>typeof e=="number"&&Number.isFinite(e)?Math.min(o,Math.max(s,e)):t;

// Us
const Us={blend:85,hand:20,tooth:24,tilt:0,curve:0,melt:0,shift:0,glow:0,vivid:0,grit:0};

// ls
const ls=e=>({blend:Ft(e==null?void 0:e.blend,Us.blend),hand:Ft(e==null?void 0:e.hand,Us.hand),tooth:Ft(e==null?void 0:e.tooth,Us.tooth),tilt:Ft(e==null?void 0:e.tilt,Us.tilt,-90,90),curve:Ft(e==null?void 0:e.curve,Us.curve,-100,100),melt:Ft(e==null?void 0:e.melt,Us.melt,-100,100),shift:Ft(e==null?void 0:e.shift,Us.shift,-100,100),glow:Ft(e==null?void 0:e.glow,Us.glow),vivid:Ft(e==null?void 0:e.vivid,Us.vivid,-100,100),grit:Ft(e==null?void 0:e.grit,Us.grit)});

// u4
const u4=(e,t,s)=>[e[0]+(t[0]-e[0])*s,e[1]+(t[1]-e[1])*s,e[2]+(t[2]-e[2])*s];

// iF
function iF(e,t){const s=e.length;let o=e;if(t.shift!==0){const a=Math.round(t.shift/100*.3*s);o=o.map((i,l)=>e[Math.min(s-1,Math.max(0,l+a))])}if(t.glow>0){const a=t.glow/100;let i=0;for(let h=1;h<s;h++)o[h][0]>o[i][0]&&(i=h);const l=o[i],d=[Math.min(1,l[0]+.06*a),l[1]*.85,l[2]*.85],r=.06+.3*a;o=o.map((h,u)=>{const f=(u-i)/s,p=.9*a*Math.exp(-(f*f)/(r*r));return p<.002?h:u4(h,d,p)})}if(t.vivid!==0){const a=t.vivid>0?1+.6*(t.vivid/100):1+.75*(t.vivid/100);o=o.map(i=>[i[0],i[1]*a,i[2]*a])}return o}

// st
function st(e){const t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255]}

// h0
function h0(e,t,s,o){const a=Math.cbrt(.4122214708*e+.5363325363*t+.0514459929*s),i=Math.cbrt(.2119034982*e+.6806995451*t+.1073969566*s),l=Math.cbrt(.0883024619*e+.2817188376*t+.6299787005*s);return o[0]=.2104542553*a+.793617785*i-.0040720468*l,o[1]=1.9779984951*a-2.428592205*i+.4505937099*l,o[2]=.0259040371*a+.7827717662*i-.808675766*l,o}

// qt
function qt(e){const[t,s,o]=st(e).map(a=>{const i=a/255;return i<=.04045?i/12.92:Math.pow((i+.055)/1.055,2.4)});return h0(t,s,o,[0,0,0])}

// Kt
function Kt(e){return Array.from({length:Math.max(0,e-1)},(t,s)=>(s+1)/e)}

// un
function un(e,t){return[0,...t&&t.length===e-1?t:Kt(e),1]}

// Ie
function Ie(e){return e<0?0:e>1?1:e}

// qs
const qs=1024;

// rF
function rF(e,t,s,o=0){const a=Math.max(1,e.length),i=e.map(qt),l=un(a,t),d=i.map((F,E)=>(l[E]+l[E+1])/2),r=Ie(s/100),h=9*Math.pow(1-r,1.6),u=Math.pow(2,o/100),f=F=>{const E=u===1?F:Math.pow(F,u);return h<.05?E:.5+.5*Math.tanh(h*(E-.5))/Math.tanh(h/2)},p=[];for(let F=0;F<qs;F++){const E=(F+.5)/qs;if(a===1||E<=d[0]){p.push(i[0]);continue}if(E>=d[a-1]){p.push(i[a-1]);continue}let j=0;for(;j<a-2&&E>=d[j+1];)j++;const O=(E-d[j])/Math.max(1e-4,d[j+1]-d[j]);p.push(u4(i[j],i[j+1],f(O)))}const g=qs*.03*r;if(g<.5)return p;const m=Math.ceil(g*3),C=[];let x=0;for(let F=-m;F<=m;F++){const E=Math.exp(-(F*F)/(2*g*g));C.push(E),x+=E}return p.map((F,E)=>{const j=[0,0,0];for(let O=-m;O<=m;O++){const T=p[Math.min(qs-1,Math.max(0,E+O))],y=C[O+m]/x;j[0]+=T[0]*y,j[1]+=T[1]*y,j[2]+=T[2]*y}return j})}

// Mo
function Mo(e,t,s){const o=Math.pow(e+.3963377774*t+.2158037573*s,3),a=Math.pow(e-.1055613458*t-.0638541728*s,3),i=Math.pow(e-.0894841775*t-1.291485548*s,3);return[4.0767416621*o-3.3077115913*a+.2309699292*i,-1.2684380046*o+2.6097574011*a-.3413193965*i,-.0041960863*o-.7034186147*a+1.707614701*i].map(d=>{const r=d<=.0031308?d*12.92:1.055*Math.pow(Math.max(0,d),.4166666666666667)-.055;return Math.min(255,Math.max(0,Math.round(r*255)))})}

// i7
function i7(e,t,s,o,a){const i=Math.pow(e+.3963377774*t+.2158037573*s,3),l=Math.pow(e-.1055613458*t-.0638541728*s,3),d=Math.pow(e-.0894841775*t-1.291485548*s,3),r=[4.0767416621*i-3.3077115913*l+.2309699292*d,-1.2684380046*i+2.6097574011*l-.3413193965*d,-.0041960863*i-.7034186147*l+1.707614701*d];for(let h=0;h<3;h++){const u=r[h],f=u<=.0031308?u*12.92:1.055*Math.pow(Math.max(0,u),1/2.4)-.055;o[a+h]=Math.min(1,Math.max(0,f))}}

// Hd
function Hd(e,t,s,o=!1){const a=ls(s),i=iF(rF(e,t,a.blend,a.melt),a),l=new Uint8ClampedArray(qs*3),d=new Float32Array(qs),r=o?new Float32Array(qs*3):void 0;for(let h=0;h<qs;h++){const u=i[h],[f,p,g]=Mo(u[0],u[1],u[2]);l[h*3]=f,l[h*3+1]=p,l[h*3+2]=g,r&&i7(u[0],u[1],u[2],r,h*3),d[h]=1-Ie(u[0])}return{lut:l,srgb:r,dark:d,hand:a.hand/100,tooth:a.tooth/100,tilt:a.tilt*Math.PI/180,curve:a.curve/100,grit:a.grit/100}}

// Os
const Os=e=>e-Math.floor(e);

// nr
function nr(e,t){let s=Os(e*.3183099)+.1,o=Os(t*.3678794)+.1;const a=s*(s+19.19)+o*(o+19.19);return s+=a,o+=a,Os(s*o)}

// Yd
function Yd(e,t){const s=Math.floor(e),o=Math.floor(t),a=e-s,i=t-o,l=nr(s,o),d=nr(s+1,o),r=nr(s,o+1),h=nr(s+1,o+1),u=a*a*(3-2*a),f=i*i*(3-2*i),p=l+(d-l)*u,g=r+(h-r)*u;return p+(g-p)*f}

// f4
function f4(e,t){const s=t.hand>0?new Float32Array(e):null;if(s)for(let o=0;o<e;o++)s[o]=(Yd((o+.5)/e*2.5+7,.3)-.5)*2*t.hand*.05;return{drift:s,sinT:Math.sin(t.tilt),cosT:Math.cos(t.tilt),moving:!!s||t.tilt!==0||t.curve!==0}}

// Mu
const Mu=new WeakMap;

// ro
function ro(e,t,s){let o=Mu.get(e);return(!o||o.width!==t||o.height!==s)&&(o=e.createImageData(t,s),Mu.set(e,o)),o}

// P1
const P1=e=>Math.min(qs-1,Math.max(0,Math.round(e*qs-.5)));

// p4
function p4(e,t,s,o,a,i){const l=(t+.5)/o;if(!i.moving)return l;const d=(e+.5)/s;let r=a.tilt===0?l:.5+((t+.5-o/2)*i.cosT+(e+.5-s/2)*i.sinT)/o;return a.curve!==0&&(r+=a.curve*.3*(4*(d-.5)*(d-.5)-.5)),i.drift&&(r+=i.drift[e]+(Yd(d*4+3,l*5+11)-.5)*2*a.hand*.02),r}

// g4
function g4(e,t,s,o,a=0){const i=s*(.05+.145*o)*255;if(a>0){const l=1+3*a;return(nr(Math.floor(e/l)+.5,Math.floor(t/l)+.5)-.5)*2*i}return(nr(e+.5,t+.5)-.5)*2*i}

// Wd
function Wd(e,t,s,o,a,i,l=!1){const d=Hd(o,a,i),{lut:r,dark:h}=d,u=l?0:d.tooth,f=f4(t,d),p=ro(e,t,s),g=p.data;for(let m=0;m<s;m++){const C=P1((m+.5)/s);for(let x=0;x<t;x++){const F=f.moving?P1(p4(x,m,t,s,d,f)):C,E=F*3;let j=r[E],O=r[E+1],T=r[E+2];if(u>0){const S=g4(x,m,u,h[F],d.grit);j+=S,O+=S,T+=S}const y=(m*t+x)*4;g[y]=j,g[y+1]=O,g[y+2]=T,g[y+3]=255}}e.putImageData(p,0,0)}
export { Wd as paintKasane, ls as kasaneNorm, Us as KASANE_DEFAULTS };
