// What goes into a code, and how it looks.
import { toolKey } from '../../lib/storage';
import { LEVELS, type Level } from './encode';
import type { Body, Corners } from './shapes';
import { SIGNS, type SignId } from './signs';
import { FIELDS, KINDS, LOCKS, type Words } from './words';

export const DRAFT_KEY = toolKey('qr-code', 'draft');

export type CornerId = 'square' | 'soft' | 'round' | 'circle' | 'leaf' | 'drop' | 'tip';
const even = (r: number): Corners => [r, r, r, r];
/** The three marks at the corners, and what is inside them. */
export const CORNERS: Record<CornerId, { label: string; r: Corners }> = {
  square: { label: 'Square', r: even(0) }, soft: { label: 'Soft', r: even(0.25) }, round: { label: 'Round', r: even(0.5) }, circle: { label: 'Circle', r: even(1) },
  leaf: { label: 'Leaf', r: [0, 0.8, 0, 0.8] }, drop: { label: 'Drop', r: [1, 1, 0, 1] }, tip: { label: 'Tip', r: [0, 1, 1, 1] },
};
export const FRAMES = Object.keys(CORNERS) as CornerId[];

export interface Shape {
  body: Body;
  /** How round the squares are, and how much of its place one fills: 0 to 1. */
  round: number;
  size: number;
  frame: CornerId;
  middle: CornerId;
}
export interface Paint {
  ink: string;
  /** The other end of a gradient. */
  second?: string;
  ground: string;
}
export interface Settings extends Words, Shape, Paint {
  blend: 'linear' | 'radial';
  angle: number;
  /** The corner marks in a color of their own. */
  marks?: string;
  /** Nothing behind it, for something that is light already. */
  clear: boolean;
  /** Around it, in squares. */
  margin: number;
  /** How much of it may be lost. Without one, as much as what is in the middle asks for. */
  repair?: Level;
  /** What is in the middle: nothing, a sign, or a picture of one's own (which is not kept). */
  sign: 'none' | 'own' | SignId;
  /** How wide, as a part of the code. */
  share: number;
  /** How round its corners are, and those of the space around it. */
  corners: number;
  /** A plate of this color behind it. */
  badge?: string;
}

export const LOOKS: { name: string; set: Shape }[] = [
  { name: 'Classic', set: { body: 'joined', round: 0, size: 1, frame: 'square', middle: 'square' } },
  { name: 'Soft', set: { body: 'joined', round: 1, size: 1, frame: 'soft', middle: 'soft' } },
  { name: 'Liquid', set: { body: 'liquid', round: 1, size: 1, frame: 'round', middle: 'circle' } },
  { name: 'Dots', set: { body: 'single', round: 1, size: 0.9, frame: 'round', middle: 'circle' } },
  { name: 'Fine dots', set: { body: 'single', round: 1, size: 0.74, frame: 'soft', middle: 'circle' } },
  { name: 'Rings', set: { body: 'single', round: 1, size: 0.96, frame: 'circle', middle: 'circle' } },
  { name: 'Tiles', set: { body: 'single', round: 0.4, size: 0.88, frame: 'soft', middle: 'soft' } },
  { name: 'Rows', set: { body: 'rows', round: 1, size: 0.82, frame: 'round', middle: 'round' } },
  { name: 'Columns', set: { body: 'columns', round: 1, size: 0.82, frame: 'round', middle: 'round' } },
  { name: 'Leaf', set: { body: 'joined', round: 1, size: 1, frame: 'leaf', middle: 'leaf' } },
  { name: 'Diamonds', set: { body: 'diamond', round: 0, size: 1.16, frame: 'square', middle: 'square' } },
  { name: 'Stars', set: { body: 'star', round: 0, size: 1.12, frame: 'soft', middle: 'soft' } },
];
/** All dark enough on their ground for any reader. */
export const COLOURINGS: { name: string; set: Paint }[] = [
  { name: 'Ink', set: { ink: '#17141F', second: undefined, ground: '#FFFFFF' } }, { name: 'Cobalt', set: { ink: '#1D3FD8', second: undefined, ground: '#FFFFFF' } }, { name: 'Forest', set: { ink: '#14532D', second: undefined, ground: '#F3FAF1' } },
  { name: 'Berry', set: { ink: '#9D174D', second: undefined, ground: '#FFF5F8' } }, { name: 'Espresso', set: { ink: '#3F2415', second: undefined, ground: '#FFF6E9' } }, { name: 'Night', set: { ink: '#111827', second: '#4338CA', ground: '#FFFFFF' } },
  { name: 'Aurora', set: { ink: '#4F2BD9', second: '#0E9F8E', ground: '#FFFFFF' } }, { name: 'Sunset', set: { ink: '#B4145A', second: '#EE6A1F', ground: '#FFF8F1' } }, { name: 'Ocean', set: { ink: '#0A2A66', second: '#0B86C9', ground: '#FFFFFF' } },
  { name: 'Grape', set: { ink: '#3B0F70', second: '#B5179E', ground: '#FFFFFF' } }, { name: 'Ember', set: { ink: '#7A0C2E', second: '#E4572E', ground: '#FFFFFF' } }, { name: 'Meadow', set: { ink: '#0F5132', second: '#5B9A0A', ground: '#FFFFFF' } },
];

/** How round, how large and how far: the least and the most. */
export const SIZE = [0.6, 1.2] as const, MARGIN = [0, 8] as const, SHARE = [0.12, 0.36] as const;

export const DEFAULTS: Settings = {
  kind: 'link', words: { link: 'https://healingstudio.vercel.app' }, lock: 'WPA', hidden: false,
  ...LOOKS[1].set, ...COLOURINGS[0].set, blend: 'linear', angle: 135, clear: false, margin: 4, sign: 'none', share: 0.24, corners: 0.4,
};

const HEX = /^#[\dA-F]{6}$/i, FIELD_IDS = Object.values(FIELDS).flat().map((f) => f.id);
const within = (v: unknown, [least, most]: readonly [number, number]) => typeof v === 'number' && v >= least && v <= most;
const oneOf = (list: readonly { id: string }[], v: unknown) => list.some((o) => o.id === v);
const hexOrNone = (v: unknown) => v === undefined || (typeof v === 'string' && HEX.test(v));
export function isSettings(v: unknown): v is Settings {
  const s = v as Settings;
  return typeof s === 'object' && s !== null && oneOf(KINDS, s.kind) && oneOf(LOCKS, s.lock) && typeof s.hidden === 'boolean'
    && typeof s.words === 'object' && s.words !== null && Object.entries(s.words).every(([k, t]) => FIELD_IDS.includes(k) && typeof t === 'string' && t.length <= 4000)
    && ['joined', 'liquid', 'single', 'rows', 'columns', 'diamond', 'star'].includes(s.body) && within(s.round, [0, 1]) && within(s.size, SIZE) && FRAMES.includes(s.frame) && FRAMES.includes(s.middle)
    && typeof s.ink === 'string' && HEX.test(s.ink) && typeof s.ground === 'string' && HEX.test(s.ground) && hexOrNone(s.second) && hexOrNone(s.marks) && hexOrNone(s.badge)
    && (s.blend === 'linear' || s.blend === 'radial') && within(s.angle, [0, 360]) && typeof s.clear === 'boolean' && within(s.margin, MARGIN) && (s.repair === undefined || LEVELS.includes(s.repair))
    && (s.sign === 'none' || s.sign === 'own' || oneOf(SIGNS, s.sign)) && within(s.share, SHARE) && within(s.corners, [0, 1]);
}
