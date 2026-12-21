/* eslint-disable */
// @ts-nocheck
// Melt, from Gradient Builder (feralui.dev/gradients), by Linh and Sarthak Navalekar.
// The original repository was lost; this is the original drawing code recovered from the
// site's production bundle (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026), kept as it
// was so pictures match the original exactly. Names are the bundle's own; see melt.ts for
// a typed entry point. Do not reformat or "tidy" the maths: compare against the original first.
// One change from the bundle: G0 makes an OffscreenCanvas when there is no document (Web Worker),
// so thumbnails drawn in a worker use the same WebGL path.
// xe
const xe=20.75;

// Jo
let Jo=null;

// n0
const n0=160;

// _0
const _0=(n0+1)*2;

// Sm
function Sm(){const e=new Float32Array(_0*2);for(let t=0;t<=n0;t++){const s=t/n0;e.set([s,0,s,1],t*4)}return e}

// G0
function G0(){if(Jo==="failed")return null;if(Jo)return Jo;const e=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1),t=e.getContext("webgl",{alpha:!1,antialias:!1,depth:!1,stencil:!1});return t?(t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,Sm(),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),Jo={canvas:e,gl:t,programs:new Map,paletteKey:""},Jo):(Jo="failed",null)}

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

// Nm
function Nm(e,t,s,o,a,i){const l=G0();if(!l)return!1;try{return Tf(l,t,s,o,a,i,!1)?(l.gl.drawArrays(l.gl.TRIANGLE_STRIP,0,_0),e.drawImage(l.canvas,0,0,t,s),!l.gl.isContextLost()):!1}catch(d){return Pf(d),!1}}

// ed
const ed=[{key:"scale",label:"Scale",group:"Bands",min:0,max:100,rest:58,unit:"%",hint:"How broad the liquid shapes are"},{key:"distortion",label:"Melt",group:"Bands",min:0,max:100,rest:52,unit:"%",hint:"How far the seams swell and hang"},{key:"swirl",label:"Rise",group:"Bands",min:0,max:100,rest:58,unit:"%",hint:"How high the stack stands"},{key:"peaks",label:"Peaks",group:"Bands",min:0,max:100,rest:32,unit:"%",hint:"From broad swells to pointed crests"},{key:"tilt",label:"Tilt",group:"Bands",min:-100,max:100,rest:0,unit:"",hint:"Leans the whole stack to one side"},{key:"shift",label:"Shift",group:"Bands",min:-100,max:100,rest:0,unit:"",hint:"Slides the shapes along the frame, to put a peak where you want it"},{key:"blend",label:"Blend",group:"Seams",min:0,max:100,rest:55,unit:"%",hint:"How far each colour runs into the next"},{key:"focus",label:"Focus",group:"Seams",min:0,max:100,rest:50,unit:"%",hint:"Even softness, or tight in places and wide in others"},{key:"glow",label:"Glow",group:"Seams",min:0,max:100,rest:40,unit:"%",hint:"A long halo of light from each brighter band into the darker one"},{key:"hue",label:"Hue",group:"Colour",min:-180,max:180,rest:0,unit:"°",hint:"Turns every colour round the wheel together"},{key:"vivid",label:"Vivid",group:"Colour",min:0,max:100,rest:40,unit:"%",hint:"How hot the colour gets where two bands fuse"},{key:"ground",label:"Ground",group:"Colour",min:0,max:100,rest:50,unit:"%",hint:"Deepens or lifts the last colour, the ground"},{key:"drift",label:"Drift",group:"Motion",min:0,max:100,rest:50,unit:"%",hint:"How far the seams travel sideways as they move"}];

// Dm
const Dm=(e,t)=>{const s=e==null?void 0:e[t.key];return typeof s=="number"&&Number.isFinite(s)?Math.max(t.min,Math.min(t.max,s)):t.rest};

// td
function td(e){const t=typeof(e==null?void 0:e.dir)=="number"&&Number.isFinite(e.dir)?e.dir:0;return{...Object.fromEntries(ed.map(s=>[s.key,Dm(e,s)])),dir:t}}

// sd
function sd(e){const t=td(e);return{scale:t.scale/100,melt:t.distortion/100,rise:t.swirl/100,peaks:t.peaks/100,tilt:t.tilt/100,shift:t.shift/100,blend:t.blend/100,focus:t.focus/100,glow:t.glow/100,vivid:t.vivid/100,drift:t.drift/100,hue:t.hue,ground:t.ground/100,dir:t.dir}}

// l4
function l4(e,t,s,o,a,i=xe){if(Nm(e,t,s,o,sd(a),i))return;const l=e.createLinearGradient(0,0,t,0);o.forEach((d,r)=>l.addColorStop(o.length>1?r/(o.length-1):0,d)),e.fillStyle=l,e.fillRect(0,0,t,s)}

// Gf
const Gf={...Object.fromEntries(ed.map(e=>[e.key,e.rest])),dir:0};

// wt
const wt="#FFFFFF";

// Da
const Da="#1A1030";

// Bm
const Bm=[{id:"ml10",name:"Flamingo",stops:["#FFF0F3","#F7A3C3","#F3528D","#B02A9A","#391B99","#140741"],ink:wt},{id:"ml3",name:"Lagoon",stops:["#D2FEFA","#63EDE8","#46B4D5","#1D5DDB","#02074A"],ink:wt},{id:"d-melt",name:"Molten",stops:["#FFF3C4","#FFC21A","#FF3B1F","#2A2BFF","#050848"],ink:wt},{id:"ml11",name:"Glacier",stops:["#F6FBFF","#C3E8F9","#6DBAEE","#2C71D4","#0F25A2","#02074A"],ink:wt},{id:"ml14",name:"Daybreak",stops:["#1B2BD6","#7857ED","#F469A7","#F8B67A","#FFF1DC"],ink:Da},{id:"ml4",name:"Ember",stops:["#FFF0C2","#FAB749","#F66435","#BF223E","#2C0419"],ink:wt},{id:"ml5",name:"Iris",stops:["#FCE7DE","#F69BD0","#995EED","#2F2CD5","#090847"],ink:wt},{id:"ml25",name:"Jade",stops:["#F1FFE8","#A8F0A0","#2FBF71","#0E7C61","#0A3D3F","#042421"],ink:wt},{id:"ml8",name:"Prism",stops:["#163CDA","#4FB5E8","#F4FBFF","#F9D351","#F78036","#ED3C26","#6E0B2C","#2E040F"],ink:wt},{id:"ml20",name:"Wine",stops:["#FFE9E4","#FF9B85","#E23E57","#88304E","#311D3F","#200A2D"],ink:wt},{id:"ml31",name:"Neptune",stops:["#D6FAFE","#7DE3F2","#3F9EEF","#5E41EA","#401B7C","#1B053C"],ink:wt},{id:"ml34",name:"Sherbet",stops:["#F16F3E","#F5A25A","#F8CE80","#FCEA9E","#FFFBEE"],ink:Da},{id:"ml21",name:"Orchid",stops:["#FFF0FA","#F0BCF9","#C284F3","#7B2CBF","#3B0F68","#1D0538"],ink:wt},{id:"ml18",name:"Sunset",stops:["#FFF2B3","#F8C56A","#F4854A","#DE3F63","#473AA7","#060B4C"],ink:wt},{id:"ml6",name:"Peacock",stops:["#D3FDDA","#58DC86","#3DA19C","#2266A4","#2E1E93","#0E0646"],ink:wt},{id:"ml35",name:"Blush",stops:["#E7356F","#F47983","#F7ACA0","#FBDACB","#FFF7F0"],ink:Da},{id:"ml33",name:"Voltage",stops:["#F0FEFF","#7FEBF5","#5E98EF","#8140E9","#932889","#290326"],ink:wt},{id:"ml12",name:"Saffron",stops:["#FEF4CC","#FADD72","#F4AF3C","#E68030","#9B3469","#260529"],ink:wt},{id:"ml15",name:"Ink",stops:["#F2F4F7","#9AA7C7","#3B4A8C","#12173A","#0B0F31"],ink:wt},{id:"ml2",name:"Rani",stops:["#FCDAC5","#F88F41","#F64380","#6B2BE2","#18063D"],ink:wt},{id:"ml37",name:"Cloud",stops:["#3C41E6","#627FED","#97C4F5","#D9EBFC","#FBFDFF"],ink:Da},{id:"ml23",name:"Aurora",stops:["#EFFFF4","#66F8A7","#4CC4B8","#7C4FE4","#7F257F","#26032C"],ink:wt},{id:"ml17",name:"Solar",stops:["#FFFBE8","#FBE476","#F6A445","#F35D73","#C22B4E","#3B0F68","#1D0538"],ink:wt},{id:"ml22",name:"Candy",stops:["#FFF5F9","#FBC5E1","#F785B5","#B18CF5","#5E60CE","#120848"],ink:wt},{id:"ml32",name:"Cinema",stops:["#FFE9C8","#FF9F45","#E8505B","#6A3FA0","#0E5A8A","#041935"],ink:wt},{id:"ml36",name:"Lilac",stops:["#5B2DDF","#995DEF","#D29DF5","#F1D8FB","#FDF7FF"],ink:Da},{id:"ml16",name:"Fuse",stops:["#FFE8E0","#F2775B","#F24ECD","#3C3BE6","#0B0846"],ink:wt},{id:"ml38",name:"Spring",stops:["#0B8F8F","#22C7A0","#8FE8B0","#E3F9C8","#FBFFF2"],ink:Da},{id:"ml9",name:"Dusk",stops:["#FDE2D3","#F29D9A","#DD449A","#7035AE","#1F2384","#050946"],ink:wt}];

// Jd
const Jd=22;

// Lm
const Lm=23;

// _f
function _f(){var t;const e=G0();return e?(((t=e.gl.getShaderPrecisionFormat(e.gl.FRAGMENT_SHADER,e.gl.HIGH_FLOAT))==null?void 0:t.precision)??0)>=Lm:!1}

// Im
function Im(e,t){const s=G0();return s?(s.canvas.width!==e&&(s.canvas.width=e),s.canvas.height!==t&&(s.canvas.height=t),s.gl.drawingBufferWidth===e&&s.gl.drawingBufferHeight===t&&!s.gl.isContextLost()):!1}
export { l4 as paintMelt, td as meltNorm, ed as MELT_DIALS, Gf as MELT_DEFAULTS, Bm as MELT_PALETTES, Jd as MELT_SPEED_DEFAULT, xe as MELT_STILL_T, Nf as MELT_MAX_COLOURS };
