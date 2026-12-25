// Patterns and textures that repeat without a seam. Patterns are vectors (one SVG tile);
// textures are drawn dot by dot on a tile whose noise wraps around at the edges.
import { hexToRgb } from '@/engine/color';
import { reads } from '@/lib/reads';
import { svgUrl } from '@/lib/svg-url';

export interface PatternSettings {
  id: string;
  ink: string;
  ground: string;
  /** No background: only the pattern, to lay over something else. */
  clear: boolean;
  /** Size of one repeat in CSS pixels. */
  size: number;
  /** How heavy the lines, shapes or grain are, 0 to 1. */
  weight: number;
  seed: number;
}

interface Tile {
  w: number;
  h: number;
  body: string;
  /** Shapes cross the edges: draw the neighbours' too, so each side continues on the other. */
  wrap?: boolean;
}

interface PatternDef {
  id: string;
  name: string;
  kind: 'pattern' | 'texture';
  /** Looks different for every seed. */
  random?: boolean;
  /** Repeat size and weight that suit it best. */
  size: number;
  weight: number;
  tile?: (s: number, w: number, seed: number) => Tile;
}

const n = (v: number) => String(Math.round(v * 1000) / 1000);
const pt = (x: number, y: number) => `${n(x)} ${n(y)}`;
const stroke = (d: string, width: number, extra = '') => `<path d="${d}" fill="none" stroke="INK" stroke-width="${n(width)}"${extra}/>`;
const dot = (x: number, y: number, r: number) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="INK"/>`;
const poly = (points: [number, number][], opacity = 1) => `<path d="M${points.map(([x, y]) => pt(x, y)).join('L')}Z" fill="INK"${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}/>`;

/** Repeatable random numbers from a seed. */
function randomFrom(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const R3 = Math.sqrt(3);

export const PATTERNS: PatternDef[] = [
  { id: 'dots', name: 'Dots', kind: 'pattern', size: 24, weight: 0.2, tile: (s, w) => ({ w: s, h: s, body: dot(s / 2, s / 2, s * (0.05 + 0.4 * w)) }) },
  { id: 'polka', name: 'Polka', kind: 'pattern', size: 48, weight: 0.4, tile: (s, w) => {
    const r = s * (0.04 + 0.28 * w);
    return { w: s, h: s, body: [dot(s / 2, s / 2, r), dot(0, 0, r)].join(''), wrap: true };
  } },
  { id: 'grid', name: 'Grid', kind: 'pattern', size: 32, weight: 0.05, tile: (s, w) => ({ w: s, h: s, body: stroke(`M${pt(s / 2, 0)}V${n(s)}M${pt(0, s / 2)}H${n(s)}`, s * (0.015 + 0.4 * w)) }) },
  { id: 'lines', name: 'Diagonal lines', kind: 'pattern', size: 24, weight: 0.3, tile: (s, w) => ({ w: s, h: s, body: stroke(`M${pt(-s / 2, s / 2)}L${pt(s / 2, -s / 2)}M${pt(-s / 2, s * 1.5)}L${pt(s * 1.5, -s / 2)}M${pt(s / 2, s * 1.5)}L${pt(s * 1.5, s / 2)}`, s * (0.03 + 0.5 * w)) }) },
  { id: 'crosshatch', name: 'Crosshatch', kind: 'pattern', size: 28, weight: 0.08, tile: (s, w) => ({ w: s, h: s, body: stroke(`M${pt(-s / 2, -s / 2)}L${pt(s * 1.5, s * 1.5)}M${pt(s * 1.5, -s / 2)}L${pt(-s / 2, s * 1.5)}`, s * (0.02 + 0.3 * w)), wrap: true }) },
  { id: 'checks', name: 'Checks', kind: 'pattern', size: 56, weight: 1, tile: (s, w) => {
    const h = s / 2, q = h * (0.25 + 0.75 * w), o = (h - q) / 2;
    const sq = (x: number, y: number) => `<rect x="${n(x + o)}" y="${n(y + o)}" width="${n(q)}" height="${n(q)}" fill="INK"/>`;
    return { w: s, h: s, body: sq(0, 0) + sq(h, h) };
  } },
  { id: 'plus', name: 'Plus signs', kind: 'pattern', size: 48, weight: 0.25, tile: (s, w) => {
    const a = s * 0.11, sign = (x: number, y: number) => `M${pt(x - a, y)}H${n(x + a)}M${pt(x, y - a)}V${n(y + a)}`;
    return { w: s, h: s, body: stroke(sign(s / 4, s / 4) + sign(s * 0.75, s * 0.75), s * (0.02 + 0.16 * w), ' stroke-linecap="round"') };
  } },
  { id: 'zigzag', name: 'Zigzag', kind: 'pattern', size: 40, weight: 0.3, tile: (s, w) => ({ w: s, h: s / 2, body: stroke(`M${pt(-s / 2, s / 8)}L${pt(0, s * 0.375)}L${pt(s / 2, s / 8)}L${pt(s, s * 0.375)}L${pt(s * 1.5, s / 8)}`, s * (0.03 + 0.3 * w)), wrap: true }) },
  { id: 'waves', name: 'Waves', kind: 'pattern', size: 56, weight: 0.2, tile: (s, w) => {
    const m = s / 4;
    return { w: s, h: s / 2, body: stroke(`M${pt(-s / 2, m)}Q${pt(-s / 4, m - s * 0.26)} ${pt(0, m)}${[0.5, 1, 1.5].map((x) => `T${pt(x * s, m)}`).join('')}`, s * (0.02 + 0.28 * w)), wrap: true };
  } },
  { id: 'scales', name: 'Scales', kind: 'pattern', size: 48, weight: 0.12, tile: (s, w) => {
    const r = s / 2, arc = (x: number, y: number) => `M${pt(x, y)}A${n(r)} ${n(r)} 0 0 0 ${pt(x + s, y)}`;
    return { w: s, h: s, body: stroke(arc(0, 0) + arc(-r, r) + arc(r, r), s * (0.02 + 0.2 * w)), wrap: true };
  } },
  { id: 'triangles', name: 'Triangles', kind: 'pattern', size: 40, weight: 1, tile: (s, w) => {
    const h = (s * R3) / 2, k = 0.25 + 0.75 * w;
    const tri = (x: number, y: number) => { // tip at the top; shrinks towards its middle
      const my = y + (h * 2) / 3, at = (px: number, py: number): [number, number] => [x + (px - x) * k, my + (py - my) * k];
      return poly([at(x, y), at(x + s / 2, y + h), at(x - s / 2, y + h)]);
    };
    return { w: s, h: h * 2, body: tri(s / 2, 0) + tri(0, h), wrap: true };
  } },
  { id: 'honeycomb', name: 'Honeycomb', kind: 'pattern', size: 40, weight: 0.12, tile: (s, w) => {
    const a = s / R3;
    return { w: s, h: a * 3, body: stroke(`M${pt(s / 2, 0)}L${pt(s, a / 2)}V${n(a * 1.5)}L${pt(s / 2, a * 2)}L${pt(0, a * 1.5)}V${n(a / 2)}ZM${pt(s / 2, a * 2)}V${n(a * 3)}`, s * (0.02 + 0.25 * w), ' stroke-linejoin="round"'), wrap: true };
  } },
  { id: 'cubes', name: 'Cubes', kind: 'pattern', size: 56, weight: 0.6, tile: (s, w) => {
    const a = s / R3, dark = 0.25 + 0.75 * w;
    const cube = (x: number, y: number) => poly([[x, y - a], [x + s / 2, y - a / 2], [x, y], [x - s / 2, y - a / 2]], +(dark * 0.25).toFixed(3))
      + poly([[x - s / 2, y - a / 2], [x, y], [x, y + a], [x - s / 2, y + a / 2]], +(dark * 0.55).toFixed(3))
      + poly([[x + s / 2, y - a / 2], [x + s / 2, y + a / 2], [x, y + a], [x, y]], +(dark * 0.999).toFixed(3));
    return { w: s, h: a * 3, body: cube(s / 2, a) + cube(0, a * 2.5), wrap: true };
  } },
  { id: 'confetti', name: 'Confetti', kind: 'pattern', random: true, size: 200, weight: 0.35, tile: (s, w, seed) => {
    const rnd = randomFrom(seed), spots: [number, number][] = [];
    const far = (x: number, y: number) => Math.min(...spots.map(([a, b]) => Math.hypot(Math.min(Math.abs(a - x), s - Math.abs(a - x)), Math.min(Math.abs(b - y), s - Math.abs(b - y)))));
    for (let i = 0; i < 26; i++) { // each piece takes the emptiest of a few places
      const tries = Array.from({ length: 12 }, () => [rnd() * s, rnd() * s] as [number, number]);
      spots.push(spots.length ? tries.reduce((best, t) => (far(...t) > far(...best) ? t : best)) : tries[0]);
    }
    const d = spots.map(([x, y]) => { const t = rnd() * Math.PI, l = s * 0.028; return `M${pt(x - Math.cos(t) * l, y - Math.sin(t) * l)}L${pt(x + Math.cos(t) * l, y + Math.sin(t) * l)}`; }).join('');
    return { w: s, h: s, body: stroke(d, s * (0.006 + 0.05 * w), ' stroke-linecap="round"'), wrap: true };
  } },
  { id: 'grain', name: 'Grain', kind: 'texture', random: true, size: 256, weight: 0.35 },
  { id: 'paper', name: 'Paper', kind: 'texture', random: true, size: 256, weight: 0.35 },
  { id: 'linen', name: 'Linen', kind: 'texture', random: true, size: 256, weight: 0.4 },
  { id: 'speckle', name: 'Speckle', kind: 'texture', random: true, size: 256, weight: 0.4 },
];
export const patternById = (id: string) => PATTERNS.find((p) => p.id === id) ?? PATTERNS[0];
export const SIZE_MIN = 8, SIZE_MAX = 400;

export const defaultPattern = (): PatternSettings => ({ id: 'waves', ink: '#3A5BFF', ground: '#EEF1FF', clear: false, size: 56, weight: 0.2, seed: 1 });
export function isPattern(v: unknown): v is PatternSettings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  const hex = (x: unknown) => typeof x === 'string' && /^#[0-9A-F]{6}$/.test(x);
  const within = (x: unknown, a: number, b: number) => typeof x === 'number' && x >= a && x <= b;
  return PATTERNS.some((p) => p.id === s.id) && hex(s.ink) && hex(s.ground) && typeof s.clear === 'boolean'
    && within(s.size, SIZE_MIN, SIZE_MAX) && within(s.weight, 0, 1) && within(s.seed, 0, 1e6);
}

/** One tile as SVG, whole pixels wide and high (a fraction would leave hairlines between repeats). `k` enlarges it. */
export function tileSvg(set: PatternSettings, k = 1): { svg: string; w: number; h: number } {
  const t = patternById(set.id).tile!(set.size, set.weight, set.seed);
  const w = Math.max(1, Math.round(t.w)) * k, h = Math.max(1, Math.round(t.h)) * k;
  const body = t.body.replaceAll('INK', set.ink);
  const around = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => `<use href="#t" x="${n(x * t.w)}" y="${n(y * t.h)}"/>`)).join('');
  const inside = t.wrap ? `<defs><g id="t">${body}</g></defs>${around}` : body;
  const back = set.clear ? '' : `<rect width="${n(t.w)}" height="${n(t.h)}" fill="${set.ground}"/>`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${n(t.w)} ${n(t.h)}" preserveAspectRatio="none">${back}${inside}</svg>`, w, h };
}

/** The tile as a file. What its copies point to goes under the older name there: Inkscape and other programs look for no other, and show an empty tile. */
export function tileFile(set: PatternSettings): string {
  const { svg } = tileSvg(set);
  return svg.includes(' href=') ? svg.replace(' width=', ' xmlns:xlink="http://www.w3.org/1999/xlink" width=').replaceAll(' href=', ' xlink:href=') : svg;
}

/** Smooth noise that repeats every `cells` cells: neighbours are looked up around the edge. */
function wrapNoise(cellsX: number, cellsY: number, rnd: () => number) {
  const v = Float32Array.from({ length: cellsX * cellsY }, rnd), ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { // x and y from 0 to 1 across the tile
    const fx = x * cellsX, fy = y * cellsY, x0 = Math.floor(fx) % cellsX, y0 = Math.floor(fy) % cellsY;
    const x1 = (x0 + 1) % cellsX, y1 = (y0 + 1) % cellsY, u = ease(fx - Math.floor(fx)), w = ease(fy - Math.floor(fy));
    return (v[y0 * cellsX + x0] * (1 - u) + v[y0 * cellsX + x1] * u) * (1 - w) + (v[y1 * cellsX + x0] * (1 - u) + v[y1 * cellsX + x1] * u) * w;
  };
}

/** A texture tile: how much ink each dot takes, 0 to 1. */
function inkMap(id: string, px: number, weight: number, seed: number): Float32Array {
  const rnd = randomFrom(seed + 7), out = new Float32Array(px * px);
  if (id === 'speckle') {
    const count = Math.round((px * px) / 650);
    for (let i = 0; i < count; i++) {
      const cx = rnd() * px, cy = rnd() * px, r = 0.5 + rnd() ** 3 * (1 + weight * 5), a = 0.35 + rnd() * 0.65;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const at = ((y + px) % px) * px + ((x + px) % px);
        out[at] = Math.max(out[at], a * Math.min(1, Math.max(0, r + 0.5 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy))));
      }
    }
    return out;
  }
  const strong = weight * (id === 'grain' ? 0.9 : 0.8);
  if (id === 'grain') { for (let i = 0; i < out.length; i++) out[i] = strong * ((rnd() + rnd()) / 2) ** 1.5; return out; }
  const layers = id === 'paper'
    ? [[wrapNoise(px / 32, px / 32, rnd), 0.35], [wrapNoise(px / 8, px / 8, rnd), 0.25], [wrapNoise(px / 2, px / 2, rnd), 0.4]] as const
    : [[wrapNoise(px / 32, px, rnd), 0.5], [wrapNoise(px, px / 32, rnd), 0.5]] as const; // linen: long threads both ways
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    let v = 0;
    for (const [f, part] of layers) v += f(x / px, y / px) * part;
    out[y * px + x] = strong * Math.min(1, Math.max(0, (v - 0.5) * 2 + 0.5));
  }
  return out;
}

const TEXTURE_PX = 256;
/** A texture tile as a canvas, 256 dots square; Size only changes how large it is shown. */
export function textureTile(set: PatternSettings): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = TEXTURE_PX;
  const g = c.getContext('2d')!, img = g.createImageData(TEXTURE_PX, TEXTURE_PX);
  const ink = hexToRgb(set.ink).map((v) => v * 255), ground = hexToRgb(set.ground).map((v) => v * 255);
  inkMap(set.id, TEXTURE_PX, set.weight, set.seed).forEach((a, i) => {
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = set.clear ? ink[k] : ground[k] + (ink[k] - ground[k]) * a;
    img.data[i * 4 + 3] = set.clear ? a * 255 : 255;
  });
  g.putImageData(img, 0, 0);
  return c;
}

/** The tile ready to use as a CSS background. */
export function tileUrl(set: PatternSettings, hidden = reads() === 'noise'): { url: string; w: number; h: number } {
  if (patternById(set.id).kind === 'texture') {
    // Where a page reads nothing but noise, only the ground can be shown.
    const url = hidden ? svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><path fill="${set.clear ? 'none' : set.ground}" d="M0 0h1v1H0z"/></svg>`) : textureTile(set).toDataURL('image/png');
    return { url, w: Math.round(set.size), h: Math.round(set.size) };
  }
  const { svg, w, h } = tileSvg(set);
  return { url: svgUrl(svg), w, h };
}

/** The tile as a picture `k` times its size (textures: as drawn). */
export async function tileCanvas(set: PatternSettings, k: number): Promise<HTMLCanvasElement> {
  if (patternById(set.id).kind === 'texture') return textureTile(set);
  const { svg, ...tile } = tileSvg(set, k);
  // Whole pixels, or the copies would not meet when `k` is a fraction.
  const w = Math.max(1, Math.round(tile.w)), h = Math.max(1, Math.round(tile.h));
  const img = new Image();
  img.src = svgUrl(svg);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return c;
}

/** A whole picture covered in the pattern; `k` is how many of its pixels make one on the screen. */
export async function fillCanvas(set: PatternSettings, w: number, h: number, k: number): Promise<HTMLCanvasElement> {
  const tile = await tileCanvas(set, k), c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!, p = g.createPattern(tile, 'repeat')!;
  if (patternById(set.id).kind === 'texture') p.setTransform(new DOMMatrix().scale((Math.round(set.size) * k) / TEXTURE_PX));
  g.fillStyle = p;
  g.fillRect(0, 0, w, h);
  return c;
}
