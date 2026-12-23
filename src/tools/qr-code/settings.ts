// What goes into a code, and how it looks. The ready looks are in looks.ts, and what is kept and shared is looked at in draft.ts:
// the pages under the tool draw a code without either.
import type { Level } from './encode';
import type { Body, Corners } from './shapes';
import type { SignId } from './signs';
import type { Kind, Words } from './words';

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
/** What a code goes on to be printed or posted: its size on paper in millimetres, and how many pixels wide it is as a picture. */
export const CARDS = [
  { id: 'label', label: 'Label', w: 40, h: 50, px: 1200 }, { id: 'a6', label: 'A6 card', w: 105, h: 148, px: 2480 }, { id: 'a5', label: 'A5 sign', w: 148, h: 210, px: 2480 }, { id: 'a4', label: 'A4 poster', w: 210, h: 297, px: 2480 },
  { id: 'letter', label: 'US Letter', w: 215.9, h: 279.4, px: 2550 }, { id: 'square', label: 'Square', w: 100, h: 100, px: 2160 }, { id: 'slide', label: 'Slide', w: 338.67, h: 190.5, px: 3840 },
] as const;
export interface Card {
  size: (typeof CARDS)[number]['id'];
  /** Its ground: that of the code, the color of its squares, or a gradient of them. */
  paint: 'paper' | 'ink' | 'blend';
  /** Without them it has the words that suit what is in the code. */
  title?: string;
  text?: string;
  /** What is in the code stands on it in letters too. */
  plain: boolean;
}
export const paperOf = (card: Card) => CARDS.find((c) => c.id === card.size)!;
/** The first card for a kind of code. Two of them say what is in it from the start: a network to type, and a day to know. */
export const firstCard = (kind: Kind): Card => ({ size: 'a6', paint: 'ink', plain: kind === 'wifi' || kind === 'event' });
export interface Settings extends Words, Shape, Paint {
  blend: 'linear' | 'radial';
  angle: number;
  /** The corner marks in a color of their own. */
  marks?: string;
  /** Nothing behind it, for something that is light already. */
  clear: boolean;
  /** How much of what is behind it the ground covers, for a code on a photo. Without one, all of it. */
  veil?: number;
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
  card?: Card;
}

/** How round, how large and how far: the least and the most. */
export const SIZE = [0.6, 1.2] as const, MARGIN = [0, 8] as const, SHARE = [0.12, 0.36] as const, VEIL = [0.3, 0.9] as const;

/** What a new one looks like. */
export const SOFT: Shape = { body: 'joined', round: 1, size: 1, frame: 'soft', middle: 'soft' }, INK: Paint = { ink: '#17141F', ground: '#FFFFFF' };
export const DEFAULTS: Settings = {
  kind: 'link', words: { link: 'https://healingstudio.vercel.app' }, lock: 'WPA', hidden: false,
  ...SOFT, ...INK, blend: 'linear', angle: 135, clear: false, margin: 4, sign: 'none', share: 0.24, corners: 0.4,
};
