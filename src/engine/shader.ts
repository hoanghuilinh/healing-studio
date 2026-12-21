// Each style is a small GLSL body that sets `c`, an OKLab colour. The common
// header below gives every body the same inputs and helpers; buildFrag()
// glues one body into a full fragment shader, compiled on first use.
//
// Inputs inside a body:
//   uv   0..1, y grows downwards (same as the rings on screen)
//   asp  width / height
//   t    animation time
//   fc   gl_FragCoord.xy in device pixels
//   u_p  the style's sliders, each 0..1
//   u_center  the centre ring (Radial, Conic, Rings, Blocks, Forms)
// Helpers: ramp, rampLin, spots, flowField, linearT, rot, hash, noise, fbm, fbm3.

import type { StyleId } from '../data/styles';

export const VERT = `attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const HEADER = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform int u_n;
uniform vec3 u_lab[6];   // colours in the user's order (for rings)
uniform vec2 u_pos[6];   // ring positions, 0..1, y down
uniform vec3 u_rlab[6];  // colours sorted by stop (for the ramp)
uniform float u_stop[6];
uniform vec3 u_dark;     // darkest colour
uniform vec3 u_light;    // lightest colour
uniform vec2 u_center;   // centre ring, 0..1, y down
uniform vec4 u_p;
uniform float u_grain;
uniform float u_seed;

const float PI = 3.14159265;

vec3 lab2rgb(vec3 c){
  float l_ = c.x + 0.3963377774*c.y + 0.2158037573*c.z;
  float m_ = c.x - 0.1055613458*c.y - 0.0638541728*c.z;
  float s_ = c.x - 0.0894841775*c.y - 1.2914855480*c.z;
  float l = l_*l_*l_, m = m_*m_*m_, s = s_*s_*s_;
  vec3 lin = vec3( 4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
                  -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
                  -0.0041960863*l - 0.7034186147*m + 1.7076147010*s);
  lin = clamp(lin, 0.0, 1.0);
  vec3 lo = lin * 12.92;
  vec3 hi = 1.055 * pow(lin, vec3(1.0/2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), lin));
}

float hash(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0 - 2.0*f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a*noise(p); p = p*2.03 + 17.1; a *= 0.5; }
  return v;
}
float fbm3(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++){ v += a*noise(p); p = p*1.9 + 11.7; a *= 0.45; }
  return v / 0.8;
}

// Smooth ramp through the sorted stops.
vec3 ramp(float x){
  x = clamp(x, 0.0, 1.0);
  vec3 c = u_rlab[0];
  for (int i = 1; i < 6; i++){
    if (i >= u_n) break;
    float a = u_stop[i-1];
    float b = max(u_stop[i], a + 1e-4);
    c = mix(c, u_rlab[i], smoothstep(a, b, x));
  }
  return c;
}

// Straight-line ramp, same maths as CSS gradients (used where we export exact CSS).
vec3 rampLin(float x){
  x = clamp(x, 0.0, 1.0);
  vec3 c = u_rlab[0];
  for (int i = 1; i < 6; i++){
    if (i >= u_n) break;
    float a = u_stop[i-1];
    float b = max(u_stop[i], a + 1e-4);
    c = mix(c, u_rlab[i], clamp((x - a) / (b - a), 0.0, 1.0));
  }
  return c;
}

// Inverse-distance blend of the rings. Lower power = softer.
vec3 spots(vec2 uv, float power, float asp){
  vec3 acc = vec3(0.0); float ws = 0.0;
  vec2 q = uv * vec2(asp, 1.0);
  for (int i = 0; i < 6; i++){
    if (i >= u_n) break;
    vec2 s = u_pos[i] * vec2(asp, 1.0);
    float d = length(q - s);
    float w = 1.0 / pow(d*d + 0.0025, power);
    acc += u_lab[i] * w; ws += w;
  }
  return acc / ws;
}

vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }

// Position along a direction, normalised so the corners land on 0 and 1 (like CSS).
float linearT(vec2 uv, float ang, float asp){
  vec2 dir = vec2(sin(ang), -cos(ang));
  vec2 d = (uv - 0.5) * vec2(asp, 1.0);
  float half_ = 0.5 * (abs(dir.x) * asp + abs(dir.y));
  return dot(d, dir) / (2.0 * half_) + 0.5;
}

// Two rounds of smooth domain warping, then the ring blend: reads like drifting smoke.
vec3 flowField(vec2 uv, float asp, float t, float warp, float scale, float blend){
  float sc = mix(0.6, 3.0, scale);
  vec2 q = uv * vec2(asp, 1.0) * sc + u_seed * 10.0;
  vec2 a = vec2(fbm3(q + vec2(t*0.05, 0.0)), fbm3(q + vec2(5.2, 1.3) - vec2(0.0, t*0.04))) - 0.5;
  vec2 b = vec2(fbm3(q + a*1.6 + vec2(1.7, 9.2)), fbm3(q + a*1.6 + vec2(8.3, 2.8) + t*0.03)) - 0.5;
  return spots(uv + b * warp * 0.8, mix(2.4, 0.7, blend), asp);
}
`;

const FOOTER = `
  vec3 rgb = lab2rgb(c);
  float g = hash(fc + u_seed * 311.0 + fract(t) * 17.0) - 0.5;
  rgb += g * u_grain * 0.14;
  gl_FragColor = vec4(rgb, 1.0);
}`;

export function buildFrag(id: StyleId): string {
  return `${HEADER}
void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 uv = vec2(fc.x / u_res.x, 1.0 - fc.y / u_res.y);
  float asp = u_res.x / u_res.y;
  float t = u_time;
  vec3 c = vec3(0.5, 0.0, 0.0);
  {
${BODIES[id]}
  }
${FOOTER}`;
}

const BODIES: Record<StyleId, string> = {
  /* ---------------- Soft ---------------- */
  flow: `
    c = flowField(uv, asp, t, u_p.x, u_p.y, u_p.z);`,

  mesh: `
    vec2 drift = vec2(sin(t*0.3 + uv.y*3.0), cos(t*0.25 + uv.x*3.0)) * 0.015;
    c = spots(uv + drift, mix(2.6, 0.6, u_p.x), asp);`,

  still: `
    vec2 q = uv - 0.5;
    float r = length(q * vec2(asp, 1.0));
    q = rot(q, (u_p.x - 0.3) * 4.0 * exp(-r * 2.2));
    float f = mix(2.0, 10.0, u_p.y);
    q.x += sin(q.y*f + u_seed*6.0 + t*0.3) * 0.09 * u_p.z;
    q.y += sin(q.x*f*0.8 + u_seed*3.0 + t*0.25) * 0.09 * u_p.z;
    c = spots(q + 0.5, mix(2.4, 0.8, u_p.w), asp);`,

  retro: `
    vec2 w = vec2(fbm3(uv*1.4 + u_seed*5.0 + t*0.04), fbm3(uv*1.4 + 7.3 - t*0.03)) - 0.5;
    c = spots(uv + w * u_p.z * 0.35, mix(1.6, 0.55, u_p.x), asp);
    vec2 v = (uv - 0.5) * vec2(asp, 1.0);
    c.x -= u_p.y * 0.18 * smoothstep(0.35, 1.0, length(v));
    c.x += 0.02;`,

  ios: `
    float base = linearT(uv, 2.5, asp);
    c = ramp(base);
    float rad = mix(0.25, 0.7, u_p.y);
    float soft = mix(0.02, 0.45, u_p.z);
    for (int i = 0; i < 2; i++){
      float fi = float(i);
      vec2 ctr = mix(vec2(0.22, 0.28), vec2(0.82, 0.78), fi) + 0.04*vec2(sin(t*0.3 + fi*2.0), cos(t*0.25 + fi));
      ctr = (ctr - 0.5) * vec2(asp, 1.0);
      float d = length((uv - 0.5) * vec2(asp, 1.0) - ctr);
      float m = 1.0 - smoothstep(rad - soft, rad + soft, d);
      vec3 cc = ramp(fract(base + 0.35 + fi*0.3));
      c = mix(c, cc, m * 0.85);
    }`,

  watercolor: `
    c = u_light;
    c.x = max(c.x, 0.96); c.yz *= 0.2;
    for (int i = 0; i < 6; i++){
      if (i >= u_n) break;
      float fi = float(i);
      float r = mix(0.18, 0.6, u_p.x);
      vec2 q = uv * vec2(asp, 1.0) * mix(1.5, 4.0, u_p.z) + fi * 7.3 + u_seed * 9.0 + t * 0.015;
      vec2 warp = (vec2(fbm(q), fbm(q + 4.7)) - 0.5) * r * 1.6;
      vec2 d = (uv - u_pos[i]) * vec2(asp, 1.0) + warp;
      float n = fbm(q * 2.3 + 1.9);
      float dist = length(d) / r + (n - 0.5) * 0.35;
      float m = 1.0 - smoothstep(mix(0.85, 0.4, u_p.y), 1.0, dist);
      float edge = smoothstep(0.6, 0.98, dist) * m;
      float gran = noise(fc * 0.6 + fi * 13.0) - 0.5;
      vec3 pig = u_lab[i];
      pig.x -= edge * 0.14 * u_p.w + gran * 0.03 * m;
      c = mix(c, pig, m * (0.72 + 0.2 * n));
    }
    c.x += (noise(fc * 0.35) - 0.5) * 0.025 + (noise(fc * 0.05) - 0.5) * 0.02;`,

  sky: `
    float h = (fbm(vec2(uv.x*2.0, uv.y*3.0) + u_seed*9.0 + t*0.03) - 0.5) * u_p.y * 0.35;
    c = ramp(pow(clamp(uv.y + h, 0.0, 1.0), mix(0.45, 2.2, u_p.x)));`,

  sunrise: `
    float y = uv.y + (uv.x - 0.5) * (u_p.x - 0.5) * 0.7;
    float brush = (fbm3(vec2(uv.x*1.2, uv.y*22.0) + u_seed*5.0 + vec2(t*0.02, 0.0)) - 0.5) * u_p.z * 0.14;
    c = ramp(pow(clamp(y + brush, 0.0, 1.0), mix(0.45, 2.0, u_p.y)));`,

  kasane: `
    float layers = floor(3.0 + u_p.x * 9.0);
    float y = uv.y + (uv.x - 0.5) * (u_p.w - 0.5) * 0.6;
    float s0 = y * layers;
    float idx0 = floor(s0);
    y += u_p.z * 0.05 * sin(uv.x*3.0*asp + idx0*2.1 + u_seed*6.0 + t*0.3);
    float s = clamp(y, 0.0, 0.9999) * layers;
    float idx = floor(s), f = fract(s);
    float b = mix(0.04, 0.5, u_p.y);
    float k = smoothstep(0.5 - b, 0.5 + b, f);
    c = mix(ramp(idx / (layers - 1.0) - 0.5/layers), ramp((idx + 1.0) / (layers - 1.0) - 0.5/layers), k);
    c.x += 0.03 * (1.0 - abs(f - 0.5) * 2.0);`,

  melt: `
    float bands = floor(3.0 + u_p.x * 10.0);
    float drip = (fbm3(vec2(uv.x*asp*mix(1.5, 5.0, u_p.z), t*0.05 + u_seed*4.0)) - 0.5);
    float y = uv.y + u_p.y * 0.22 * drip + 0.04 * sin(uv.x*asp*mix(2.0, 9.0, u_p.z) + t*0.3);
    float s = clamp(y, 0.0, 1.0) * bands;
    float k = floor(s) + smoothstep(0.35, 1.0, fract(s));
    c = ramp(k / bands);
    vec2 g = (uv - vec2(0.5, 0.72)) * vec2(asp * 0.55, 1.6);
    c.x += u_p.w * 0.22 * exp(-dot(g, g) * 3.0);
    c.yz *= 1.0 + u_p.w * 0.25;`,

  aurora: `
    float x = uv.x + u_p.y * 0.18 * sin(uv.y*2.5 + fbm3(uv*1.5 + u_seed*7.0 + t*0.06)*5.0);
    float edge = mix(0.78, 0.42, u_p.x) + 0.1 * sin(x*3.5 + t*0.2 + u_seed*6.0) + 0.05 * sin(x*9.0 - t*0.3);
    float above = edge - uv.y;
    float fade = above > 0.0 ? exp(-above * mix(5.0, 2.2, u_p.x)) : exp(above * 40.0);
    float rays = 0.45 + 0.55 * pow(noise(vec2(x*18.0, t*0.15 + u_seed*5.0)), 1.6) + 0.35 * fbm3(vec2(x*5.0, t*0.05));
    float m = clamp(fade * rays, 0.0, 1.0);
    vec3 sky = u_dark; sky.x *= mix(0.45, 0.7, uv.y);
    vec3 curtain = ramp(clamp(0.95 - above * 1.5, 0.0, 1.0));
    c = mix(sky, curtain, m);
    c.x += m * mix(0.05, 0.3, u_p.z) * (0.6 + 0.4 * m);`,

  silk: `
    float f = mix(2.0, 9.0, u_p.x);
    vec2 q = rot((uv - 0.5) * vec2(asp, 1.0), u_p.y * 2.0 * PI);
    float fold = sin(q.y*f + 1.6*sin(q.x*f*0.55 + t*0.25 + u_seed*6.0) + 0.6*sin(q.x*f*1.3 - t*0.18));
    c = ramp(0.5 + q.y*0.8 + fold*0.12);
    c.x += u_p.z * 0.14 * fold * smoothstep(-0.2, 1.0, fold);`,

  haze: `
    float n = fbm3(uv * vec2(asp, 1.0) * mix(1.0, 6.0, u_p.x) + u_seed*11.0 + vec2(t*0.03, -t*0.02));
    c = ramp(clamp((n - 0.5) * mix(1.5, 4.5, u_p.y) + 0.5, 0.0, 1.0));`,

  /* ---------------- Lines ---------------- */
  linear: `
    c = rampLin(linearT(uv, u_p.x * 2.0 * PI, asp));`,

  stripes: `
    float count = floor(2.0 + u_p.y * 22.0);
    float s = linearT(uv, u_p.x * 2.0 * PI, asp) * count + t*0.15;
    float idx = floor(s), f = fract(s);
    float soft = max(u_p.z * 0.5, 0.002);
    float k = smoothstep(1.0 - soft, 1.0, f);
    c = mix(ramp(fract((idx + 0.5) / count)), ramp(fract((idx + 1.5) / count)), k);`,

  waves: `
    float layers = floor(3.0 + u_p.z * 13.0);
    float freq = mix(10.0, 2.0, u_p.y);
    float off = u_p.x * 0.9 * sin(uv.x*freq*asp + uv.y*layers*1.7 + t*0.4 + u_seed*6.0);
    float yy = uv.y * layers + off;
    float li = floor(yy);
    float f = fract(yy);
    float k = smoothstep(0.78, 1.0, f);
    c = mix(ramp(clamp(li / (layers - 1.0), 0.0, 1.0)), ramp(clamp((li + 1.0) / (layers - 1.0), 0.0, 1.0)), k);
    c.x -= 0.05 * (1.0 - f);`,

  bars: `
    float n = floor(4.0 + u_p.x * 36.0);
    float x = uv.x * n;
    float idx = floor(x), f = fract(x);
    float cx = (idx + 0.5) / n;
    float lift = 0.5 + 0.5 * sin(idx*2.4 + u_seed*20.0 + t*0.5);
    c = mix(ramp(cx), ramp(1.0 - cx), clamp(uv.y * u_p.y + lift * u_p.y * 0.3, 0.0, 1.0));
    float g = u_p.z * 0.45;
    float edge = smoothstep(0.0, 0.04, f - g*0.5) * smoothstep(0.0, 0.04, 1.0 - g*0.5 - f);
    c = mix(u_dark, c, mix(1.0, edge, step(0.001, g)));`,

  columns: `
    float n = floor(6.0 + u_p.y * 30.0);
    float idx = floor(uv.x * n);
    float cx = (idx + 0.5) / n;
    float env = mix(pow(cx, 1.3), sin(cx * PI), u_p.x);
    float h = 0.12 + 0.8 * env + 0.03 * sin(idx*1.3 + t*0.6 + u_seed*9.0);
    float top = 1.0 - h;
    float spread = mix(0.002, 0.25, u_p.z);
    float m = smoothstep(top - spread, top + 0.002, uv.y);
    vec3 col = ramp(mix(0.3, 1.0, clamp((uv.y - top) / max(h, 0.01), 0.0, 1.0)));
    c = mix(ramp(0.0), col, m);`,

  prism: `
    float n = floor(6.0 + u_p.z * 26.0);
    float x = uv.x * n;
    float idx = floor(x), f = fract(x);
    float cx = (idx + 0.5) / n;
    float bell = exp(-pow((cx - 0.5) / mix(0.12, 0.5, u_p.x), 2.0));
    float h = bell * mix(0.3, 0.95, u_p.y) * (0.92 + 0.08*sin(idx*2.7 + t*0.5 + u_seed*7.0));
    float y = smoothstep(1.0 - h - 0.12, 1.0 - h * 0.2, uv.y);
    c = ramp(y);
    c.x += (f - 0.5) * 0.06 * u_p.w;
    c.x += bell * y * (1.0 - y) * 0.25;`,

  lines: `
    c = u_light;
    float turns = mix(1.0, 4.0, u_p.x);
    float amp = mix(0.12, 0.4, u_p.y);
    float th = mix(0.04, 0.16, u_p.z);
    for (int k = 0; k < 2; k++){
      float fk = float(k);
      float ph = fk * 2.1 + u_seed * 6.0 + t * 0.3;
      float cy = 0.5 + (fk - 0.5) * 0.22;
      float w = uv.x * turns * PI * 2.0 / asp * asp;
      float yc = cy + amp * sin(w + ph);
      float slope = amp * turns * PI * 2.0 * cos(w + ph);
      float d = (uv.y - yc) / sqrt(1.0 + slope*slope / (asp*asp));
      float s = d / th;
      float shadow = exp(-max(abs(d) - th, 0.0) * 25.0) * step(0.0, d) * u_p.w;
      c.x -= shadow * 0.1;
      if (abs(s) < 1.0) {
        vec3 tube = ramp(clamp(0.2 + 0.8 * uv.x + fk * 0.15, 0.0, 1.0));
        tube.x += 0.12 * pow(1.0 - abs(s + 0.35), 3.0) - 0.08 * s;
        float aa = smoothstep(1.0, 0.96, abs(s));
        c = mix(c, tube, aa);
      }
    }`,

  /* ---------------- Shapes ---------------- */
  radial: `
    vec2 d = (uv - u_center) * vec2(asp, 1.0);
    c = rampLin(length(d) / mix(0.25, 1.4, u_p.x));`,

  conic: `
    vec2 d = (uv - u_center) * vec2(asp, 1.0);
    float a = atan(d.x, -d.y) / (2.0 * PI);
    c = rampLin(fract(a - u_p.x + t*0.02));`,

  glow: `
    c = u_dark;
    vec2 q = uv * vec2(asp, 1.0);
    float r = mix(0.12, 0.6, u_p.x);
    for (int i = 0; i < 6; i++){
      if (i >= u_n) break;
      float fi = float(i);
      vec2 s = (u_pos[i] + 0.03 * vec2(sin(t*0.5 + fi*2.1), cos(t*0.4 + fi*1.3))) * vec2(asp, 1.0);
      float g = exp(-dot(q - s, q - s) / (r*r));
      c = mix(c, u_lab[i], g * mix(0.5, 1.0, u_p.y));
      c.x += g * g * 0.12 * u_p.y;
    }`,

  pixel: `
    float cell = mix(10.0, 90.0, u_p.x) * (u_res.y / 800.0);
    vec2 cid = floor(fc / cell);
    vec2 centre = (cid + 0.5) * cell;
    vec2 cuv = vec2(centre.x / u_res.x, 1.0 - centre.y / u_res.y);
    vec3 cc = flowField(cuv, asp, t, 0.55, 0.35, 0.55);
    vec2 f = (fc - centre) / cell;
    float gap = u_p.y * 0.35;
    float rr = u_p.z * (0.5 - gap*0.5);
    vec2 b = vec2(0.5 - gap*0.5 - rr);
    float sd = length(max(abs(f) - b, 0.0)) - rr;
    float inside = 1.0 - smoothstep(-0.02, 0.02, sd);
    c = mix(mix(u_dark, cc, 0.25), cc, gap < 0.001 ? 1.0 : inside);`,

  glassy: `
    float n = mix(3.0, 12.0, u_p.x);
    vec2 g = vec2(uv.x * asp, uv.y) * n;
    vec2 id = floor(g), f = fract(g) - 0.5;
    float rr = 0.14;
    float sd = length(max(abs(f) - (0.5 - 0.07 - rr), 0.0)) - rr;
    float inside = 1.0 - smoothstep(-0.01, 0.01, sd);
    vec3 bg = flowField(uv, asp, t, 0.5, 0.3, 0.55);
    vec2 cen = (id + 0.5) / n; cen.x /= asp;
    vec2 refr = uv - f * vec2(1.0/asp, 1.0) * u_p.z * 0.9 / n;
    vec3 tile = mix(flowField(refr, asp, t, 0.5, 0.3, 0.55), flowField(cen, asp, t, 0.5, 0.3, 0.55), u_p.y);
    tile.x += 0.05 + 0.1 * smoothstep(-0.08, 0.0, sd) * (0.6 - f.y);
    bg.x -= 0.05;
    c = mix(bg, tile, inside);`,

  rings: `
    vec2 d = (uv - u_center) * vec2(asp, 1.0);
    float r = length(d);
    float count = mix(3.0, 30.0, u_p.x);
    float s = r * count - t * 0.3;
    float f = fract(s);
    float melt = mix(0.05, 0.5, u_p.y);
    float band = smoothstep(0.0, melt, f) * (1.0 - smoothstep(1.0 - melt * 0.4, 1.0, f));
    c = ramp(clamp(r / 1.3 + (band - 0.5) * 0.06, 0.0, 1.0));
    c.x += (band - 0.5) * 0.08 * u_p.z;`,

  blocks: `
    vec2 d = (uv - u_center) * vec2(asp, 1.0);
    float m = max(abs(d.x) / mix(0.3, 1.4, u_p.y), abs(d.y) / mix(0.3, 1.4, u_p.z));
    float n = floor(2.0 + u_p.x * 10.0);
    float s = m * n;
    float edge = mix(0.02, 0.9, u_p.w);
    float k = floor(s) + smoothstep(1.0 - edge, 1.0, fract(s));
    c = ramp(k / n);`,

  beehive: `
    float sc = mix(3.0, 18.0, 1.0 - u_p.x);
    vec2 p = vec2(uv.x * asp, uv.y) * sc;
    vec2 s = vec2(1.0, 1.7320508);
    vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
    vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
    vec4 r = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy) : vec4(h.zw, hc.zw + 0.5);
    vec2 a = abs(r.xy);
    float hd = max(dot(a, s * 0.5), a.x);
    vec2 cen = r.zw * s / sc; cen.x /= asp;
    c = ramp(clamp(linearT(cen, 2.4, asp) + (hash(r.zw + u_seed) - 0.5) * 0.25 * u_p.y, 0.0, 1.0));
    c.x += (0.5 - hd) * 0.12 * u_p.z;
    c.x += dot(normalize(r.xy + 1e-4), vec2(-0.6, -0.8)) * smoothstep(0.32, 0.47, hd) * 0.08 * u_p.z;
    c = mix(c, u_dark, smoothstep(0.45, 0.5, hd) * 0.85);`,

  balls: `
    float n = mix(3.0, 14.0, u_p.x);
    vec2 g = vec2(uv.x * asp, uv.y) * n;
    float row = floor(g.y);
    g.x += mod(row, 2.0) * 0.5;
    vec2 id = floor(g), f = fract(g) - 0.5;
    float rad = mix(0.3, 0.5, u_p.y);
    float d = length(f) / rad;
    vec2 cen = (id + 0.5) / n; cen.x /= asp;
    vec3 col = ramp(clamp(linearT(cen, 2.6, asp), 0.0, 1.0));
    vec3 nrm = vec3(f / rad, sqrt(max(0.0, 1.0 - d*d)));
    float diff = dot(nrm, normalize(vec3(-0.5, -0.6, 0.65)));
    col.x += (diff - 0.5) * 0.25;
    col.x += pow(max(diff, 0.0), 24.0) * 0.35 * u_p.z;
    vec3 bg = u_dark; bg.x *= 0.85;
    bg.x -= 0.08 * exp(-pow(length(f - vec2(0.06, 0.08)) / rad, 2.0) * 2.0);
    c = mix(bg, col, 1.0 - smoothstep(0.96, 1.0, d));`,

  forms: `
    vec2 d = (uv - u_center) * vec2(asp, 1.0);
    float R = mix(0.15, 0.6, u_p.y);
    float shape = floor(u_p.x * 3.99);
    float sd; float tt;
    if (shape < 0.5) {            // arch, standing on the centre ring
      d.y -= R * 0.5;
      sd = max(abs(length(d) - R) - R * 0.32, d.y);
      tt = clamp((length(d) - R * 0.68) / (R * 0.64), 0.0, 1.0);
    } else if (shape < 1.5) {     // circle
      sd = length(d) - R;
      tt = clamp(d.y / (2.0*R) + 0.5, 0.0, 1.0);
    } else if (shape < 2.5) {     // flower
      float a = atan(d.y, d.x);
      sd = length(d) - R * (0.82 + 0.18 * cos(a * 6.0 + t*0.2));
      tt = clamp(length(d) / R, 0.0, 1.0);
    } else {                      // diamond
      sd = (abs(d.x) + abs(d.y)) * 0.75 - R;
      tt = clamp(d.y / (2.0*R) + 0.5, 0.0, 1.0);
    }
    float fade = mix(0.003, 0.25, u_p.z);
    float m = 1.0 - smoothstep(-fade, fade, sd);
    vec3 bg = u_light;
    c = mix(bg, ramp(tt), m);`,

  /* ---------------- Scenes ---------------- */
  mist: `
    vec3 sky = ramp(uv.y * 0.3);
    c = sky;
    vec2 sp = vec2(0.68, mix(0.18, 0.4, u_p.y));
    float sd = length((uv - sp) * vec2(asp, 1.0));
    c = mix(c, u_light, 1.0 - smoothstep(0.055, 0.06, sd));
    c.x += 0.06 * exp(-sd * 7.0);
    float N = floor(3.0 + u_p.x * 5.0);
    float horizon = mix(0.3, 0.65, u_p.y);
    for (int k = 0; k < 8; k++){
      float fk = float(k);
      if (fk >= N) break;
      float depth = (fk + 1.0) / N;
      float base = horizon + depth * (0.95 - horizon) * 0.85;
      float ridge = base - mix(0.05, 0.25, u_p.w) * (1.0 - depth * 0.5)
                  * fbm3(vec2(uv.x * asp * (1.2 + fk * 0.7) + fk * 13.0 + u_seed * 5.0 + t * 0.01 * (fk + 1.0), fk));
      float soft = 0.002 + u_p.z * 0.02 * (1.0 - depth);
      float m = smoothstep(ridge - soft, ridge + soft, uv.y);
      vec3 col = ramp(0.35 + 0.65 * depth);
      col = mix(col, sky, (1.0 - depth) * u_p.z * 0.85);
      col = mix(col, sky, smoothstep(ridge + 0.2, ridge, uv.y) * u_p.z * 0.25 * (1.0 - depth));
      c = mix(c, col, m);
    }`,

  skyline: `
    c = ramp(uv.y * 0.95);
    float up = 1.0 - uv.y;
    for (int k = 0; k < 2; k++){
      float fk = float(k);
      float w = mix(0.012, 0.05, 1.0 - u_p.x) * (1.0 - fk * 0.3);
      float x = uv.x * asp / w + fk * 37.0;
      float id = floor(x);
      float r = hash(vec2(id, fk + u_seed));
      float tall = step(0.88, hash(vec2(id * 1.7, fk + 3.0)));
      float hgt = (0.06 + r * 0.14 + tall * 0.18) * mix(0.6, 1.6, u_p.y) * (fk < 0.5 ? 1.25 : 0.8) + fk * 0.0;
      float bottom = fk < 0.5 ? 0.0 : 0.0;
      float m = step(up, hgt + bottom) * step(0.04, fract(x)) * step(fract(x), 0.96);
      m = max(m, step(up, 0.05));
      vec3 sil = mix(ramp(1.0), u_dark, 0.6);
      sil.x *= fk < 0.5 ? 0.85 : 0.55;
      sil = mix(sil, ramp(uv.y * 0.95), fk < 0.5 ? u_p.z * 0.6 : 0.0);
      float win = step(0.7, hash(floor(vec2(x * 3.0, up * 140.0)))) * step(0.12, fract(x * 3.0)) * step(0.06, up) * (fk > 0.5 ? 1.0 : 0.0);
      sil.x += win * 0.25 * (0.5 + 0.5 * sin(t + id));
      c = mix(c, sil, m);
    }`,

  glint: `
    float y = uv.y + (fbm3(vec2(uv.x * 3.0 * asp, uv.y * 14.0) + vec2(t * 0.05, 0.0) + u_seed * 4.0) - 0.5) * 0.14;
    c = ramp(y);
    float cells = mix(70.0, 22.0, u_p.y);
    vec2 g = vec2(uv.x * asp, uv.y) * cells;
    vec2 id = floor(g), f = fract(g);
    float r = hash(id + u_seed);
    float on = step(1.0 - u_p.x * 0.85 * smoothstep(0.05, 0.85, uv.y), r);
    vec2 sp = vec2(hash(id + 3.1), hash(id + 7.7)) * 0.6 + 0.2;
    vec2 dd = f - sp;
    float tw = 0.5 + 0.5 * sin(t * 3.0 + r * 40.0);
    float core = exp(-dot(dd, dd) * 90.0);
    float cross_ = exp(-abs(dd.x) * 60.0) * exp(-abs(dd.y) * 9.0) + exp(-abs(dd.y) * 60.0) * exp(-abs(dd.x) * 9.0);
    c.x += on * tw * (core * 0.6 + cross_ * 0.18);
    c.yz *= 1.0 - on * tw * core * 0.6;`,

  // Rang is drawn by the original code in engine/pro (Renderer.renderRang); this body is never used.
  rang: `
    c = ramp(uv.y);`,
};
