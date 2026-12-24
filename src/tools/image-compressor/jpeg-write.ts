import type { Part, Segment } from './jpeg-read';
import { lengthsOf } from '../../lib/deflate';

// Writes a JPG by itself, the same in every browser: each picture gets code tables of its own, small details are weighed against
// what they cost, and it comes in passes, from coarse to fine. Browsers do none of these, or not all of them.

/** What a JPG is made from: how strong the waves of each color are. `raw` times `worth` is the true strength. */
export type Waves = Omit<Part, 'q' | 'steps'> & { raw: Int16Array; worth: Float32Array };

/** From the order in the file to the place in the block. */
export const ORDER = new Uint8Array([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);
/** One table of steps for all three colors, by N. Robidoux: at the same size the pictures look better than with the one of the standard. */
const TABLE = [16, 16, 16, 18, 25, 37, 56, 85, 16, 17, 20, 27, 34, 40, 53, 75, 16, 20, 24, 31, 43, 62, 91, 135, 18, 27, 31, 40, 53, 74, 106, 156, 25, 34, 43, 53, 69, 94, 131, 189, 37, 40, 62, 74, 94, 124, 169, 238, 56, 53, 91, 106, 131, 169, 226, 311, 85, 75, 135, 156, 189, 238, 311, 418];
/** The steps for a quality from 1 to 100, in the order of the file. */
export function stepsAt(quality: number): Uint16Array {
  const k = quality < 50 ? 5000 / quality : 200 - 2 * quality;
  return Uint16Array.from(ORDER, (at) => Math.min(255, Math.max(1, Math.floor((TABLE[at] * k + 50) / 100))));
}

/* ---------- pixels to waves ---------- */

const [C1, C2, C3, C4, C5, C6, C7] = [1, 2, 3, 4, 5, 6, 7].map((k) => Math.cos((k * Math.PI) / 16) / 2);
/** The waves in a row of eight, in place: from `a`, each `by` further. */
function wave(d: Float32Array, a: number, by: number) {
  const b = a + by, c = b + by, e = c + by, f = e + by, g = f + by, i = g + by, j = i + by;
  const s0 = d[a] + d[j], s1 = d[b] + d[i], s2 = d[c] + d[g], s3 = d[e] + d[f], t0 = d[a] - d[j], t1 = d[b] - d[i], t2 = d[c] - d[g], t3 = d[e] - d[f];
  const p0 = s0 + s3, p1 = s1 + s2, q0 = s0 - s3, q1 = s1 - s2;
  d[a] = C4 * (p0 + p1); d[f] = C4 * (p0 - p1); d[c] = C2 * q0 + C6 * q1; d[i] = C6 * q0 - C2 * q1;
  d[b] = C1 * t0 + C3 * t1 + C5 * t2 + C7 * t3; d[e] = C3 * t0 - C7 * t1 - C1 * t2 - C5 * t3; d[g] = C5 * t0 - C1 * t1 + C7 * t2 + C3 * t3; d[j] = C7 * t0 - C5 * t1 + C3 * t2 - C1 * t3;
}
/** Eight by eight values as waves, in place. */
export function waveOf(d: Float32Array) { for (let y = 0; y < 64; y += 8) wave(d, y, 1); for (let x = 0; x < 8; x++) wave(d, x, 8); }

/**
 * A picture as waves. The pixels come in strips of 16 rows, so that a large photo is never there twice. With `fine` colors are as sharp
 * as light, for text and drawings; else there is one color for each 2 by 2 pixels, the mean of the four.
 */
export function wavesOf(width: number, height: number, fine: boolean, strip: (y: number, rows: number) => Uint8Array | Uint8ClampedArray): Waves[] {
  const unit = fine ? 1 : 2, across = Math.ceil(width / (8 * unit)), down = Math.ceil(height / (8 * unit)), tall = 8 * unit, worth = new Float32Array(64).fill(1 / 8);
  const parts = [unit, 1, 1].map((h, i): Waves => ({ id: i + 1, h, v: h, wide: across * h, high: down * h, own: i ? [Math.ceil(Math.ceil(width / unit) / 8), Math.ceil(Math.ceil(height / unit) / 8)] : [Math.ceil(width / 8), Math.ceil(height / 8)], raw: new Int16Array(across * h * down * h * 64), worth }));
  // One strip of each color, up to whole units: past the edge the last pixel goes on.
  const w = across * tall, light = new Float32Array(w * tall), blue = new Float32Array(w * tall), red = new Float32Array(w * tall), d = new Float32Array(64);
  const put = ({ raw, wide }: Waves, v: Float32Array, row: number, from: number) => {
    for (let x = 0, o = row * wide * 64; x < wide; x++, o += 64) {
      for (let y = 0, k = 0; y < 8; y++) for (let i = 0, at = (from + y) * wide * 8 + x * 8; i < 8; i++) d[k++] = v[at + i];
      waveOf(d);
      for (let k = 0; k < 64; k++) raw[o + k] = Math.round(d[ORDER[k]] * 8);
    }
  };
  for (let row = 0; row < down; row++) {
    const top = row * tall, rows = Math.min(tall, height - top), p = strip(top, rows);
    for (let y = 0, o = 0; y < tall; y++) for (let x = 0, line = Math.min(y, rows - 1) * width; x < w; x++, o++) {
      const at = (line + (x < width ? x : width - 1)) * 4, r = p[at], g = p[at + 1], b = p[at + 2];
      light[o] = 0.299 * r + 0.587 * g + 0.114 * b - 128; blue[o] = 0.5 * b - 0.168736 * r - 0.331264 * g; red[o] = 0.5 * r - 0.418688 * g - 0.081312 * b;
    }
    for (let i = 0; i < unit; i++) put(parts[0], light, row * unit + i, i * 8);
    for (const [part, v] of [[parts[1], blue], [parts[2], red]] as const) {
      if (!fine) for (let y = 0, o = 0; y < 8; y++) for (let x = 0; x < w / 2; x++, o++) { const at = 2 * y * w + 2 * x; v[o] = (v[at] + v[at + 1] + v[at + w] + v[at + w + 1]) / 4; }
      put(part, v, row, 0);
    }
  }
  return parts;
}

/* ---------- words and bits ---------- */

/** How many bits a number takes. */
const sizeOf = (v: number) => 32 - Math.clz32(v < 0 ? -v : v);

/** Takes what a pass says: a word, and the bits after it. */
type Say = (word: number, bits: number, many: number) => void;
/** Stands for bits without a word. */
const BARE = 256;
/** Every pass is gone through twice: once to count its words, and once to write them with codes made for them. */
class Count { words = new Uint32Array(257); more = 0; say: Say = (word, _, many) => { this.words[word]++; this.more += many; }; }
interface Codes { code: Uint16Array; long: Uint8Array; /** As the file lists them. */ told: number[] }
function codesOf(count: Uint32Array): Codes {
  // One more word, so that no code is only ones.
  const all = Uint32Array.from(count), words: number[] = [], many = new Array<number>(16).fill(0), code = new Uint16Array(256);
  all[256] = 1;
  const long = lengthsOf(all, 16);
  // It is the rarest, so it can take the last place.
  const last = Math.max(...long);
  if (long[256] < last) { const i = long.lastIndexOf(last, 255); [long[i], long[256]] = [long[256], long[i]]; }
  for (let l = 1, c = 0; l <= 16; l++, c <<= 1) for (let i = 0; i < 256; i++) if (long[i] === l) { code[i] = c++; words.push(i); many[l - 1]++; }
  return { code, long, told: [...many, ...words] };
}

class Bytes {
  b = new Uint8Array(1 << 16); n = 0; hold = 0; many = 0;
  private room(k: number) { if (this.n + k > this.b.length) { const more = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); more.set(this.b); this.b = more; } }
  put(v: ArrayLike<number>) { this.room(v.length); this.b.set(v, this.n); this.n += v.length; }
  mark(id: number, v: ArrayLike<number>) { this.put([255, id, (v.length + 2) >> 8, (v.length + 2) & 255]); this.put(v); }
  bits(v: number, many: number) {
    this.hold = (this.hold << many) | v; this.many += many;
    while (this.many >= 8) { const x = (this.hold >>> (this.many - 8)) & 255; this.room(2); this.b[this.n++] = x; if (x === 255) this.b[this.n++] = 0; this.many -= 8; }
    this.hold &= (1 << this.many) - 1;
  }
  said({ code, long }: Codes): Say { return (word, bits, many) => { if (word < BARE) this.bits(code[word], long[word]); if (many) this.bits(bits, many); }; }
  flush() { if (this.many) this.bits((1 << (8 - this.many)) - 1, 8 - this.many); this.hold = this.many = 0; }
}

/* ---------- passes ---------- */

/** The mean of each block, as the step from the one before. The colors take turns, unit by unit. */
function means(parts: Part[], says: Say[]) {
  const last = parts.map(() => 0), say = (p: number, at: number) => { const v = parts[p].q[at * 64], d = v - last[p], s = sizeOf(d); last[p] = v; says[p ? 1 : 0](s, d < 0 ? d + (1 << s) - 1 : d, s); };
  if (parts.length === 1) { const [{ wide, own }] = parts; for (let y = 0; y < own[1]; y++) for (let x = 0; x < own[0]; x++) say(0, y * wide + x); return; }
  const across = parts[0].wide / parts[0].h, down = parts[0].high / parts[0].v;
  for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) parts.forEach(({ h, v, wide }, p) => { for (let j = 0; j < v; j++) for (let i = 0; i < h; i++) say(p, (y * v + j) * wide + x * h + i); });
}

/** From which wave to which, and how many of the last bits are left for later. With `high` the bits above `low` are there already. */
interface Pass { a: number; b: number; high: number; low: number }
type Blocks = Pick<Part, 'q' | 'wide' | 'own'>;
/** The waves of one color as far as `low`. Blocks that have none left are counted, and said all at once. */
function waves({ q, wide, own }: Blocks, { a, b, low }: Pass, say: Say) {
  let empty = 0;
  const flush = () => { if (!empty) return; const s = 31 - Math.clz32(empty); say(s << 4, empty - (1 << s), s); empty = 0; };
  for (let y = 0; y < own[1]; y++) for (let x = 0, at = y * wide * 64; x < own[0]; x++, at += 64) {
    let run = 0, any = false;
    for (let k = a; k <= b; k++) {
      const v = q[at + k], size = (v < 0 ? -v : v) >> low;
      if (!size) { run++; continue; }
      if (!any) { flush(); any = true; }
      for (; run > 15; run -= 16) say(0xf0, 0, 0);
      const s = 32 - Math.clz32(size);
      say((run << 4) | s, v < 0 ? (1 << s) - 1 - size : size, s); run = 0;
    }
    if (run && ++empty === 32767) flush();
  }
  flush();
}
/** One bit more: a bare one for each wave that is there already, and a word for each that begins only now. */
function finer({ q, wide, own }: Blocks, { a, b, low }: Pass, say: Say) {
  // Bare bits wait for the word they belong to: first those of the empty blocks before, then those of this one.
  const held = new Uint8Array(1024);
  let empty = 0, old = 0, now = 0;
  const bare = (n: number) => { for (let i = 0; i < n;) { let v = 0, many = 0; for (; many < 15 && i < n; many++) v = (v << 1) | held[i++]; say(BARE, v, many); } };
  const flush = () => { if (!empty) return; const s = 31 - Math.clz32(empty); say(s << 4, empty - (1 << s), s); empty = 0; bare(old); held.copyWithin(0, old, old + now); old = 0; };
  for (let y = 0; y < own[1]; y++) for (let x = 0, at = y * wide * 64; x < own[0]; x++, at += 64) {
    let run = 0, last = 0;
    for (let k = b; k >= a; k--) { const v = q[at + k]; if ((v < 0 ? -v : v) >> low === 1) { last = k; break; } }
    for (let k = a; k <= b; k++) {
      const v = q[at + k], size = (v < 0 ? -v : v) >> low;
      if (!size) { run++; continue; }
      for (; run > 15 && k <= last; run -= 16) { flush(); say(0xf0, 0, 0); bare(now); now = 0; }
      if (size > 1) { held[old + now++] = size & 1; continue; }
      flush(); say((run << 4) | 1, +(v > 0), 1); bare(now); now = run = 0;
    }
    if (run || now) { empty++; old += now; now = 0; if (empty === 32767 || old > 900) flush(); }
  }
  flush();
}
const goThrough = (part: Blocks, pass: Pass, say: Say) => (pass.high ? finer : waves)(part, pass, say);

/** The waves of light come in two passes, those of the colors in one: that is the smallest for most pictures. */
const cutsOf = (color: number, low = 0): Pass[] => (color ? [[1, 63]] : [[1, 8], [9, 63]]).map(([a, b]) => ({ a, b, high: 0, low }));
/** The passes that make the smallest file for a color: with everything at once, or with the last bit or two left for later. */
function passesOf(part: Part, color: number): { pass: Pass; codes: Codes }[] {
  let best: { pass: Pass; codes: Codes }[] = [], least = Infinity;
  for (let low = 0; low < 3; low++) {
    const all = [...cutsOf(color, low), ...Array.from({ length: low }, (_, i) => ({ a: 1, b: 63, high: low - i, low: low - i - 1 }))];
    let bits = 0;
    const made = all.map((pass) => {
      const n = new Count();
      goThrough(part, pass, n.say);
      const codes = codesOf(n.words);
      bits += n.more + (codes.told.length + 15) * 8;
      for (let i = 0; i < BARE; i++) bits += n.words[i] * codes.long[i];
      return { pass, codes };
    });
    if (bits >= least) break;
    least = bits; best = made;
  }
  return best;
}

/** About how many bits the waves take, to compare one quality with another. */
export function bitsOf(parts: Part[]): number {
  let bits = 0;
  parts.forEach((part, color) => { for (const cut of cutsOf(color)) { const n = new Count(); waves(part, cut, n.say); const { long } = codesOf(n.words); bits += n.more; for (let i = 0; i < BARE; i++) bits += n.words[i] * long[i]; } });
  return bits;
}

/* ---------- what is left out ---------- */

/** Bits for each word of a pass, by how often each comes in it. Those that never came cost much, but not endlessly. */
function costsOf(count: Uint32Array): Float32Array {
  const c = Float32Array.from(count.subarray(0, 256)), sum = c.reduce((a, b) => a + b, 0) || 1;
  return c.map((x) => Math.min(16, x ? Math.max(1, Math.log2(sum / x)) : 14));
}
/**
 * As many steps for each wave as it needs, or fewer where a little less truth saves much. Of all ways to say a block the one with the least
 * of both, its bits and what is wrong. How much an error weighs is taken from mozjpeg: where there is a lot to see, less of it is seen.
 */
function weighed({ raw, worth }: Waves, steps: Uint16Array, a: number, b: number, cost: Float32Array, q: Int16Array) {
  const most = b - a + 1, best = new Float64Array(most + 1), from = new Uint8Array(most + 1), chosen = new Int16Array(most + 1), zero = new Float64Array(most + 1), each = Float64Array.from(steps, (s, k) => worth[k] / s), square = Float64Array.from(worth, (w) => w * w);
  const skip = cost[0xf0], end = cost[0];
  for (let at = 0; at < raw.length; at += 64) {
    let last = 0;
    for (let k = b; k >= a; k--) if (Math.abs(raw[at + k] * each[k]) >= 0.5) { last = k; break; }
    if (!last) { for (let k = a; k <= b; k++) q[at + k] = 0; continue; }
    let norm = 0;
    for (let k = 1; k < 64; k++) norm += raw[at + k] * raw[at + k] * square[k];
    const heavy = 27554.5 / (1448.15 + norm / 63);
    zero[0] = 0; best[0] = 0;
    for (let k = a, i = 1; k <= last; k++, i++) {
      const v = raw[at + k] * each[k], size = v < 0 ? -v : v, top = Math.round(size);
      zero[i] = zero[i - 1] + size * size * heavy;
      best[i] = Infinity;
      if (!top) continue;
      // As many steps as it is, one fewer, and the largest number that takes a bit less.
      for (let t = 0; t < 3; t++) {
        const c = t === 0 ? top : t === 1 ? top - 1 : (1 << (sizeOf(top) - 1)) - 1;
        if (c < 1 || (t === 2 && c >= top - 1)) continue;
        const s = sizeOf(c), off = (size - c) * (size - c) * heavy + s;
        for (let j = i - 1; j >= 0; j--) {
          if (best[j] === Infinity) continue;
          const run = i - 1 - j, all = best[j] + zero[i - 1] - zero[j] + off + (run > 15 ? (run >> 4) * skip : 0) + cost[((run & 15) << 4) | s];
          if (all < best[i]) { best[i] = all; from[i] = j; chosen[i] = v < 0 ? -c : c; }
        }
      }
    }
    const n = last - a + 1;
    let where = 0, least = zero[n] + end;
    for (let i = 1; i <= n; i++) if (best[i] < Infinity) { const all = best[i] + zero[n] - zero[i] + (i < most ? end : 0); if (all < least) { least = all; where = i; } }
    for (let k = a; k <= b; k++) q[at + k] = 0;
    for (; where > 0; where = from[where]) q[at + a + where - 1] = chosen[where];
  }
}

/** The whole number that a plain block is shown as, one that holds a single color. */
function plain({ raw, worth }: Waves, at: number): number | undefined {
  for (let k = 1; k < 64; k++) if (raw[at + k]) return undefined;
  return Math.round((raw[at] * worth[0]) / 8);
}
/** Whether steps of this size would give a background another color: the light, blue or red of many plain blocks lies between two of them. */
function misses(all: Waves[], step: number): boolean {
  let blocks = 0, wrong = 0;
  for (const w of all) for (let at = 0; at < w.raw.length; at += 64, blocks++) { const v = plain(w, at); if (v !== undefined && Math.max(-128, Math.min(127, Math.round((Math.round((8 * v) / step) * step) / 8))) !== v) wrong++; }
  return wrong * 50 > blocks;
}
/**
 * Waves as the numbers of a file, for steps of this size. With `exact` a plain part keeps its color, so that a picture on the ground of a page has no edge there:
 * with steps of 8 or less for the mean, each of the 16.7 million colors comes back within 1 of 255. Files are written that way. The quality is found without it:
 * `alike` was weighed like that, and would be too kind to words on a plain ground.
 */
export function numbersOf(all: Waves[], asked: Uint16Array, exact = false): Part[] {
  const steps = exact && asked[0] > 8 && misses(all, asked[0]) ? Uint16Array.from(asked, (s, k) => (k ? s : 8)) : asked;
  return all.map(({ raw, worth, ...rest }, color): Part => {
    const q = new Int16Array(raw.length), each = Float64Array.from(steps, (s, k) => worth[k] / s), part = { ...rest, q, steps };
    for (let i = 0; i < raw.length; i++) q[i] = Math.round(raw[i] * each[i & 63]);
    if (exact) for (let at = 0; at < raw.length; at += 64) { const v = plain(all[color], at); if (v !== undefined) q[at] = Math.round((8 * v) / steps[0]); }
    for (const cut of cutsOf(color)) { const n = new Count(); waves(part, cut, n.say); weighed({ ...rest, raw, worth }, steps, cut.a, cut.b, costsOf(n.words), q); }
    return part;
  });
}

/* ---------- the file ---------- */

/** The numbers as a file. The means of all colors come first: a small picture of it is there with the first bytes. */
export function writeJpeg({ width, height, parts, segments }: { width: number; height: number; parts: Part[]; segments: Segment[] }): Uint8Array {
  const out = new Bytes(), sets: Uint16Array[] = [], uses = parts.map(({ steps }) => { let i = sets.findIndex((s) => s.every((v, k) => v === steps[k])); if (i < 0) i = sets.push(steps) - 1; return i; });
  out.put([255, 0xd8]);
  if (!segments.some((s) => s.id === 0xe0 || s.id === 0xee)) out.mark(0xe0, [74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  for (const s of segments) out.mark(s.id, s.data);
  sets.forEach((s, t) => { const wide = s.some((v) => v > 255); out.mark(0xdb, [(wide ? 16 : 0) | t, ...(wide ? Array.from(s).flatMap((v) => [v >> 8, v & 255]) : s)]); });
  out.mark(0xc2, [8, height >> 8, height & 255, width >> 8, width & 255, parts.length, ...parts.flatMap((p, i) => [p.id, (p.h << 4) | p.v, uses[i]])]);
  const first = parts.length > 1 ? [new Count(), new Count()] : [new Count()];
  means(parts, first.map((n) => n.say));
  const codes = first.map((n) => codesOf(n.words));
  codes.forEach((c, i) => out.mark(0xc4, [i, ...c.told]));
  out.mark(0xda, [parts.length, ...parts.flatMap((p, i) => [p.id, i ? 16 : 0]), 0, 0, 0]);
  means(parts, codes.map((c) => out.said(c)));
  out.flush();
  for (const p of parts.length > 1 ? [0, 2, 1] : [0]) for (const { pass, codes } of passesOf(parts[p], p)) {
    out.mark(0xc4, [16, ...codes.told]);
    out.mark(0xda, [1, parts[p].id, 0, pass.a, pass.b, (pass.high << 4) | pass.low]);
    goThrough(parts[p], pass, out.said(codes));
    out.flush();
  }
  out.put([255, 0xd9]);
  return out.b.slice(0, out.n);
}
