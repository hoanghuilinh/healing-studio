// A soft closed shape through points round a circle, and the gradient in it. Pure geometry.
import { mixed } from './mix';
import { dice, moved, pathOf, type Line, type Piece, type Point } from './path';
import type { BlobLook } from './settings';

export interface Round {
  /** Points round the circle. */
  points: number;
  /** 0: a circle. 1: a point may come as near the middle as it can. */
  uneven: number;
  seed: number;
}
/** Every shape fills a square of this size. */
export const SIDE = 600;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The points, as far from the middle as chance and `uneven` put them, the first in the direction of `start`. */
function pointsOf({ points: n, uneven }: Round, start: number, next: () => number): Point[] {
  return range(n).map((i) => {
    const turn = start + ((i + (next() - 0.5) * uneven * 0.5) / n) * Math.PI * 2, far = 1 - uneven * 0.75 * next();
    return [Math.cos(turn) * far, Math.sin(turn) * far];
  });
}

/** Curves through the points and back to the first. With points on a circle it is that circle, to a thousandth. */
function round(ps: Point[]): Line {
  const n = ps.length, turn = (Math.PI * 2) / n, k = ((4 / 3) * Math.tan(turn / 4)) / (2 * Math.sin(turn / 2));
  const way = ps.map((_, i): Point => { const a = ps[(i + n - 1) % n], b = ps[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  return {
    from: ps[0],
    to: ps.map((p, i): Piece => {
      const j = (i + 1) % n, q = ps[j], h = Math.hypot(q[0] - p[0], q[1] - p[1]) * k;
      return [[p[0] + way[i][0] * h, p[1] + way[i][1] * h], [q[0] - way[j][0] * h, q[1] - way[j][1] * h], q];
    }),
  };
}

/** How far a shape reaches on each side, from points along its curves. */
function reachOf(s: Line) {
  const xs: number[] = [], ys: number[] = [];
  let p = s.from;
  for (const [a, b, q] of s.to) {
    for (let t = 0; t < 1; t += 1 / 24) {
      const u = 1 - t, c = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
      xs.push(c[0] * p[0] + c[1] * a[0] + c[2] * b[0] + c[3] * q[0]);
      ys.push(c[0] * p[1] + c[1] * a[1] + c[2] * b[1] + c[3] * q[1]);
    }
    p = q;
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/**
 * The shape, and as many more as asked for that it can change into: each as large as the square lets it,
 * and with its points in the same directions, or they would cross the middle on their way.
 */
export function blobsOf(r: Round, many = 1): Line[] {
  const start = dice(r.seed * 131 + 5)() * Math.PI * 2;
  return range(many).map((i) => {
    const next = dice(r.seed * 131 + i * 17 + 5);
    next();
    const shape = round(pointsOf(r, start, next)), [x0, y0, x1, y1] = reachOf(shape), k = SIDE / Math.max(x1 - x0, y1 - y0);
    return moved(shape, ([x, y]) => [(x - (x0 + x1) / 2) * k + SIDE / 2, (y - (y0 + y1) / 2) * k + SIDE / 2]);
  });
}
export const closed = (l: Line) => `${pathOf(l)}Z`;

/* ---------- what it is filled with ---------- */

/** The colours of its gradient: five of them, so that it is as even in SVG and on a canvas as mixed in OKLab. */
export const stopsOf = (b: BlobLook) => [0, 0.25, 0.5, 0.75, 1].map((t) => mixed(b.colour, b.second, t));
/** Where a gradient at an angle of CSS begins and ends in a square of `side`. */
export function lineAt(angle: number, side: number): [number, number, number, number] {
  const a = (angle * Math.PI) / 180, x = Math.sin(a), y = -Math.cos(a), half = (side / 2) * (Math.abs(x) + Math.abs(y)), m = side / 2;
  return [m - x * half, m - y * half, m + x * half, m + y * half];
}
/** The outline needs room for half its width on each side. */
export const boxOf = (b: BlobLook) => (b.fill === 'outline' ? { from: -b.line / 2, side: SIDE + b.line } : { from: 0, side: SIDE });
