// Effects for a person's picture, drawn on the CPU so the preview and the export match exactly.
// Order: blur, colour (duotone or gradient map), chromatic split, halftone, grain.
import { drawBlurred } from '@/lib/blur';
import { reads } from '@/lib/reads';
import { newCanvas } from '@/lib/draw-picture';
import { PALETTES } from '@/data/palettes';
import type { ImageType } from '@/engine/renderer';
import { canvasBlob } from '@/lib/save';

export type ColourMode = 'none' | 'duotone' | 'map';

export interface Effects {
  colour: ColourMode;
  /** Duotone pair id from DUOTONES, or OWN for `ownDuo`. */
  duo: string;
  /** Palette id for the gradient map, from PALETTES, or OWN for `ownMap`. */
  palette: string;
  /** All 0 to 100. */
  blur: number;
  chroma: number;
  halftone: number;
  grain: number;
  /** The person's own colours: dark and light, and two to six for the map. Missing until they pick them. */
  ownDuo?: [string, string];
  ownMap?: string[];
}

export const OWN = 'own';
export const MAX_MAP = 6;

export const DUOTONES = [
  { id: 'night-pink', name: 'Night and pink', dark: '#1B1446', light: '#FF8FB1' },
  { id: 'ink-lime', name: 'Ink and lime', dark: '#10241B', light: '#D7FF6B' },
  { id: 'navy-peach', name: 'Navy and peach', dark: '#14213D', light: '#FFC9A3' },
  { id: 'plum-mint', name: 'Plum and mint', dark: '#3A1238', light: '#B8F2E0' },
  { id: 'blue-yellow', name: 'Blue and yellow', dark: '#1E3BCC', light: '#FFE44D' },
  { id: 'mono', name: 'Black and white', dark: '#111114', light: '#F4F2EE' },
];

export function defaultEffects(): Effects {
  return { colour: 'duotone', duo: 'night-pink', palette: 'iridescent', blur: 0, chroma: 0, halftone: 0, grain: 25 };
}

const hex = (v: unknown) => typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v);
const hexes = (v: unknown, min: number, max: number) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(hex);
const pct = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 100;
export function isEffects(v: unknown): v is Effects {
  const e = v as Effects;
  return !!e && typeof e === 'object' && ['none', 'duotone', 'map'].includes(e.colour) && (DUOTONES.some((d) => d.id === e.duo) || (e.duo === OWN && !!e.ownDuo))
    && (PALETTES.some((p) => p.id === e.palette) || (e.palette === OWN && !!e.ownMap))
    && (e.ownDuo === undefined || hexes(e.ownDuo, 2, 2)) && (e.ownMap === undefined || hexes(e.ownMap, 2, MAX_MAP)) && pct(e.blur) && pct(e.chroma) && pct(e.halftone) && pct(e.grain);
}

const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** The two colours of a duotone, dark first; the colours of a gradient map, as picked. */
export const duoOf = (e: Effects): [string, string] => {
  if (e.duo === OWN && e.ownDuo) return e.ownDuo;
  const d = DUOTONES.find((x) => x.id === e.duo) ?? DUOTONES[0];
  return [d.dark, d.light];
};
export const mapOf = (e: Effects): string[] =>
  e.palette === OWN && e.ownMap ? e.ownMap : (PALETTES.find((x) => x.id === e.palette) ?? PALETTES[0]).colours.map((c) => c.hex);

/** 256 colours from dark to light: the duotone pair, or the palette sorted by lightness. */
function ramp(e: Effects): Uint8ClampedArray | null {
  let stops: number[][];
  if (e.colour === 'duotone') {
    stops = duoOf(e).map(rgb);
  } else if (e.colour === 'map') {
    stops = mapOf(e).map(rgb).sort((a, b) => luma(a[0], a[1], a[2]) - luma(b[0], b[1], b[2]));
  } else return null;
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t)), f = t - k;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
  }
  return out;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Small, fast random numbers from a seed, so the grain is the same each time it is drawn. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pictures up to this many pixels are previews: what they are made from is kept, because the next one is a moment away. */
const KEPT = 2e6;
/** Soft, centred noise from -1 to 1, one number a pixel. */
let noise = new Float32Array(0);
function grain(px: Uint8ClampedArray, amount: number) {
  const n = px.length / 4, rnd = random(7), more = () => rnd() + rnd() - 1;
  if (n > noise.length && n <= KEPT) { noise = new Float32Array(n); for (let k = 0; k < n; k++) noise[k] = more(); }
  // For a large export it is worked out on the way: a list as long as the picture would take a phone's memory.
  const kept = n <= noise.length;
  for (let k = 0, i = 0; k < n; k++, i += 4) {
    const v = (kept ? noise[k] : more()) * amount;
    px[i] += v; px[i + 1] += v; px[i + 2] += v;
  }
}

/** A picture at the size it is drawn at. */
export type Sized = HTMLCanvasElement | ImageBitmap;
let blurred: { src: Sized; blur: number; px: Uint8ClampedArray } | null = null;
/** The pixels of a picture, blurred. The last ones are kept: the other effects start from them. */
function pixelsOf(ctx: Ctx, src: Sized, blur: number): ImageData {
  const { width: w, height: h } = src;
  if (blurred?.src === src && blurred.blur === blur) { const img = ctx.createImageData(w, h); img.data.set(blurred.px); return img; }
  drawBlurred(ctx, src, 0, 0, w, h, blur, true);
  const img = ctx.getImageData(0, 0, w, h);
  blurred = w * h <= KEPT ? { src, blur, px: img.data.slice() } : null;
  return img;
}

const PAPER = [246, 243, 238];
/** How big a dot is, by how dark its place is: 256 of them, each drawn once and then put down wherever it is needed. */
const DOTS = 256, PER_ROW = 16;
function dots(cell: number) {
  // A big dot reaches into the cells around it.
  const reach = Math.ceil(cell * 0.075) + 1, side = cell + 2 * reach;
  const c = newCanvas(side * PER_ROW, side * (DOTS / PER_ROW)), g = c.getContext('2d', { willReadFrequently: true }) as Ctx;
  for (let d = 0; d < DOTS; d++) {
    g.beginPath();
    g.arc((d % PER_ROW) * side + reach + cell / 2, Math.floor(d / PER_ROW) * side + reach + cell / 2, (cell / 2) * Math.sqrt(Math.max(0.04, d / (DOTS - 1))) * 1.15, 0, Math.PI * 2);
    g.fill();
  }
  const { data, width } = g.getImageData(0, 0, c.width, c.height);
  return { reach, side, /** How much of a pixel dot `d` covers, 0 to 255. */ at: (d: number) => (Math.floor(d / PER_ROW) * side * width + (d % PER_ROW) * side) * 4 + 3, row: width * 4, data };
}

/** Dots of each cell's colour on paper, bigger where the picture is darker. */
function halftone(px: Uint8ClampedArray, w: number, h: number, cell: number) {
  const from = px.slice(), { reach, side, at, row, data } = dots(cell);
  for (let i = 0; i < px.length; i += 4) { px[i] = PAPER[0]; px[i + 1] = PAPER[1]; px[i + 2] = PAPER[2]; px[i + 3] = 255; }
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const i = (Math.min(h - 1, y + (cell >> 1)) * w + Math.min(w - 1, x + (cell >> 1))) * 4;
      // What is see-through has no colour of its own.
      const seen = from[i + 3] > 0, r = seen ? from[i] : 0, g = seen ? from[i + 1] : 0, b = seen ? from[i + 2] : 0;
      const dot = at(Math.round((1 - luma(r, g, b) / 255) * (DOTS - 1)));
      const x0 = Math.max(0, reach - x), x1 = Math.min(side, w - x + reach), y1 = Math.min(side, h - y + reach);
      for (let v = Math.max(0, reach - y); v < y1; v++) {
        let k = dot + v * row + x0 * 4, o = ((y - reach + v) * w + x - reach + x0) * 4;
        for (let u = x0; u < x1; u++, k += 4, o += 4) {
          const a = data[k];
          if (a === 0) continue;
          if (a === 255) { px[o] = r; px[o + 1] = g; px[o + 2] = b; continue; }
          px[o] += ((r - px[o]) * a) / 255; px[o + 1] += ((g - px[o + 1]) * a) / 255; px[o + 2] += ((b - px[o + 2]) * a) / 255;
        }
      }
    }
  }
}

/**
 * Draws a picture with the effects. Sizes scale with the picture, so a 4000 px export
 * looks like the preview, only sharper.
 */
export function applyEffects(src: Sized, e: Effects): HTMLCanvasElement | OffscreenCanvas {
  const { width: w, height: h } = src, c = newCanvas(w, h), ctx = c.getContext('2d', { willReadFrequently: true }) as Ctx;
  // Nothing can be made of noise: then the picture is shown as it came.
  if (reads() === 'noise') { ctx.drawImage(src, 0, 0); return c; }
  const unit = Math.max(w, h) / 1000; // one "pixel" at 1000 px across
  const img = pixelsOf(ctx, src, (e.blur / 100) * 20 * unit), px = img.data;

  const map = ramp(e);
  if (map) {
    for (let i = 0; i < px.length; i += 4) {
      const l = Math.round(luma(px[i], px[i + 1], px[i + 2])) * 3;
      px[i] = map[l]; px[i + 1] = map[l + 1]; px[i + 2] = map[l + 2];
    }
  }

  if (e.chroma > 0) {
    // Red to the right, blue to the left.
    const d = Math.max(1, Math.round((e.chroma / 100) * 12 * unit)), copy = px.slice();
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const i = (row + x) * 4;
        px[i] = copy[(row + Math.max(0, x - d)) * 4];
        px[i + 2] = copy[(row + Math.min(w - 1, x + d)) * 4 + 2];
      }
    }
  }

  if (e.halftone > 0) halftone(px, w, h, Math.max(3, Math.round((4 + (e.halftone / 100) * 26) * unit)));

  if (e.grain > 0) grain(px, (e.grain / 100) * 70);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** The picture with the effects as a file. JPG has no see-through parts: they turn white. */
export function effectsFile(src: Sized, e: Effects, type: ImageType): Promise<Blob> {
  const c = applyEffects(src, e);
  if (type === 'image/jpeg') {
    const g = c.getContext('2d') as Ctx;
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, c.width, c.height);
  }
  return canvasBlob(c, type);
}
