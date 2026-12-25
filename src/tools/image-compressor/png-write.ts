import { deflate } from '../../lib/deflate';
import type { Chunk, Pixels } from './png-read';

// Writes a PNG as small as it can be: with the fewest bits for each pixel that say the same, rows written as the difference that packs
// best, and packed by a program that tries harder than a browser does.

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function chunk({ type, data }: Chunk): Uint8Array {
  const out = new Uint8Array(12 + data.length), v = new DataView(out.buffer);
  let c = 0xffffffff;
  v.setUint32(0, data.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); out.set(data, 8);
  for (let i = 4; i < 8 + data.length; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
  v.setUint32(8 + data.length, (c ^ 0xffffffff) >>> 0);
  return out;
}

/** A picture in rows of bytes, as the file wants them: how, how wide, and what stands before the picture. */
export interface Rows { width: number; height: number; kind: number; depth: number; /** Bytes in a row, and from one pixel to the next. */ long: number; step: number; raw: Uint8Array; before: Chunk[] }

/** Up to 256 colors, and which of them each pixel has: `index` is changed. Few colors take less room in fewer bits, or, where a lot repeats, in whole bytes. */
export function rowsOf(size: { width: number; height: number }, index: Uint8Array, colors: Uint8Array): Rows[] {
  // They are numbered anew, as they come: what is around a picture is then the same number that rows begin with, and packs up to 3% better. Those that can be seen through stand first: only they are written with how much.
  const first = new Int32Array(colors.length / 4).fill(-1), to = new Uint8Array(first.length);
  for (let i = 0, left = first.length; left && i < index.length; i++) if (first[index[i]] < 0) { first[index[i]] = i; left--; }
  const order = Array.from(first, (at, i) => ({ at, i, a: colors[i * 4 + 3] })).filter((c) => c.at >= 0).sort((x, y) => x.a - y.a || x.at - y.at), list = new Uint8Array(order.length * 4);
  order.forEach(({ i }, k) => { to[i] = k; list.set(colors.subarray(i * 4, i * 4 + 4), k * 4); });
  for (let i = 0; i < index.length; i++) index[i] = to[index[i]];
  const n = order.length, depth = n <= 2 ? 1 : n <= 4 ? 2 : n <= 16 ? 4 : 8;
  return depth < 8 ? [rowsIn(size, index, list, depth), rowsIn(size, index, list, 8)] : [rowsIn(size, index, list, 8)];
}
function rowsIn({ width, height }: { width: number; height: number }, index: Uint8Array, colors: Uint8Array, depth: number): Rows {
  const n = colors.length / 4, long = Math.ceil((width * depth) / 8), raw = new Uint8Array(long * height), each = 8 / depth, rgb = new Uint8Array(n * 3), clear = new Uint8Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) { rgb.set(colors.subarray(i * 4, i * 4 + 3), i * 3); clear[i] = colors[i * 4 + 3]; if (clear[i] < 255) last = i + 1; }
  if (depth === 8) raw.set(index);
  else for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) raw[y * long + ((x / each) | 0)] |= index[i] << (8 - depth - (x % each) * depth);
  return { width, height, kind: 3, depth, long, step: 1, raw, before: [{ type: 'PLTE', data: rgb }, ...(last ? [{ type: 'tRNS', data: clear.subarray(0, last) }] : [])] };
}

/** The same picture with as few bits for each pixel as it takes. What cannot be seen has no color then. */
export function tight({ width, height, data }: Pixels): Rows[] {
  const n = width * height, v = new DataView(data.buffer, data.byteOffset, data.byteLength), all = new Map<number, number>(), index = new Uint8Array(n);
  let gray = true, solid = true, sharp = true, last = -1, is = 0;
  for (let i = 0; i < n; i++) {
    const said = v.getUint32(i * 4, true), a = said >>> 24, c = a ? said : 0;
    if (c === last) { index[i] = is; continue; }
    last = c;
    if (a < 255) { solid = false; if (a) sharp = false; }
    if (gray && ((c ^ (c >>> 8)) & 0xffff)) gray = false;
    if (all.size <= 256) { const had = all.get(c); if (had === undefined) { is = all.size; all.set(c, is); } else is = had; }
    index[i] = is;
  }
  const few = all.size <= 256, smooth = gray && all.size > 16 && (solid || (sharp && all.size < 256));
  if (few && (!smooth || solid)) {
    const level = (step: number) => gray && solid && [...all.keys()].every((c) => (c & 255) % step === 0), depth = level(255) ? 1 : level(85) ? 2 : level(17) ? 4 : smooth ? 8 : 0;
    // Grays are said by themselves, without a list of colors.
    if (depth) {
      const long = Math.ceil((width * depth) / 8), raw = new Uint8Array(long * height), each = 8 / depth, by = 255 / (2 ** depth - 1), levels = Array.from(all.keys(), (c) => (c & 255) / by);
      for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) raw[y * long + ((x / each) | 0)] |= levels[index[i]] << (8 - depth - (x % each) * depth);
      return [{ width, height, kind: 0, depth, long, step: 1, raw, before: [] }];
    }
    const colors = new Uint8Array(all.size * 4), list = new DataView(colors.buffer);
    for (const [c, i] of all) list.setUint32(i * 4, c, true);
    return rowsOf({ width, height }, index, colors);
  }
  // One color can stand for what is not there, if the picture has one left.
  let none = -1;
  if (!solid && sharp) { const used = new Uint8Array(1 << 24); for (let i = 0; i < n; i++) { const c = v.getUint32(i * 4, true); if (c >>> 24) used[gray ? c & 255 : c & 0xffffff] = 1; } none = used.subarray(0, gray ? 256 : 1 << 24).indexOf(0); }
  const kind = (gray ? 0 : 2) + (solid || none >= 0 ? 0 : 4), step = [1, 0, 3, 0, 2, 0, 4][kind], long = width * step, raw = new Uint8Array(long * height);
  for (let i = 0, p = 0, o = 0; i < n; i++, p += 4, o += step) {
    const a = data[p + 3];
    if (!a && !solid) { if (none >= 0) for (let k = 0; k < step; k++) raw[o + k] = none >> (8 * k); continue; }
    raw[o] = data[p];
    if (step > 2) { raw[o + 1] = data[p + 1]; raw[o + 2] = data[p + 2]; if (step > 3) raw[o + 3] = a; } else if (step > 1) raw[o + 1] = a;
  }
  return [{ width, height, kind, depth: 8, long, step, raw, before: none >= 0 ? [{ type: 'tRNS', data: Uint8Array.of(0, none & 255, 0, (none >> 8) & 255, 0, none >> 16).subarray(0, step * 2) }] : [] }];
}

/** How a row can be written: as it is, or as the difference to the pixel before, above, to the mean of both, or to whichever is nearest to a guess. */
function written({ raw, long, step }: Rows, y: number, way: number, out: Uint8Array, o: number) {
  const at = y * long, up = at - long;
  out[o++] = way;
  if (way === 0) out.set(raw.subarray(at, at + long), o);
  else if (way === 1) for (let i = 0; i < long; i++) out[o + i] = raw[at + i] - (i >= step ? raw[at + i - step] : 0);
  else if (way === 2) for (let i = 0; i < long; i++) out[o + i] = raw[at + i] - (y ? raw[up + i] : 0);
  else if (way === 3) for (let i = 0; i < long; i++) out[o + i] = raw[at + i] - (((i >= step ? raw[at + i - step] : 0) + (y ? raw[up + i] : 0)) >> 1);
  else for (let i = 0; i < long; i++) {
    const a = i >= step ? raw[at + i - step] : 0, b = y ? raw[up + i] : 0, c = y && i >= step ? raw[up + i - step] : 0, p = b - c, q = a - c, pa = p < 0 ? -p : p, pb = q < 0 ? -q : q, r = p + q, pc = r < 0 ? -r : r;
    out[o + i] = raw[at + i] - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
  }
}
/** Ways to choose for each row: always the same one, or the one whose bytes are small, or few, or whose pairs of bytes are few. */
export type Choice = 0 | 1 | 2 | 3 | 4 | 'small' | 'few' | 'pairs';
export function filtered(rows: Rows, choice: Choice, from = 0, to = rows.height): Uint8Array {
  const { long } = rows, size = long + 1, out = new Uint8Array(size * (to - from));
  if (typeof choice === 'number') { for (let y = from; y < to; y++) written(rows, y, choice, out, (y - from) * size); return out; }
  const tries = Array.from({ length: 5 }, () => new Uint8Array(size)), count = new Uint32Array(256), seen = new Uint32Array(65536);
  let mark = 0;
  for (let y = from; y < to; y++) {
    let best = 0, least = Infinity;
    for (let way = 0; way < 5; way++) {
      const t = tries[way];
      written(rows, y, way, t, 0);
      let sum = 0;
      if (choice === 'small') for (let i = 1; i < size; i++) sum += t[i] < 128 ? t[i] : 256 - t[i];
      else if (choice === 'few') { count.fill(0); for (let i = 1; i < size; i++) count[t[i]]++; for (const c of count) if (c) sum -= c * Math.log2(c); } else { mark++; for (let i = 2; i < size; i++) { const p = (t[i - 1] << 8) | t[i]; if (seen[p] !== mark) { seen[p] = mark; sum++; } } }
      if (sum < least) { least = sum; best = way; }
    }
    out.set(tries[best], (y - from) * size);
  }
  return out;
}

/** Packed by the browser: larger, and in a moment. */
const quickly = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const WAYS: Choice[] = [0, 1, 2, 3, 4, 'small', 'few', 'pairs'];
/** The way to write a picture that packs best, tried with the browser's own packing: that is quick. For large pictures some bands of rows are enough. */
export async function bestOf(all: Rows[]): Promise<{ rows: Rows; way: Choice; size: number }> {
  let best = { rows: all[0], way: 0 as Choice, size: Infinity };
  for (const rows of all) {
    const { height, long } = rows, band = Math.ceil(65536 / long), bands = Math.ceil(2 ** 21 / (band * long));
    for (const way of rows.kind === 3 || rows.depth < 8 ? [0 as const] : WAYS) {
      let size = 0;
      if (bands * band > height * 0.7) size = (await quickly(filtered(rows, way))).length;
      else {
        const part = (long + 1) * band, some = new Uint8Array(part * bands);
        for (let i = 0; i < bands; i++) { const y = Math.round((i * (height - band)) / (bands - 1)); some.set(filtered(rows, way, y, y + band), i * part); }
        size = ((await quickly(some)).length * height) / (bands * band);
      }
      if (size < best.size) best = { rows, way, size };
    }
  }
  return best;
}

/** A picture as a file. `keep` are pieces that say how the colors are meant. `soon`: a large photo, of which there is next to nothing to be had, is not worth a wait. `hurry`: somebody waits for it, and a file 2% larger is there in a third of the time. */
export async function writePng(all: Rows[], keep: Chunk[] = [], soon = false, hurry = false): Promise<Uint8Array> {
  const { rows, way, size } = await bestOf(all), { width, height, kind, depth, long, before } = rows, head = new Uint8Array(13), v = new DataView(head.buffer);
  v.setUint32(0, width); v.setUint32(4, height); head[8] = depth; head[9] = kind;
  // The more there is to say, the less time for each place.
  const data = (soon && size > 4e6) || (hurry && long * height > 24e6) ? await quickly(filtered(rows, way))
    : deflate(filtered(rows, way), { row: long + 1, rows: 2, ...(hurry ? { depth: 12, turns: 1 } : { depth: size < 1.5e6 ? 100 : size < 5e6 ? 32 : 12, turns: size < 5e6 ? 3 : 2 }) });
  const parts = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), ...[{ type: 'IHDR', data: head }, ...keep, ...before, { type: 'IDAT', data }, { type: 'IEND', data: new Uint8Array() }].map(chunk)], out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
  return out;
}
