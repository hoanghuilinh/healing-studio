// One tool, three uses: the edge between two sections of a page, a picture of many layers, and a blob.
// Each keeps its own settings, so that a look at another one loses nothing.
import { toolKey } from '../../lib/storage';
import type { Round } from './blob';
import type { Edge, EdgeId } from './wave';

export const DRAFT_KEY = toolKey('shape', 'draft');

export type Kind = 'divider' | 'picture' | 'blob';
export const KINDS: { id: Kind; label: string }[] = [{ id: 'divider', label: 'Section divider' }, { id: 'picture', label: 'Background' }, { id: 'blob', label: 'Blob' }];

/** `name` is what files, classes and components are called after; `parts` what the first slider counts, up to `most`. */
export const EDGES: { id: EdgeId; name: string; parts: string; most: number }[] = [
  { id: 'waves', name: 'wave', parts: 'Waves', most: 12 }, { id: 'arcs', name: 'arc', parts: 'Arcs', most: 30 }, { id: 'peaks', name: 'peak', parts: 'Peaks', most: 40 },
  { id: 'slant', name: 'slant', parts: '', most: 1 }, { id: 'steps', name: 'step', parts: 'Steps', most: 30 }, { id: 'drips', name: 'drip', parts: 'Drips', most: 20 }, { id: 'torn', name: 'torn', parts: 'Roughness', most: 12 },
];
export const edgeById = (id: EdgeId) => EDGES.find((e) => e.id === id)!;

export interface Divider extends Edge {
  /** On a screen 1440px wide. */
  height: number;
  /** The section above reaches down into the one below, not the other way round. */
  hangs: boolean;
  above: string;
  below: string;
  /** The color of the layer furthest behind, in place of one between the two: the white inside of torn paper, or a line of another color. */
  behind?: string;
  /** What the shape reaches into is left out, for a photo or a gradient to show through. */
  clear: boolean;
  moves: boolean;
  /** How long the front layer takes for the width of the page. */
  seconds: number;
}
export interface Picture extends Edge {
  size: string;
  /** From the back to the front; the first is behind everything. */
  colours: string[];
  /** How much of the picture the layers take, and how much of that one of them goes up and down: 0 to 1. */
  share: number;
  tall: number;
  hangs: boolean;
}
export type Fill = 'colour' | 'gradient' | 'photo' | 'outline';
export const FILLS: { id: Fill; label: string }[] = [{ id: 'colour', label: 'One color' }, { id: 'gradient', label: 'Gradient' }, { id: 'photo', label: 'Photo' }, { id: 'outline', label: 'Outline' }];
export interface BlobLook extends Round {
  fill: Fill;
  colour: string;
  second: string;
  angle: number;
  /** Width of the outline, for a blob of 600px. */
  line: number;
  moves: boolean;
  seconds: number;
}
export interface Settings { kind: Kind; divider: Divider; picture: Picture; blob: BlobLook }

export const LAYERS = [1, 5] as const, PICTURE_LAYERS = [2, 10] as const, HEIGHT = [30, 400] as const, SECONDS = [4, 40] as const, POINTS = [3, 12] as const, LINE = [2, 60] as const, COLOURS = [2, 5] as const;
export const SHARE = [0.2, 1] as const, TALL = [0.05, 0.7] as const;
export const SIZES: { id: string; label: string; w: number; h: number }[] = [
  { id: 'screen', label: 'Screen', w: 1920, h: 1080 }, { id: 'phone', label: 'Phone', w: 1080, h: 1920 }, { id: 'square', label: 'Square', w: 1080, h: 1080 },
  { id: 'card', label: 'Share card', w: 1200, h: 630 }, { id: 'banner', label: 'Banner', w: 1500, h: 500 },
];
export const sizeOf = (p: Picture) => SIZES.find((s) => s.id === p.size) ?? SIZES[0];

/* ---------- ready ones: the shape alone, colors and movement stay as they are ---------- */

type DividerShape = Pick<Divider, keyof Edge | 'height' | 'hangs'>;
type PictureShape = Pick<Picture, keyof Edge | 'share' | 'tall' | 'hangs'>;
const edge = (id: EdgeId, count: number, uneven: number, layers: number, seed: number): Edge => ({ edge: id, count, uneven, layers, seed, mirror: false });
const divider = (name: string, height: number, e: Edge, hangs = false) => ({ name, set: { ...e, height, hangs } satisfies DividerShape });
const picture = (name: string, share: number, tall: number, e: Edge, hangs = false) => ({ name, set: { ...e, share, tall, hangs } satisfies PictureShape });
const blob = (name: string, points: number, uneven: number, seed: number) => ({ name, set: { points, uneven, seed } satisfies Round });

export const DIVIDERS = [
  divider('Calm', 120, edge('waves', 2, 0.35, 1, 8)), divider('Swell', 200, edge('waves', 3, 0.5, 3, 5)),
  divider('Choppy', 130, edge('waves', 7, 0.5, 2, 3)), divider('Ripples', 48, edge('waves', 12, 0, 1, 1)),
  divider('Curve', 120, edge('arcs', 1, 0, 1, 1)), divider('Clouds', 190, edge('arcs', 7, 0.9, 2, 2)),
  divider('Scallops', 60, edge('arcs', 16, 0, 1, 1), true), divider('Arrow', 110, edge('peaks', 1, 0, 1, 1)),
  divider('Mountains', 230, edge('peaks', 5, 0.5, 3, 4)), divider('Zigzag', 40, edge('peaks', 28, 0, 1, 1)),
  divider('Slant', 140, edge('slant', 1, 0, 1, 1)), divider('Fan', 220, edge('slant', 1, 0.9, 3, 2)),
  divider('Skyline', 200, edge('steps', 18, 0.9, 2, 2)), divider('Paint', 220, edge('drips', 8, 0.8, 1, 6)),
  divider('Torn paper', 80, edge('torn', 3, 0.35, 2, 5)),
];
export const PICTURES = [
  picture('Layered waves', 0.8, 0.3, edge('waves', 2, 0.7, 6, 5)), picture('Dunes', 0.75, 0.35, edge('waves', 1, 0.8, 5, 8)),
  picture('Hills', 0.8, 0.3, edge('arcs', 3, 0.8, 5, 3)), picture('Mountains', 0.75, 0.35, edge('peaks', 4, 0.6, 5, 7)),
  picture('City', 0.75, 0.35, edge('steps', 18, 1, 4, 2)), picture('Slopes', 0.9, 0.3, edge('slant', 1, 1, 6, 8)),
  picture('Torn paper', 0.8, 0.3, edge('torn', 3, 0.8, 5, 4)), picture('Paint', 0.85, 0.4, edge('drips', 7, 0.9, 4, 5), true),
  picture('Curtain', 0.8, 0.3, edge('arcs', 9, 0, 6, 1), true), picture('Waterfall', 1, 0.12, edge('waves', 3, 0.4, 10, 2)),
];
export const BLOBS = [
  blob('Pebble', 5, 0.35, 8), blob('Egg', 4, 0.45, 2), blob('Drop', 6, 0.55, 2), blob('Leaf', 6, 0.55, 1), blob('Cushion', 10, 0.5, 5), blob('Stone', 7, 0.45, 6),
  blob('Kidney', 8, 0.65, 2), blob('Cloud', 10, 0.5, 8), blob('Mitten', 8, 0.65, 6), blob('Star', 10, 0.5, 2), blob('Splash', 12, 0.75, 2), blob('Puddle', 12, 0.75, 6),
];

/** Colors for a picture, from the back to the front. */
export const COLOURINGS: { name: string; colours: string[] }[] = [
  { name: 'Dusk', colours: ['#FFE9D6', '#F2709C', '#3B1C6B'] }, { name: 'Lagoon', colours: ['#E3F8F5', '#2FA39A', '#0F3640'] }, { name: 'Desert', colours: ['#FFF1C9', '#F39A3D', '#8A2B3A'] },
  { name: 'Deep water', colours: ['#EAF2FF', '#4F86F0', '#12203F'] }, { name: 'Grape', colours: ['#F3EAFF', '#9A66F5', '#2A114B'] }, { name: 'Meadow', colours: ['#F2F9DD', '#7DB85F', '#1C4A2C'] },
  { name: 'Sunset', colours: ['#FFD9A0', '#FF6B6B', '#5A1A58', '#170B45'] }, { name: 'Fog', colours: ['#F7F8FA', '#AAB3C4', '#1E2432'] }, { name: 'Night sea', colours: ['#0A1230', '#1D3A73', '#5CC4BE'] },
];

export const DEFAULTS: Settings = {
  kind: 'divider',
  divider: { ...DIVIDERS[1].set, above: '#FFFFFF', below: '#3B5BFF', clear: false, moves: false, seconds: 14 },
  picture: { ...PICTURES[0].set, size: 'screen', colours: COLOURINGS[0].colours },
  blob: { ...BLOBS[6].set, fill: 'gradient', colour: '#FF8A5C', second: '#D9269A', angle: 135, line: 12, moves: false, seconds: 16 },
};

/* ---------- data from outside ---------- */

const HEX = /^#[0-9A-F]{6}$/;
const isHex = (v: unknown) => typeof v === 'string' && HEX.test(v);
const within = (v: unknown, [least, most]: readonly [number, number]) => typeof v === 'number' && v >= least && v <= most;
const whole = (v: unknown, range: readonly [number, number]) => within(v, range) && Number.isInteger(v);
const isBool = (v: unknown) => typeof v === 'boolean';
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const SEED = [0, 1e9] as const, UNIT = [0, 1] as const;

const isEdge = (v: Record<string, unknown>, layers: readonly [number, number]) => {
  const info = EDGES.find((e) => e.id === v.edge);
  return !!info && whole(v.count, [1, info.most]) && within(v.uneven, UNIT) && whole(v.layers, layers) && whole(v.seed, SEED) && isBool(v.mirror);
};

export function isSettings(v: unknown): v is Settings {
  if (!isObject(v) || !KINDS.some((k) => k.id === v.kind) || !isObject(v.divider) || !isObject(v.picture) || !isObject(v.blob)) return false;
  const { divider: d, picture: p, blob: b } = v;
  return isEdge(d, LAYERS) && within(d.height, HEIGHT) && [d.hangs, d.clear, d.moves].every(isBool) && isHex(d.above) && isHex(d.below) && (d.behind === undefined || isHex(d.behind)) && within(d.seconds, SECONDS)
    && isEdge(p, PICTURE_LAYERS) && SIZES.some((s) => s.id === p.size) && Array.isArray(p.colours) && within(p.colours.length, COLOURS) && p.colours.every(isHex) && within(p.share, SHARE) && within(p.tall, TALL) && isBool(p.hangs)
    && whole(b.points, POINTS) && within(b.uneven, UNIT) && whole(b.seed, SEED) && FILLS.some((f) => f.id === b.fill) && isHex(b.colour) && isHex(b.second) && within(b.angle, [0, 360]) && within(b.line, LINE) && isBool(b.moves) && within(b.seconds, SECONDS);
}
