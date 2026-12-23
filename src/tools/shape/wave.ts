// The edge between two parts of a page: waves, arcs, peaks, a slant, steps, drips or torn paper. Pure geometry.
import { dice, moved, pathOf, quarter, short, turned, type Line, type Piece, type Point } from './path';

export type EdgeId = 'waves' | 'arcs' | 'peaks' | 'slant' | 'steps' | 'drips' | 'torn';
export interface Edge {
  edge: EdgeId;
  /** Crests, arcs, peaks... across the page. */
  count: number;
  /** 0 to 1: from each like the next to none alike. */
  uneven: number;
  layers: number;
  seed: number;
  /** Left and right the other way round. */
  mirror: boolean;
  /** The shape is what lies above the line, which is turned over for it. Paint still runs down. */
  hangs?: boolean;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Widths that add up to `whole`, each as far from the same as `uneven` lets chance take it. */
function shares(n: number, whole: number, uneven: number, next: () => number): number[] {
  const parts = range(n).map(() => 1 + (next() * 2 - 1) * uneven), sum = parts.reduce((a, b) => a + b, 0);
  return parts.map((p) => (p / sum) * whole);
}

/**
 * The line along the top of one layer, from the left edge to the right. `top` is as high as it goes and
 * `low` as low. It ends as high as it began, so that it can go on with itself; a slant and steps cannot.
 */
function edgeLine({ edge, count, uneven, hangs }: Edge, w: number, top: number, low: number, next: () => number): Line {
  const tall = low - top;
  switch (edge) {
    case 'slant':
      return { from: [0, low - tall * uneven * 0.5 * next()], to: [[[w, top]]] };
    case 'arcs': {
      let x = 0;
      return {
        from: [0, low],
        to: shares(count, w, uneven * 0.7, next).flatMap((wide) => {
          const high = low - tall * (1 - uneven * 0.6 * next()), left: Point = [x, low], mid: Point = [x + wide / 2, high], right: Point = [x + wide, low];
          x += wide;
          return [quarter(left, mid, true), quarter(mid, right, false)];
        }),
      };
    }
    case 'steps': {
      const ys = range(count).map((i) => { const even = i % 2 ? low : top; return even + (top + next() * tall - even) * uneven; });
      return { from: [0, ys[0]], to: ys.flatMap((y, i) => { const x = ((i + 1) / count) * w; return [[[x, y]], ...(i < count - 1 ? [[[x, ys[i + 1]]]] : [])] as Piece[]; }) };
    }
    case 'drips': return drips(count, uneven, w, top, low, next, hangs);
    case 'torn': {
      // Many small steps on a slow drift that ends where it began.
      const n = 48 + count * 14, drift = [0.5];
      for (let i = 1; i <= n; i++) drift.push(Math.min(1, Math.max(0, drift[i - 1] + (next() - 0.5) * 0.45 * uneven)));
      const off = drift[n] - drift[0], rough = Math.min(tall * 0.2, w / n);
      const [from, ...rest] = drift.map((v, i): Point => {
        const inside = i > 0 && i < n, x = i + (inside ? (next() - 0.5) * 0.9 : 0), y = top + tall * (0.12 + 0.76 * (v - (off * i) / n)) + (inside ? (next() - 0.5) * rough : 0);
        return [(x * w) / n, Math.min(low, Math.max(top, y))];
      });
      return { from, to: rest.map((p) => [p]) };
    }
  }
  // Waves and peaks go up and down between points.
  const n = count * 2, xs = [0, ...range(n - 1).map((i) => (i + 1 + (next() - 0.5) * uneven * 0.6) * (w / n)), w];
  const ys = range(n).map((i) => { const even = i % 2 ? top : low; return even + (top + next() * tall - even) * uneven; });
  const points = xs.map((x, i): Point => [x, ys[i % n]]);
  return edge === 'peaks' ? { from: points[0], to: points.slice(1).map((p) => [p]) } : flow(points);
}

/** Curves through points that never go higher or lower than them: level where the line turns back, sloped where it goes on. The end meets the beginning. */
function flow(points: Point[]): Line {
  const n = points.length - 1, steep = range(n).map((i) => (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  const slope = points.map((_, i) => { const a = steep[(i + n - 1) % n], b = steep[i % n]; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return {
    from: points[0],
    to: steep.map((_, i): Piece => {
      const [x0, y0] = points[i], [x1, y1] = points[i + 1], reach = (x1 - x0) * (slope[i] || slope[i + 1] ? 0.38 : 0.42);
      return [[x0 + reach, y0 + slope[i] * reach], [x1 - reach, y1 - slope[i + 1] * reach], [x1, y1]];
    }),
  };
}

/** Paint running down, each drip as far as chance takes it, with round gaps between that end near the edge. It begins and ends in the middle of a gap; one that hangs, of a drip. */
function drips(count: number, uneven: number, w: number, top: number, low: number, next: () => number, hangs = false): Line {
  const n = count * 2, tall = low - top, wide = shares(n, w, uneven * 0.55, next);
  const off = (i: number) => tall * uneven * ((i % 2 === 1) === hangs ? 0.12 : 0.75) * next(), ends = range(n).map((i) => (i % 2 ? low - off(i) : top + off(i)));
  // Half a circle takes as much height as half its width. A drip shorter than that has flatter ends.
  const bow = wide.map((x, i) => Math.min(x / 2, Math.abs(ends[i] - ends[(i + 1) % n]) / 2, Math.abs(ends[i] - ends[(i + n - 1) % n]) / 2));
  const to: Piece[] = [];
  let x = 0;
  range(n + 1).forEach((k) => {
    const i = k % n, half = wide[i] / 2, side = ends[i] + (i % 2 ? -bow[i] : bow[i]);
    if (k) { to.push([[x, side]], quarter([x, side], [x + half, ends[i]], true)); x += half; }
    if (k < n) { to.push(quarter([x, ends[i]], [x + half, side], false)); x += half; }
  });
  return { from: [0, ends[0]], to };
}

/** The top of every layer, the one behind first, in a box `w` by `h`. `room` is how much of its height they stand apart. */
export function linesOf(e: Edge, w: number, h: number, room = e.layers > 1 ? h * 0.5 : 0, below = 0): Line[] {
  const n = e.layers, tall = h - room - below;
  return range(n).map((i) => {
    const top = n > 1 ? (room * i) / (n - 1) : 0, line = edgeLine(e, w, top, top + tall, dice(e.seed * 31 + i * 7 + 1));
    return e.mirror ? turned(moved(line, ([x, y]) => [w - x, y])) : line;
  });
}

/** What lies under a line, down to `h`; above it, up to 0, for one that hangs. `more`: that much further. */
export const under = (l: Line, h: number, hangs = false, more = 0) => (hangs ? `${pathOf(moved(l, ([x, y]) => [x, h - y]))}V${short(-more)}H0Z` : `${pathOf(l)}V${short(h + more)}H0Z`);

/** The line and then itself again, to its right: what a moving one needs. */
export function twice(l: Line, w: number): Line {
  const next = moved(l, ([x, y]) => [x + w, y]), last = l.to[l.to.length - 1], end = last[last.length - 1];
  return { from: l.from, to: [...l.to, ...(Math.abs(next.from[1] - end[1]) > 0.05 ? [[next.from]] : []), ...next.to] };
}
