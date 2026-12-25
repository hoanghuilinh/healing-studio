// Loading indicators. Each is a few SVG shapes that share one motion, a function of the time in the
// loop (0 to 1), every shape a little later than the last. The animated SVG, the HTML, the React
// component and the frames of the GIF all come from that same function.

import { loadGif } from '@/lib/gif';
import { mustRead } from '@/lib/reads';
import { hexToRgb } from '@/engine/color';
import { toolKey } from '@/lib/storage';

export const DRAFT_KEY = toolKey('loader', 'draft');

export interface Look {
  id: LoaderId;
  colour: string;
  /** Pixels on screen, for the exported sizes. */
  size: number;
  /** 0..1: how thick the strokes or how big the parts are. */
  weight: number;
  count: number;
  /** One loop, in milliseconds; a multiple of 40, so a GIF at 25 frames a second loops exactly. */
  ms: number;
}

/** Where a shape is at one moment. Every loader fills in only what it moves. */
interface Pose { x?: number; y?: number; r?: number; sx?: number; sy?: number; o?: number; dash?: number }
interface Shape {
  tag: 'circle' | 'rect' | 'path';
  attrs: Record<string, string | number>;
  /** What it turns and grows around. */
  at: [number, number];
  /** How far ahead in the loop it is, 0..1. */
  ahead?: number;
  /** Stays as it is, such as the faint ring under an arc. */
  still?: boolean;
}
interface Drawing { shapes: Shape[]; pose: (p: number) => Pose; group?: (p: number) => Pose }

const TAU = Math.PI * 2;
const wave = (p: number) => 0.5 - 0.5 * Math.cos(TAU * p);
const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
/** A bump from 0 to 1 and back in the first `part` of the loop, then rest. */
const bump = (p: number, part: number) => (p < part ? Math.sin((Math.PI * p) / part) ** 2 : 0);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const circle = (cx: number, cy: number, r: number, attrs: Shape['attrs'] = {}, ahead = 0): Shape => ({ tag: 'circle', attrs: { cx: +cx.toFixed(2), cy: +cy.toFixed(2), r: +r.toFixed(2), ...attrs }, at: [+cx.toFixed(2), +cy.toFixed(2)], ahead });
/** What makes a line of dashes: `on` and `off` are hundredths of it. `pathLength` says so too, but only to a browser. */
const dashed = (long: number, on: number, off: number): Shape['attrs'] => ({ 'stroke-dasharray': `${+((long * on) / 100).toFixed(2)} ${+((long * off) / 100).toFixed(2)}` });
const line = (w: number, extra: Shape['attrs'] = {}): Shape['attrs'] => ({ fill: 'none', stroke: 'currentColor', 'stroke-width': +w.toFixed(2), 'stroke-linecap': 'round', ...extra });

export const LOADERS = [
  { id: 'ring', name: 'Ring', counts: null },
  { id: 'stretch', name: 'Stretch', counts: null },
  { id: 'comet', name: 'Comet', counts: [5, 12] },
  { id: 'spokes', name: 'Spokes', counts: [6, 12] },
  { id: 'hop', name: 'Hop', counts: [3, 5] },
  { id: 'glow', name: 'Glow', counts: [3, 5] },
  { id: 'bars', name: 'Bars', counts: [3, 7] },
  { id: 'ripple', name: 'Ripple', counts: [2, 4] },
  { id: 'chase', name: 'Chase', counts: [3, 7] },
  { id: 'grid', name: 'Grid', counts: [2, 4] },
  { id: 'tumble', name: 'Tumble', counts: null },
  { id: 'track', name: 'Track', counts: null },
] as const;
export type LoaderId = (typeof LOADERS)[number]['id'];
export const loaderById = (id: LoaderId) => LOADERS.find((l) => l.id === id)!;

export const DEFAULTS: Look = { id: 'ring', colour: '#3A5BFF', size: 48, weight: 0.4, count: 5, ms: 1000 };
export const SIZE = [16, 160] as const, MS = [400, 2400] as const;

export function isLook(v: unknown): v is Look {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  const num = (x: unknown, [a, b]: readonly [number, number]) => typeof x === 'number' && x >= a && x <= b;
  return LOADERS.some((l) => l.id === s.id) && typeof s.colour === 'string' && /^#[0-9A-F]{6}$/.test(s.colour) && num(s.size, SIZE) && num(s.weight, [0, 1])
    && Number.isInteger(s.count) && num(s.count, [1, 12]) && num(s.ms, MS) && (s.ms as number) % 40 === 0;
}

/** The number of parts this loader uses, from the number asked for. */
export function countOf(s: Look): number {
  const c = loaderById(s.id).counts;
  return c ? Math.min(c[1], Math.max(c[0], s.count)) : 1;
}

function draw(s: Look): Drawing {
  const n = countOf(s), w = s.weight;
  const t = 5 + w * 13; // stroke
  const spin = (p: number): Pose => ({ r: 360 * p });
  switch (s.id) {
    case 'ring': {
      const r = 46 - t / 2;
      return { shapes: [{ ...circle(50, 50, r, line(t, { opacity: 0.18 })), still: true }, circle(50, 50, r, line(t, dashed(TAU * r, 28, 100)))], pose: spin };
    }
    case 'stretch': {
      const r = 46 - t / 2;
      // The arc grows at its head, then its tail catches up, while the whole thing turns.
      return { shapes: [circle(50, 50, r, line(t, dashed(TAU * r, 75, 125)))], group: spin, pose: (p) => ({ r: 360 * ease(p), dash: 0.7 * TAU * r * (1 - wave(p)) }) };
    }
    case 'comet':
      return { shapes: range(n).map((i) => { const a = TAU * (i / n) * 0.8 - TAU / 4, r = (4 + w * 6) * (0.35 + (0.65 * (i + 1)) / n); return { ...circle(50 + 38 * Math.cos(a), 50 + 38 * Math.sin(a), r, { opacity: +((i + 1) / n).toFixed(2) }), still: true }; }), pose: () => ({}), group: spin };
    case 'spokes': {
      const k = Math.min(t * 0.8, 150 / n);
      return { shapes: range(n).map((i) => { const a = (TAU * i) / n - TAU / 4, at = (r: number) => `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`; return { tag: 'path', attrs: { d: `M${at(24)}L${at(46 - k / 2)}`, ...line(k) }, at: [50, 50], ahead: 1 - i / n }; }), pose: (p) => ({ o: 1 - 0.85 * p }) };
    }
    case 'hop': {
      const gap = 88 / n, r = gap * (0.2 + w * 0.22);
      return { shapes: range(n).map((i) => circle(6 + gap * (i + 0.5), 62, r, {}, 1 - (i * 0.4) / n)), pose: (p) => ({ y: -30 * bump(p, 0.6) }) };
    }
    case 'glow': {
      const gap = 88 / n, r = gap * (0.24 + w * 0.22);
      return { shapes: range(n).map((i) => circle(6 + gap * (i + 0.5), 50, r, {}, 1 - (i * 0.6) / n)), pose: (p) => { const k = wave(p); return { sx: 0.55 + 0.45 * k, sy: 0.55 + 0.45 * k, o: 0.3 + 0.7 * k }; } };
    }
    case 'bars': {
      const gap = 88 / n, b = gap * (0.3 + w * 0.45);
      return { shapes: range(n).map((i) => { const x = 6 + gap * (i + 0.5); return { tag: 'rect', attrs: { x: +(x - b / 2).toFixed(2), y: 14, width: +b.toFixed(2), height: 72, rx: +(b / 2).toFixed(2) }, at: [+x.toFixed(2), 50], ahead: 1 - (i * 0.55) / n }; }), pose: (p) => ({ sy: 0.32 + 0.68 * wave(p) }) };
    }
    case 'ripple':
      return { shapes: range(n).map((i) => circle(50, 50, 46 - t / 4, line(t / 2), i / n)), pose: (p) => { const k = 1 - (1 - p) ** 2; return { sx: 0.04 + 0.96 * k, sy: 0.04 + 0.96 * k, o: 1 - p }; } };
    case 'chase': {
      const r = 4 + w * 6;
      return { shapes: range(n).map((i) => ({ ...circle(50, 8 + r / 2, r * (1 - (i * 0.6) / n), {}, 1 - (i * 0.35) / n), at: [50, 50] as [number, number] })), pose: (p) => ({ r: 360 * ease(p) }) };
    }
    case 'grid': {
      const gap = 88 / n, b = gap * (0.55 + w * 0.35);
      return { shapes: range(n * n).map((i) => { const x = 6 + gap * ((i % n) + 0.5), y = 6 + gap * (Math.floor(i / n) + 0.5); return { tag: 'rect', attrs: { x: +(x - b / 2).toFixed(2), y: +(y - b / 2).toFixed(2), width: +b.toFixed(2), height: +b.toFixed(2), rx: +(b * 0.22).toFixed(2) }, at: [+x.toFixed(2), +y.toFixed(2)], ahead: 1 - (((i % n) + Math.floor(i / n)) * 0.5) / (2 * n - 1) }; }), pose: (p) => { const k = wave(p); return { sx: 0.6 + 0.4 * k, sy: 0.6 + 0.4 * k, o: 0.25 + 0.75 * k }; } };
    }
    case 'tumble': {
      const b = 34 + w * 24;
      // A whole turn, a rest, and it squeezes as it goes.
      return { shapes: [{ tag: 'rect', attrs: { x: +(50 - b / 2).toFixed(2), y: +(50 - b / 2).toFixed(2), width: +b.toFixed(2), height: +b.toFixed(2), rx: +(b * 0.24).toFixed(2) }, at: [50, 50] }], pose: (p) => { const q = Math.min(1, p / 0.75), k = 1 - 0.28 * bump(p, 0.75); return { r: 360 * ease(q), sx: k, sy: k }; } };
    }
    case 'track': {
      const h = 6 + w * 14, long = 92 - h;
      const d = `M${(4 + h / 2).toFixed(2)} 50H${(96 - h / 2).toFixed(2)}`;
      return { shapes: [{ tag: 'path', attrs: { d, ...line(h, { opacity: 0.18 }) }, at: [50, 50], still: true }, { tag: 'path', attrs: { d, ...line(h, dashed(long, 34, 166)) }, at: [50, 50] }], pose: (p) => ({ dash: -0.66 * long * wave(p) }) };
    }
  }
}

const n3 = (v: number) => String(Math.round(v * 1000) / 1000 || 0);
const KEYS = ['x', 'y', 'r', 'sx', 'sy', 'o', 'dash'] as const;
const REST: Required<Pose> = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1, dash: 0 };
/** How big a step in each value is as easy to see as a unit on the drawing. */
const WORTH: Required<Pose> = { x: 1, y: 1, r: 0.8, sx: 40, sy: 40, o: 40, dash: 1 };

/** A pose as CSS. Only what the loader moves is written, the same list every time, so the browser can blend it. */
function css(pose: Pose): string {
  const p = { ...REST, ...pose }, has = (k: keyof Pose) => k in pose;
  const parts = [has('x') || has('y') ? `translate(${n3(p.x)}px, ${n3(p.y)}px)` : '', has('r') ? `rotate(${n3(p.r)}deg)` : '', has('sx') || has('sy') ? `scale(${n3(p.sx)}, ${n3(p.sy)})` : ''].filter(Boolean);
  return [parts.length ? `transform: ${parts.join(' ')}` : '', has('o') ? `opacity: ${n3(p.o)}` : '', has('dash') ? `stroke-dashoffset: ${n3(p.dash)}` : ''].filter(Boolean).join('; ');
}

/** The keyframes of a motion: the fewest moments that, joined by straight lines, stay within a third of a unit. */
function keyframes(pose: (p: number) => Pose): string {
  const N = 120, all = range(N + 1).map((i) => pose(i / N));
  const gap = (a: number, b: number, i: number) => Math.max(...KEYS.filter((k) => k in all[0]).map((k) => { const f = (i - a) / (b - a); return Math.abs(all[i][k]! - (all[a][k]! + (all[b][k]! - all[a][k]!) * f)) * WORTH[k]; }));
  const cut = (a: number, b: number): number[] => {
    let worst = 0.33, at = 0;
    for (let i = a + 1; i < b; i++) { const g = gap(a, b, i); if (g > worst) { worst = g; at = i; } }
    return at ? [...cut(a, at).slice(0, -1), ...cut(at, b)] : [a, b];
  };
  return cut(0, N).map((i) => `${n3((i / N) * 100)}% { ${css(all[i])} }`).join(' ');
}

const attrs = (a: Shape['attrs']) => Object.entries(a).map(([k, v]) => ` ${k}="${v}"`).join('');
const origin = (at: [number, number]) => `transform-origin: ${at[0]}px ${at[1]}px`;

/** The shapes; `style` says how each one moves. */
function body(d: Drawing, style: (s: Shape) => string, group: string): string {
  const inner = d.shapes.map((s) => `<${s.tag}${attrs(s.attrs)}${s.still ? '' : ` style="${origin(s.at)}${style(s)}"`}/>`).join('');
  return d.group ? `<g style="${origin([50, 50])}${group}">${inner}</g>` : inner;
}

/** One moment of the loop, 0..1, as a still SVG. */
export function frameSvg(s: Look, p: number, px = s.size): string {
  const d = draw(s);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100" fill="currentColor" color="${s.colour}">${body(d, (x) => `; ${css(d.pose((p + (x.ahead ?? 0)) % 1))}`, d.group ? `; ${css(d.group(p))}` : '')}</svg>`;
}

/** The rules a loader needs. `name` keeps two loaders on one page apart. */
export function styleOf(s: Look, name: string): string {
  const d = draw(s);
  const moves = d.shapes.some((x) => !x.still);
  return [
    moves ? `.${name} [style] { animation: ${name} ${s.ms}ms linear infinite; }` : '',
    d.group ? `.${name} g[style] { animation: ${name}-turn ${s.ms}ms linear infinite; }` : '',
    moves ? `@keyframes ${name} { ${keyframes(d.pose)} }` : '',
    d.group ? `@keyframes ${name}-turn { ${keyframes(d.group)} }` : '',
    // Less motion: the parts hold still and the whole thing fades gently.
    `@media (prefers-reduced-motion: reduce) { .${name} [style], .${name} g[style] { animation: none; } .${name} { animation: ${name}-fade 2s ease-in-out infinite alternate; } }`,
    `@keyframes ${name}-fade { from { opacity: 1 } to { opacity: 0.4 } }`,
  ].filter(Boolean).join('\n');
}

export function movingBody(s: Look): string {
  return body(draw(s), (x) => (x.ahead && x.ahead < 1 ? `; animation-delay: ${-Math.round(x.ahead * s.ms)}ms` : ''), '');
}

export type LoaderFormat = 'svg' | 'html' | 'react' | 'gif';
export const LOADER_FORMATS: { id: LoaderFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'svg', label: 'SVG', file: 'svg', mime: 'image/svg+xml', note: 'One animated file. Works in an img tag, with no script.' },
  { id: 'html', label: 'HTML', file: 'html', mime: 'text/html', note: 'The markup and its CSS. It takes the text color around it, so change it with color.' },
  { id: 'react', label: 'React', file: 'tsx', mime: 'text/plain', note: 'A component with size and label. It takes the text color around it.' },
  { id: 'gif', label: 'GIF', file: 'gif', mime: 'image/gif', note: 'For slides, email and chat, on a white, black or see-through background.' },
];

const TAGS: Record<string, string> = { 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-dasharray': 'strokeDasharray' };

export function loaderCode(s: Look, format: Exclude<LoaderFormat, 'gif'>): string {
  const name = `loader-${s.id}`, inner = movingBody(s), style = styleOf(s, name);
  if (format === 'svg') return `<svg xmlns="http://www.w3.org/2000/svg" class="${name}" width="${s.size}" height="${s.size}" viewBox="0 0 100 100" fill="currentColor" color="${s.colour}">\n<style>\n${style}\n</style>\n${inner}\n</svg>\n`;
  if (format === 'html') return `<span role="status" aria-label="Loading" style="display: inline-block; color: ${s.colour}">\n  <svg class="${name}" width="${s.size}" height="${s.size}" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">\n    ${inner}\n  </svg>\n</span>\n\n<style>\n${style}\n</style>\n`;
  const comp = `${loaderById(s.id).name}Loader`;
  const jsx = inner
    .replace(/ (stroke-[a-z]+)=/g, (_, k: string) => ` ${TAGS[k]}=`)
    .replace(/ style="([^"]*)"/g, (_, v: string) => ` style={{ ${v.split('; ').map((x) => { const [k, y] = x.split(': '); return `${k.replace(/-(.)/g, (_m, c: string) => c.toUpperCase())}: '${y}'`; }).join(', ')} }}`);
  return `const css = \`\n${style}\n\`;\n\n/** Takes the text color around it: wrap it in an element with \`color: ${s.colour}\`. */\nexport function ${comp}({ size = ${s.size}, label = 'Loading' }: { size?: number; label?: string }) {\n  return (\n    <span role="status" aria-label={label} style={{ display: 'inline-block' }}>\n      <style>{css}</style>\n      <svg className="${name}" width={size} height={size} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">\n        ${jsx}\n      </svg>\n    </span>\n  );\n}\n`;
}

export type GifGround = 'clear' | 'white' | 'black';
/** A looping GIF, `px` pixels square. */
export async function loaderGif(s: Look, px: number, ground: GifGround): Promise<Blob> {
  mustRead();
  const { GIFEncoder } = await loadGif();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const count = s.ms / 40;
  const pictures = await Promise.all(range(count).map(async (i) => {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(frameSvg(s, i / count, px))}`;
    await img.decode();
    return img;
  }));
  // One colour over one ground: the palette is the steps between the two, and how much of a pixel
  // the loader covers picks the step. The colour stays exact, which a general palette cannot promise.
  const STEPS = 63, ink = hexToRgb(s.colour), under = ground === 'black' ? 0 : 1;
  const palette = range(STEPS + 1).map((i) => ink.map((v) => Math.round((under + (v - under) * (i / STEPS)) * 255)) as [number, number, number]);
  const gif = GIFEncoder();
  for (const img of pictures) {
    ctx.clearRect(0, 0, px, px);
    ctx.drawImage(img, 0, 0, px, px);
    const { data } = ctx.getImageData(0, 0, px, px);
    const index = new Uint8Array(px * px);
    for (let i = 0; i < index.length; i++) index[i] = Math.round((data[i * 4 + 3] / 255) * STEPS);
    gif.writeFrame(index, px, px, { palette, delay: 40, repeat: 0, ...(ground === 'clear' && { transparent: true, transparentIndex: 0, dispose: 2 }) });
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: 'image/gif' });
}
