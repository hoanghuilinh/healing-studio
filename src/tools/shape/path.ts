// Lines made of straight pieces and curves, as SVG and CSS shape() both have them. Pure geometry.

export type Point = [x: number, y: number];
/** One point: straight on to it. Three: a curve, as handle, handle and end. */
export type Piece = Point[];
export interface Line { from: Point; to: Piece[] }

export const short = (v: number) => String(Math.round(v * 10) / 10);
const at = ([x, y]: Point) => `${short(x)} ${short(y)}`;

export const moved = (l: Line, to: (p: Point) => Point): Line => ({ from: to(l.from), to: l.to.map((piece) => piece.map(to)) });

/** The same line, begun at its other end. */
export function turned(l: Line): Line {
  const ends = [l.from, ...l.to.map((piece) => piece[piece.length - 1])];
  return { from: ends[ends.length - 1], to: l.to.map((piece, i) => [...piece.slice(0, -1).reverse(), ends[i]]).reverse() };
}

/** For the `d` of an SVG path. */
export const pathOf = (l: Line) => `M${at(l.from)}${l.to.map((piece) => `${piece.length > 1 ? 'C' : 'L'}${piece.map(at).join(' ')}`).join('')}`;

/** How far a quarter of a circle's handles reach, for a radius of 1. */
const K = 0.5523;
/** A quarter of an ellipse from one point to another: it leaves upright and comes in level, or the other way round. */
export const quarter = ([x0, y0]: Point, [x1, y1]: Point, upright: boolean): Piece =>
  (upright ? [[x0, y0 + K * (y1 - y0)], [x1 - K * (x1 - x0), y1], [x1, y1]] : [[x0 + K * (x1 - x0), y0], [x1, y1 - K * (y1 - y0)], [x1, y1]]);

/** The same numbers for the same seed, each from 0 to 1. */
export function dice(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
