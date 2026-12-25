// Takes the plain background of a logo or a drawing away. Every pixel at an edge is part logo, part background: how much of each is worked
// out, and only the logo's own color is kept, so that no light rim is left around it. Nothing here needs a page: a worker runs it.
import { along, unevenOf } from './net';

export type Color = [number, number, number];
type Bytes = Uint8ClampedArray | Uint8Array;
export interface Picture { width: number; height: number; data: Bytes }
/** A place that was pressed, as shares of the width and height, and whether what is there goes. Small parts count from `near` it, a share of the longer side. */
export interface Spot { x: number; y: number; away: boolean; near?: number }
export interface Wish {
  /** The color that goes; null for the one around the picture. */
  ground: Color | null;
  /** How far from that color still goes with it, 0 to 100. 50 is as measured. */
  reach: number;
  /** Areas inside that look like the background: 'auto' takes holes away, as in an "o", and leaves shapes, as a white letter on a badge. */
  inside: 'auto' | 'away' | 'stays';
  shadow: boolean;
  spots: Spot[];
}
/** An area that looked like the background, or was pressed. */
export interface Area extends Spot { /** Its frame and size, in pixels. */ left: number; top: number; width: number; height: number; many: number }
export interface Cut extends Picture {
  data: Uint8ClampedArray;
  ground: Color;
  /** Those of some size, largest first. */
  areas: Area[];
  /** There is a soft shadow around it. */
  shadow: boolean;
  /** How much of its edges went, or has at least an even color, 0 to 1. Little of it says that this is a photo. */
  plain: number;
}

const gap = (d: Bytes, o: number, c: ArrayLike<number>) => Math.max(Math.abs(d[o] - c[0]), Math.abs(d[o + 1] - c[1]), Math.abs(d[o + 2] - c[2]));
const between = (d: Bytes, a: number, b: number) => Math.max(Math.abs(d[a] - d[b]), Math.abs(d[a + 1] - d[b + 1]), Math.abs(d[a + 2] - d[b + 2]));
const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n));
const colorAt = (d: Bytes, o: number): Color => [d[o], d[o + 1], d[o + 2]];

/** The places of the pixels along the edges of a picture. */
function edgeOf({ width: w, height: h }: Picture): number[] {
  const deep = clamp(Math.round(Math.min(w, h) * 0.01), 1, 8), all: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x === deep && y >= deep && y < h - deep && w > 2 * deep) x = w - deep;
    all.push((y * w + x) * 4);
  }
  return all;
}

/** The color a picture stands on: that of its corners when they agree, as a badge may touch the sides, else the most common one along its edges. */
export function groundOf(picture: Picture): Color {
  const { width: w, height: h, data: d } = picture, edge = edgeOf(picture), side = clamp(Math.round(Math.min(w, h) * 0.01), 1, 6);
  const corners = [[0, 0], [w - side, 0], [0, h - side], [w - side, h - side]].map(([left, top]): number[] => {
    const all: number[] = []; for (let y = top; y < top + side; y++) for (let x = left; x < left + side; x++) all.push((y * w + x) * 4);
    return [0, 1, 2].map((k) => all.map((o) => d[o + k]).sort((a, b) => a - b)[all.length >> 1]);
  });
  let from = corners.find((c) => corners.filter((q) => gap(q as unknown as Bytes, 0, c) < 14).length > 2);
  if (!from) {
    const bins = new Map<number, number>(); let most = 0;
    for (const o of edge) { const key = ((d[o] >> 4) << 8) | ((d[o + 1] >> 4) << 4) | (d[o + 2] >> 4), many = (bins.get(key) ?? 0) + 1; bins.set(key, many); if (many > most) { most = many; from = colorAt(d, o); } }
  }
  let c = from!;
  for (let turn = 0; turn < 3; turn++) {
    const sum = [0, 0, 0]; let many = 0;
    for (const o of edge) if (gap(d, o, c) < 14) { many++; for (let k = 0; k < 3; k++) sum[k] += d[o + k]; }
    if (many) c = sum.map((n) => n / many);
  }
  return c.map(Math.round) as Color;
}

/**
 * What a JPG leaves around strong edges: small bumps in the background, and how high they are. 0 where there are none, as in a clean
 * picture, a blurred or an enlarged one, or a soft shadow.
 */
function noiseOf(far: Uint8Array, w: number, h: number): number {
  const bins = new Int32Array(65), W = Math.ceil(w / 8), H = Math.ceil(h / 8), top = new Uint8Array(W * H); let many = 0, edges = 0;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const q = (y >> 3) * W + (x >> 3); if (far[i] > top[q]) top[q] = far[i]; }
  /** Whether there is an edge near, strong enough to leave a bump so high. Else it is a pale letter, or a dot. */
  const strong = (x: number, y: number, v: number) => { for (let Y = Math.max(0, y - 1); Y <= Math.min(H - 1, y + 1); Y++) for (let X = Math.max(0, x - 1); X <= Math.min(W - 1, x + 1); X++) if (top[Y * W + X] >= v * 3) return true; return false; };
  for (let y = 3; y < h - 3; y++) for (let x = 3, i = y * w + 3; x < w - 3; x++, i++) {
    const v = far[i];
    if (Math.abs(v - far[i + 1]) > 40) edges++;
    if (Math.abs(v - far[i + w]) > 40) edges++;
    if (v < 3 || v > 64 || far[i - 1] >= v || far[i - w] >= v || far[i - w - 1] >= v || far[i - w + 1] >= v || far[i + 1] > v || far[i + w] > v || far[i + w - 1] > v || far[i + w + 1] > v) continue;
    // It stands by itself: most of what is three pixels away is less than half as high.
    let low = 0, sum = 0;
    for (let k = -3; k < 3; k++) for (const u of [far[i - 3 * w + k], far[i + 3 * w + k + 1], far[i + (k + 1) * w - 3], far[i + k * w + 3]]) if (u * 2 < v) { low++; sum += u; }
    if (low >= 12 && strong(x >> 3, y >> 3, v)) { bins[Math.round(v - sum / low)]++; many++; }
  }
  // Some that are twice as high as all the others are something else.
  for (let v = 1, sum = 0, last = 0; v < 65; v++) if (bins[v]) { if (last && v > last * 2 + 4 && many - sum <= many * 0.3) { bins.fill(0, v); many = sum; break; } sum += bins[v]; last = v; }
  if (many < 8 || many < edges * 0.01) return 0;
  // Of a few bumps, the highest may be something else.
  let left = many * clamp(6 / many, 0.05, 0.3), v = 64;
  while (v > 0 && (left -= bins[v]) > 0) v--;
  return Math.min(40, v);
}

/** The tightest wrapping of some pixels: the first and last place in each of its rows, and its size. */
interface Wrap { top: number; from: Float32Array; to: Float32Array; size: number }
/** From the first and the last of the pixels in each row. */
function wrapOf(top: number, first: Int32Array, last: Int32Array): Wrap {
  const dots: [number, number][] = [], rows = first.length;
  first.forEach((x, r) => { const y = top + r, e = last[r] + 1; if (e > x) dots.push([x, y], [e, y], [x, y + 1], [e, y + 1]); });
  dots.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (all: [number, number][]) => {
    const s: [number, number][] = [];
    for (const q of all) { while (s.length > 1 && (s[s.length - 1][0] - s[s.length - 2][0]) * (q[1] - s[s.length - 2][1]) <= (s[s.length - 1][1] - s[s.length - 2][1]) * (q[0] - s[s.length - 2][0])) s.pop(); s.push(q); }
    return s;
  };
  const line = [...half(dots), ...half(dots.reverse())], from = new Float32Array(rows).fill(Infinity), to = new Float32Array(rows).fill(-Infinity);
  let size = 0;
  line.forEach(([x, y], i) => {
    const [a, b] = line[(i + 1) % line.length]; size += (x * b - a * y) / 2;
    // Where this side of the wrapping crosses the middle of each row.
    if (b !== y) for (let r = Math.max(0, Math.ceil(Math.min(y, b) - top - 0.5)); r < rows && r + 0.5 <= Math.max(y, b) - top; r++) { const at = x + ((a - x) * (r + top + 0.5 - y)) / (b - y); if (at < from[r]) from[r] = at; if (at > to[r]) to[r] = at; }
  });
  return { top, from, to, size: Math.max(1, Math.abs(size)) };
}

/** How much of the background shows through a color at most, and the color that is left: for a shadow, or what fades out. It begins softly where the background ends, `from` away from its color. */
function through(d: Bytes, o: number, B: Color, from: number, out: Bytes) {
  let a = 0;
  for (let k = 0; k < 3; k++) { const c = d[o + k], b = B[k], off = Math.abs(c - b), room = c < b ? b : 255 - b, t = off > from && room > 0 ? (off - from * clamp((4 * from - off) / (3 * from), 0, 1)) / room : 0; if (t > a) a = t; }
  out[o + 3] = Math.round(a * 255);
  if (a) for (let k = 0; k < 3; k++) out[o + k] = (d[o + k] - B[k] * (1 - a)) / a;
}

// What a pixel is found to be.
const GROUND = 1, SOFT = 2, AREA = 3, OWN = 4;

export function cut(picture: Picture, wish: Wish): Cut {
  const { width: w, height: h, data: d } = picture, n = w * h, B = wish.ground ?? groundOf(picture);
  const is = new Uint8Array(n), far = new Uint8Array(n), row = new Int32Array(n);
  let end = 0;
  // Places that are see-through already stay so.
  for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 8) { is[i] = GROUND; row[end++] = i; } else far[i] = gap(d, i * 4, B);
  const clear = end > n * 0.01, net = clear || wish.ground ? null : unevenOf(picture, B), here = net && new Uint8Array(n * 3);
  if (net && here) along(net, w, h, (i, r, g, b) => { const o = i * 4, q = i * 3; here[q] = r + 0.5; here[q + 1] = g + 0.5; here[q + 2] = b + 0.5; far[i] = Math.min(255, Math.max(Math.abs(d[o] - r), Math.abs(d[o + 1] - g), Math.abs(d[o + 2] - b)) + 0.5); });
  /** The background at a place. */
  const groundAt = (i: number): Color => (here ? [here[i * 3], here[i * 3 + 1], here[i * 3 + 2]] : B);
  let noise = clear ? 0 : noiseOf(far, w, h);
  const near = clamp((noise ? noise * 1.1 + 1 : 4) * 4 ** ((wish.reach - 50) / 50), 1, 200);
  const put = (i: number, as: number) => { is[i] = as; row[end++] = i; };
  /** From the places in the row on, to all that lie beside them and are alike. */
  const spread = (from: number, as: number, ok: (i: number, of: number) => boolean) => {
    for (let at = from; at < end; at++) {
      const i = row[at], x = i % w;
      if (x && !is[i - 1] && ok(i - 1, i)) put(i - 1, as);
      if (x < w - 1 && !is[i + 1] && ok(i + 1, i)) put(i + 1, as);
      if (i >= w && !is[i - w] && ok(i - w, i)) put(i - w, as);
      if (i < n - w && !is[i + w] && ok(i + w, i)) put(i + w, as);
    }
  };
  /** Whether something is so for one of the four places beside. */
  const any = (i: number, ok: (j: number) => boolean) => { const x = i % w; return (x > 0 && ok(i - 1)) || (x < w - 1 && ok(i + 1)) || (i >= w && ok(i - w)) || (i < n - w && ok(i + w)); };
  const beside = (i: number, f: (j: number) => void) => { const x = i % w; if (x) f(i - 1); if (x < w - 1) f(i + 1); if (i >= w) f(i - w); if (i < n - w) f(i + w); };
  const first = end;
  if (!clear) {
    for (let x = 0; x < w; x++) for (const i of [x, n - w + x]) if (!is[i] && far[i] <= near) put(i, GROUND);
    for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) if (!is[i] && far[i] <= near) put(i, GROUND);
    spread(first, GROUND, (i) => far[i] <= near);
  }

  // Things: what the background does not run through. Weak specks among them are dust of a JPG.
  const thing = new Int32Array(n); let things = 0;
  const own = (q: number) => { if (!is[q] && !thing[q]) { thing[q] = things; row[end++] = q; } };
  for (let i = 0; i < n; i++) {
    if (is[i] || thing[i]) continue;
    const from = end; let top = 0;
    things++; own(i);
    for (let at = from; at < end; at++) { const j = row[at]; if (far[j] > top) top = far[j]; beside(j, own); }
    if (noise && end - from < 64 && top < Math.max(noise * 2.5, near * 1.5)) for (let at = from; at < end; at++) { thing[row[at]] = 0; is[row[at]] = GROUND; } else end = from;
  }

  // Softly on from there: a shadow, or a color that fades out.
  const outside = end, edge = edgeOf(picture), soft = Math.min(1.5, wish.reach / 50), tried = clear ? null! : new Uint8Array(n); let shadow = false, uneven = false;
  /** By how much the colors change over the pixels around, up to `r` away. More than any color can when they are lighter than the background here and darker there. */
  const range = (i: number, r: number, sided = false) => {
    const x = i % w, y = (i / w) | 0, y1 = Math.min(h - 1, y + r), x1 = Math.min(w - 1, x + r), b = sided ? groundAt(i) : B, side = 6 + noise * 0.5; let most = 0;
    for (let k = 0; k < 3; k++) {
      let lo = 255, hi = 0;
      for (let Y = Math.max(0, y - r); Y <= y1; Y++) for (let X = Math.max(0, x - r); X <= x1; X++) { const v = d[(Y * w + X) * 4 + k]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (sided && lo < b[k] - side && hi > b[k] + side) return 999;
      if (hi - lo > most) most = hi - lo;
    }
    return most;
  };
  /** Whether what lies in the row from here on is the steep part of a shadow: of one color, not flat, and without a sharp edge. */
  const shade = (from: number) => {
    const to = [0, 0, 0]; let top = 0;
    for (let at = from; at < end; at++) { const i = row[at], b = groundAt(i); if (far[i] > top) top = far[i]; for (let k = 0; k < 3; k++) to[k] += d[i * 4 + k] - b[k]; }
    if (end - from < 12 || top < Math.max(12, near * 2)) return false;
    const long = Math.hypot(...to) || 1; let off = 0, deep = 0, flat = 0, sharp = 0; const steps: number[] = [];
    for (let at = from; at < end; at++) {
      const i = row[at], b = groundAt(i), c = [0, 1, 2].map((k) => d[i * 4 + k] - b[k]), t = (c[0] * to[0] + c[1] * to[1] + c[2] * to[2]) / long;
      off += Math.sqrt(Math.max(0, c[0] * c[0] + c[1] * c[1] + c[2] * c[2] - t * t));
      if (far[i] > top * 0.3) { const by = range(i, 1); deep++; if (by <= 3 + noise * 0.25) flat++; else if (by > Math.max(16, top * 0.7) + noise * 0.5) sharp++; }
      // How far it is from the background here, two pixels in.
      beside(i, (j) => { const p = i + 2 * (i - j); if ((is[j] === GROUND || is[j] === AREA) && p >= 0 && p < n) steps.push(far[p] - far[j]); });
    }
    const step = steps.sort((a, b) => a - b)[steps.length >> 1] ?? 0;
    return flat < deep * 0.3 && sharp < deep * 0.35 && step < Math.max(26, top * 0.5) && off < (end - from) * (3 + noise * 0.4);
  };
  /** From some places in the row on. Over five by five pixels any edge is a wall too thick for noise to break through; a small thing has a steeper shadow, which is looked at as a whole. */
  const soften = (from: number, to: number) => {
    const start = end; let steep = false;
    const slow = (i: number) => { if (tried[i] & 1) return false; tried[i] |= 1; return range(i, 2) <= (Math.max(9, far[i] * 0.4, Math.min(16, far[i] * 0.8)) + noise * 0.5) * soft; };
    const fast = (i: number) => { if (tried[i] & 2) return false; tried[i] |= 2; return far[i] > near && range(i, 2, true) <= (Math.min(48, far[i] * 2 + 9) + noise * 0.5) * soft; };
    const all = (a: number, b: number, f: (j: number, of: number) => void) => { for (let at = a; at < b; at++) beside(row[at], (j) => { if (!is[j]) f(j, row[at]); }); };
    all(from, to, (j) => { if (slow(j)) put(j, SOFT); });
    spread(start, SOFT, slow);
    const stop = end, part = (j: number, of: number) => { if (is[j] || (is[of] !== SOFT && far[j] > near + 10 + noise * 0.5) || !fast(j)) return; const at = end; put(j, SOFT); spread(at, SOFT, fast); if (shade(at)) steep = true; else { for (let q = at; q < end; q++) is[row[q]] = 0; end = at; } };
    all(from, to, part); all(start, stop, part);
    // Right beside a thing, those five pixels are in it: there the color goes on as it did.
    for (let turn = 0, a = start; turn < 8 && a < end; turn++) { const b = end; for (let at = a; at < b; at++) { const i = row[at]; beside(i, (j) => { if (!is[j] && far[j] > near && goesOn(i, j)) put(j, SOFT); }); } a = b; }
    return steep;
  };
  /** Whether the color at a place is as at the one before it, only a little more or less so, or by about as much as from the one before that. */
  const goesOn = (i: number, j: number) => {
    const p = 2 * i - j, step = p >= 0 && p < n && (is[p] === SOFT || is[p] === GROUND) ? far[i] - far[p] : 0;
    if (between(d, i * 4, j * 4) > (clamp(step * 1.4 + 3, 12, 18) + noise * 0.5) * soft) return false;
    const a = groundAt(i), b = groundAt(j); let ff = 0, cf = 0, cc = 0; for (let k = 0; k < 3; k++) { const f = d[i * 4 + k] - a[k], c = d[j * 4 + k] - b[k]; ff += f * f; cf += c * f; cc += c * c; }
    return cf > 0 && cc - (cf * cf) / Math.max(1, ff) < (6 + noise * 0.7) ** 2;
  };
  if (!clear) {
    const steep = soften(first, outside);
    let deepest = 0, rim = 0;
    for (let at = outside; at < end; at++) { const i = row[at]; if (far[i] > deepest) deepest = far[i]; if (any(i, (j) => is[j] === GROUND)) rim++; }
    // What reaches along much of the edges is no shadow: the background itself is lighter here than there.
    uneven = edge.filter((o) => is[o / 4] === SOFT).length > edge.length * 0.25;
    shadow = !uneven && (steep || (end - outside > n * 0.003 && end - outside > rim * 3 && deepest > Math.max(12, near * 2.5)));
    if (!shadow && !uneven) { for (let at = outside; at < end; at++) is[row[at]] = 0; end = outside; }
    // A wide shadow hides the bumps of a JPG that noise is measured by. There, it shows in how rough the shadow is.
    if (shadow) {
      const bins = new Int32Array(256); let all = 0;
      for (let at = outside; at < end; at++) for (const step of [1, w]) {
        const i = row[at], a = i - step, b = i + step; if (a < 0 || b >= n || is[a] !== SOFT || is[b] !== SOFT) continue;
        let most = 0; for (let k = 0; k < 3; k++) most = Math.max(most, Math.abs(d[a * 4 + k] - 2 * d[i * 4 + k] + d[b * 4 + k])); bins[Math.min(255, most)]++; all++;
      }
      let left = all * 0.03, rough = 255; while (rough > 0 && (left -= bins[rough]) > 0) rough--;
      if (rough > 4 && rough > noise) { noise = Math.min(20, rough); tried.fill(0); soften(first, end); }
    }
  }

  /** Whether a color is one of the shadow's, or the background. */
  let shady: (i: number) => boolean = () => true;
  // What the shadow left behind: small holes that are full of it, narrow gaps, and specks of a JPG.
  if (shadow) {
    const to = [0, 0, 0]; let deep = 0, all = 0, rim = 0;
    for (let at = outside; at < end; at++) { const i = row[at], b = groundAt(i); all++; if (far[i] > deep) deep = far[i]; for (let k = 0; k < 3; k++) to[k] += d[i * 4 + k] - b[k]; if (any(i, (j) => is[j] === GROUND)) rim++; }
    const long = Math.hypot(...to) || 1, wide = (all / Math.max(1, rim)) * 3;
    shady = (i) => {
      if (far[i] <= near) return true; if (far[i] > deep * 1.1 + noise * 0.5) return false;
      const b = groundAt(i), c = [0, 1, 2].map((k) => d[i * 4 + k] - b[k]), t = (c[0] * to[0] + c[1] * to[1] + c[2] * to[2]) / long; return t > 0 && c[0] * c[0] + c[1] * c[1] + c[2] * c[2] - t * t < (6 + noise * 0.7) ** 2;
    };
    const like = (i: number) => { if (tried[i] & 4) return false; tried[i] |= 4; return shady(i); };
    for (let i = 0; i < n; i++) if (!is[i] && like(i)) {
      const from = end, top = (i / w) | 0; let x0 = w, x1 = 0, y1 = 0, open = 0, held = 0, flat = 0, sum = 0;
      put(i, SOFT); spread(from, SOFT, (j, of) => between(d, j * 4, of * 4) <= 12 + noise && like(j));
      for (let at = from; at < end; at++) {
        const j = row[at], x = j % w, y = (j / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y;
        sum += far[j]; if (range(j, 1) <= 3 + noise * 0.25) flat++;
        beside(j, (q) => { if (is[q] === GROUND || (is[q] === SOFT && !(tried[q] & 4))) { if (between(d, j * 4, q * 4) <= 12 + noise) open++; else held++; } else if (!is[q]) held++; });
      }
      const many = end - from, W = x1 - x0 + 1, H = y1 - top + 1;
      /** Whether there is background, or a shadow, right behind the wall. */
      const near4 = () => { const X = (x0 + x1) >> 1, Y = (top + y1) >> 1, most = Math.max(W, H) * 1.2 + 3; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1, x = X + dx, y = Y + dy; k < most && x >= 0 && y >= 0 && x < w && y < h; k++, x += dx, y += dy) { const q = is[y * w + x]; if (q === GROUND || (q === SOFT && (x < x0 || x > x1 || y < top || y > y1))) return true; } return false; };
      if (Math.min(W, H) <= wide && !(many >= 24 && flat > many * 0.4) && (open > held * 0.5 || (wish.inside !== 'stays' && sum > many * Math.max(deep * 0.35, near * 1.5) && near4()))) continue;
      for (let at = from; at < end; at++) is[row[at]] = 0;
      end = from;
    }
  }

  // What is inside and looks like the background.
  const areas: (Area & { thing: number; alone: boolean; from: number; to: number; round: number; bar: number })[] = [], label = new Int32Array(n);
  /** The places in the row from here on, as one area. */
  const area = (from: number, away: boolean) => {
    let x0 = w, x1 = 0, top = h, low = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0, lone = 0;
    for (let at = from; at < end; at++) { const y = (row[at] / w) | 0; if (y < top) top = y; if (y > low) low = y; }
    const left = new Int32Array(low - top + 1).fill(w), right = new Int32Array(low - top + 1).fill(-1), own = areas.length + 1, many = end - from;
    for (let at = from; at < end; at++) { const j = row[at], x = j % w, y = (j / w) | 0, r = y - top; label[j] = own; if (x < left[r]) left[r] = x; if (x > right[r]) right[r] = x; sx += x; sy += y; xx += x * x; yy += y * y; xy += x * y; }
    // Whether there is only a shadow around it.
    left.forEach((x, r) => { if (x < x0) x0 = x; if (right[r] > x1) x1 = right[r]; for (const j of [x ? (top + r) * w + x - 1 : -1, right[r] < w - 1 ? (top + r) * w + right[r] + 1 : -1]) lone += j >= 0 && is[j] === SOFT && far[j] > near ? 1 : -1; });
    const at = row[from + (many >> 1)], wrap = wrapOf(top, left, right);
    // How long and thin it is, above 0 when it lies.
    const vx = xx / many - (sx / many) ** 2 + 0.08, vy = yy / many - (sy / many) ** 2 + 0.08, c = xy / many - (sx * sy) / many / many, mid = (vx + vy) / 2, by = Math.hypot((vx - vy) / 2, c);
    areas.push({ x: ((at % w) + 0.5) / w, y: (((at / w) | 0) + 0.5) / h, away, left: x0, top, width: x1 - x0 + 1, height: left.length, many, thing: thing[at], alone: lone > 0, from, to: end, round: many / wrap.size, bar: Math.sqrt((mid + by) / Math.max(0.08, mid - by)) * (vx > vy ? 1 : -1) });
  };
  // Behind a thing, what an uneven background looks like is a guess.
  const inner = net ? near + 4 : near;
  for (let i = 0; i < n && !clear; i++) {
    if (is[i] || far[i] > inner) continue;
    const from = end;
    put(i, AREA); spread(from, AREA, (j) => far[j] <= inner);
    let sum = 0, all = end - from, soft = 0, smooth = 0, hard = 0;
    for (let at = from; at < end; at++) {
      const j = row[at]; sum += far[j];
      beside(j, (q) => {
        if (is[q] === AREA) return;
        if (net && is[q] === GROUND) { soft = GROUND; smooth++; } else if (is[q] === SOFT) { if (far[q] - far[j] > 10 + noise * 0.5) hard++; else { soft ||= SOFT; smooth++; } } else if (far[q] > inner && far[q] <= inner * 1.6) { sum += far[q]; all++; }
      });
    }
    // A light spot in a shadow is background, and so is what the guess was not good enough for. A white that is nearly the gray around the picture is a color of its own.
    if (smooth > hard || sum > all * inner * 0.8) for (let at = from; at < end; at++) is[row[at]] = soft || OWN;
    else area(from, true);
  }
  const fades = shadow && wish.shadow, faint = Math.min(near, 6), inThing = new Map<number, typeof areas>();
  for (const a of areas) (inThing.get(a.thing) ?? inThing.set(a.thing, []).get(a.thing)!).push(a);
  /** Whether there is background again right behind the wall around a small area, as in a small "o", and not only far away, as from the dot of a white "i" on a button. */
  const thin = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) => {
    const most = Math.max(width, height) * 1.2 + 3; let hits = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let k = 1, X = Math.floor(x * w) + dx, Y = Math.floor(y * h) + dy; k < most && X >= 0 && Y >= 0 && X < w && Y < h; k++, X += dx, Y += dy) if (is[Y * w + X] === GROUND || is[Y * w + X] === SOFT) { hits++; break; }
    return hits > 2;
  };
  const whole = wish.inside === 'auto' && areas.length ? wraps((t) => inThing.has(t)) : null;
  /** Whether some areas together look the same upside down. */
  const turns = (all: typeof areas) => {
    const mine = new Uint8Array(areas.length + 1); let sx = 0, sy = 0, many = 0, same = 0;
    for (const a of all) mine[areas.indexOf(a) + 1] = 1;
    for (const { from, to } of all) for (let at = from; at < to; at++) { sx += row[at] % w; sy += (row[at] / w) | 0; many++; }
    const X = Math.round((2 * sx) / many), Y = Math.round((2 * sy) / many);
    for (const { from, to } of all) for (let at = from; at < to; at++) { const x = X - (row[at] % w), y = Y - ((row[at] / w) | 0); if (x >= 0 && y >= 0 && x < w && y < h && mine[label[y * w + x]]) same++; }
    return same > many * 0.87;
  };
  for (const [t, own] of inThing) {
    // Holes are round, or as good as: a letter in white has corners that go inwards.
    const sure = own.filter((a) => a.many >= 24 && !a.alone), all = sure.reduce((s, a) => s + a.many, 0), of = whole?.get(t), badge = of && of.many > of.size * 0.955;
    let goes = sure.reduce((s, a) => s + (a.round > 0.82 || (of && a.many > of.many * 0.5) ? a.many : 0), 0) >= all * 0.8;
    // On a badge there are also shapes without such corners: a triangle to play or a heart is not the same upside down, and bars are long and thin. What is drawn with lines is mostly hole.
    if (goes && all && badge && all < of!.many * 0.4) { const bars = sure.filter((a) => Math.abs(a.bar) >= 3); goes = !(bars.length === sure.length && (bars.length > 1 || bars[0].bar > 0)) && (turns(sure) || sure.every((a) => turns([a]))); }
    const specks = own.reduce((s, a) => s + (a.many < 24 ? a.many : 0), 0) <= all * 0.02;
    for (const a of own) a.away = wish.inside === 'away' || (wish.inside === 'auto' && !a.alone && goes && (a.many >= 24 || !badge || specks || thin(a)));
  }
  // A shadow falls into the holes of a thing too.
  if (shadow) areas.forEach((a, k) => { if (!a.away || a.many < 8) return; const from = end; soften(a.from, a.to); for (let at = from; at < end; at++) label[row[at]] = k + 1; });

  // What was pressed.
  const inside = areas.length;
  let pressed = false;
  for (const { x, y, away, near: about = 0 } of wish.spots) {
    // The row is used anew each time, so that there is always room in it.
    end = 0;
    const X = clamp(Math.floor(x * w), 0, w - 1), Y = clamp(Math.floor(y * h), 0, h - 1), i = Y * w + X;
    let hit = label[i] && areas[label[i] - 1].away !== away ? label[i] : 0, best = Infinity;
    const r = Math.round(about * Math.max(w, h));
    if (!hit) for (let Q = Math.max(0, Y - r); Q <= Math.min(h - 1, Y + r); Q++) for (let P = Math.max(0, X - r); P <= Math.min(w - 1, X + r); P++) {
      const is = label[Q * w + P], off = (P - X) ** 2 + (Q - Y) ** 2; if (!is || off > r * r || off >= best) continue;
      const a = areas[is - 1]; if (a.away !== away && Math.min(a.width, a.height) <= r * 3) { best = off; hit = is; }
    }
    if (hit) { areas[hit - 1].away = away; continue; }
    if (label[i]) continue;
    if (is[i] === GROUND || is[i] === SOFT) {
      // Background that runs into the picture, as in a "c": what lies within the wrapping of the thing around it stays.
      if (away || d[i * 4 + 3] < 8) continue;
      const wrap = around(X, Y); if (!wrap) continue;
      const within = (j: number) => { const r = ((j / w) | 0) - wrap.top, c = (j % w) + 0.5; return r >= 0 && r < wrap.from.length && c > wrap.from[r] && c < wrap.to[r]; };
      const take = (j: number) => { is[j] = AREA; row[end++] = j; };
      take(i);
      for (let at = 0; at < end; at++) beside(row[at], (q) => { if ((is[q] === GROUND || is[q] === SOFT) && d[q * 4 + 3] >= 8 && within(q)) take(q); });
      area(0, false);
    } else if (away) {
      // A color of the picture: as far as it goes, also when it changes slowly.
      const c = colorAt(d, i * 4), most = Math.max(12, near * 1.2), step = Math.max(2, noise * 0.5);
      if (is[i] === OWN) is[i] = 0;
      put(i, AREA); spread(0, AREA, (j, of) => !label[j] && (gap(d, j * 4, c) <= most || between(d, j * 4, of * 4) <= step));
      area(0, true); pressed = true;
    }
  }
  /** Things with what is inside them: how many pixels, and their wrapping. */
  function wraps(ok: (t: number) => boolean): Map<number, Wrap & { many: number }> {
    const top = new Int32Array(things + 1).fill(h), low = new Int32Array(things + 1), many = new Int32Array(things + 1), sides = new Map<number, [Int32Array, Int32Array]>();
    const runs = (f: (t: number, y: number, from: number, to: number) => void) => { for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; ) { const t = thing[i], from = x; do { x++; i++; } while (x < w && thing[i] === t); if (t) f(t, y, from, x - 1); } };
    runs((t, y, from, to) => { if (y < top[t]) top[t] = y; low[t] = y; many[t] += to - from + 1; });
    for (let t = 1; t <= things; t++) if (many[t] && ok(t)) sides.set(t, [new Int32Array(low[t] - top[t] + 1).fill(w), new Int32Array(low[t] - top[t] + 1).fill(-1)]);
    runs((t, y, from, to) => { const own = sides.get(t); if (!own) return; const r = y - top[t]; if (from < own[0][r]) own[0][r] = from; if (to > own[1][r]) own[1][r] = to; });
    return new Map([...sides].map(([t, [first, last]]) => [t, { many: many[t], ...wrapOf(top[t], first, last) }]));
  }
  /** The wrapping of the smallest thing around a place. */
  function around(X: number, Y: number): Wrap | null {
    return [...wraps(() => true).values()].filter(({ top, from, to }) => Y >= top && Y < top + from.length && X + 0.5 > from[Y - top] && X + 0.5 < to[Y - top]).sort((a, b) => a.size - b.size)[0] ?? null;
  }

  const goes = new Uint8Array(n), out = new Uint8ClampedArray(d);
  for (let i = 0; i < n; i++) goes[i] = +(label[i] ? areas[label[i] - 1].away : is[i] === GROUND || is[i] === SOFT);
  const stays = (i: number) => label[i] > 0 && !goes[i];
  // A shadow does not end where the noise of a JPG begins to hide it, but where nothing is to be seen of it.
  if (fades) {
    end = 0;
    for (let i = 0; i < n; i++) if (goes[i] && is[i] === SOFT) row[end++] = i;
    for (let at = 0; at < end; at++) beside(row[at], (j) => { if (goes[j] && is[j] !== SOFT && far[j] > faint && far[j] <= far[row[at]] + 2) put(j, SOFT); });
  }

  // Where the picture has one color over three by three pixels.
  const same = Math.max(3, noise * 0.7), even = new Uint8Array(n);
  const evenAt = (i: number) => {
    if (even[i]) return even[i] === 2;
    const x = i % w; let ok = x > 0 && x < w - 1 && i >= w && i < n - w && !goes[i] && (far[i] > near * 1.4 || is[i] >= AREA);
    for (let dy = -w; ok && dy <= w; dy += w) for (let dx = -1; dx < 2; dx++) if (goes[i + dy + dx] || between(d, i * 4, (i + dy + dx) * 4) > same) { ok = false; break; }
    even[i] = ok ? 2 : 1;
    return ok;
  };
  const solidAt = (i: number) => { const x = i % w; for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx < 2; dx++) { const j = i + dy + dx; if (j >= 0 && j < n && x + dx >= 0 && x + dx < w && evenAt(j) && between(d, i * 4, j * 4) <= same) return true; } return false; };
  const inks = inksOf();

  /** The main colors of the picture, for lines too thin to show their own. One that is only a paler shade of another, at an edge, is none. */
  function inksOf(): Color[] {
    const bins = new Float64Array(4096 * 5), skip = Math.max(1, Math.floor(Math.sqrt(n / 1.5e6)));
    for (let y = 1; y < h - 1; y += skip) for (let x = 1; x < w - 1; x += skip) {
      const i = y * w + x; if (goes[i] || is[i] === AREA || far[i] < near * 1.5) continue;
      const flat = evenAt(i); if (!flat && !(far[i] >= far[i - 1] && far[i] >= far[i + 1] && far[i] >= far[i - w] && far[i] >= far[i + w])) continue;
      const o = i * 4, at = (((d[o] >> 4) << 8) | ((d[o + 1] >> 4) << 4) | (d[o + 2] >> 4)) * 5;
      bins[at]++; bins[at + 1] += d[o]; bins[at + 2] += d[o + 1]; bins[at + 3] += d[o + 2]; if (flat) bins[at + 4]++;
    }
    const kinds: { c: Color; many: number; flat: number }[] = []; let sum = 0;
    for (let at = 0; at < bins.length; at += 5) if (bins[at]) { const many = bins[at]; sum += many; kinds.push({ c: [bins[at + 1] / many, bins[at + 2] / many, bins[at + 3] / many], many, flat: bins[at + 4] }); }
    kinds.sort((a, b) => b.many + 4 * b.flat - a.many - 4 * a.flat);
    const least = Math.max(2, sum * 0.002), found: Color[] = [];
    const paler = (c: Color, of: Color) => { let ff = 0, cf = 0; for (let k = 0; k < 3; k++) { ff += (of[k] - B[k]) ** 2; cf += (c[k] - B[k]) * (of[k] - B[k]); } const t = cf / ff; return t < 0.95 && Math.hypot(c[0] - B[0] - t * (of[0] - B[0]), c[1] - B[1] - t * (of[1] - B[1]), c[2] - B[2] - t * (of[2] - B[2])) < 10 + noise * 0.7; };
    for (const { c, many, flat } of kinds) if (found.length < 12 && many >= least && !found.some((q) => gap(q as unknown as Bytes, 0, c) < 20) && !(flat < many * 0.3 && kinds.some((q) => q.many >= least && paler(c, q.c)))) found.push(c);
    return found;
  }

  // Layer by layer from the edge inwards, as long as the background still shows through. `of` is the background each came from.
  let line: number[] = [], of: number[] = [];
  const band: number[] = [], bandOf: number[] = [];
  for (let i = 0; i < n; i++) if (goes[i]) {
    if (is[i] === SOFT && fades) through(d, i * 4, groundAt(i), faint, out); else out[i * 4 + 3] = 0;
    if (clear && !label[i]) continue;
    if (any(i, (j) => !goes[j])) { line.push(i); of.push(i); }
  }
  const R = 7, got = [0, 0, 0], light = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b, been = new Uint8Array(n);
  for (let k = 0; k < 40 && line.length; k++) {
    const now: number[] = [], from: number[] = [];
    line.forEach((i, at) => beside(i, (j) => { if (!goes[j] && !been[j]) { been[j] = 1; now.push(j); from.push(of[at]); } }));
    line = []; of = [];
    now.forEach((i, at) => {
      const q = from[at], o = i * 4, g = q * 4, x = i % w, y = (i / w) | 0;
      if (stays(i)) return;
      if (is[q] === SOFT && between(d, o, g) <= 6 + noise && shady(i)) { if (fades) through(d, o, groundAt(i), faint, out); else out[o + 3] = 0; line.push(i); of.push(q); return; }
      if (solidAt(i)) return;
      // Which color, laid over the background, gives this one? Light counts more than hue, which a JPG keeps only roughly.
      const c0 = d[o] - d[g], c1 = d[o + 1] - d[g + 1], c2 = d[o + 2] - d[g + 2], cy = light(c0, c1, c2), cb = (c2 - cy) * 0.34, cr = (c0 - cy) * 0.43;
      let cost = 30 + noise, t = 1, long = Math.sqrt(cy * cy + cb * cb + cr * cr); for (let c = 0; c < 3; c++) got[c] = d[o + c];
      const look = (r: number, gr: number, b: number, more: number, none = false) => {
        const f0 = r - d[g], f1 = gr - d[g + 1], f2 = b - d[g + 2], fy = light(f0, f1, f2), fb = (f2 - fy) * 0.34, fr = (f0 - fy) * 0.43, ff = fy * fy + fb * fb + fr * fr; if (ff < 16) return;
        const u = clamp((cy * fy + cb * fb + cr * fr) / ff, 0, 1), miss = Math.hypot(cy - u * fy, cb - u * fb, cr - u * fr) + more;
        if (miss < cost) { cost = miss; t = none ? 0 : u; got[0] = r; got[1] = gr; got[2] = b; long = Math.sqrt(ff); }
      };
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X, b = j * 4;
        // Between two things that go, there is nothing to stay.
        if (goes[j]) { if (pressed && between(d, b, g) > 20) look(d[b], d[b + 1], d[b + 2], Math.sqrt(dx * dx + dy * dy) * 0.7, true); } else if (evenAt(j)) look(d[b], d[b + 1], d[b + 2], Math.sqrt(dx * dx + dy * dy) * 0.7);
      }
      for (const c of inks) look(c[0], c[1], c[2], R);
      look(0, 0, 0, R * 2); // a small shadow
      // What strays no further than the background itself is background, and as much below the full color is the full color.
      const low = Math.min(0.25, (noise * 0.8) / long), high = 1 - clamp((noise * 0.8) / long, 0.01, 0.25);
      t = clamp((t - low) / (high - low), 0, 1);
      const under = is[q] === SOFT && fades ? out[g + 3] / 255 : 0, all = t + (1 - t) * under;
      out[o + 3] = Math.round(all * d[o + 3]);
      if (t < 1) { line.push(i); of.push(q); band.push(i); bandOf.push(q); if (all) for (let c = 0; c < 3; c++) out[o + c] = (got[c] * t + out[g + c] * (1 - t) * under) / all; }
    });
  }
  // A faint pixel could be a little of many colors: it has the one that is stronger right beside it.
  for (let at = band.length - 1; at >= 0; at--) {
    const i = band[at], o = i * 4, g = bandOf[at] * 4; if (out[o + 3] > 100 || is[bandOf[at]] === SOFT) continue;
    let more = -1, top = out[o + 3]; beside(i, (j) => { if (!goes[j] && out[j * 4 + 3] > top) { top = out[j * 4 + 3]; more = j * 4; } });
    if (more < 0) continue;
    let ff = 0, cf = 0; for (let k = 0; k < 3; k++) { const f = out[more + k] - d[g + k]; ff += f * f; cf += (d[o + k] - d[g + k]) * f; }
    const u = clamp(cf / Math.max(1, ff), 0, 1); if (ff < 100 || Math.hypot(...[0, 1, 2].map((k) => d[o + k] - d[g + k] - u * (out[more + k] - d[g + k]))) > 12 + noise) continue;
    const low = Math.min(0.25, (noise * 0.8) / Math.sqrt(ff)); out[o + 3] = Math.round(Math.max(0, (u - low) / (1 - low)) * d[o + 3]); for (let k = 0; k < 3; k++) out[o + k] = out[more + k];
  }
  const least = Math.max(24, n * 0.00005), found = areas.filter((a, i) => a.many >= least || i >= inside).sort((a, b) => b.many - a.many);
  const plain = edge.filter((o, at) => out[o + 3] < 255 || (at > 0 && between(d, o, edge[at - 1]) <= same)).length;
  return { width: w, height: h, data: out, ground: B, shadow, plain: plain / edge.length, areas: found.map(({ x, y, away, left, top, width, height, many }) => ({ x, y, away, left, top, width, height, many })) };
}
