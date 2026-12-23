// QR codes in a picture, from pixels to words: what `encode.ts` does, the other way round. Pure arithmetic, no library, for a worker and for a test.
// Light and dark first, with a limit of its own for every place; then the three corner marks; then a grid laid over the code, turned, tilted and
// bent as the code is; then its squares, and the repair of those that came out wrong. How it was tuned, and on what: `docs/nhat-ky.md`.

import { BLOCKS, EXP, KEPT, LOG, MASKS, REPAIR, frameOf, marksOf, times, type Level } from './encode';

export interface Pixels { data: Uint8ClampedArray | Uint8Array; width: number; height: number }
export type Point = [x: number, y: number];
export interface Read {
  text: string;
  version: number;
  level: Level;
  mask: number;
  /** Its corners in the picture, without the room around it: its own top left, top right, bottom right, bottom left. */
  corners: [Point, Point, Point, Point];
  /** How many of its codewords were wrong, and how many wrong ones could have been repaired. */
  wrong: number;
  repairs: number;
  /** What was used of that where most was, from 0 to 1: each block repairs only itself. */
  used: number;
  /** Light squares on a dark ground. */
  inverted: boolean;
  /** As in a mirror. */
  mirrored: boolean;
  /** One of several codes that belong together. */
  part?: { at: number; of: number };
  /** Its codewords, put right and without those for repair: `codeOf` makes the same squares of them again. */
  data: Uint8Array;
  /** Its squares as they were seen, row by row, 1 for a dark one. */
  seen: Uint8Array;
}
/** What a page gets to know of it. */
export type Told = Omit<Read, 'used' | 'mirrored' | 'data' | 'seen'>;

/* ---------- light and dark ---------- */

interface Light { v: Float32Array; w: number; h: number }
const LUMA = [0.299, 0.587, 0.114];
/** How light each pixel is, from 0 to 255. What can be seen through stands on `under`. */
function lightOf({ data, width: w, height: h }: Pixels, [r, g, b]: number[], under: number): Light {
  const v = new Float32Array(w * h);
  for (let i = 0, p = 0; i < v.length; i++, p += 4) { const a = data[p + 3] / 255; v[i] = (r * data[p] + g * data[p + 1] + b * data[p + 2]) * a + under * (1 - a); }
  return { v, w, h };
}
function half({ v, w, h }: Light): Light {
  const W = w >> 1, H = h >> 1, out = new Float32Array(W * H);
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) { const i = y * 2 * w + x * 2; out[k] = (v[i] + v[i + 1] + v[i + w] + v[i + w + 1]) / 4; }
  return { v: out, w: W, h: H };
}
/** Each pixel as a square of three. */
function threefold({ v, w, h }: Light): Light {
  const W = w * 3;
  return { v: Float32Array.from({ length: W * h * 3 }, (_, i) => v[Math.floor(i / W / 3) * w + Math.floor((i % W) / 3)]), w: W, h: h * 3 };
}
/** The mean of the box around each place, `r` to every side. */
function around(v: ArrayLike<number>, w: number, h: number, r: number): Float32Array {
  const out = new Float32Array(w * h), cols = new Float64Array(w), row = (y: number, by: number) => { for (let x = 0, i = y * w; x < w; x++, i++) cols[x] += by * v[i]; };
  for (let y = 0; y < Math.min(r, h); y++) row(y, 1);
  for (let y = 0, i = 0; y < h; y++) {
    if (y + r < h) row(y + r, 1);
    if (y > r) row(y - r - 1, -1);
    const tall = Math.min(h, y + r + 1) - Math.max(0, y - r);
    let sum = 0;
    for (let x = 0; x < Math.min(r, w); x++) sum += cols[x];
    for (let x = 0; x < w; x++, i++) {
      if (x + r < w) sum += cols[x + r];
      if (x > r) sum -= cols[x - r - 1];
      out[i] = sum / tall / (Math.min(w, x + r + 1) - Math.max(0, x - r));
    }
  }
  return out;
}
/** What is thin stands out more, and what is blurred less. Nothing becomes lighter or darker than the picture is: else what is flat would count as gray. */
function sharper({ v, w, h }: Light, by: number): Light {
  const mean = around(v, w, h, 2), least = v.reduce((a, b) => Math.min(a, b)), most = v.reduce((a, b) => Math.max(a, b));
  return { v: v.map((x, i) => within(x + by * (x - mean[i]), least, most)), w, h };
}
/** Above 0 is light, below it dark: against half way between what is light and what is dark around each place. (The mean alone leans to the side there is more of, and a corner mark is mostly dark.) */
function apart({ v, w, h }: Light, reach: number): Light {
  const mean = around(v, w, h, reach), out = v.map((x, i) => x - mean[i]), light = around(out.map((d) => +(d >= 0)), w, h, reach), above = around(out.map((d) => Math.max(0, d)), w, h, reach);
  // Together they come to about nothing, so what is above says what is below as well.
  for (let i = 0; i < out.length; i++) if (light[i] > 0.02 && light[i] < 0.98) out[i] -= above[i] * (0.5 / light[i] - 0.5 / (1 - light[i]));
  return { v: out, w, h };
}
/** The most (or with `way` -1 the least) of the box around each place, `r` to every side. */
function peak(v: Float32Array, w: number, h: number, r: number, way: number): Float32Array {
  let out = v.map((x) => x * way);
  for (const [step, many, line, lines] of [[1, w, w, h], [w, h, 1, w]]) {
    const next = (from: (k: number, i: number) => number) => { const to = new Float32Array(out.length); for (let l = 0; l < lines; l++) for (let i = 0, k = l * line; i < many; i++, k += step) to[k] = from(k, i); out = to; };
    // Of the places from each one on: twice as many each time. Two such rows that overlap make one of the length that is asked for.
    const longer = (by: number) => { const v = out; next((k, i) => Math.max(v[k], v[k + Math.min(by, many - 1 - i) * step])); };
    let long = 1;
    for (; long * 2 <= 2 * r + 1; long *= 2) longer(long);
    if (long < 2 * r + 1) longer(2 * r + 1 - long);
    // Now it begins at each place. It is to be around it.
    const v = out;
    next((k, i) => v[k - Math.min(r, i) * step]);
  }
  return out.map((x) => x * way);
}
/** Without the shadows: each place against the lightest around it, which is the paper. The edge of a shadow stays sharp in it, as it does not with a mean. */
function evened({ v, w, h }: Light, reach: number): Light {
  const paper = peak(peak(v, w, h, reach, 1), w, h, reach, -1);
  return { v: v.map((x, i) => (255 * x) / Math.max(1, paper[i])), w, h };
}
/** The light at a place, between the pixels too. Past the edge it is light, for a code cut out without any room around it. */
function at({ v, w, h }: Light, x: number, y: number): number {
  if (x < 0 || y < 0 || x > w || y > h) return 99;
  const fx = Math.min(w - 1, Math.max(0, x - 0.5)), fy = Math.min(h - 1, Math.max(0, y - 0.5)), l = Math.min(w - 2, fx | 0), t = Math.min(h - 2, fy | 0), a = fx - l, b = fy - t, i = t * w + l;
  return (v[i] * (1 - a) + v[i + 1] * a) * (1 - b) + (v[i + w] * (1 - a) + v[i + w + 1] * a) * b;
}

/* ---------- corner marks ---------- */

interface Mark { x: number; y: number; /** How wide its 7 squares are, on average, and in each of eight directions (0: not to be seen). */ wide: number; by: number[]; hits: number }
const WAYS = Array.from({ length: 8 }, (_, k): Point => [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);
/** Dark, light, dark, light, dark, as wide as 1, 1, 3, 1, 1. So it is along any line through the middle, however tilted the code lies. */
function likeMark(a: number, b: number, c: number, d: number, e: number, loose: number): boolean {
  const m = (a + b + c + d + e) / 7, t = m * loose;
  return Math.abs(a - m) < t && Math.abs(b - m) < t && Math.abs(c - 3 * m) < 3 * t && Math.abs(d - m) < t && Math.abs(e - m) < t;
}
/** From the middle of a mark both ways along a line: how wide it is, and how far off the middle was. Null when it does not look like a mark. */
function across(l: Light, x: number, y: number, [dx, dy]: Point, most: number, loose: number): { wide: number; off: number } | null {
  const e: number[] = [], c = at(l, x, y);
  if (c >= 0) return null;
  for (const way of [-1, 1]) for (let t = 0.5, dark = true, n = 0, last = c; n < 3; t += 0.5) {
    if (t > most) return null;
    const v = at(l, x + dx * way * t, y + dy * way * t);
    if (dark ? v >= 0 : v < 0) { e.push(way * (t - 0.5 * (v / (v - last)))); dark = !dark; n++; }
    last = v;
  }
  return likeMark(e[1] - e[2], e[0] - e[1], e[3] - e[0], e[4] - e[3], e[5] - e[4], loose) ? { wide: e[5] - e[2], off: (e[2] + e[5] + e[0] + e[3]) / 4 } : null;
}
function marksIn(l: Light): Mark[] {
  const { v, w, h } = l, found: Mark[] = [], e = new Float32Array(w + 2), step = Math.max(1, Math.floor(h / 700));
  // Those that the next rows may still go through.
  let open: Mark[] = [];
  for (let y = step >> 1; y < h; y += step) {
    const row = y * w, first = v[row] < 0 ? 0 : 1;
    let n = 1, dark = !first;
    e[0] = 0;
    for (let x = 1; x < w; x++) { const now = v[row + x]; if (dark ? now >= 0 : now < 0) { const was = v[row + x - 1]; e[n++] = x - 0.5 + was / (was - now); dark = !dark; } }
    e[n++] = w;
    open = open.filter((m) => m.y + m.wide * 0.7 > y);
    for (let i = first; i + 5 < n; i += 2) {
      if (!likeMark(e[i + 1] - e[i], e[i + 2] - e[i + 1], e[i + 3] - e[i + 2], e[i + 4] - e[i + 3], e[i + 5] - e[i + 4], 0.6)) continue;
      const wide = e[i + 5] - e[i], cx = (e[i + 2] + e[i + 3]) / 2, again = open.find((m) => m.hits > 2 && Math.abs(m.x - cx) < m.wide * 0.2 && Math.abs(m.y - y) < m.wide * 0.35);
      if (again) { again.hits++; continue; }
      const down = across(l, cx, y + 0.5, WAYS[4], wide * 1.6, 0.7), flat = down && across(l, cx, y + 0.5 + down.off, WAYS[0], wide * 1.3, 0.7);
      if (!flat) continue;
      const x = cx + flat.off, cy = y + 0.5 + down.off, by = WAYS.map((way) => across(l, x, cy, way, wide * 2.5, 0.8)?.wide ?? 0), seen = by.filter(Boolean);
      if (seen.length < 5) continue;
      const size = seen.reduce((a, b) => a + b) / seen.length, same = open.find((m) => Math.hypot(m.x - x, m.y - cy) < Math.max(m.wide, size) * 0.3 && Math.abs(m.wide - size) < Math.max(m.wide, size) * 0.4);
      if (same) {
        const k = same.hits++;
        same.x = (same.x * k + x) / (k + 1); same.y = (same.y * k + cy) / (k + 1); same.wide = (same.wide * k + size) / (k + 1);
      } else { const mark = { x, y: cy, wide: size, by, hits: 1 }; found.push(mark); open.push(mark); }
    }
  }
  return found.sort((a, b) => b.hits / b.wide - a.hits / a.wide).slice(0, 120).map((m) => {
    // Their middle once more, now that it is nearly known, and how wide they are from there.
    for (const k of [4, 0, 4]) { const c = across(l, m.x, m.y, WAYS[k], m.wide * 2.5, 0.8); if (c) { m.x += c.off * WAYS[k][0]; m.y += c.off * WAYS[k][1]; } }
    return { ...m, by: WAYS.map((way, k) => across(l, m.x, m.y, way, m.wide * 2.5, 0.8)?.wide ?? m.by[k]) };
  });
}

/** Three marks that may be the corners of one code: the turn of it, the one to its right, the one below. */
type Corners = [Mark, Mark, Mark];
interface Three { t: Corners; /** How much nearer one end of each side is than the other. */ p: number; q: number; /** Sizes it may have, the likeliest first. */ sizes: number[]; like: number }
const within = (x: number, least: number, most: number) => Math.min(most, Math.max(least, x));
function threes(l: Light, marks: Mark[]): Three[] {
  const n = marks.length, far = new Float32Array(n * n), ux = new Float32Array(n * n), uy = new Float32Array(n * n), maybe: [rank: number, o: number, a: number, b: number][] = [], out: Three[] = [];
  /** How wide a mark is on the way to another: roughly, and measured. */
  const rough = (m: Mark, x: number, y: number) => { const k = ((Math.atan2(y, x) / Math.PI + 1) * 8) % 8, i = Math.floor(k), a = m.by[i], b = m.by[(i + 1) % 8]; return a && b ? a + (b - a) * (k - i) : a || b || m.wide; };
  const exact = (m: Mark, x: number, y: number) => (across(l, m.x, m.y, [x, y], m.wide * 2, 0.9)?.wide ?? rough(m, x, y)) / 7;
  marks.forEach((a, i) => marks.forEach((b, j) => { if (i === j) return; const x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y), k = i * n + j; ux[k] = x / d; uy[k] = y / d; far[k] = d / Math.sqrt(rough(a, x, y) * rough(b, x, y)); }));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i) for (let k = j + 1; k < n; k++) {
    if (k === i) continue;
    // As many squares to the right as down, however it is tilted.
    const a = i * n + j, b = i * n + k, na = far[a], nb = far[b], cos = Math.abs(ux[a] * ux[b] + uy[a] * uy[b]);
    if (na > nb * 1.3 || nb > na * 1.3 || na + nb < 3.4 || na + nb > 52 || cos > 0.8) continue;
    maybe.push([Math.abs(Math.log(na / nb)) + cos * 0.3 - Math.min(0.4, ...[i, j, k].map((m) => marks[m].hits / marks[m].wide)), i, ...(ux[a] * uy[b] < uy[a] * ux[b] ? [k, j] : [j, k]) as [number, number]]);
  }
  for (const [, i, j, k] of maybe.sort((a, b) => a[0] - b[0]).slice(0, 1200)) {
    const t: Corners = [marks[i], marks[j], marks[k]], [o, a, b] = t, x = i * n + j, y = i * n + k, oa = exact(o, ux[x], uy[x]), ao = exact(a, ux[x], uy[x]), ob = exact(o, ux[y], uy[y]), bo = exact(b, ux[y], uy[y]);
    const long = (Math.hypot(a.x - o.x, a.y - o.y) / Math.sqrt(oa * ao) + Math.hypot(b.x - o.x, b.y - o.y) / Math.sqrt(ob * bo)) / 2 + 7, near = Math.round((long - 17) / 4), p = within(Math.sqrt(oa / ao), 0.6, 1.6), q = within(Math.sqrt(ob / bo), 0.6, 1.6), full = depth(l, t);
    // The two dotted lines say which size it is, and whether it is a code at all.
    const sizes = [near - 2, near - 1, near, near + 1, near + 2].filter((v) => v > 0 && v < 41).map((v) => v * 4 + 17).map((size) => { const m = firstMap(t, size, p, q); return { size, like: (m ? dotted(l, m, size, full) : -1) - Math.abs(long - size) / size }; }).sort((c, d) => d.like - c.like);
    if (sizes.length) out.push({ t, p, q, sizes: sizes.filter((s, r) => !r || (r < 2 && s.like > sizes[0].like - 0.15)).map((s) => s.size), like: sizes[0].like });
  }
  return out.sort((a, b) => b.like - a.like);
}

/* ---------- the grid ---------- */

/** From squares of the code (0 to its size) to pixels. */
export type Map = [number, number, number, number, number, number, number, number];
export const put = (m: Map, u: number, v: number): Point => { const d = m[6] * u + m[7] * v + 1; return [(m[0] * u + m[1] * v + m[2]) / d, (m[3] * u + m[4] * v + m[5]) / d]; };
/** The map that takes four places to four others. */
export function mapOf(from: Point[], to: Point[]): Map | null {
  const a: number[][] = [];
  from.forEach(([u, v], i) => { const [x, y] = to[i]; a.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x], [0, 0, 0, u, v, 1, -u * y, -v * y, y]); });
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (Math.abs(a[p][c]) < 1e-9) return null;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = a[r][c] / a[c][c]; if (f) for (let k = c; k < 9; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r, i) => r[8] / r[i]) as Map;
}
/** The map that the three marks alone give. */
function firstMap([o, a, b]: Corners, size: number, p: number, q: number): Map | null {
  const n = size - 3.5, far: Point = [(a.x * p + b.x * q - o.x) / (p + q - 1), (a.y * p + b.y * q - o.y) / (p + q - 1)];
  return mapOf([[3.5, 3.5], [n, 3.5], [3.5, n], [n, n]], [[o.x, o.y], [a.x, a.y], [b.x, b.y], far]);
}
/** Half as dark as the marks are: more than that counts as sure. */
const depth = (l: Light, t: Corners) => Math.max(1, -t.reduce((sum, m) => sum + at(l, m.x, m.y), 0) / 6);
const sure = (v: number, full: number) => within(v / full, -1, 1);

/** Squares whose color is known, in every look: 1 for a light one, -1 for a dark one. The corners of the marks are left out, as they may be round. */
const known: Record<number, Int16Array> = {};
function knownOf(size: number): Int16Array {
  if (known[size]) return known[size];
  const out: number[] = [], end = size - 1;
  for (const [cx, cy] of [[3, 3], [end - 3, 3], [3, end - 3]]) for (let a = -1; a <= 1; a++) {
    for (let b = -1; b <= 1; b++) out.push(cx + a, cy + b, -1);
    for (const [r, s] of [[-3, -1], [3, -1], [-2, 1], [2, 1]]) out.push(cx + a, cy + r, s, cx + r, cy + a, s);
  }
  for (let i = 8; i <= end - 8; i++) { const s = i % 2 ? 1 : -1; out.push(i, 6, s, 6, i, s); }
  // The small marks. Without the one at the far corner nothing would hold the map there.
  const marks = marksOf((size - 17) / 4).slice(1);
  for (const x of marks) for (const y of marks) { out.push(x, y, -1); for (const [r, s] of [[-2, -1], [2, -1], [-1, 1], [1, 1]]) out.push(x + r, y, s, x, y + r, s); }
  return (known[size] = Int16Array.from(out));
}
const AROUND: Point[] = [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]];
/** How well they fit, from -1 to 1. Measured around the middle of each, and no better than sure: in a clean picture a square is flat, and nothing there may pull the map to its edge. */
function fits(l: Light, m: Map, size: number, full: number): number {
  const k = knownOf(size);
  let sum = 0;
  for (let i = 0; i < k.length; i += 3) for (const [a, b] of AROUND) { const [x, y] = put(m, k[i] + 0.5 + a, k[i + 1] + 0.5 + b); sum += k[i + 2] * sure(at(l, x, y), full); }
  return sum / k.length * 3 / 4;
}
/** The same for the two dotted lines alone, which nothing else in a picture has. */
function dotted(l: Light, m: Map, size: number, full: number): number {
  let sum = 0;
  for (let i = 8; i <= size - 9; i++) for (const [u, v] of [[i, 6], [6, i]]) { const [x, y] = put(m, u + 0.5, v + 0.5); sum += (i % 2 ? 1 : -1) * sure(at(l, x, y), full); }
  return sum / (size - 16) / 2;
}
/** How much a place looks like one of the small marks: dark, a light ring, a dark ring. */
function smallMark(l: Light, m: Map, u: number, v: number): number {
  let light = 0, dark = 0;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const r = Math.max(Math.abs(a), Math.abs(b)), [x, y] = put(m, u + a, v + b), s = at(l, x, y);
    if (r === 1) light += s / 8; else dark += s / (r ? 16 : 2);
  }
  return light - dark / 1.5;
}

/** The map of the whole code: its far corner by the small mark there, then all four corners pulled about until what is known fits best. */
function mapFor(l: Light, t: Corners, size: number, p: number, q: number, full: number): Map | null {
  const [o, a, b] = t, unit = Math.hypot(a.x - o.x, a.y - o.y) / (size - 7), c = size - 6.5, n = size - 3.5, reach = Math.min(8, 2 + size * 0.08);
  let m = firstMap(t, size, p, q);
  if (!m) return null;
  if (size > 21) {
    let best = -Infinity, bu = c, bv = c;
    for (let du = -reach; du <= reach; du += 0.5) for (let dv = -reach; dv <= reach; dv += 0.5) { const s = smallMark(l, m, c + du, c + dv) - Math.hypot(du, dv) * 0.6; if (s > best) { best = s; bu = c + du; bv = c + dv; } }
    const next = mapOf([[3.5, 3.5], [n, 3.5], [3.5, n], [c, c]], [[o.x, o.y], [a.x, a.y], [b.x, b.y], put(m, bu, bv)]);
    if (next && best > full * 0.3 && fits(l, next, size, full) > fits(l, m, size, full) - 0.05) m = next;
  }
  const ends: Point[] = [[0, 0], [size, 0], [0, size], [size, size]], corners = ends.map(([u, v]) => put(m!, u, v));
  let score = fits(l, m, size, full);
  for (let step = unit * 0.6; step > unit * 0.04; step /= 1.8) for (let turn = 0, moved = true; moved && turn < 3; turn++) {
    moved = false;
    for (const e of corners) for (const k of [0, 1]) for (const d of [step, -step]) {
      const was = e[k];
      e[k] = was + d;
      const next = mapOf(ends, corners), s = next ? fits(l, next, size, full) : -Infinity;
      if (s > score + 1e-4) { score = s; m = next!; moved = true; break; }
      e[k] = was;
    }
  }
  return m;
}

/**
 * Paper bends, and bottles are round. From the three marks outward it is looked for where the squares really lie: there the
 * picture is clearly light or clearly dark, and between two squares it is neither. What comes out is how far off each place is.
 */
interface Bend { many: number; off: Float32Array }
function bendOf(l: Light, m: Map, size: number, full: number): Bend {
  const many = Math.ceil(size / 4) + 1, off = new Float32Array(many * many * 2), done = new Uint8Array(many * many), where = (i: number) => i * size / (many - 1), n = size - 3.5;
  const clear = (i: number, j: number, du: number, dv: number) => {
    const u = Math.floor(where(i)) + 0.5, v = Math.floor(where(j)) + 0.5;
    let sum = 0, count = 0;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { if (u + a < 0 || v + b < 0 || u + a > size || v + b > size) continue; const [x, y] = put(m, u + a + du, v + b + dv); sum += Math.abs(sure(at(l, x, y), full)); count++; }
    return sum / count;
  };
  const far = (k: number) => Math.min(...[[3.5, 3.5], [n, 3.5], [3.5, n]].map(([u, v]) => Math.max(Math.abs(where(k % many) - u), Math.abs(where((k / many) | 0) - v))));
  const order = Array.from(done, (_, k) => k).sort((a, b) => far(a) - far(b));
  for (let turn = 0; turn < 2; turn++) for (const k of order) {
    const i = k % many, j = (k / many) | 0, has = (x: number, y: number) => x >= 0 && y >= 0 && x < many && y < many && done[y * many + x];
    let pu = 0, pv = 0, count = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!has(i + a, j + b)) continue;
      // Where its neighbor is, and on in the way that led there.
      const near = k + b * many + a, on = !turn && has(i + a * 2, j + b * 2) ? near + b * many + a : near;
      pu += off[near * 2] * 1.7 - off[on * 2] * 0.7; pv += off[near * 2 + 1] * 1.7 - off[on * 2 + 1] * 0.7; count++;
    }
    if (count) { pu /= count; pv /= count; }
    let best = -Infinity, bu = 0, bv = 0;
    if (far(k) >= 3) for (let du = -0.6; du < 0.61; du += 0.15) for (let dv = -0.6; dv < 0.61; dv += 0.15) { const s = clear(i, j, pu + du, pv + dv) - (du * du + dv * dv) * 0.2; if (s > best) { best = s; bu = pu + du; bv = pv + dv; } }
    off[k * 2] = bu; off[k * 2 + 1] = bv; done[k] = 1;
  }
  return { many, off };
}

/** The squares as light as they are in the picture: `wide` around the middle of each, or right there. */
function squaresOf(raw: Light, m: Map, size: number, wide: number, bend?: Bend): Float32Array {
  const out = new Float32Array(size * size);
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k++) {
    let u = x + 0.5, v = y + 0.5, sum = 0;
    if (bend) {
      const { many, off } = bend, fu = u / size * (many - 1), fv = v / size * (many - 1), i = fu | 0, j = fv | 0, a = fu - i, b = fv - j, c = (j * many + i) * 2, d = c + many * 2, mix = (o: number) => (off[c + o] * (1 - a) + off[c + 2 + o] * a) * (1 - b) + (off[d + o] * (1 - a) + off[d + 2 + o] * a) * b;
      u += mix(0); v += mix(1);
    }
    for (const [a, b] of wide ? AROUND : [[0, 0]]) { const [px, py] = put(m, u + a * wide, v + b * wide); sum += at(raw, px, py); }
    out[k] = wide ? sum / 4 : sum;
  }
  return out;
}

/** Dark or light for each square: against its neighbors, and with the blur between them taken out. */
function darkOf(v: Float32Array, size: number, sharp: number): { dark: Uint8Array; doubt: Float32Array } {
  const top = v.reduce((a, b) => Math.max(a, b)), get = (x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? top : v[y * size + x]);
  const s = v.map((c, i) => { const x = i % size, y = (i / size) | 0; return c + sharp * (4 * c - get(x - 1, y) - get(x + 1, y) - get(x, y - 1) - get(x, y + 1)); }), limit = around(s, size, size, 5);
  for (let turn = 0; turn < 3; turn++) {
    const part = around(s.map((x, i) => +(x >= limit[i])), size, size, 5), light = around(s.map((x, i) => (x >= limit[i] ? x : 0)), size, size, 5), dark = around(s.map((x, i) => (x < limit[i] ? x : 0)), size, size, 5);
    for (let i = 0; i < limit.length; i++) if (part[i] > 0.04 && part[i] < 0.96) limit[i] = (light[i] / part[i] + dark[i] / (1 - part[i])) / 2;
  }
  return { dark: Uint8Array.from(s, (x, i) => +(x < limit[i])), doubt: s.map((x, i) => -Math.abs(x - limit[i])) };
}

/* ---------- from squares to words ---------- */

const ones = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c; };
const INFO = Array.from({ length: 32 }, (_, said) => { let rest = said; for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537); return ((said << 10) | rest) ^ 0x5412; });
/** The level and the mask, which stand in every code twice. The likeliest first, and how many of their squares are wrong. */
function infoOf(dark: Uint8Array, size: number): { level: Level; mask: number; off: number }[] {
  const get = (x: number, y: number) => dark[y * size + x];
  let one = 0, two = 0;
  for (let i = 0; i < 15; i++) {
    one |= (i < 6 ? get(8, i) : i < 8 ? get(8, i + 1) : i === 8 ? get(7, 8) : get(14 - i, 8)) << i;
    two |= (i < 8 ? get(size - 1 - i, 8) : get(8, size - 15 + i)) << i;
  }
  return INFO.map((bits, said) => ({ level: (['M', 'L', 'H', 'Q'] as const)[said >> 3], mask: said & 7, off: Math.min(ones(one ^ bits), ones(two ^ bits)) })).filter((o) => o.off <= 3).sort((a, b) => a.off - b.off).slice(0, 2);
}

/** Puts a block right, by Reed and Solomon. `lost`: places that are not to be trusted; `spare`: how much of the repair stays unused, so that nothing wrong passes for right. Returns how many were wrong, or -1. */
export function mend(block: Uint8Array, repair: number, lost: number[] = [], spare = 0): number {
  const n = block.length, syndromes = () => Uint8Array.from({ length: repair }, (_, i) => block.reduce((s, b) => times(s, EXP[i]) ^ b, 0)), over = (a: number, b: number) => (a ? EXP[LOG[a] + 255 - LOG[b]] : 0), signs = syndromes();
  if (!signs.some(Boolean)) return 0;
  // The polynomial whose roots are the places that are wrong. Those that are lost come first (Berlekamp and Massey).
  let where = new Uint8Array(repair + 1), before: Uint8Array, long = lost.length;
  where[0] = 1;
  for (const p of lost) for (let i = repair; i > 0; i--) where[i] ^= times(where[i - 1], EXP[n - 1 - p]);
  before = where.slice();
  for (let r = lost.length; r < repair; r++) {
    let d = 0;
    for (let i = 0; i <= Math.min(long, r); i++) d ^= times(where[i], signs[r - i]);
    before = before.map((_, i) => (i ? before[i - 1] : 0));
    if (!d) continue;
    const next = where.map((c, i) => c ^ times(before[i], d));
    if (2 * long <= r + lost.length) { long = r + 1 + lost.length - long; before = where.map((c) => over(c, d)); }
    where = next;
  }
  const grade = where.findLastIndex(Boolean), roots: number[] = [];
  if (2 * grade - lost.length > repair - spare) return -1;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = grade; k >= 0; k--) s = times(s, EXP[255 - i]) ^ where[k]; if (!s) roots.push(i); }
  if (roots.length !== grade) return -1;
  // How wrong each of them is (Forney).
  const value = signs.map((_, i) => { let s = 0; for (let k = 0; k <= i; k++) s ^= times(signs[i - k], where[k]); return s; });
  let wrong = 0;
  for (const root of roots) {
    const back = EXP[255 - root], top = value.reduceRight((s, c) => times(s, back) ^ c, 0);
    let low = 0;
    for (let i = 1, x = 1; i <= grade; i += 2, x = times(x, times(back, back))) low ^= times(where[i], x);
    const fix = times(over(top, low), EXP[root]);
    if (fix) { block[n - 1 - root] ^= fix; wrong++; }
  }
  return syndromes().some(Boolean) ? -1 : wrong;
}

const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
/** The ways of writing letters that a code may name, by their numbers. */
const NAMED: Record<number, string> = { 1: 'iso-8859-1', 3: 'iso-8859-1', 4: 'iso-8859-2', 5: 'iso-8859-3', 6: 'iso-8859-4', 7: 'iso-8859-5', 8: 'iso-8859-6', 9: 'iso-8859-7', 10: 'iso-8859-8', 11: 'iso-8859-9', 13: 'windows-874', 15: 'iso-8859-13', 17: 'iso-8859-15', 18: 'iso-8859-16', 20: 'shift_jis', 21: 'windows-1250', 22: 'windows-1251', 23: 'windows-1252', 24: 'windows-1256', 25: 'utf-16be', 26: 'utf-8', 28: 'big5', 29: 'gb18030', 30: 'euc-kr', 32: 'gb18030' };
const strict = (label: string, bytes: Uint8Array) => { try { return new TextDecoder(label, { fatal: true }).decode(bytes); } catch { return null; } };
/** Most codes do not say how their letters are written: nearly all are UTF-8, some old ones Japanese or Western. */
const lettersOf = (bytes: Uint8Array, named?: string) => (named && strict(named, bytes)) ?? strict('utf-8', bytes) ?? (bytes.some((b) => b > 0x80 && b < 0xa0) ? strict('shift_jis', bytes) : null) ?? new TextDecoder('windows-1252').decode(bytes);
/** For each way of packing: how many bits say how much there is, in small, medium and large codes. */
const COUNT: Record<number, number[]> = { 1: [10, 12, 14], 2: [9, 11, 13], 4: [8, 16, 16], 8: [8, 10, 12], 13: [8, 10, 12] };

/** The words in the codewords. Null when they make no sense. */
function wordsIn(data: Uint8Array, version: number): Pick<Read, 'text' | 'part'> | null {
  let i = 0, text = '', named: string | undefined, part: Read['part'], open: number[] = [], product = false;
  const left = () => data.length * 8 - i, take = (n: number) => { let v = 0; for (; n > 0; n--, i++) v = (v << 1) | ((data[i >> 3] >> (7 - (i & 7))) & 1); return v; };
  const close = () => { if (open.length) text += lettersOf(Uint8Array.from(open), named); open = []; };
  while (left() >= 4) {
    const mode = take(4);
    if (!mode) break;
    if (mode === 3) { if (left() < 16) return null; part = { at: take(4) + 1, of: take(4) + 1 }; take(8); continue; }
    if (mode === 5 || mode === 9) { product = true; if (mode === 9) take(8); continue; }
    if (mode === 7) { close(); const a = take(8); named = NAMED[a < 128 ? a : a < 192 ? ((a & 63) << 8) | take(8) : ((a & 31) << 16) | take(16)]; continue; }
    if (mode === 13) take(4);
    const bits = COUNT[mode]?.[version < 10 ? 0 : version < 27 ? 1 : 2];
    if (!bits || left() < bits) return null;
    let n = take(bits);
    if (left() < (mode === 1 ? Math.ceil(n * 10 / 3) : mode === 2 ? Math.ceil(n * 5.5) : n * (mode === 4 ? 8 : 13))) return null;
    if (mode === 4) { while (n--) open.push(take(8)); continue; }
    close();
    let run = '';
    if (mode === 1) for (; n > 0; n -= 3) { const k = Math.min(3, n); run += String(take(k * 3 + 1)).padStart(k, '0'); }
    else if (mode === 2) {
      for (; n > 1; n -= 2) { const v = take(11); run += (ALPHA[(v / 45) | 0] ?? '') + ALPHA[v % 45]; }
      if (n) run += ALPHA[take(6)] ?? '';
      // In the codes on products this sign parts two fields.
      if (product) run = run.replace(/%%?/g, (s) => (s === '%' ? '\x1d' : '%'));
    } else {
      const [base, small, large, turn] = mode === 8 ? [0xc0, 0x8140, 0xc140, 0x1f00] : [0x60, 0xa1a1, 0xa6a1, 0xa00], pairs: number[] = [];
      while (n--) { const v = take(13), c = (((v / base) | 0) << 8) | v % base, two = c + (c < turn ? small : large); pairs.push(two >> 8, two & 255); }
      run = new TextDecoder(mode === 8 ? 'shift_jis' : 'gb18030').decode(Uint8Array.from(pairs));
    }
    text += run;
  }
  close();
  return { text, part };
}

type Said = Omit<Read, 'corners' | 'inverted'>;
function decode(v: Float32Array, size: number): Said | null {
  const version = (size - 17) / 4, { free } = frameOf(version), turned = <T extends Uint8Array | Float32Array>(a: T) => a.map((_, i) => a[(i % size) * size + ((i / size) | 0)]) as T;
  for (const sharp of [0.08, 0, 0.2, 0.35]) {
    let { dark, doubt } = darkOf(v, size, sharp), info = infoOf(dark, size), mirrored = false;
    if (!info.length || info[0].off > 1) {
      // Seen in a mirror, or through the glass it is stuck to.
      const back = infoOf(turned(dark), size);
      if (back[0]?.off <= 1 && back[0].off < (info[0]?.off ?? 9)) { dark = turned(dark); doubt = turned(doubt); info = back; mirrored = true; }
    }
    for (const { level, mask } of info) {
      const total = free.length >>> 3, words = new Uint8Array(total), unsure = new Float32Array(total).fill(-Infinity);
      for (let i = 0; i < total * 8; i++) { const p = free[i]; words[i >> 3] |= (dark[p] ^ +MASKS[mask](p % size, (p / size) | 0)) << (7 - (i & 7)); unsure[i >> 3] = Math.max(unsure[i >> 3], doubt[p]); }
      // Dealt out in turn when it was made, so gathered in turn.
      const blocks = BLOCKS[level][version - 1], repair = REPAIR[level][version - 1], room = total - blocks * repair, short = (room / blocks) | 0, longer = room % blocks;
      const parts = Array.from({ length: blocks }, (_, b) => ({ from: [] as number[], data: short + +(b >= blocks - longer) })), out: number[] = [];
      const most = Math.floor((repair - (KEPT[`${level}${version}`] ?? 0)) / 2);
      let k = 0, wrong = 0, used = 0;
      for (let i = 0; i <= short; i++) for (const p of parts) if (i < p.data) p.from.push(k++);
      for (let i = 0; i < repair; i++) for (const p of parts) p.from.push(k++);
      for (const { from, data } of parts) {
        const take = () => Uint8Array.from(from, (w) => words[w]), worst = from.map((_, i) => i).sort((a, b) => unsure[from[b]] - unsure[from[a]]);
        let bytes = take(), found = mend(bytes, repair, [], KEPT[`${level}${version}`]);
        // Too much is wrong: what was hardest to tell is left out, which costs half as much as a mistake.
        for (const share of [0.3, 0.5, 0.7]) if (found < 0) { bytes = take(); found = mend(bytes, repair, worst.slice(0, Math.floor(repair * share)), 2); }
        if (found < 0) { wrong = -1; break; }
        wrong += found;
        used = Math.max(used, Math.min(1, found / most));
        out.push(...bytes.subarray(0, data));
      }
      const bytes = Uint8Array.from(out), said = wrong < 0 ? null : wordsIn(bytes, version);
      if (said?.text) return { ...said, version, level, mask, wrong, repairs: most * blocks, used, mirrored, data: bytes, seen: dark };
    }
  }
  return null;
}

/* ---------- all of it ---------- */

type Placed = Omit<Read, 'inverted'>;
/** What the code between three marks says, or null. */
function readAt(raw: Light, l: Light, { t, p, q, sizes }: Three): Placed | null {
  const full = depth(l, t);
  let bent: (() => Placed | null) | undefined;
  for (const size of sizes) for (const [pp, qq] of Math.abs(p - 1) + Math.abs(q - 1) > 0.1 ? [[p, q], [1, 1]] : [[p, q]]) {
    const m = mapFor(l, t, size, pp, qq, full), dots = m ? dotted(l, m, size, full) : 0;
    if (!m || dots < 0.2) continue;
    const placed = (said: Said | null) => said && { ...said, corners: ([[0, 0], said.mirrored ? [0, size] : [size, 0], [size, size], said.mirrored ? [size, 0] : [0, size]] as Point[]).map(([u, v]) => put(m, u, v)) as Read['corners'] };
    // Around the middle of each square; and right there, which is better in a sharp picture. The one with less to repair says more truly what the code has suffered.
    const flat = [0.7, 0].reduce<Said | null>((best, wide) => { const said = best?.wrong === 0 ? null : decode(squaresOf(raw, m, size, wide), size); return said && !(best && best.wrong <= said.wrong) ? said : best; }, null);
    if (flat) return placed(flat);
    if (dots > 0.3) bent ??= () => placed(decode(squaresOf(raw, m, size, 0.7, bendOf(l, m, size, full)), size));
  }
  return bent?.() ?? null;
}

/** Whichever way round its corners go: in a mirror it is the other one. */
const inside = ([x, y]: Point, c: Point[]) => { const side = c.map(([ax, ay], i) => { const [bx, by] = c[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); }); return side.every((d) => d >= -1e-6) || side.every((d) => d <= 1e-6); };
/** Every code between the marks, but for those that are there already. */
function readLight(raw: Light, l: Light, have: Read['corners'][], late: () => boolean): Placed[] {
  const found: Placed[] = [], taken = (m: Mark) => [...have, ...found.map((f) => f.corners)].some((c) => inside([m.x, m.y], c));
  let marks = marksIn(l), more = true;
  // Once more for what is left when some were found: a sheet of codes has far more threes than can be tried at once.
  for (let turn = have.length; more && !late(); turn++) {
    marks = marks.filter((m) => !taken(m));
    more = false;
    let missed = 0;
    for (const three of threes(l, marks)) {
      // Measured on 1,200 pictures: what is a code is hardly ever less like one than this, and it is among the first.
      if (three.like < (turn ? 0.4 : 0.15) || missed > 3 || late()) break;
      if (three.t.some(taken)) continue;
      const read = readAt(raw, l, three);
      if (read) { found.push(read); more = true; } else missed++;
    }
  }
  return found;
}

/**
 * Ways of looking: how much of the picture counts as "around a place" (its short side is so many times as long), how much it is
 * sharpened, and how far off the paper may be when the shadows are to go. The first finds nearly all, and light codes on a dark
 * ground too. The second is for shadows with a hard edge, the third for the noise of a dark room, the fourth for what is out of focus.
 */
const PASSES = [[8, 3, 0], [22, 3, 22], [8, 0, 0], [8, 6, 0]];
/** From a small picture of it to the whole one: most codes are large, and in a small picture noise is gone and it is quick. */
function readSizes(whole: Light, passes: number[][], late: () => boolean): Read[] {
  const steps: [Light, number][] = [[whole, 1]];
  while (Math.min(steps[0][0].w, steps[0][0].h) > 500) steps.unshift([half(steps[0][0]), steps[0][1] * 2]);
  // Codes of one pixel a square, as some programs save them.
  if (Math.max(whole.w, whole.h) < 260) steps.push([threefold(whole), 1 / 3]);
  for (const [turn, [reach, sharp, shade]] of passes.entries()) {
    const found: Read[] = [];
    for (const [seen, k] of steps) {
      if (late() || (found.length && seen.v.length > 2.5e6)) break;
      const part = (of: number, least: number) => Math.max(least, Math.round(Math.min(seen.w, seen.h) / of)), light = shade ? evened(seen, part(shade, 3)) : seen;
      const l = apart(sharp ? sharper(light, sharp) : light, part(reach, 6)), from = (a: Light, top: number) => ({ ...a, v: a.v.map((x) => top - x) });
      for (const inverted of found.length ? [found[0].inverted] : turn ? [false] : [false, true]) {
        const more = readLight(inverted ? from(light, 255) : light, inverted ? from(l, 0) : l, found.map((f) => f.corners.map(([x, y]) => [x / k, y / k]) as Read['corners']), late);
        found.push(...more.map((f) => ({ ...f, inverted, corners: f.corners.map(([x, y]) => [x * k, y * k]) as Read['corners'] })));
        if (more.length) break;
      }
    }
    if (found.length || late()) return found;
  }
  return [];
}

/** Every QR code in a picture. It gives up after `most` milliseconds: a picture without a code is looked at in every way there is, unless it is to be `quick`. */
export function readCodes(pixels: Pixels, most = 8000, quick = false): Read[] {
  const end = performance.now() + most, late = () => performance.now() > end, { data, width, height } = pixels;
  if (width < 11 || height < 11) return [];
  if (quick) return readSizes(lightOf(pixels, LUMA, 255), [PASSES[0]], late);
  let clear = false, colored = false;
  for (let i = 0; i < data.length && !(clear && colored); i += 4) { if (data[i + 3] < 250) clear = true; if (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 40) colored = true; }
  const looks: [mix: number[], under: number, passes: number[][]][] = [[LUMA, 255, PASSES]];
  // Light squares on nothing at all need something dark behind them; and two colors as light as each other differ in red, in green or in blue.
  if (clear) looks.push([LUMA, 0, PASSES]);
  if (colored) looks.push([[1, 0, 0], 255, [PASSES[0]]], [[0, 1, 0], 255, [PASSES[0]]], [[0, 0, 1], 255, [PASSES[0]]]);
  for (const [mix, under, passes] of looks) { const found = readSizes(lightOf(pixels, mix, under), passes, late); if (found.length || late()) return found; }
  return [];
}
