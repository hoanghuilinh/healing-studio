/* eslint-disable */
// @ts-nocheck
// Rang, from Gradient Builder (feralui.dev/gradients), by Linh and Sarthak Navalekar.
// The original repository was lost; this is the original drawing code recovered from the
// site's production bundle (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026), kept as it
// was so pictures match the original exactly. Names are the bundle's own; see rang.ts for
// a typed entry point. Do not reformat or "tidy" the maths: compare against the original first.
// One change from the bundle: Q1 makes an OffscreenCanvas when there is no document (Web Worker),
// so thumbnails drawn in a worker use the same WebGL2 path instead of the CPU fallback.
// ga
const ga=[{id:"lens",label:"Lens",face:0},{id:"drop",label:"Drop",face:0},{id:"drip",label:"Drip",face:0},{id:"wave",label:"Wave",face:0},{id:"ribbon",label:"Ribbon",face:0},{id:"eye",label:"Eye",face:0},{id:"aura",label:"Aura",face:0},{id:"pull",label:"Pull",face:0}];

// St
const St={form:"lens",size:50,tip:50,edge:35,light:0,dark:25,bend:50,ground:-58,split:58,calm:0,night:0,glow:0,grain:28,optics:0,turn:0,flow:0,swirl:0};

// Ft
const Ft=(e,t,s=0,o=100)=>typeof e=="number"&&Number.isFinite(e)?Math.min(o,Math.max(s,e)):t;

// Gn
const Gn=e=>({form:ga.some(t=>t.id===(e==null?void 0:e.form))?e==null?void 0:e.form:St.form,size:Ft(e==null?void 0:e.size,St.size),tip:Ft(e==null?void 0:e.tip,St.tip),edge:Ft(e==null?void 0:e.edge,St.edge),light:Ft(e==null?void 0:e.light,St.light,-180,180),dark:Ft(e==null?void 0:e.dark,St.dark),bend:Ft(e==null?void 0:e.bend,St.bend),ground:Ft(e==null?void 0:e.ground,St.ground,-180,180),split:Ft(e==null?void 0:e.split,St.split),calm:Ft(e==null?void 0:e.calm,St.calm),night:Ft(e==null?void 0:e.night,St.night),glow:Ft(e==null?void 0:e.glow,St.glow),grain:Ft(e==null?void 0:e.grain,St.grain),optics:Ft(e==null?void 0:e.optics,St.optics??0),turn:Ft(e==null?void 0:e.turn,St.turn??0,-180,180),flow:Ft(e==null?void 0:e.flow,St.flow??0),swirl:Ft(e==null?void 0:e.swirl,St.swirl??0)});

// sr
const sr={sd:0,u:0,du:0};

// fF
function fF(e,t){const s=.5+t/2,o=-t/(2+t),a=1/(Math.pow(1-o,s)*Math.sqrt(1+o)),i=1-2*Math.min(1,Math.max(0,e)),l=Math.max(1e-6,1-i),d=Math.max(1e-6,1+i),r=Math.pow(l,s)*Math.sqrt(d)*a,h=(-s*Math.pow(l,s-1)*Math.sqrt(d)+.5*Math.pow(l,s)/Math.sqrt(d))*a;return[r,-2*h]}

// pF
function pF(e,t,s,o,a,i,l,d=0){const r=a-o,h=(t-o)/r;if(h<0)return Math.hypot(e-s-d,t-o);const u=1-Math.min(1,h),f=d*u*u,p=-2*d*u/r,[g,m]=fF(h,l),C=e-s-f,x=Math.abs(C)-i*g,E=-(C<0?-1:1)*p-i*m/r;return x/Math.sqrt(1+E*E)}

// C4
function C4(e,t,s){const o=t/2,a=o,i=Math.max(0,ga.findIndex(S=>S.id===e.form)),l=ga[i].face,d=(e.light+l)*Math.PI/180,r=Math.sin(d),h=Math.cos(d),u=Math.abs(r)*o+Math.abs(h)*s/2,f=Math.max(1,Math.abs(h)*o+Math.abs(r)*s/2),p=-u+e.dark/100*.4*2*u,g=u-.08*2*u,m=(.008+Math.pow(e.edge/100,1.3)*.167)*Math.min(t,s),C=(e.tip-50)/50,x=o+r*p,F=s/2+h*p,E=Math.max(1,g-p),j=e.bend/100*.5;let O,T,y;if(e.form==="pull"){const S=Math.cos(e.light*Math.PI/180),v=Math.sin(e.light*Math.PI/180),w=.2+e.size/100*.5,R=.3+e.tip/100*.5,I=(e.bend-50)/50*.6,L=e.dark/100*.4-.02,k=.86;y=[o,s,S,v,w,R,I,L,k],T=(A,$,D)=>{const B=(A-o)*S+($-s/2)*v,G=(-(A-o)*v+($-s/2)*S+s/2)/s,z=Math.min(1,Math.max(0,G)),U=w*(1+.15*z),_=(B/o-I)/U,H=Math.exp(-.5*_*_),W=G-R*H*z,Y=(1-R*H*(1+z*_*_*.15/(1+.15*z)))/s,ce=R*z*H*_/U/o,se=Math.hypot(ce,Y);D.sd=(W-k)/se,D.u=(W-L)/(k-L),D.du=se/(k-L)},O=(A,$)=>(T(A,$,sr),sr.sd)}else if(e.form==="lens"){const S=s*(.92+C*.1),v=Math.min(a*(.9+e.size/100*1.1),S*.98),w=(v+S*S/v)/2,R=w-v;y=[o,S,R,w],O=(I,L)=>{const k=Math.abs(I-o),A=Math.abs(L);return(A-S)*R>k*S?Math.hypot(k,A-S):Math.hypot(k+R,A)-w}}else if(e.form==="aura"){const S=o*(.88+e.size/100*.2),v=s/2*(.88+e.tip/100*.2),w=4.2;y=[o,S,v,s/2],O=(R,I)=>{const L=Math.max(Math.abs((R-o)/S),1e-6),k=Math.max(Math.abs((I-s/2)/v),1e-6),A=Math.pow(Math.pow(L,w)+Math.pow(k,w),1/w),$=Math.pow(Math.max(A,.001),1-w),D=$*Math.pow(L,w-1)/S,B=$*Math.pow(k,w-1)/v;return(A-1)/(Math.sqrt(D*D+B*B)+1e-9)}}else if(e.form==="drop"){const S=a*(.3+e.size/100*.834),v=s*(.887+C*.08)-S,w=v+.2*s,R=S;y=[o,S,v,w,R],O=(I,L)=>{const k=(I-o)/S,A=L-v,$=A<0?w:R,D=A<0?1.5:2.2,B=Math.max(Math.abs(k),1e-6),P=Math.max(Math.abs(A/$),1e-6),G=Math.pow(Math.pow(B,D)+Math.pow(P,D),1/D),z=Math.max(G,.001),U=Math.pow(z,1-D),_=U*Math.pow(B,D-1)/S,H=U*Math.pow(P,D-1)/$;return(G-1)/(Math.sqrt(_*_+H*H)+1e-9)}}else if(e.form==="drip"){const S=a*(.75+e.size/100*.9),v=s*(.9+C*.06);y=[o,S,v,-.35*s],O=(w,R)=>pF(w,R,o,v,-.35*s,S,2)}else if(e.form==="ribbon"){const S=s*(.52+C*.15),v=s*.07,w=s*(.12+e.size/100*.2),R=2*Math.PI*.7/t;y=[S,v,w,R],O=(I,L)=>{const k=S+v*Math.sin(R*I+2.2),A=v*R*Math.cos(R*I+2.2),$=w*(1+.28*Math.sin(R*.8*I+.4)),D=w*.28*R*.8*Math.cos(R*.8*I+.4),B=L-k,P=(B<0?-A:A)+D/2;return(Math.abs(B)-$/2)/Math.sqrt(1+P*P)}}else if(e.form==="wave"){const S=s*(.56+C*.15),v=s*(.02+e.size/100*.1),w=2*Math.PI*.8/t;y=[S,v,w],O=(R,I)=>{const L=S+v*Math.sin(w*R+.6),k=v*w*Math.cos(w*R+.6);return(L-I)/Math.sqrt(1+k*k)}}else{const S=s*(.5+C*.15),v=s*(.16+e.size/100*.24),w=Math.max(v*1.6,t*.72),R=(v+w*w/v)/2,I=R-v;y=[o,S,w,I,R],O=(L,k)=>{const A=Math.abs(k-S),$=Math.abs(L-o);return($-w)*I>A*w?Math.hypot(A,$-w):Math.hypot(A+I,$)-R}}return{sdf:O,stream:T,form:i,k:y,sig:m,p0x:x,p0y:F,dx:r,dy:h,len:E,half:f,bend:j}}

// Al
let Al=null;

// Kt
function Kt(e){return Array.from({length:Math.max(0,e-1)},(t,s)=>(s+1)/e)}

// fn
function fn(e,t){if(e<=1)return[50];const o=[0,...t&&t.length===e-1?t:Kt(e),1];return Array.from({length:e},(a,i)=>(o[i]+o[i+1])/2*100)}

// st
function st(e){const t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255]}

// h0
function h0(e,t,s,o){const a=Math.cbrt(.4122214708*e+.5363325363*t+.0514459929*s),i=Math.cbrt(.2119034982*e+.6806995451*t+.1073969566*s),l=Math.cbrt(.0883024619*e+.2817188376*t+.6299787005*s);return o[0]=.2104542553*a+.793617785*i-.0040720468*l,o[1]=1.9779984951*a-2.428592205*i+.4505937099*l,o[2]=.0259040371*a+.7827717662*i-.808675766*l,o}

// qt
function qt(e){const[t,s,o]=st(e).map(a=>{const i=a/255;return i<=.04045?i/12.92:Math.pow((i+.055)/1.055,2.4)});return h0(t,s,o,[0,0,0])}

// zd
function zd(e,t,s){const o=Math.pow(e+.3963377774*t+.2158037573*s,3),a=Math.pow(e-.1055613458*t-.0638541728*s,3),i=Math.pow(e-.0894841775*t-1.291485548*s,3);return[4.0767416621*o-3.3077115913*a+.2309699292*i,-1.2684380046*o+2.6097574011*a-.3413193965*i,-.0041960863*o-.7034186147*a+1.707614701*i]}

// s1
function s1(e,t){if(e<=0||e>=1)return 0;const s=t*Math.PI/180,o=Math.cos(s),a=Math.sin(s);let i=0,l=.4;for(let d=0;d<22;d++){const r=(i+l)/2,h=zd(e,r*o,r*a);h[0]>=-1e-5&&h[0]<=1+1e-5&&h[1]>=-1e-5&&h[1]<=1+1e-5&&h[2]>=-1e-5&&h[2]<=1+1e-5?i=r:l=r}return i}

// n1
function n1(e,t){const s=e.length;if(s===1)return()=>t[0];const o=[],a=[];for(let l=0;l<s-1;l++)o.push(Math.max(1e-6,e[l+1]-e[l])),a.push((t[l+1]-t[l])/o[l]);const i=new Array(s).fill(a[0]);if(s>2){for(let d=1;d<s-1;d++)if(a[d-1]*a[d]<=0)i[d]=0;else{const r=2*o[d]+o[d-1],h=o[d]+2*o[d-1];i[d]=(r+h)/(r/a[d-1]+h/a[d])}const l=(d,r,h,u)=>{const f=((2*d+r)*h-d*u)/(d+r);return Math.sign(f)!==Math.sign(h)?0:Math.sign(h)!==Math.sign(u)&&Math.abs(f)>Math.abs(3*h)?3*h:f};i[0]=l(o[0],o[1],a[0],a[1]),i[s-1]=l(o[s-2],o[s-3],a[s-2],a[s-3])}return l=>{if(l<=e[0])return t[0];if(l>=e[s-1])return t[s-1];let d=0;for(;d<s-2&&l>e[d+1];)d++;const r=o[d],h=(l-e[d])/r,u=h*h,f=u*h;return(2*f-3*u+1)*t[d]+(f-2*u+h)*r*i[d]+(-2*f+3*u)*t[d+1]+(f-u)*r*i[d+1]}}

// Pn
const Pn=256;

// Pe
const Pe=e=>{const t=Math.min(1,Math.max(0,e));return t*t*(3-2*t)};

// Ie
function Ie(e){return e<0?0:e>1?1:e}

// ku
function ku(e){const t=Pn-1,s=new Float32Array(Pn*3);for(let o=1;o<Pn;o++)for(let a=0;a<3;a++)s[o*3+a]=s[o*3-3+a]+(e[o*3-3+a]+e[o*3+a])/(2*t);return s}

// b4
function b4(e,t,s,o,a=0){const i=`${e.join(",")}|${(t==null?void 0:t.join(","))??""}|${s}|${o}|${a}`;if(Al&&Al.key===i)return Al;const l=Math.max(1,e.length),d=fn(l,t),r=d[0],h=Math.max(1e-6,d[l-1]-r),u=d.map(T=>l===1?0:(T-r)/h),f=Math.pow(2,(50-o)/25),p=[],g=[],m=[],C=[],x=[],F=[];e.forEach((T,y)=>{const[S,v,w]=qt(T),R=Math.hypot(v,w);let I=Math.atan2(w,v)*180/Math.PI;y>0&&(I=R<.015?g[y-1]:g[y-1]+((I-g[y-1])%360+540)%360-180);const L=Math.min(.999,Math.max(.001,S));p.push(L),g.push(I),m.push(R);const k=Math.min(.999,L+.015*u[y]),A=I+s*Math.pow(u[y],f);C.push(k),x.push(A),F.push(Math.min(1,R/Math.max(1e-4,s1(L,I)))*s1(k,A))});const E=(T,y,S,v,w=0)=>{const R=n1(u,T),I=n1(u,y),L=n1(u,S);for(let k=0;k<Pn;k++){const A=k/(Pn-1),$=R(A),D=I(A),B=1-w*Pe((A-.7)/.3),P=Math.min(Math.max(0,L(A))*B,s1($,D)),G=D*Math.PI/180,z=zd($,P*Math.cos(G),P*Math.sin(G));v[k*3]=Ie(z[0]),v[k*3+1]=Ie(z[1]),v[k*3+2]=Ie(z[2])}},j=new Float32Array(Pn*3),O=new Float32Array(Pn*3);return E(p,g,m,j),E(C,x,F,O,Ie(a/100)*.75),Al={a:j,b:O,ka:ku(j),kb:ku(O),key:i}}

// dF
const dF=795582007;

// hF
function hF(e){const[,t,s]=qt(e[0]??"#000000"),o=Math.hypot(t,s),a=o>1e-4?Math.min(.004,o*.3)/o:0,i=zd(.025,t*a,s*a);return[Ie(i[0]),Ie(i[1]),Ie(i[2])]}

// E4
function E4(e,t,s,o,a,i,l=!1){const d=Math.min(s,o),r=b4(a,i,e.ground,e.split,e.calm),[h,u,f]=h0(r.a[0],r.a[1],r.a[2],[0,0,0]);return{form:t.form,k:t.k,p0x:t.p0x,p0y:t.p0y,dx:t.dx,dy:t.dy,len:t.len,half:t.half,bend:t.bend,sig:t.sig,glow:e.glow/100*.5,gSig:t.sig*1.2+e.glow/100*.04*d,lens:t.sig*.75+.02*d,night:Ie(e.night/100),deep:Pe((Math.hypot(u,f)/Math.max(h,1e-4)-.04)/.08)*Pe((h-.03)/.05),amp:l?0:e.grain/10,seed:dF,floor:hF(a),lut:r,optics:e.form==="lens"?(e.optics??0)/100:0,turn:(e.turn??0)*Math.PI/180,flow:(e.flow??0)/100,swirl:(e.swirl??0)/100}}

// Oa
let Oa=null;

// ym
const ym=`#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

// bm
const bm=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 u_res;
uniform int u_form;
uniform float u_k[10];
uniform vec2 u_p0;
uniform vec2 u_dir;
uniform float u_len;
uniform float u_half;
uniform float u_bend;
uniform float u_sig;
uniform float u_glow;
uniform float u_gsig;
uniform float u_lens;
uniform float u_night;
uniform float u_amp;
uniform uint u_seed;
uniform vec3 u_floor;
uniform float u_optics;
uniform float u_turn;
uniform float u_flow;
uniform float u_swirl;
uniform float u_deep;
uniform int u_pass;
uniform sampler2D u_lut;
out vec4 o;

const float SQRT2 = 1.41421356;
const vec3 HALO = vec3(1.0, 0.84, 0.9);

float erfA(float x) {
  float s = x < 0.0 ? -1.0 : 1.0;
  float a = abs(x);
  float t = 1.0 / (1.0 + 0.3275911 * a);
  return s * (1.0 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a));
}

vec3 okLab(vec3 c) {
  vec3 lms = pow(max(vec3(dot(c, vec3(0.4122214708, 0.5363325363, 0.0514459929)), dot(c, vec3(0.2119034982, 0.6806995451, 0.1073969566)), dot(c, vec3(0.0883024619, 0.2817188376, 0.6299787005))), vec3(0.0)), vec3(1.0 / 3.0));
  return vec3(dot(lms, vec3(0.2104542553, 0.7936177850, -0.0040720468)), dot(lms, vec3(1.9779984951, -2.4285922050, 0.4505937099)), dot(lms, vec3(0.0259040371, 0.7827717662, -0.8086757660)));
}

float softClamp(float u) {
  float w = 0.08;
  float f = u >= w ? u : u <= -w ? 0.0 : (u + w) * (u + w) / (4.0 * w);
  float g = 1.0 - f;
  g = g >= w ? g : g <= -w ? 0.0 : (g + w) * (g + w) / (4.0 * w);
  return 1.0 - g;
}

vec3 walk(int row, float u) {
  float fi = clamp(u, 0.0, 1.0) * 255.0;
  int i0 = min(254, int(floor(fi)));
  float f = fi - float(i0);
  return mix(texelFetch(u_lut, ivec2(i0, row), 0).rgb, texelFetch(u_lut, ivec2(i0 + 1, row), 0).rgb, f);
}

vec3 walkInt(int row, float x) {
  vec3 L0 = texelFetch(u_lut, ivec2(0, row), 0).rgb;
  vec3 L1 = texelFetch(u_lut, ivec2(255, row), 0).rgb;
  vec3 K1 = texelFetch(u_lut, ivec2(255, row + 2), 0).rgb;
  if (x <= 0.0) return x * L0;
  if (x >= 1.0) return K1 + (x - 1.0) * L1;
  float fi = x * 255.0;
  int k = min(254, int(floor(fi)));
  float f = fi - float(k);
  vec3 Lk = texelFetch(u_lut, ivec2(k, row), 0).rgb;
  vec3 Ln = texelFetch(u_lut, ivec2(k + 1, row), 0).rgb;
  vec3 Kk = texelFetch(u_lut, ivec2(k, row + 2), 0).rgb;
  return Kk + (f / 255.0) * (Lk + 0.5 * f * (Ln - Lk));
}

vec3 walkLens(int row, float u, float r) {
  return (walkInt(row, u + r) - walkInt(row, u - r)) / (2.0 * r);
}

vec2 teardrop(float s, float m) {
  float e = 0.5 + m / 2.0;
  float yp = -m / (2.0 + m);
  float k = 1.0 / (pow(1.0 - yp, e) * sqrt(1.0 + yp));
  float y = 1.0 - 2.0 * clamp(s, 0.0, 1.0);
  float a = max(1e-6, 1.0 - y);
  float b = max(1e-6, 1.0 + y);
  float w = pow(a, e) * sqrt(b) * k;
  float dw = (-e * pow(a, e - 1.0) * sqrt(b) + 0.5 * pow(a, e) / sqrt(b)) * k;
  return vec2(w, -2.0 * dw);
}

float teardropSdf(vec2 P, float cx, float tipY, float endY, float W, float m) {
  float len = endY - tipY;
  float s = (P.y - tipY) / len;
  if (s < 0.0) return length(vec2(P.x - cx, P.y - tipY));
  vec2 wd = teardrop(s, m);
  float qx = P.x - cx;
  float f = abs(qx) - W * wd.x;
  float gy = -(W * wd.y) / len;
  return f / sqrt(1.0 + gy * gy);
}

float superSdf(float au, float av, float a, float b, float n) {
  float F = pow(pow(au, n) + pow(av, n), 1.0 / n);
  float k = pow(max(F, 1e-3), 1.0 - n);
  float fx = k * pow(au, n - 1.0) / a;
  float fy = k * pow(av, n - 1.0) / b;
  return (F - 1.0) / (sqrt(fx * fx + fy * fy) + 1e-9);
}

float vesica(float qx, float qy, float hh, float d, float r) {
  return (qy - hh) * d > qx * hh ? length(vec2(qx, qy - hh)) : length(vec2(qx + d, qy)) - r;
}

float sdf(vec2 P) {
  if (u_form == 0) return vesica(abs(P.x - u_k[0]), abs(P.y), u_k[1], u_k[2], u_k[3]);
  if (u_form == 1) {
    float u = (P.x - u_k[0]) / u_k[1];
    float yy = P.y - u_k[2];
    float b = yy < 0.0 ? u_k[3] : u_k[4];
    float n = yy < 0.0 ? 1.5 : 2.2;
    return superSdf(max(abs(u), 1e-6), max(abs(yy / b), 1e-6), u_k[1], b, n);
  }
  if (u_form == 2) return teardropSdf(P, u_k[0], u_k[2], u_k[3], u_k[1], 2.0);
  if (u_form == 3) {
    float yw = u_k[0] + u_k[1] * sin(u_k[2] * P.x + 0.6);
    float slope = u_k[1] * u_k[2] * cos(u_k[2] * P.x + 0.6);
    return (yw - P.y) / sqrt(1.0 + slope * slope);
  }
  if (u_form == 4) {
    float yc = u_k[0] + u_k[1] * sin(u_k[3] * P.x + 2.2);
    float dyc = u_k[1] * u_k[3] * cos(u_k[3] * P.x + 2.2);
    float th = u_k[2] * (1.0 + 0.28 * sin(u_k[3] * 0.8 * P.x + 0.4));
    float dth = u_k[2] * 0.28 * u_k[3] * 0.8 * cos(u_k[3] * 0.8 * P.x + 0.4);
    float dy = P.y - yc;
    float g = (dy < 0.0 ? -dyc : dyc) + dth / 2.0;
    return (abs(dy) - th / 2.0) / sqrt(1.0 + g * g);
  }
  if (u_form == 5) return vesica(abs(P.y - u_k[1]), abs(P.x - u_k[0]), u_k[2], u_k[3], u_k[4]);
  float au = max(abs((P.x - u_k[0]) / u_k[1]), 1e-6);
  float av = max(abs((P.y - u_k[3]) / u_k[2]), 1e-6);
  return superSdf(au, av, u_k[1], u_k[2], 4.2);
}

void stream(vec2 P, out float sd, out float u, out float du) {
  float hw = u_k[0];
  float h = u_k[1];
  float X = (P.x - hw) * u_k[2] + (P.y - h / 2.0) * u_k[3];
  float Y = -(P.x - hw) * u_k[3] + (P.y - h / 2.0) * u_k[2] + h / 2.0;
  float t = Y / h;
  float tc = clamp(t, 0.0, 1.0);
  float sg = u_k[4] * (1.0 + 0.15 * tc);
  float z = (X / hw - u_k[6]) / sg;
  float bell = exp(-0.5 * z * z);
  float v = t - u_k[5] * bell * tc;
  float vy = (1.0 - u_k[5] * bell * (1.0 + (tc * z * z * 0.15) / (1.0 + 0.15 * tc))) / h;
  float vx = (u_k[5] * tc * bell * z) / sg / hw;
  float gv = length(vec2(vx, vy));
  sd = (v - u_k[8]) / gv;
  u = (v - u_k[7]) / (u_k[8] - u_k[7]);
  du = gv / (u_k[8] - u_k[7]);
}

uvec3 pcg3d(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}

vec3 hash3(uvec3 p) { return vec3(pcg3d(p)) * (1.0 / 4294967296.0); }

vec3 shade(vec2 P, float sig) {
  float ox = P.x - u_p0.x;
  float oy = P.y - u_p0.y;
  float v = (ox * u_dir.x + oy * u_dir.y) / u_len;
  float q = (oy * u_dir.x - ox * u_dir.y) / u_half;
  float vc = clamp(v, 0.0, 1.0);
  float u;
  float sd;
  float r = 0.0;
  if (u_form == 7) {
    float du;
    stream(P, sd, u, du);
    u = softClamp(u);
    r = u_lens * du;
  } else {
    u = softClamp(v + u_bend * q * q * vc * vc);
    sd = sdf(P);
  }
  float edge = 4.0 * sig;
  float cov = sd <= -edge ? 1.0 : sd >= edge ? 0.0 : 0.5 * (1.0 - erfA(sd / (SQRT2 * sig)));
  float gEdge = 4.0 * u_gsig;
  float g = u_glow > 0.0 && sd < gEdge ? u_glow * 0.5 * (1.0 - erfA(sd / (SQRT2 * u_gsig))) : 0.0;
  float spill = max(0.0, g - cov);
  float under = max(spill, g * pow(1.0 - cov, 3.0));
  float uf = u * (1.0 - u_night * (1.0 - cov));
  bool lensed = r > 0.002;
  vec3 Af = lensed ? walkLens(0, uf, r) : walk(0, uf);
  vec3 B0 = lensed ? walkLens(1, u, r) : walk(1, u);
  vec3 dark = texelFetch(u_lut, ivec2(0, 0), 0).rgb;
  vec3 B = u_night < 0.75 ? mix(B0, dark, clamp((u_night - 0.25) / 0.5, 0.0, 1.0)) : mix(dark, u_floor, (u_night - 0.75) / 0.25);
  vec3 lit = B + (Af - B) * cov;
  if (under <= 0.0) return clamp(lit, 0.0, 1.0);
  // the glow: by day the light's own colour past the edge; by Night it keeps
  // that lightness but takes the rim's colour and starts under the rim's toe,
  // so the light falls to black in one sweep through the palette's deep end
  vec3 halo = (lensed ? walkLens(0, u, r) : walk(0, u)) * HALO;
  float lF = okLab(Af).x;
  float deep = u_deep * smoothstep(0.02, 0.05, lF);
  vec3 G = mix(halo, Af * pow(okLab(halo).x / max(lF, 1e-4), 3.0), deep);
  vec3 day = lit + (halo - B) * spill;
  vec3 night = lit + (G - B) * mix(spill, under, deep);
  return clamp(mix(day, night, u_night), 0.0, 1.0);
}

// the frame seen through a wide lens: the middle swells and the edges are
// pulled in from beyond the frame, each colour by its own amount, so the
// bands bow and squeeze into tighter arcs toward the edges, where they fringe;
// the edges also fall out of focus
vec3 optics(vec2 P) {
  vec2 C = 0.5 * u_res;
  vec2 D = P - C;
  float rr = dot(D, D) / dot(C, C);
  float f = 1.0 - 0.35 * u_optics + u_optics * rr * (0.45 + 0.9 * rr);
  float sig = u_sig * (1.0 + 2.5 * u_optics * rr);
  float ca = 0.025 * u_optics * rr;
  return vec3(shade(C + D * (f * (1.0 - ca)), sig).r, shade(C + D * f, sig).g, shade(C + D * (f * (1.0 + ca)), sig).b);
}

float s01(float x) {
  float t = clamp(x, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

// the abstract looks: the whole composition turned to come in from another
// side, then folded by Flow's organic warp (paper.design's mesh gradient,
// at its first frame) and twisted by Swirl. Both act most at the form's own
// edge and fade away from it, faster inward (the distance inside a form has
// creases the fold must not reach), so the fold stays on the form's one side
vec2 abstractP(vec2 P) {
  vec2 C = 0.5 * u_res;
  vec2 D = P - C;
  float ct = cos(u_turn);
  float st = sin(u_turn);
  vec2 T = C + vec2(ct * D.x - st * D.y, st * D.x + ct * D.y);
  float sd0;
  if (u_form == 7) {
    float su;
    float du;
    stream(T, sd0, su, du);
  } else sd0 = sdf(T);
  float m = 0.22 * min(u_res.x, u_res.y);
  float k = sd0 / (sd0 > 0.0 ? m : 0.5 * m);
  float near = exp(-0.5 * k * k);
  vec2 w = T / u_res;
  float a = 0.2 * u_flow * near;
  for (int i = 1; i <= 2; i++) {
    float fi = float(i);
    w.x += (a / fi) * sin(20.75 + fi * 0.4 * s01(w.y)) * cos(4.15 + fi * 2.4 * s01(w.y));
    w.y += (a / fi) * cos(20.75 + fi * 2.0 * s01(w.x));
  }
  float ang = 2.0 * u_swirl * near * s01(length(w - 0.5));
  float cs = cos(-ang);
  float sn = sin(-ang);
  vec2 d = w - 0.5;
  return (vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y) + 0.5) * u_res;
}

void main() {
  vec2 P = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  if (u_turn != 0.0 || u_flow > 0.0 || u_swirl > 0.0) P = abstractP(P);
  vec3 lin = u_optics > 0.0 ? optics(P) : shade(P, u_sig);
  vec3 e = 255.0 * mix(lin * 12.92, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, lin));
  uvec3 px = uvec3(uint(gl_FragCoord.x), uint(gl_FragCoord.y), u_seed);
  vec3 g = (hash3(px) + hash3(px + uvec3(0u, 0u, 7919u)) + hash3(px + uvec3(0u, 0u, 15823u)) - 1.5) * 2.0;
  vec3 d = hash3(px + uvec3(0u, 0u, 23339u));
  float amp = u_amp * (0.5 + 0.5 * sqrt(dot(lin, vec3(0.2126, 0.7152, 0.0722))));
  if (u_pass == 0) {
    o = vec4((e + g * amp + (d.x + d.y - 1.0)) / 255.0, 1.0);
    return;
  }
  vec3 V = clamp(floor((e + g * amp) * 257.0 + (d.x + d.y - 1.0) + 0.5), 0.0, 65535.0);
  vec3 hi = floor(V / 256.0);
  o = vec4((u_pass == 1 ? hi : V - 256.0 * hi) / 255.0, 1.0);
}`;

// Q1
function Q1(){if(Oa==="failed")return null;if(Oa)return Oa;try{const e=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1),t=e.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!t)throw new Error("no webgl2");const s=t.createProgram();for(const[i,l]of[[t.VERTEX_SHADER,ym],[t.FRAGMENT_SHADER,bm]]){const d=t.createShader(i);if(t.shaderSource(d,l),t.compileShader(d),!t.getShaderParameter(d,t.COMPILE_STATUS))throw new Error(t.getShaderInfoLog(d)??"compile failed");t.attachShader(s,d)}if(t.bindAttribLocation(s,0,"p"),t.linkProgram(s),!t.getProgramParameter(s,t.LINK_STATUS))throw new Error(t.getProgramInfoLog(s)??"link failed");t.useProgram(s),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.uniform1i(t.getUniformLocation(s,"u_lut"),0);const o={};for(const i of["res","form","k","p0","dir","len","half","bend","sig","glow","gsig","lens","night","deep","amp","seed","floor","optics","turn","flow","swirl","pass"])o[i]=t.getUniformLocation(s,`u_${i}`);const a=Math.min(t.getParameter(t.MAX_RENDERBUFFER_SIZE),t.getParameter(t.MAX_VIEWPORT_DIMS)[0]);return Oa={canvas:e,gl:t,u:o,lutKey:"",maxSize:a},Oa}catch(e){return console.warn("[rang] WebGL2 unavailable, CPU fallback:",e),Oa="failed",null}}

// Rf
function Rf(e,t,s,o){const{canvas:a,gl:i,u:l}=e;if(a.width!==t&&(a.width=t),a.height!==s&&(a.height=s),e.lutKey!==o.lut.key){const r=new Float32Array(4096),h=[o.lut.a,o.lut.b,o.lut.ka,o.lut.kb];for(let u=0;u<4;u++)for(let f=0;f<256;f++)r.set(h[u].subarray(f*3,f*3+3),(u*256+f)*4),r[(u*256+f)*4+3]=1;i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,256,4,0,i.RGBA,i.FLOAT,r),e.lutKey=o.lut.key}i.viewport(0,0,t,s),i.uniform2f(l.res,t,s),i.uniform1i(l.form,o.form);const d=new Float32Array(10);d.set(o.k.slice(0,10)),i.uniform1fv(l.k,d),i.uniform2f(l.p0,o.p0x,o.p0y),i.uniform2f(l.dir,o.dx,o.dy),i.uniform1f(l.len,o.len),i.uniform1f(l.half,o.half),i.uniform1f(l.bend,o.bend),i.uniform1f(l.sig,o.sig),i.uniform1f(l.glow,o.glow),i.uniform1f(l.gsig,o.gSig),i.uniform1f(l.lens,o.lens),i.uniform1f(l.night,o.night),i.uniform1f(l.deep,o.deep),i.uniform1f(l.amp,o.amp),i.uniform1ui(l.seed,o.seed>>>0),i.uniform3f(l.floor,o.floor[0],o.floor[1],o.floor[2]),i.uniform1f(l.optics,o.optics),i.uniform1f(l.turn,o.turn),i.uniform1f(l.flow,o.flow),i.uniform1f(l.swirl,o.swirl),i.uniform1i(l.pass,0)}

// Cm
function Cm(e,t,s,o){const a=Q1();return!a||t>a.maxSize||s>a.maxSize?!1:(Rf(a,t,s,o),a.gl.drawArrays(a.gl.TRIANGLES,0,3),e.drawImage(a.canvas,0,0,t,s),!0)}

// a1
let a1=null;

// uF
function uF(){if(a1)return a1;const e=new Float32Array(4097);for(let t=0;t<=4096;t++){const s=t/4096;e[t]=255*(s<=.0031308?s*12.92:1.055*Math.pow(s,1/2.4)-.055)}return a1=e}

// Mu
const Mu=new WeakMap;

// ro
function ro(e,t,s){let o=Mu.get(e);return(!o||o.width!==t||o.height!==s)&&(o=e.createImageData(t,s),Mu.set(e,o)),o}

// ju
function ju(e,t,s,o){const a=Pn-1;if(s<=0)return s*e[o];if(s>=1)return t[a*3+o]+(s-1)*e[a*3+o];const i=s*a,l=Math.min(a-1,Math.floor(i)),d=i-l;return t[l*3+o]+d/a*(e[l*3+o]+.5*d*(e[l*3+3+o]-e[l*3+o]))}

// _1
function _1(e){let o=1-(e>=.08?e:e<=-.08?0:(e+.08)*(e+.08)/.32);return o=o>=.08?o:o<=-.08?0:(o+.08)*(o+.08)/(4*.08),1-o}

// Su
function Su(e){const t=e<0?-1:1,s=Math.abs(e),o=1/(1+.3275911*s);return t*(1-((((1.061405429*o-1.453152027)*o+1.421413741)*o-.284496736)*o+.254829592)*o*Math.exp(-s*s))}

// xe
const xe=20.75;

// wl
function wl(e,t,s){let o=Math.imul(e,1664525)+1013904223|0,a=Math.imul(t,1664525)+1013904223|0,i=Math.imul(s,1664525)+1013904223|0;return o=o+Math.imul(a,i)|0,a=a+Math.imul(i,o)|0,i=i+Math.imul(o,a)|0,o^=o>>>16,a^=a>>>16,i^=i>>>16,o=o+Math.imul(a,i)|0,a=a+Math.imul(i,o)|0,i=i+Math.imul(o,a)|0,[(o>>>0)/4294967296,(a>>>0)/4294967296,(i>>>0)/4294967296]}

// gF
function gF(e,t,s,o,a){const{a:i,b:l,ka:d,kb:r}=a.lut,h=uF(),u=ro(e,t,s),f=u.data,p=4*a.gSig,g=1/(Math.SQRT2*a.gSig),m=[1,.84,.9],C=Pn-1,x=[i[0],i[1],i[2]],F=Math.min(1,Math.max(0,(a.night-.25)/.5)),E=Math.max(0,(a.night-.75)/.25),j=[0,0,0],O=[0,0,0],T=[0,0,0],y=[0,0,0],S=[0,0,0],v=(G,z,U,_,H)=>{if(_>.002)return(ju(G,z,U+_,H)-ju(G,z,U-_,H))/(2*_);const W=U*C,Y=Math.min(C-1,Math.floor(W));return G[Y*3+H]+(G[Y*3+3+H]-G[Y*3+H])*(W-Y)},w=(G,z,U,_)=>{const H=G-o.p0x,W=z-o.p0y,Y=(H*o.dx+W*o.dy)/o.len,ce=(W*o.dx-H*o.dy)/o.half,se=Y<0?0:Y>1?1:Y;let ae,X,ne=0;o.stream?(o.stream(G,z,sr),ae=_1(sr.u),X=sr.sd,ne=a.lens*sr.du):(ae=_1(Y+o.bend*ce*ce*se*se),X=o.sdf(G,z));const le=4*U,ee=X<=-le?1:X>=le?0:.5*(1-Su(X/(Math.SQRT2*U))),J=a.glow>0&&X<p?a.glow*.5*(1-Su(X*g)):0,ue=Math.max(0,J-ee),fe=Math.max(ue,J*(1-ee)**3),q=ae*(1-a.night*(1-ee));for(let re=0;re<3;re++){O[re]=v(i,d,q,ne,re);const V=v(l,r,ae,ne,re);T[re]=a.night<.75?V+(x[re]-V)*F:x[re]+(a.floor[re]-x[re])*E,_[re]=T[re]+(O[re]-T[re])*ee}if(fe<=0){for(let re=0;re<3;re++)_[re]=Ie(_[re]);return}for(let re=0;re<3;re++)y[re]=v(i,d,ae,ne,re)*m[re];const he=h0(O[0],O[1],O[2],S)[0],ie=a.deep*Pe((he-.02)/.03),oe=Math.pow(h0(y[0],y[1],y[2],S)[0]/Math.max(he,1e-4),3),te=ue+(fe-ue)*ie;for(let re=0;re<3;re++){const V=_[re]+(y[re]-T[re])*ue,Le=_[re]+(y[re]+(O[re]*oe-y[re])*ie-T[re])*te;_[re]=Ie(V+(Le-V)*a.night)}},R=t/2,I=s/2,L=R*R+I*I,k=[0,0,0],A=a.turn!==0||a.flow>0||a.swirl>0,$=Math.cos(a.turn),D=Math.sin(a.turn),B=.22*Math.min(t,s),P=(G,z)=>{const U=G-R,_=z-I,H=R+$*U-D*_,W=I+D*U+$*_,Y=o.sdf(H,W),ce=Y/(Y>0?B:.5*B),se=Math.exp(-.5*ce*ce),ae=.2*a.flow*se;let X=H/t,ne=W/s;for(let q=1;q<=2;q++)X+=ae/q*Math.sin(xe+q*.4*Pe(ne))*Math.cos(.2*xe+q*2.4*Pe(ne)),ne+=ae/q*Math.cos(xe+q*2*Pe(X));const le=2*a.swirl*se*Pe(Math.hypot(X-.5,ne-.5)),ee=Math.cos(-le),J=Math.sin(-le),ue=X-.5,fe=ne-.5;return[(ee*ue-J*fe+.5)*t,(J*ue+ee*fe+.5)*s]};for(let G=0;G<s;G++){const z=G+.5,U=s-1-G;for(let _=0;_<t;_++){const[H,W]=A?P(_+.5,z):[_+.5,z];if(a.optics>0){const ee=H-R,J=W-I,ue=(ee*ee+J*J)/L,fe=1-.35*a.optics+a.optics*ue*(.45+.9*ue),q=o.sig*(1+2.5*a.optics*ue),he=.025*a.optics*ue;for(let ie=0;ie<3;ie++){const oe=fe*(1+(ie-1)*he);w(R+ee*oe,I+J*oe,q,k),j[ie]=k[ie]}}else w(H,W,o.sig,j);const Y=a.amp*(.5+.5*Math.sqrt(.2126*j[0]+.7152*j[1]+.0722*j[2])),ce=wl(_,U,a.seed),se=wl(_,U,a.seed+7919),ae=wl(_,U,a.seed+15823),X=wl(_,U,a.seed+23339),ne=X[0]+X[1]-1,le=(G*t+_)*4;for(let ee=0;ee<3;ee++){const J=j[ee]*4096,ue=J>=4096?4095:Math.floor(J);f[le+ee]=h[ue]+(h[ue+1]-h[ue])*(J-ue)+(ce[ee]+se[ee]+ae[ee]-1.5)*2*Y+ne}f[le+3]=255}}e.putImageData(u,0,0)}

// Kd
function Kd(e,t,s,o,a,i,l=!1){const d=Gn(i),r=C4(d,t,s),h=E4(d,r,t,s,o,a,l);Cm(e,t,s,h)||gF(e,t,s,r,h)}

export { Kd as paintRang, Gn as rangNorm, ga as RANG_FORMS, St as RANG_DEFAULTS };
