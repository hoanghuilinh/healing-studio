// Effects for a person's picture, drawn on the CPU so the preview and the export match exactly.
// Order: blur, colour (duotone or gradient map), chromatic split, halftone, grain.
import { PALETTES } from '@/data/palettes';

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

/** Small, fast random numbers from a seed, so the grain is the same each time it is drawn. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Draws the picture at w×h with the effects. Sizes scale with the picture, so a 4000 px export
 * looks like the preview, only sharper.
 */
export function applyEffects(src: CanvasImageSource, w: number, h: number, e: Effects): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const unit = Math.max(w, h) / 1000; // one "pixel" at 1000 px across
  if (e.blur > 0) ctx.filter = `blur(${(e.blur / 100) * 20 * unit}px)`;
  ctx.drawImage(src, 0, 0, w, h);
  ctx.filter = 'none';

  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;

  const map = ramp(e);
  if (map) {
    for (let i = 0; i < px.length; i += 4) {
      const l = Math.round(luma(px[i], px[i + 1], px[i + 2])) * 3;
      px[i] = map[l]; px[i + 1] = map[l + 1]; px[i + 2] = map[l + 2];
    }
  }

  if (e.chroma > 0) {
    // Red to the right, blue to the left.
    const d = Math.max(1, Math.round((e.chroma / 100) * 12 * unit));
    const copy = new Uint8ClampedArray(px);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const i = (row + x) * 4;
        px[i] = copy[(row + Math.max(0, x - d)) * 4];
        px[i + 2] = copy[(row + Math.min(w - 1, x + d)) * 4 + 2];
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  if (e.halftone > 0) {
    // Dots of each cell's colour on paper, bigger where the picture is darker.
    const cell = Math.max(3, Math.round((4 + (e.halftone / 100) * 26) * unit));
    const from = ctx.getImageData(0, 0, w, h).data;
    ctx.fillStyle = '#F6F3EE';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const cx = Math.min(w - 1, x + (cell >> 1)), cy = Math.min(h - 1, y + (cell >> 1));
        const i = (cy * w + cx) * 4;
        const r = from[i], g = from[i + 1], b = from[i + 2];
        const dark = 1 - luma(r, g, b) / 255;
        const rad = (cell / 2) * Math.sqrt(Math.max(0.04, dark)) * 1.15;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (e.grain > 0) {
    const out = ctx.getImageData(0, 0, w, h);
    const p = out.data;
    const amount = (e.grain / 100) * 70;
    const rnd = random(7);
    for (let i = 0; i < p.length; i += 4) {
      const n = (rnd() + rnd() - 1) * amount; // soft, centred noise
      p[i] += n; p[i + 1] += n; p[i + 2] += n;
    }
    ctx.putImageData(out, 0, 0);
  }
  return c;
}
