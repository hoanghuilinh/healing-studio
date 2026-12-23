// What can be measured of a code once it is read: how far apart its colors are, how much room is around it, what hides its squares.
// Places are counted in its squares, from its own top left corner on. Pure arithmetic, for a worker and for a test.
import type { Code } from './encode';
import { mapOf, put, type Map, type Pixels, type Point, type Read } from './read';

/** Room on one side of it. */
export interface Room {
  /** Squares until something else begins, up to 4, in halves. */
  squares: number;
  /** The picture ends there. */
  cut: boolean;
  /** What begins there is mostly as dark as its squares. */
  dark: boolean;
  /** The code is bent there, so nobody can say. */
  bent: boolean;
}
export interface Facts {
  /** Its own top left, top right, bottom right and bottom left corner, to a fifth of a square. */
  corners: [Point, Point, Point, Point];
  /** Pixels of the picture for each square. */
  each: number;
  /** A drawing: its colors are those it was made with. In a photo the light in the room counts as well. */
  drawn: boolean;
  /** How well a square stands out that has none of its kind beside it, from 0 to 1. */
  sharp: number;
  /** How light its light squares are where they are darkest, against where they are lightest. Little in a photo with a shadow on it. */
  even: number;
  /** How light its light squares are and its dark ones, from 0 to 1. In a photo: as they would be in good light, against the lightest near it. */
  ground: number;
  ink: number;
  /** The two as colors of the picture. */
  colors: [ground: string, ink: string];
  /** Nothing is behind its squares. */
  clear: boolean;
  /** In the picture above it, to its right, below it and to its left. */
  room: [Room, Room, Room, Room];
  /** By how many quarters it is turned in the picture, clockwise. */
  turn: number;
  mirrored: boolean;
  /** Squares that were seen as something else than they are, by their numbers row by row. Those of the three marks are not among them. */
  off: number[];
  /** Its three corner marks: `round` when they are far from square, `hidden` when something lies on one. `ink`: the palest of them, like the one above. */
  marks: { round: boolean; hidden: boolean; ink: number };
  /** How much of a dark square is filled, when that can be seen. */
  fill?: number;
}

type Color = [r: number, g: number, b: number, a: number];
const luma = ([r, g, b]: Color) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
/** The value that so many of them, from 0 to 1, lie below. */
const share = (list: number[], of: number) => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.floor(of * sorted.length))] ?? 0; };
const middle = (list: Color[]) => [0, 1, 2].map((k) => share(list.map((c) => c[k]), 0.5));
const hex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const SIDES: Point[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/**
 * Where the code lies, once more: the reader is content with half a square, but now every square is known, so it can be looked for where
 * a dark one ends and a light one begins. `light`: how light the picture is at a place.
 */
function closer(light: (x: number, y: number) => number, corners: Point[], size: number, right: (k: number) => number | null, each: number): Map {
  const edges: [u: number, v: number, du: number, dv: number][] = [], ends: Point[] = [[0, 0], [size, 0], [size, size], [0, size]], now = corners.map((c) => [...c]);
  for (let k = 0; k < size * size; k++) for (const [a, b] of [[1, 0], [0, 1]]) {
    const x = k % size, y = Math.floor(k / size), one = right(k), other = x + a < size && y + b < size ? right(k + a + b * size) : null;
    if (one === null || other === null || one === other) continue;
    const way = one ? 1 : -1;
    edges.push([x + (a ? 1 : 0.5), y + (b ? 1 : 0.5), a * way, b * way]);
  }
  const some = edges.filter((_, i) => i % Math.ceil(edges.length / 700) === 0);
  let map = mapOf(ends, corners)!;
  /** How light it is so far out from those edges that go up and down, or from the level ones. */
  const out = (m: Map, level: boolean, far: number) => some.reduce((sum, [u, v, a, b]) => (level === !a ? sum + light(...put(m, u + a * far, v + b * far)) : sum), 0);
  /** How far inside its place a dark square begins, as dots do. All sides together tell it even while the map is a little off: what one side seems to have less, the other has more. */
  const inset = (level: boolean) => { const paper = out(map, level, 0.5), pen = out(map, level, -0.5); let sum = 0; for (let far = 0.025; far < 0.5; far += 0.05) sum += (out(map, level, -far) - pen) / (paper - pen); return Math.min(0.35, Math.max(0, sum * 0.05)); };
  let gaps = [0, 0];
  for (const [step, reach] of [[0.3, 0.35], [0.15, 0.3], [0.08, 0.12], [0.04, 0.06], [0.02, 0.03]]) {
    // Just inside of where it begins: anywhere before that, it would be darkest where the map is wrong.
    if (step < 0.1) gaps = [inset(false), inset(true)];
    const score = (m: Map) => gaps.reduce((sum, gap, k) => sum + out(m, !!k, gap + reach) - out(m, !!k, -gap - reach), 0);
    let best = score(map);
    for (let turn = 0, moved = true; moved && turn < 4; turn++) {
      moved = false;
      for (const group of [[0, 1, 2, 3], [0], [1], [2], [3]]) for (const axis of [0, 1]) for (const by of [step * each, -step * each]) {
        for (const c of group) now[c][axis] += by;
        const next = mapOf(ends, now as Point[]), got = next ? score(next) : -Infinity;
        if (got > best + 1e-6) { best = got; map = next!; moved = true; break; }
        for (const c of group) now[c][axis] -= by;
      }
    }
  }
  return map;
}

/** `code`: the code as it is meant to be, of the same words. */
export function factsOf({ data, width, height }: Pixels, { corners, inverted, mirrored, seen }: Read, { size, dark }: Pick<Code, 'size' | 'dark'>): Facts {
  const long = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay) / size, one = ([a, b, c, d]: Point[]) => Math.min(long(a, b) + long(d, c), long(a, d) + long(b, c)) / 2, under = inverted ? 0 : 255;
  const map = closer((x, y) => {
    const i = (Math.min(height - 1, Math.max(0, y | 0)) * width + Math.min(width - 1, Math.max(0, x | 0))) * 4, a = data[i + 3] / 255, v = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * a + under * (1 - a);
    return inverted ? -v : v;
  }, corners, size, (k) => (seen[k] === dark[k] ? dark[k] : null), one(corners)), lies: Facts['corners'] = [put(map, 0, 0), put(map, size, 0), put(map, size, size), put(map, 0, size)], each = one(lies);
  /** The color at a place, on white where nothing is. Null outside the picture. */
  const at = (u: number, v: number): Color | null => {
    const [x, y] = put(map, u, v);
    if (x < 0 || y < 0 || x >= width || y >= height) return null;
    const i = ((y | 0) * width + (x | 0)) * 4, a = data[i + 3] / 255, on = (c: number) => c * a + under * (1 - a);
    return [on(data[i]), on(data[i + 1]), on(data[i + 2]), a];
  };
  const mean = (places: Point[]) => { const all = places.map(([u, v]) => at(u, v)).filter((c) => c !== null); return all.length ? [0, 1, 2, 3].map((k) => all.reduce((sum, c) => sum + c[k], 0) / all.length) as Color : null; };

  // The marks are drawn in many ways, so what looks different there is no damage.
  const ofMark = (k: number) => { const x = k % size, y = Math.floor(k / size); return (y < 7 && (x < 7 || x > size - 8)) || (x < 7 && y > size - 8); };
  const off = Array.from(dark.keys()).filter((k) => seen[k] !== dark[k] && !ofMark(k));

  // The colors, where nothing hides them. With a single square wrong it is dust, not a logo.
  const hidden = new Uint8Array(size * size), within = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size;
  const nearby = (k: number, reach: number, see: (i: number) => void) => { for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) { const u = (k % size) + x, v = Math.floor(k / size) + y; if (within(u, v)) see(v * size + u); } };
  if (off.length > 1) for (const k of off) nearby(k, 2, (i) => { hidden[i] = 1; });
  const colors = Array.from(dark, (_, k) => mean([[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].map(([a, b]) => [(k % size) + 0.5 + a, Math.floor(k / size) + 0.5 + b])));
  /** How many of its four neighbors are of its kind. What is outside is light. */
  const alike = (k: number) => SIDES.filter(([a, b]) => { const x = (k % size) + a, y = Math.floor(k / size) + b; return (within(x, y) ? dark[y * size + x] : 0) === dark[k]; }).length;
  const those = (kind: number, least: number, most = 4) => Array.from(dark.keys()).filter((k) => { if (dark[k] !== kind || seen[k] !== kind || !colors[k] || hidden[k]) return false; const n = alike(k); return n >= least && n <= most; });
  // Blur runs from one kind into the other, so those among their own kind are the ones to ask.
  const [lights, darks] = [0, 1].map((kind) => { const list = those(kind, 3); return list.length > 8 ? list : Array.from(dark.keys()).filter((k) => dark[k] === kind && seen[k] === kind && colors[k]); });
  const of = (list: number[]) => list.map((k) => luma(colors[k]!)), paper = share(of(lights), 0.5), pen = share(of(darks), 0.5), alone = [0, 1].flatMap((kind) => of(those(kind, 0, 0)).map((v) => (kind ? paper - v : v - pen) / (paper - pen)));
  // Only a drawing has the very same color over and over again.
  const usual = middle(lights.map((k) => colors[k]!)), exact = lights.filter((k) => at((k % size) + 0.5, Math.floor(k / size) + 0.5)?.every((c, i) => i > 2 || Math.abs(c - usual[i]) < 1.5)).length, drawn = exact > lights.length * 0.6;
  // In a photo: where the light is best, against what is lightest there; and its squares against the paper beside them, so that a shadow counts for both.
  // In a drawing the worst tenth counts, as one end of a gradient may be too pale.
  const step = (size + 8) / 60, white = drawn ? 1 : Math.max(0.05, share(Array.from({ length: 3600 }, (_, i) => at((i % 60) * step - 4, Math.floor(i / 60) * step - 4)).filter((c) => c !== null).map(([r, g, b]) => Math.max(r, g, b) / 255), 0.98));
  const ground = Math.min(1, share(of(lights), drawn && !inverted ? 0.1 : 0.9) / white);
  const inkOf = (k: number) => { if (drawn) return luma(colors[k]!); let sum = 0, many = 0; nearby(k, 3, (i) => { if (!dark[i] && colors[i]) { sum += luma(colors[i]!); many++; } }); return many ? ground * Math.min(1, (luma(colors[k]!) * many) / Math.max(0.01, sum)) : 0; };
  const ink = share(darks.map(inkOf), inverted ? 0.1 : drawn ? 0.9 : 0.8);

  const marks = [[0, 0], [size - 7, 0], [0, size - 7]].map(([x, y]) => {
    const light = (a: number, b: number) => { const c = at(x + a, y + b); return c ? luma(c) : 1; }, all = (list: Point[]) => list.map(([a, b]) => light(a + 0.5, b + 0.5)), side = [2, 3, 4], round4 = (r: number): Point[] => side.flatMap((a): Point[] => [[a, r], [a, 6 - r], [r, a], [6 - r, a]]);
    const core = side.flatMap((a) => side.map((b): Point => [a, b])), dot = share(all(core), 0.5), ring = share(all(round4(1)), 0.5), half = (dot + ring) / 2, same = (v: number) => (v < half) === (dot < half);
    // Under a shadow a light one is as dark as a dark one beside it, and the reader still knows.
    const off = (list: Point[], light: boolean) => all(list).filter((v, i) => { const [a, b] = list[i], k = (y + b) * size + x + a; return same(v) === light && seen[k] !== dark[k]; }).length;
    // A little in from the edge and beside each corner: dark there when it is square or rounded, not when it is a circle or a leaf.
    const cut = [[1.2, 0.3], [5.8, 0.3], [1.2, 6.7], [5.8, 6.7]].filter(([a, b]) => !same((light(a, b) + light(a < 3 ? b : 7 - b, a < 3 === b < 3 ? a : 7 - a)) / 2)).length;
    return { cut, wrong: off([...core, ...round4(0)], false) + off(round4(1), true), ink: Math.max(...side.map((b) => inkOf((y + b) * size + x + 3))) };
  });

  // From each side outward, until as much as one square of its edge meets something dark, or the picture ends. What is dark there, the squares of that edge tell.
  const between = (k: number) => { const near = [0, 0], many = [0, 0]; nearby(k, 3, (i) => { if (colors[i] && seen[i] === dark[i]) { near[dark[i]] += luma(colors[i]!); many[dark[i]]++; } }); return many[0] && many[1] ? (near[0] / many[0] + near[1] / many[1]) / 2 : (paper + pen) / 2; }, FINE = 4;
  const rooms = SIDES.map(([dx, dy]): Room => {
    const edge = Array.from({ length: size }, (_, i) => (dy ? (dy > 0 ? size - 1 : 0) * size + i : i * size + (dx > 0 ? size - 1 : 0))), limits = edge.map(between), inky = (c: Color, limit: number) => (luma(c) < limit) !== inverted;
    // Where a shadow crosses this edge, it is as dark beside it as a little further along.
    const lower = limits.map((_, i) => { const near = limits.slice(Math.max(0, i - 6), i + 7); return inverted ? Math.max(...near) : Math.min(...near); });
    const line = (far: number) => {
      const all = Array.from({ length: size * FINE }, (_, i) => { const t = (i + 0.5) / FINE; return at(dx ? (dx > 0 ? size + far : -far) : t, dy ? (dy > 0 ? size + far : -far) : t); });
      return { gone: all.filter((c) => !c).length / FINE, dark: all.filter((c, i) => c && inky(c, lower[Math.floor(i / FINE)])).length / FINE };
    };
    // Its own last row has to be where it should.
    const own = edge.map((k, i) => [k, i]).filter(([k]) => seen[k] === dark[k] && colors[k]), bent = own.filter(([k, i]) => inky(colors[k]!, limits[i]) !== (dark[k] === 1)).length > own.length * 0.12;
    for (let far = 0.75; far <= 4; far += 0.25) {
      // A little less, as the picture may end right there.
      const { gone, dark: hit } = line(far - 0.1);
      if (gone < 1 && hit < 1) continue;
      return { squares: far < 1 ? 0 : Math.round((far - (gone < 1 ? 0.125 : 0.25)) * 2) / 2, cut: gone >= 1, dark: [0.25, 0.75].some((more) => line(far + more).dark > size / 2), bent };
    }
    return { squares: 4, cut: false, dark: false, bent };
  });
  // Which of them is above it in the picture.
  const [cx, cy] = put(map, size / 2, size / 2), [tx, ty] = put(map, size / 2, 0), turn = (Math.round(Math.atan2(tx - cx, cy - ty) / (Math.PI / 2)) + 4) % 4;
  const room = [0, 1, 2, 3].map((way) => rooms[(mirrored ? turn - way + 4 : way - turn + 4) % 4]) as Facts['room'];

  // How much of a square is filled can only be told from many sharp pixels.
  let fill: number | undefined;
  if (drawn && each >= 5) {
    const n = Math.round(each), cells = those(1, 0).filter((k) => !ofMark(k)).slice(0, 300).map((k) => mean(Array.from({ length: n * n }, (_, i) => [(k % size) + ((i % n) + 0.5) / n, Math.floor(k / size) + (Math.floor(i / n) + 0.5) / n]))).filter((c) => c !== null);
    if (cells.length) fill = cells.reduce((sum, c) => sum + (paper - luma(c)) / (paper - pen), 0) / cells.length;
  }
  const short = (v: number) => Math.round(v * 1000) / 1000;
  return {
    corners: lies.map(([x, y]) => [short(x), short(y)]) as Facts['corners'],
    each: short(each), drawn, sharp: short(Math.min(1, share(alone, 0.5) || 1)), even: short(Math.min(1, share(of(lights), 0.1) / Math.max(0.01, share(of(lights), 0.9)))), ground: short(ground), ink: short(ink), colors: [hex(usual), hex(middle(darks.map((k) => colors[k]!)))],
    clear: share(lights.map((k) => colors[k]![3]), 0.5) < 0.1, room, turn, mirrored, off,
    marks: { round: marks.reduce((sum, m) => sum + m.cut, 0) > 4, hidden: marks.some((m) => m.wrong > 4), ink: short(Math.max(...marks.map((m) => m.ink))) }, ...(fill !== undefined && { fill: short(fill) }),
  };
}
