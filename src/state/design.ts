import { PALETTES, type Palette } from '../data/palettes';
import { defaultParams, styleById, type StyleId, STYLES } from '../data/styles';
import { hexToRgb, randomHex, rgbToHex } from '../engine/color';
import { rangNorm, type RangPalette, type RangParams } from '../engine/pro/rang';
import { KASANE_MAX, kasaneNorm, type KasanePalette, type KasaneParams } from '../engine/pro/kasane';
import { MELT_MAX, meltNorm, type MeltPalette, type MeltParams } from '../engine/pro/melt';

export const MAX_COLOURS = 6;
/** Rang palettes carry up to 10 colours; the other styles draw at most 6. */
export const RANG_MAX_COLOURS = 10;
export const maxColours = (d: Pick<Design, 'style'>) => (d.style === 'rang' ? RANG_MAX_COLOURS : d.style === 'melt' ? MELT_MAX : d.style === 'kasane' ? KASANE_MAX : MAX_COLOURS);
export const MIN_COLOURS = 2;

export interface Colour {
  hex: string;
  /** Ring position on the canvas, 0..1, y grows downwards. */
  x: number;
  y: number;
  /** Position on the ramp bar, 0..1. */
  stop: number;
}

export interface Design {
  style: StyleId;
  colours: Colour[];
  /** Slider values per style, each 0..1. Kept per style so switching back keeps your tweaks. */
  params: Partial<Record<StyleId, number[]>>;
  grain: number; // 0..1
  motion: boolean;
  speed: number; // 0..1
  seed: number;
  paletteName: string; // name of the preset the colours came from, or "Custom"
  /** Centre ring for Radial, Conic, Rings, Blocks and Forms, 0..1. Older saves lack it. */
  center?: { x: number; y: number };
  /** Rang dials (form, light, ground...). Older saves lack it; missing dials take the defaults. */
  rang?: Partial<RangParams>;
  /** Kasane dials (paint, light). Older saves lack it; missing dials take the defaults. */
  kasane?: Partial<KasaneParams>;
  /** Rang and Kasane: where each colour ends, 0..1, one fewer than the colours. Missing means even bands. */
  divs?: number[];
  /** Rang, Melt and Kasane: the original Finish. Soften 0..80 (all three), Noise 0..100 (Melt). Missing means 0. */
  finish?: { soften?: number; noise?: number };
  /** Melt dials (bands, seams, colour, motion). Older saves lack it; missing dials take the defaults. */
  melt?: Partial<MeltParams>;
}

export const centerOf = (d: Design) => d.center ?? { x: 0.5, y: 0.5 };

const SPOTS: [number, number][] = [
  [0.22, 0.2], [0.8, 0.28], [0.3, 0.78], [0.78, 0.8], [0.52, 0.5], [0.12, 0.5],
];

export const evenStops = (n: number) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : i / (n - 1)));

export function coloursFromHex(hexes: string[]): Colour[] {
  const stops = evenStops(hexes.length);
  return hexes.map((hex, i) => ({ hex, x: SPOTS[i % 6][0], y: SPOTS[i % 6][1], stop: stops[i] }));
}

export function fromPalette(p: Palette): Pick<Design, 'colours' | 'paletteName'> {
  return { colours: coloursFromHex(p.colours.map((c) => c.hex)), paletteName: p.name };
}

/** A Rang colour set: its colours in order and its band ends. The dials stay as they are. */
const clampNum = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);

/** The Finish of a design, filled in and clamped to the original's ranges. */
export const finishOf = (d: Pick<Design, 'finish'>) => ({ soften: clampNum(d.finish?.soften, 80), noise: clampNum(d.finish?.noise, 100) });

/** A Melt colour set: its colours, front band first and the ground last. The dials stay as they are. */
export function fromMeltPalette(p: MeltPalette): Pick<Design, 'colours' | 'paletteName' | 'divs'> {
  return { colours: coloursFromHex(p.stops), paletteName: p.name, divs: undefined };
}

/** A Kasane colour set: its colours, band ends and dials, as the original applies them. */
export function fromKasanePalette(p: KasanePalette): Pick<Design, 'colours' | 'paletteName' | 'divs' | 'kasane'> {
  return { colours: coloursFromHex(p.stops), paletteName: p.name, divs: p.divs ? [...p.divs] : undefined, kasane: { ...p.bokashi } };
}

export function fromRangPalette(p: RangPalette): Pick<Design, 'colours' | 'paletteName' | 'divs'> {
  return { colours: coloursFromHex(p.stops), paletteName: p.name, divs: p.divs ? [...p.divs] : undefined };
}

export function defaultDesign(): Design {
  return {
    style: 'flow',
    ...fromPalette(PALETTES[0]),
    params: {},
    grain: 0.15,
    motion: false,
    speed: 0.35,
    seed: 0.37,
    center: { x: 0.5, y: 0.5 },
  };
}

export const paramsOf = (d: Design) => d.params[d.style] ?? defaultParams(d.style);

/** New ring positions, stop order and noise seed, same colours. */
export function shuffle(d: Design): Design {
  const r = () => 0.1 + Math.random() * 0.8;
  const order = d.colours.map((_, i) => i).sort(() => Math.random() - 0.5);
  const stops = evenStops(d.colours.length);
  return {
    ...d,
    seed: Math.random(),
    colours: d.colours.map((c, i) => ({ ...c, x: r(), y: r(), stop: stops[order[i]] })),
  };
}

/** Rings and stops back to their tidy defaults, sliders back to the style defaults. */
export function resetLayout(d: Design): Design {
  const fresh = coloursFromHex(d.colours.map((c) => c.hex));
  return { ...d, colours: fresh, center: { x: 0.5, y: 0.5 }, params: { ...d.params, [d.style]: undefined }, divs: undefined };
}

export function addColour(d: Design): Design {
  if (d.colours.length >= maxColours(d)) return d;
  const n = d.colours.length;
  const colours = [...d.colours, { hex: randomHex(), x: SPOTS[n][0], y: SPOTS[n][1], stop: 1 }];
  // Respace stops so the new colour gets room at the end.
  const stops = evenStops(colours.length);
  const sorted = colours.map((c, i) => ({ c, i })).sort((a, b) => a.c.stop - b.c.stop || a.i - b.i);
  sorted.forEach(({ i }, k) => (colours[i] = { ...colours[i], stop: stops[k] }));
  return { ...d, colours, paletteName: 'Custom', divs: undefined };
}

export function removeColour(d: Design, index: number): Design {
  if (d.colours.length <= MIN_COLOURS) return d;
  return { ...d, colours: d.colours.filter((_, i) => i !== index), paletteName: 'Custom', divs: undefined };
}

/* ---------- persistence ---------- */

export const DRAFT_KEY = 'gs-draft-v1';
const SAVED_KEY = 'gs-saved-v1';

const isShare = (x: unknown) => typeof x === 'number' && x >= 0 && x <= 1;

export const isDesign = (v: unknown): v is Design => {
  const d = v as Design;
  if (!(!!d && typeof d === 'object' && STYLES.some((s) => s.id === d.style) && Array.isArray(d.colours)
    && d.colours.length >= MIN_COLOURS && d.colours.length <= RANG_MAX_COLOURS && d.colours.every((c) => typeof c?.hex === 'string'))) return false;
  // The rest is filled in where it is missing or broken, rather than losing the whole design.
  const { params, grain, speed, seed } = defaultDesign();
  if (!d.params || typeof d.params !== 'object' || Array.isArray(d.params)) d.params = params;
  for (const { id } of STYLES) {
    const own = d.params[id] as unknown;
    if (own !== undefined) d.params[id] = defaultParams(id).map((def, i) => (Array.isArray(own) && isShare(own[i]) ? own[i] : def));
  }
  // Both end up in code that people copy into their own work. From a link they can say anything: a colour is only a colour, a name one short line.
  d.colours.forEach((c) => { if (!/^#[\dA-F]{6}$/i.test(c.hex)) c.hex = rgbToHex(hexToRgb(c.hex)); });
  d.paletteName = (typeof d.paletteName === 'string' && d.paletteName.replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, 60)) || 'Custom';
  if (!isShare(d.grain)) d.grain = grain;
  if (!isShare(d.speed)) d.speed = speed;
  if (!isShare(d.seed)) d.seed = seed;
  if (d.center !== undefined && !(d.center && isShare(d.center.x) && isShare(d.center.y))) d.center = undefined;
  const tidy = coloursFromHex(d.colours.map((c) => c.hex));
  d.colours.forEach((c, i) => { for (const k of ['x', 'y', 'stop'] as const) if (!isShare(c[k])) c[k] = tidy[i][k]; });
  // Rang parts are optional.
  if (d.rang !== undefined) d.rang = typeof d.rang === 'object' && d.rang ? rangNorm(d.rang) : undefined;
  if (d.kasane !== undefined) d.kasane = typeof d.kasane === 'object' && d.kasane ? kasaneNorm(d.kasane) : undefined;
  if (d.finish !== undefined) d.finish = typeof d.finish === 'object' && d.finish ? finishOf(d) : undefined;
  if (d.melt !== undefined) d.melt = typeof d.melt === 'object' && d.melt ? meltNorm(d.melt) : undefined;
  if (d.divs !== undefined && !(Array.isArray(d.divs) && d.divs.length === d.colours.length - 1 && d.divs.every((x) => typeof x === 'number' && x >= 0 && x <= 1))) d.divs = undefined;
  return true;
};

export function loadDraft(): Design | null {
  try {
    const v = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
    return isDesign(v) ? v : null;
  } catch {
    return null;
  }
}

export interface SavedItem {
  id: string;
  name: string;
  design: Design;
  thumb: string; // data URL
  savedAt: number;
}

export function loadSaved(): SavedItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((s) => isDesign(s?.design)) : [];
  } catch {
    return [];
  }
}

/** False when the browser would not store it. */
export function storeSaved(items: SavedItem[]): boolean {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(items)); return true; } catch { return false; }
}

/* ---------- share links ---------- */

export function encodeShare(d: Design): string {
  const json = JSON.stringify(d);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeShare(s: string): Design | null {
  try {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    const v = JSON.parse(decodeURIComponent(escape(atob(b64))));
    return isDesign(v) ? v : null;
  } catch {
    return null;
  }
}

/** Sliders of the current style back to their defaults; colours stay where they are. */
export function resetParams(d: Design): Design {
  return { ...d, ...(styleById(d.style).placement === 'center' ? { center: { x: 0.5, y: 0.5 } } : {}), params: { ...d.params, [d.style]: undefined }, ...(d.style === 'rang' ? { rang: undefined } : {}), ...(d.style === 'melt' ? { melt: undefined } : {}), ...(d.style === 'kasane' ? { kasane: undefined } : {}) };
}
