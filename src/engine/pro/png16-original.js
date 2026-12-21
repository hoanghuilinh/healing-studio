/* eslint-disable */
// @ts-nocheck
// The true 16-bit PNG export of Gradient Builder (feralui.dev/gradients), by Linh and Sarthak
// Navalekar, recovered from the site's production bundle (assets/JapaneseGradients-CYj_uX5Z.js,
// 21/12/2026): the 16-bit pixel paths of Rang (Em), Kasane (lF) and Melt ($m), and the PNG
// encoder worker (d6, f6, p6). Original code as it was; only the export at the end is added.
// Downloaded only when someone exports a 16-bit PNG. Do not "tidy" the maths.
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

// p4
function p4(e,t,s,o,a,i){const l=(t+.5)/o;if(!i.moving)return l;const d=(e+.5)/s;let r=a.tilt===0?l:.5+((t+.5-o/2)*i.cosT+(e+.5-s/2)*i.sinT)/o;return a.curve!==0&&(r+=a.curve*.3*(4*(d-.5)*(d-.5)-.5)),i.drift&&(r+=i.drift[e]+(Yd(d*4+3,l*5+11)-.5)*2*a.hand*.02),r}

// g4
function g4(e,t,s,o,a=0){const i=s*(.05+.145*o)*255;if(a>0){const l=1+3*a;return(nr(Math.floor(e/l)+.5,Math.floor(t/l)+.5)-.5)*2*i}return(nr(e+.5,t+.5)-.5)*2*i}

// lF
function lF(e,t,s,o,a){const i=Hd(s,o,a,!0),l=i.srgb,{dark:d,tooth:r}=i,h=f4(e,i),u=new Uint16Array(e*t*3),f=qs-1,p=g=>g<=0?0:g>=65535?65535:g+.5|0;for(let g=0,m=0;g<t;g++)for(let C=0;C<e;C++,m+=3){let x=p4(C,g,e,t,i,h)*qs-.5;x=x<0?0:x>f?f:x;const F=x<f?x|0:f-1,E=x-F,j=F*3,O=r>0?g4(C,g,r,d[F]+(d[F+1]-d[F])*E,i.grit)*257:0;u[m]=p((l[j]+(l[j+3]-l[j])*E)*65535+O),u[m+1]=p((l[j+1]+(l[j+4]-l[j+1])*E)*65535+O),u[m+2]=p((l[j+2]+(l[j+5]-l[j+2])*E)*65535+O)}return u}

// Jo
let Jo=null;

// n0
const n0=160;

// _0
const _0=(n0+1)*2;

// Sm
function Sm(){const e=new Float32Array(_0*2);for(let t=0;t<=n0;t++){const s=t/n0;e.set([s,0,s,1],t*4)}return e}

// G0
function G0(){if(Jo==="failed")return null;if(Jo)return Jo;const e=document.createElement("canvas"),t=e.getContext("webgl",{alpha:!1,antialias:!1,depth:!1,stencil:!1});return t?(t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,Sm(),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),Jo={canvas:e,gl:t,programs:new Map,paletteKey:""},Jo):(Jo="failed",null)}

// Lm
const Lm=23;

// _f
function _f(){var t;const e=G0();return e?(((t=e.gl.getShaderPrecisionFormat(e.gl.FRAGMENT_SHADER,e.gl.HIGH_FLOAT))==null?void 0:t.precision)??0)>=Lm:!1}

// Nf
const Nf=8;

// km
function km(e){const t=e.replace("#",""),s=t.length===3?t.split("").map(d=>d+d).join(""):t,o=[0,2,4].map(d=>{const r=(parseInt(s.slice(d,d+2),16)||0)/255;return r<=.04045?r/12.92:Math.pow((r+.055)/1.055,2.4)}),a=Math.cbrt(.4122214708*o[0]+.5363325363*o[1]+.0514459929*o[2]),i=Math.cbrt(.2119034982*o[0]+.6806995451*o[1]+.1073969566*o[2]),l=Math.cbrt(.0883024619*o[0]+.2817188376*o[1]+.6299787005*o[2]);return[.2104542553*a+.793617785*i-.0040720468*l,1.9779984951*a-2.428592205*i+.4505937099*l,.0259040371*a+.7827717662*i-.808675766*l]}

// jm
function jm(e,t,s){const o=t*Math.cos(s),a=t*Math.sin(s),i=(e+.3963377774*o+.2158037573*a)**3,l=(e-.1055613458*o-.0638541728*a)**3,d=(e-.0894841775*o-1.291485548*a)**3;return[4.0767416621*i-3.3077115913*l+.2309699292*d,-1.2684380046*i+2.6097574011*l-.3413193965*d,-.0041960863*i-.7034186147*l+1.707614701*d].every(h=>h>=-1e-5&&h<=1+1e-5)}

// w1
function w1(e,t){let s=0,o=.4;for(let a=0;a<18;a++){const i=(s+o)/2;jm(e,i,t)?s=i:o=i}return s}

// l5
function l5(e){let t=.6,s=0;for(let o=.3;o<=.97;o+=.035){const a=w1(o,e);a>s&&(s=a,t=o)}return t}

// Mm
function Mm(e,t,s,o,a){if(o===0||t<1e-4)return[e,t,s];const i=s+o,l=Math.min(1,t/Math.max(1e-4,w1(e,s))),d=a?0:Math.max(0,Math.min(1,(t-.06)/.14)),r=Math.max(.05,Math.min(.98,e+.8*d*(l5(i)-l5(s)))),h=(i*180/Math.PI%360+360)%360,u=(p,g,m)=>Math.max(0,Math.min(1,(p-g)/(m-g))),f=a?u(h,35,70)*(1-u(h,120,160)):0;return[r,l*w1(r,i)*(1-.85*f),i]}

// Bf
function Bf(e,t){const s=e.length>1?e.slice(0,Nf):[e[0]??"#808080",e[0]??"#808080"],o=t.hue*Math.PI/180,a=.55+.9*t.ground,i=s.flatMap((d,r)=>{const[h,u,f]=km(d),p=r===s.length-1,[g,m,C]=Mm(h,Math.hypot(u,f),Math.atan2(f,u),o,p),x=p?Math.min(1,g*a):g,F=p?m*Math.min(1,a):m;return[x,F*Math.cos(C),F*Math.sin(C),F].map(E=>Math.round(E*1e5)/1e5)}),l=s.slice(1).map((d,r)=>{const[,h,u,f]=i.slice(r*4,r*4+4),[,p,g,m]=i.slice(r*4+4,r*4+8);if(Math.min(f,m)<.03)return 0;const C=Math.acos(Math.max(-1,Math.min(1,(h*p+u*g)/(f*m))));return C>2.6?0:Math.round(C*1e4)/1e4});return{count:s.length,data:i,turns:l}}

// _r
const _r=4;

// wm
const wm=28.25;

// vm
const vm=1.6;

// ll
const ll=Nf-1;

// If
function If(e){const t=e-1,s=a=>{const i=(a+1)*_r/t,l=Math.min(_r-1,Math.floor(i-1e-9)),d=(i-l).toFixed(6);return`  hs[${a}] = mix(b${l}, b${l+1}, ${d}); hE[${a}] = mix(e${l}, e${l+1}, ${d});`},o=a=>{const i=a>0?`hs[${a}] - hs[${a-1}]`:"hs[0]",l=a<t-1?`hs[${a+1}] - hs[${a}]`:i;return`  ss[${a}] = edge(hs[${a}], hE[${a}], smin(${i}, ${l}), x, ${((a+1)*_r/t-1).toFixed(6)}, time);`};return`attribute vec2 a;
uniform vec2 u_dir;
uniform float u_asp;
uniform float u_t;
uniform float u_p[9];
uniform vec2 u_one;
varying float v_w;
varying vec4 v_h0;
varying vec4 v_h1;
varying vec4 v_s0;
varying vec4 v_s1;

float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453123); }
vec2 grad(vec2 p){ float a = 6.2831853*hash21(p); return vec2(cos(a), sin(a)); }
float perlin(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(dot(grad(i), f), dot(grad(i+u_one.xy), f-vec2(1.0,0.0)), u.x), mix(dot(grad(i+u_one.yx), f-vec2(0.0,1.0)), dot(grad(i+u_one.xx), f-vec2(1.0,1.0)), u.x), u.y);
}
float thick(float x, float fi, float time){
  float r = fi/${(_r-1).toFixed(1)};
  float grow = 1.0 + 0.9*r;
  float side = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
  float f = mix(1.2, 0.34, u_p[0])*grow;
  float s = smoothstep(-0.42, 0.42, perlin(vec2(x*f*0.94 + fi*17.3 + side*time*(0.11 + 0.06*r)*u_p[8], time*0.035 + fi*5.7 + x*f*0.34)));
  s = pow(s, u_p[3]);
  return (fi < 0.5 ? 0.07 + 0.42*u_p[1]*s : 0.09 + 0.5*u_p[1]*s*grow)*mix(0.55, 1.25, u_p[2]);
}
float smin(float a, float b){
  float h = max(0.1 - abs(a - b), 0.0)*10.0;
  return min(a, b) - 0.025*h*h;
}
float edge(float h, float hE, float band, float x, float fi, float time){
  float slope = (hE - h)/0.004 + u_p[4]/u_asp;
  float n = smoothstep(-0.5, 0.5, perlin(vec2(x*0.9 + fi*9.1, time*0.07 + fi*3.3 + x*0.3)));
  float soft = u_p[6]*(0.4*max(band, 0.0) + 0.04)*mix(1.0, mix(0.55, 1.6, n), u_p[7]);
  return 0.5/(soft*sqrt(1.0 + slope*slope));
}
void main(){
  float time = (u_t + ${wm.toFixed(2)})*${vm.toFixed(1)};
  float x = a.x*u_asp + u_p[5];
  float b0 = 0.0;
  float e0 = 0.0;
${Array.from({length:_r},(a,i)=>`  float b${i+1} = b${i} + thick(x, ${i}.0, time);
  float e${i+1} = e${i} + thick(x + 0.004, ${i}.0, time);`).join(`
`)}
  float hs[${ll}];
  float hE[${ll}];
  float ss[${ll}];
  for (int i = 0; i < ${ll}; i++) { hs[i] = 0.0; hE[i] = 0.0; ss[i] = 0.0; }
${Array.from({length:t},(a,i)=>s(i)).join(`
`)}
${Array.from({length:t},(a,i)=>o(i)).join(`
`)}
  v_h0 = vec4(hs[0], hs[1], hs[2], hs[3]);
  v_h1 = vec4(hs[4], hs[5], hs[6], 0.0);
  v_s0 = vec4(ss[0], ss[1], ss[2], ss[3]);
  v_s1 = vec4(ss[4], ss[5], ss[6], 0.0);
  v_w = a.y - u_p[4]*(a.x - 0.5);
  vec2 q = a - 0.5;
  gl_Position = vec4(2.0*(u_dir.x*q.x + u_dir.y*q.y), 2.0*(u_dir.x*q.y - u_dir.y*q.x), 0.0, 1.0);
}`}

// $f
function $f(e,t=!1){const s=o=>`  c = fuse(c, u_c[${o+1}], v_h${o<4?0:1}.${"xyzw"[o%4]}, v_s${o<4?0:1}.${"xyzw"[o%4]}, u_th[${o}]);`;return`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec4 u_c[${e}];
uniform float u_th[${e-1}];
uniform vec2 u_f;
${t?`uniform float u_half;
`:""}varying float v_w;
varying vec4 v_h0;
varying vec4 v_h1;
varying vec4 v_s0;
varying vec4 v_s1;

vec4 fuse(vec4 a, vec4 b, float h, float s, float th){
  float x = (v_w - h)*s;
  float t = clamp(0.5 + x, 0.0, 1.0);
  t = t*t*t*(t*(t*6.0 - 15.0) + 10.0);
  float w = clamp(0.5 + 0.28*x, 0.0, 1.0);
  w = w*w*w*(w*(w*6.0 - 15.0) + 10.0);
  float up = smoothstep(-0.06, 0.06, b.x - a.x);
  t = mix(t*(1.0 - u_f.x*(1.0 - w)), t + u_f.x*w*(1.0 - t), up);
  float C = mix(a.w, b.w, t) + u_f.y*t*(1.0 - t)*clamp((0.5/s - 0.03)*11.0, 0.0, 1.0);
  vec2 line = mix(a.yz, b.yz, t);
  float len = length(line);
  line *= mix(1.0, C/max(len, 1e-4), 0.9*smoothstep(0.015, 0.07, len));
  float ta = sin(t*th);
  vec2 dir = mix(a.yz/max(a.w, 1e-4), b.yz/max(b.w, 1e-4), ta/(ta + sin((1.0 - t)*th) + 1e-5));
  vec2 arc = dir*(C/max(length(dir), 1e-4));
  vec2 ab = mix(line, arc, smoothstep(0.03, 0.1, min(a.w, b.w))*step(0.01, th));
  return vec4(mix(a.x, b.x, t), ab, length(ab));
}
void main(){
  vec4 c = u_c[0];
${Array.from({length:e-1},(o,a)=>s(a)).join(`
`)}
  float l = c.x + 0.3963377774*c.y + 0.2158037573*c.z;
  float m = c.x - 0.1055613458*c.y - 0.0638541728*c.z;
  float s = c.x - 0.0894841775*c.y - 1.2914855480*c.z;
  l = l*l*l; m = m*m*m; s = s*s*s;
  vec3 lin = clamp(vec3(4.0767416621*l - 3.3077115913*m + 0.2309699292*s, -1.2684380046*l + 2.6097574011*m - 0.3413193965*s, -0.0041960863*l - 0.7034186147*m + 1.7076147010*s), 0.0, 1.0);
  vec3 rgb = mix(lin*12.92, 1.055*pow(lin, vec3(1.0/2.4)) - 0.055, step(0.0031308, lin));
${t?`  vec3 v = floor(clamp(rgb, 0.0, 1.0)*65535.0 + 0.5);
  vec3 hi = floor(v/256.0);
  gl_FragColor = vec4((u_half < 0.5 ? hi : v - hi*256.0)/255.0, 1.0);`:`  float dn = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = vec4(rgb + dn/255.0, 1.0);`}
}`}

// Rm
function Rm(e,t,s){const o=e.createProgram();for(const[i,l]of[[e.VERTEX_SHADER,If(t)],[e.FRAGMENT_SHADER,$f(t,s)]]){const d=e.createShader(i);if(e.shaderSource(d,l),e.compileShader(d),!e.getShaderParameter(d,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(d)??"melt shader failed to compile");e.attachShader(o,d)}if(e.bindAttribLocation(o,0,"a"),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(o)??"melt program failed to link");const a=i=>e.getUniformLocation(o,i);return{program:o,dir:a("u_dir"),asp:a("u_asp"),t:a("u_t"),p:a("u_p"),f:a("u_f"),c:a("u_c"),th:a("u_th"),half:a("u_half"),one:a("u_one")}}

// Df
function Df(e,t,s){const o=(Math.round(s)%4+4)%4,a=[1,0,-1,0][o],i=[0,1,0,-1][o];return{dx:a,dy:i,asp:o%2?t/Math.max(1,e):e/Math.max(1,t)}}

// Am
const Am=.24;

// Of
function Of(e){return{p:[e.scale,e.melt,e.rise,.8+1.8*e.peaks,.8*e.tilt,1.6*e.shift+Am,Math.pow(4,2*e.blend-1),e.focus,2*e.drift],f:[.8*e.glow,.28*e.vivid]}}

// Tf
function Tf(e,t,s,o,a,i,l){const{canvas:d,gl:r}=e,h=Bf(o,a),u=`${h.count}${l?" deep":""}`;let f=e.programs.get(u);if(f||(f=Rm(r,h.count,l),e.programs.set(u,f)),d.width!==t&&(d.width=t),d.height!==s&&(d.height=s),r.drawingBufferWidth!==t||r.drawingBufferHeight!==s)return null;r.useProgram(f.program);const p=`${u}|${o.join()}|${a.hue}|${a.ground}`;e.paletteKey!==p&&(r.uniform4fv(f.c,h.data),r.uniform1fv(f.th,h.turns),e.paletteKey=p);const g=Df(t,s,a.dir);r.viewport(0,0,t,s),r.uniform2f(f.dir,g.dx,g.dy),r.uniform1f(f.asp,g.asp),r.uniform1f(f.t,i),r.uniform2f(f.one,1,0);const m=Of(a);return r.uniform1fv(f.p,m.p),r.uniform2fv(f.f,m.f),f}

// Pf
const Pf=e=>{console.warn("[melt] WebGL unavailable:",e),Jo="failed"};

// $m
function $m(e,t,s,o,a){const i=G0();if(!i||!_f())return null;const{gl:l}=i;try{const d=Tf(i,e,t,s,o,a,!0);if(!d)return null;const r=[0,1].map(p=>{l.uniform1f(d.half,p),l.drawArrays(l.TRIANGLE_STRIP,0,_0);const g=new Uint8Array(e*t*4);return l.readPixels(0,0,e,t,l.RGBA,l.UNSIGNED_BYTE,g),g});if(l.isContextLost())return null;const[h,u]=r,f=new Uint16Array(e*t*3);for(let p=0;p<t;p++){let g=(t-1-p)*e*4,m=p*e*3;for(let C=0;C<e;C++,g+=4)f[m++]=h[g]<<8|u[g],f[m++]=h[g+1]<<8|u[g+1],f[m++]=h[g+2]<<8|u[g+2]}return f}catch(d){return Pf(d),null}}

// ed
const ed=[{key:"scale",label:"Scale",group:"Bands",min:0,max:100,rest:58,unit:"%",hint:"How broad the liquid shapes are"},{key:"distortion",label:"Melt",group:"Bands",min:0,max:100,rest:52,unit:"%",hint:"How far the seams swell and hang"},{key:"swirl",label:"Rise",group:"Bands",min:0,max:100,rest:58,unit:"%",hint:"How high the stack stands"},{key:"peaks",label:"Peaks",group:"Bands",min:0,max:100,rest:32,unit:"%",hint:"From broad swells to pointed crests"},{key:"tilt",label:"Tilt",group:"Bands",min:-100,max:100,rest:0,unit:"",hint:"Leans the whole stack to one side"},{key:"shift",label:"Shift",group:"Bands",min:-100,max:100,rest:0,unit:"",hint:"Slides the shapes along the frame, to put a peak where you want it"},{key:"blend",label:"Blend",group:"Seams",min:0,max:100,rest:55,unit:"%",hint:"How far each colour runs into the next"},{key:"focus",label:"Focus",group:"Seams",min:0,max:100,rest:50,unit:"%",hint:"Even softness, or tight in places and wide in others"},{key:"glow",label:"Glow",group:"Seams",min:0,max:100,rest:40,unit:"%",hint:"A long halo of light from each brighter band into the darker one"},{key:"hue",label:"Hue",group:"Colour",min:-180,max:180,rest:0,unit:"°",hint:"Turns every colour round the wheel together"},{key:"vivid",label:"Vivid",group:"Colour",min:0,max:100,rest:40,unit:"%",hint:"How hot the colour gets where two bands fuse"},{key:"ground",label:"Ground",group:"Colour",min:0,max:100,rest:50,unit:"%",hint:"Deepens or lifts the last colour, the ground"},{key:"drift",label:"Drift",group:"Motion",min:0,max:100,rest:50,unit:"%",hint:"How far the seams travel sideways as they move"}];

// Dm
const Dm=(e,t)=>{const s=e==null?void 0:e[t.key];return typeof s=="number"&&Number.isFinite(s)?Math.max(t.min,Math.min(t.max,s)):t.rest};

// td
function td(e){const t=typeof(e==null?void 0:e.dir)=="number"&&Number.isFinite(e.dir)?e.dir:0;return{...Object.fromEntries(ed.map(s=>[s.key,Dm(e,s)])),dir:t}}

// sd
function sd(e){const t=td(e);return{scale:t.scale/100,melt:t.distortion/100,rise:t.swirl/100,peaks:t.peaks/100,tilt:t.tilt/100,shift:t.shift/100,blend:t.blend/100,focus:t.focus/100,glow:t.glow/100,vivid:t.vivid/100,drift:t.drift/100,hue:t.hue,ground:t.ground/100,dir:t.dir}}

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
function Q1(){if(Oa==="failed")return null;if(Oa)return Oa;try{const e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!t)throw new Error("no webgl2");const s=t.createProgram();for(const[i,l]of[[t.VERTEX_SHADER,ym],[t.FRAGMENT_SHADER,bm]]){const d=t.createShader(i);if(t.shaderSource(d,l),t.compileShader(d),!t.getShaderParameter(d,t.COMPILE_STATUS))throw new Error(t.getShaderInfoLog(d)??"compile failed");t.attachShader(s,d)}if(t.bindAttribLocation(s,0,"p"),t.linkProgram(s),!t.getProgramParameter(s,t.LINK_STATUS))throw new Error(t.getProgramInfoLog(s)??"link failed");t.useProgram(s),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.uniform1i(t.getUniformLocation(s,"u_lut"),0);const o={};for(const i of["res","form","k","p0","dir","len","half","bend","sig","glow","gsig","lens","night","deep","amp","seed","floor","optics","turn","flow","swirl","pass"])o[i]=t.getUniformLocation(s,`u_${i}`);const a=Math.min(t.getParameter(t.MAX_RENDERBUFFER_SIZE),t.getParameter(t.MAX_VIEWPORT_DIMS)[0]);return Oa={canvas:e,gl:t,u:o,lutKey:"",maxSize:a},Oa}catch(e){return console.warn("[rang] WebGL2 unavailable, CPU fallback:",e),Oa="failed",null}}

// Rf
function Rf(e,t,s,o){const{canvas:a,gl:i,u:l}=e;if(a.width!==t&&(a.width=t),a.height!==s&&(a.height=s),e.lutKey!==o.lut.key){const r=new Float32Array(4096),h=[o.lut.a,o.lut.b,o.lut.ka,o.lut.kb];for(let u=0;u<4;u++)for(let f=0;f<256;f++)r.set(h[u].subarray(f*3,f*3+3),(u*256+f)*4),r[(u*256+f)*4+3]=1;i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,256,4,0,i.RGBA,i.FLOAT,r),e.lutKey=o.lut.key}i.viewport(0,0,t,s),i.uniform2f(l.res,t,s),i.uniform1i(l.form,o.form);const d=new Float32Array(10);d.set(o.k.slice(0,10)),i.uniform1fv(l.k,d),i.uniform2f(l.p0,o.p0x,o.p0y),i.uniform2f(l.dir,o.dx,o.dy),i.uniform1f(l.len,o.len),i.uniform1f(l.half,o.half),i.uniform1f(l.bend,o.bend),i.uniform1f(l.sig,o.sig),i.uniform1f(l.glow,o.glow),i.uniform1f(l.gsig,o.gSig),i.uniform1f(l.lens,o.lens),i.uniform1f(l.night,o.night),i.uniform1f(l.deep,o.deep),i.uniform1f(l.amp,o.amp),i.uniform1ui(l.seed,o.seed>>>0),i.uniform3f(l.floor,o.floor[0],o.floor[1],o.floor[2]),i.uniform1f(l.optics,o.optics),i.uniform1f(l.turn,o.turn),i.uniform1f(l.flow,o.flow),i.uniform1f(l.swirl,o.swirl),i.uniform1i(l.pass,0)}

// Em
function Em(e,t,s){const o=Q1();if(!o||e>o.maxSize||t>o.maxSize)return null;Rf(o,e,t,s);const{gl:a,u:i}=o,l=new Uint16Array(e*t*3),d=Math.max(1,Math.min(t,Math.floor((1<<22)/e))),r=new Uint8Array(e*d*4),h=new Uint8Array(e*d*4);a.enable(a.SCISSOR_TEST);try{for(let u=0;u<t;u+=d){const f=Math.min(d,t-u);a.scissor(0,u,e,f),a.uniform1i(i.pass,1),a.drawArrays(a.TRIANGLES,0,3),a.readPixels(0,u,e,f,a.RGBA,a.UNSIGNED_BYTE,r),a.uniform1i(i.pass,2),a.drawArrays(a.TRIANGLES,0,3),a.readPixels(0,u,e,f,a.RGBA,a.UNSIGNED_BYTE,h);for(let p=0;p<f;p++){const g=(t-1-u-p)*e*3;for(let m=0,C=p*e*4;m<e;m++,C+=4){const x=g+m*3;l[x]=r[C]<<8|h[C],l[x+1]=r[C+1]<<8|h[C+1],l[x+2]=r[C+2]<<8|h[C+2]}}}}finally{a.disable(a.SCISSOR_TEST),a.uniform1i(i.pass,0)}return a.isContextLost()?null:l}

// Al
let Al=null;

// fn
function fn(e,t){if(e<=1)return[50];const o=[0,...t&&t.length===e-1?t:Kt(e),1];return Array.from({length:e},(a,i)=>(o[i]+o[i+1])/2*100)}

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

// ga
const ga=[{id:"lens",label:"Lens",face:0},{id:"drop",label:"Drop",face:0},{id:"drip",label:"Drip",face:0},{id:"wave",label:"Wave",face:0},{id:"ribbon",label:"Ribbon",face:0},{id:"eye",label:"Eye",face:0},{id:"aura",label:"Aura",face:0},{id:"pull",label:"Pull",face:0}];

// sr
const sr={sd:0,u:0,du:0};

// fF
function fF(e,t){const s=.5+t/2,o=-t/(2+t),a=1/(Math.pow(1-o,s)*Math.sqrt(1+o)),i=1-2*Math.min(1,Math.max(0,e)),l=Math.max(1e-6,1-i),d=Math.max(1e-6,1+i),r=Math.pow(l,s)*Math.sqrt(d)*a,h=(-s*Math.pow(l,s-1)*Math.sqrt(d)+.5*Math.pow(l,s)/Math.sqrt(d))*a;return[r,-2*h]}

// pF
function pF(e,t,s,o,a,i,l,d=0){const r=a-o,h=(t-o)/r;if(h<0)return Math.hypot(e-s-d,t-o);const u=1-Math.min(1,h),f=d*u*u,p=-2*d*u/r,[g,m]=fF(h,l),C=e-s-f,x=Math.abs(C)-i*g,E=-(C<0?-1:1)*p-i*m/r;return x/Math.sqrt(1+E*E)}

// C4
function C4(e,t,s){const o=t/2,a=o,i=Math.max(0,ga.findIndex(S=>S.id===e.form)),l=ga[i].face,d=(e.light+l)*Math.PI/180,r=Math.sin(d),h=Math.cos(d),u=Math.abs(r)*o+Math.abs(h)*s/2,f=Math.max(1,Math.abs(h)*o+Math.abs(r)*s/2),p=-u+e.dark/100*.4*2*u,g=u-.08*2*u,m=(.008+Math.pow(e.edge/100,1.3)*.167)*Math.min(t,s),C=(e.tip-50)/50,x=o+r*p,F=s/2+h*p,E=Math.max(1,g-p),j=e.bend/100*.5;let O,T,y;if(e.form==="pull"){const S=Math.cos(e.light*Math.PI/180),v=Math.sin(e.light*Math.PI/180),w=.2+e.size/100*.5,R=.3+e.tip/100*.5,I=(e.bend-50)/50*.6,L=e.dark/100*.4-.02,k=.86;y=[o,s,S,v,w,R,I,L,k],T=(A,$,D)=>{const B=(A-o)*S+($-s/2)*v,G=(-(A-o)*v+($-s/2)*S+s/2)/s,z=Math.min(1,Math.max(0,G)),U=w*(1+.15*z),_=(B/o-I)/U,H=Math.exp(-.5*_*_),W=G-R*H*z,Y=(1-R*H*(1+z*_*_*.15/(1+.15*z)))/s,ce=R*z*H*_/U/o,se=Math.hypot(ce,Y);D.sd=(W-k)/se,D.u=(W-L)/(k-L),D.du=se/(k-L)},O=(A,$)=>(T(A,$,sr),sr.sd)}else if(e.form==="lens"){const S=s*(.92+C*.1),v=Math.min(a*(.9+e.size/100*1.1),S*.98),w=(v+S*S/v)/2,R=w-v;y=[o,S,R,w],O=(I,L)=>{const k=Math.abs(I-o),A=Math.abs(L);return(A-S)*R>k*S?Math.hypot(k,A-S):Math.hypot(k+R,A)-w}}else if(e.form==="aura"){const S=o*(.88+e.size/100*.2),v=s/2*(.88+e.tip/100*.2),w=4.2;y=[o,S,v,s/2],O=(R,I)=>{const L=Math.max(Math.abs((R-o)/S),1e-6),k=Math.max(Math.abs((I-s/2)/v),1e-6),A=Math.pow(Math.pow(L,w)+Math.pow(k,w),1/w),$=Math.pow(Math.max(A,.001),1-w),D=$*Math.pow(L,w-1)/S,B=$*Math.pow(k,w-1)/v;return(A-1)/(Math.sqrt(D*D+B*B)+1e-9)}}else if(e.form==="drop"){const S=a*(.3+e.size/100*.834),v=s*(.887+C*.08)-S,w=v+.2*s,R=S;y=[o,S,v,w,R],O=(I,L)=>{const k=(I-o)/S,A=L-v,$=A<0?w:R,D=A<0?1.5:2.2,B=Math.max(Math.abs(k),1e-6),P=Math.max(Math.abs(A/$),1e-6),G=Math.pow(Math.pow(B,D)+Math.pow(P,D),1/D),z=Math.max(G,.001),U=Math.pow(z,1-D),_=U*Math.pow(B,D-1)/S,H=U*Math.pow(P,D-1)/$;return(G-1)/(Math.sqrt(_*_+H*H)+1e-9)}}else if(e.form==="drip"){const S=a*(.75+e.size/100*.9),v=s*(.9+C*.06);y=[o,S,v,-.35*s],O=(w,R)=>pF(w,R,o,v,-.35*s,S,2)}else if(e.form==="ribbon"){const S=s*(.52+C*.15),v=s*.07,w=s*(.12+e.size/100*.2),R=2*Math.PI*.7/t;y=[S,v,w,R],O=(I,L)=>{const k=S+v*Math.sin(R*I+2.2),A=v*R*Math.cos(R*I+2.2),$=w*(1+.28*Math.sin(R*.8*I+.4)),D=w*.28*R*.8*Math.cos(R*.8*I+.4),B=L-k,P=(B<0?-A:A)+D/2;return(Math.abs(B)-$/2)/Math.sqrt(1+P*P)}}else if(e.form==="wave"){const S=s*(.56+C*.15),v=s*(.02+e.size/100*.1),w=2*Math.PI*.8/t;y=[S,v,w],O=(R,I)=>{const L=S+v*Math.sin(w*R+.6),k=v*w*Math.cos(w*R+.6);return(L-I)/Math.sqrt(1+k*k)}}else{const S=s*(.5+C*.15),v=s*(.16+e.size/100*.24),w=Math.max(v*1.6,t*.72),R=(v+w*w/v)/2,I=R-v;y=[o,S,w,I,R],O=(L,k)=>{const A=Math.abs(k-S),$=Math.abs(L-o);return($-w)*I>A*w?Math.hypot(A,$-w):Math.hypot(A+I,$)-R}}return{sdf:O,stream:T,form:i,k:y,sig:m,p0x:x,p0y:F,dx:r,dy:h,len:E,half:f,bend:j}}

// Hl
let Hl=null;

// d6
const d6=`const CRC = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC[n] = c >>> 0
}
const chunk = (type, data) => {
  const head = new Uint8Array(8)
  new DataView(head.buffer).setUint32(0, data.length)
  for (let i = 0; i < 4; i++) head[4 + i] = type.charCodeAt(i)
  let c = 0xffffffff
  for (const part of [head.subarray(4), data]) for (let i = 0; i < part.length; i++) c = CRC[(c ^ part[i]) & 255] ^ (c >>> 8)
  const tail = new Uint8Array(4)
  new DataView(tail.buffer).setUint32(0, (c ^ 0xffffffff) >>> 0)
  return [head, data, tail]
}
const join = (parts, size) => {
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}
onmessage = async (e) => {
  const { width: w, height: h, rgb } = e.data
  try {
    const stride = w * 6
    const cs = new CompressionStream('deflate')
    const writer = cs.writable.getWriter()
    const idat = []
    const reading = (async () => {
      const reader = cs.readable.getReader()
      let held = []
      let size = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (value) { held.push(value); size += value.length }
        if ((done && size) || size >= 1 << 20) { idat.push(...chunk('IDAT', join(held, size))); held = []; size = 0 }
        if (done) break
      }
    })()
    let prev = new Uint8Array(stride)
    let cur = new Uint8Array(stride)
    for (let y0 = 0; y0 < h; y0 += 64) {
      const n = Math.min(64, h - y0)
      const out = new Uint8Array(n * (stride + 1))
      for (let r = 0; r < n; r++) {
        const src = (y0 + r) * w * 3
        for (let i = 0; i < w * 3; i++) {
          const v = rgb[src + i]
          cur[i * 2] = v >>> 8
          cur[i * 2 + 1] = v & 255
        }
        const o = r * (stride + 1)
        out[o] = 4
        for (let i = 0; i < stride; i++) {
          const a = i >= 6 ? cur[i - 6] : 0
          const b = prev[i]
          const c = i >= 6 ? prev[i - 6] : 0
          const pa = Math.abs(b - c)
          const pb = Math.abs(a - c)
          const pc = Math.abs(a + b - 2 * c)
          out[o + 1 + i] = cur[i] - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)
        }
        const t = prev
        prev = cur
        cur = t
      }
      await writer.write(out)
    }
    await writer.close()
    await reading
    const ihdr = new Uint8Array(13)
    const dv = new DataView(ihdr.buffer)
    dv.setUint32(0, w)
    dv.setUint32(4, h)
    ihdr[8] = 16
    ihdr[9] = 2
    const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), ...chunk('IHDR', ihdr), ...idat, ...chunk('IEND', new Uint8Array(0))]
    postMessage({ blob: new Blob(parts, { type: 'image/png' }) })
  } catch (err) {
    postMessage({ error: String(err) })
  }
}`;

// u6
function u6(){return Hl||(Hl=new Worker(URL.createObjectURL(new Blob([d6],{type:"text/javascript"})))),Hl}

// f6
function f6(e,t,s){return new Promise((o,a)=>{let i;try{i=u6()}catch(h){a(h instanceof Error?h:new Error("The 16-bit encoder could not start."));return}const l=()=>{i.removeEventListener("message",d),i.removeEventListener("error",r)},d=h=>{l(),h.data.blob?o(h.data.blob):a(new Error(h.data.error??"16-bit encode failed"))},r=()=>{l(),Hl=null,a(new Error("16-bit encode worker failed"))};i.addEventListener("message",d),i.addEventListener("error",r),i.postMessage({width:t,height:s,rgb:e},[e.buffer])})}

// St
const St={form:"lens",size:50,tip:50,edge:35,light:0,dark:25,bend:50,ground:-58,split:58,calm:0,night:0,glow:0,grain:28,optics:0,turn:0,flow:0,swirl:0};

// Gn
const Gn=e=>({form:ga.some(t=>t.id===(e==null?void 0:e.form))?e==null?void 0:e.form:St.form,size:Ft(e==null?void 0:e.size,St.size),tip:Ft(e==null?void 0:e.tip,St.tip),edge:Ft(e==null?void 0:e.edge,St.edge),light:Ft(e==null?void 0:e.light,St.light,-180,180),dark:Ft(e==null?void 0:e.dark,St.dark),bend:Ft(e==null?void 0:e.bend,St.bend),ground:Ft(e==null?void 0:e.ground,St.ground,-180,180),split:Ft(e==null?void 0:e.split,St.split),calm:Ft(e==null?void 0:e.calm,St.calm),night:Ft(e==null?void 0:e.night,St.night),glow:Ft(e==null?void 0:e.glow,St.glow),grain:Ft(e==null?void 0:e.grain,St.grain),optics:Ft(e==null?void 0:e.optics,St.optics??0),turn:Ft(e==null?void 0:e.turn,St.turn??0,-180,180),flow:Ft(e==null?void 0:e.flow,St.flow??0),swirl:Ft(e==null?void 0:e.swirl,St.swirl??0)});

// xe
const xe=20.75;

// f5
let f5=Promise.resolve();

// p6
function p6(e,t,s){const o=f5.then(()=>f6(e,t,s));return f5=o.catch(()=>{}),o}

// Im
function Im(e,t){const s=G0();return s?(s.canvas.width!==e&&(s.canvas.width=e),s.canvas.height!==t&&(s.canvas.height=t),s.gl.drawingBufferWidth===e&&s.gl.drawingBufferHeight===t&&!s.gl.isContextLost()):!1}

// h6
function h6(){return typeof Worker<"u"&&typeof CompressionStream<"u"}
// From the original Y4 table and function iy(), without labels, text and pictures (Studio has none).
const Y4={RANG:{pixels:(e,t,s)=>{const o=Gn(s.rang);return Em(e,t,E4(o,C4(o,e,t),e,t,s.stops,s.divs))}},BOKASHI:{pixels:(e,t,s)=>lF(e,t,s.stops,s.divs,s.bokashi)},MELT:{pixels:(e,t,s,o=xe)=>$m(e,t,s.stops,sd(s.flow),o)}};
async function png16(e,t,s,o){const a=Y4[s.type],i=a==null?void 0:a.pixels(e,t,s,o);return i?p6(i,e,t):null}

export { png16, h6 as canPng16 };
