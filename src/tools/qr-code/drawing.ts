// A code as shapes. The preview, the files and the ready looks are all drawn from these.
import { fiveOf, mixed } from '../../lib/blend';
import { encode, type Code, type Level } from './encode';
import { CORNERS, type Settings, type Shape } from './settings';
import { bodyPath, markPaths } from './shapes';

/* ---------- the middle ---------- */

/** Squares left free for what is in the middle: how many across and down, both odd, and how round its corners are (0 to 1). */
export interface Space { across: number; down: number; round: number }

/** Room for something `ratio` times as wide as it is high, which stays clear of the marks. */
export function spaceOf(size: number, { share, corners }: Pick<Settings, 'share' | 'corners'>, ratio: number): Space {
  const k = Math.sqrt(Math.min(4, Math.max(0.25, ratio))), most = size - 14, side = Math.min(share * size, most / Math.max(k, 1 / k));
  const odd = (v: number) => Math.min(most, Math.max(3, Math.round((v - 1) / 2) * 2 + 1));
  return { across: odd(side * k), down: odd(side / k), round: corners };
}

/** Whether a square is one of those left free. */
export function inSpace(size: number, { across, down, round }: Space) {
  const r = (Math.min(across, down) / 2) * round, mid = (size - 1) / 2;
  return (x: number, y: number) => {
    const dx = Math.abs(x - mid) - (across / 2 - r), dy = Math.abs(y - mid) - (down / 2 - r);
    return dx < r + 1e-6 && dy < r + 1e-6 && (dx <= 0 || dy <= 0 || Math.hypot(dx, dy) < r + 1e-6);
  };
}

/** What the squares that are gone cost: of all that the worst part of the code can repair by itself. From 1 on it cannot be read. */
export function costOf(code: Code, gone: (x: number, y: number) => boolean): number {
  const words = new Set<number>(), lost = new Map<number, number>();
  for (let i = 0; i < code.word.length; i++) if (code.word[i] >= 0 && gone(i % code.size, Math.floor(i / code.size))) words.add(code.word[i]);
  for (const w of words) lost.set(code.block[w], (lost.get(code.block[w]) ?? 0) + 1);
  return Math.max(0, ...lost.values()) / code.repairs;
}

/** Up to here nothing in the middle made a code harder to read, with six readers and six kinds of bad pictures. */
export const SAFE = 0.5;

/* ---------- all of it ---------- */

/** What a picture or a file of it needs. */
export interface Drawn {
  code: Pick<Code, 'size'>;
  /** The squares, the frames of the corner marks and their middles, as paths. One square is one unit, the first at 0. */
  body: string;
  marks: string;
  space: Space | null;
}
export interface Drawing extends Drawn {
  code: Code;
  /** What its space costs: see `costOf`. */
  cost: number;
}

export function shapesOf(size: number, dark: (x: number, y: number) => boolean, look: Shape): Pick<Drawing, 'body' | 'marks'> {
  const mark = (x: number, y: number) => (y < 7 && (x < 7 || x > size - 8)) || (x < 7 && y > size - 8);
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && !mark(x, y) && dark(x, y);
  const marks = [0, 1, 2].map((at) => markPaths(size, at, CORNERS[look.frame].r, CORNERS[look.middle].r));
  return { body: bodyPath(on, size, look.body, look.round, look.size), marks: marks.map((m) => m.frame + m.middle).join('') };
}

/** The code for a text with room for what is in its middle, or null when the text is too long for one. */
export function drawingOf(text: string, set: Settings, ratio = 1): Drawing | null {
  const made = (level: Level, raise: boolean) => {
    const code = encode(text, level, { raise }), space = code && set.sign !== 'none' ? spaceOf(code.size, set, ratio) : null;
    return code && { code, space, cost: space ? costOf(code, inSpace(code.size, space)) : 0 };
  };
  // The least that is enough for the middle: more of it makes a larger code, with smaller squares.
  const tries = set.repair ? [made(set.repair, false)] : (['M', 'Q', 'H', 'L'] as Level[]).slice(0, set.sign === 'none' ? 1 : 3).map((level) => made(level, true));
  let best = tries.find((t) => t && t.cost <= SAFE) ?? tries.reduce((a, b) => (b && (!a || b.cost < a.cost) ? b : a), null);
  if (!best && !set.repair) best = made('L', true);
  if (!best) return null;
  const { code, space } = best, gone = space ? inSpace(code.size, space) : () => false;
  return { ...best, ...shapesOf(code.size, (x, y) => code.dark[y * code.size + x] === 1 && !gone(x, y), set) };
}

/* ---------- colors ---------- */

/** What the squares are filled with: one color, or five steps of a gradient. */
export const inksOf = ({ ink, second }: Pick<Settings, 'ink' | 'second'>) => (second ? fiveOf(ink, second) : [ink]);
/** Where a round gradient ends, from the middle of a code to its corners. */
export const REACH = Math.SQRT1_2;
/** How light a color is to a camera without colors, 0 to 1. */
export function lightness(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
/** The color of what stands in the middle, by itself or on a plate. */
export const signInk = (set: Settings) => (set.badge ? (lightness(set.badge) < 0.55 ? '#FFFFFF' : inksOf(set)[0]) : set.marks ?? (set.second ? mixed(set.ink, set.second, 0.5) : set.ink));
/** How many squares wide it is, with the room around it. */
export const sideOf = (d: Drawn, { margin }: Settings) => d.code.size + margin * 2;
/** Whole pixels for a square: no edge falls between two. */
export const pixelsFor = (side: number, px: number) => Math.max(1, Math.floor(px / side));
