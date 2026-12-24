import { alike, seenOf, type Seen } from './alike';
import { bitsOf, numbersOf, stepsAt, wavesOf, writeJpeg, type Waves } from './jpeg-write';
import { countOf, fewer } from './colors';
import type { Part, Segment } from './jpeg-read';
import type { Pixels } from './png-read';
import { bestOf, rowsOf, type Rows } from './png-write';

// Finds how small a picture can be made. One and the same quality looks fine in one photo and bad in the next, so each gets its own.

/** Enough blocks to know the whole by, spread evenly. */
export const someOf = (all: Waves[], most = 4000): Waves[] => all.map((w) => {
  const n = w.raw.length / 64, raw = new Int16Array(most * 64);
  if (n <= most) return { ...w, wide: n, high: 1, own: [n, 1] };
  for (let i = 0; i < most; i++) { const at = Math.floor((i * n) / most) * 64; raw.set(w.raw.subarray(at, at + 64), i * 64); }
  return { ...w, raw, wide: most, high: 1, own: [most, 1] };
});
/** The numbers of a JPG as waves, to be written with larger steps. */
export const wavesIn = (parts: Part[]): Waves[] => parts.map(({ q, steps, ...rest }) => ({ ...rest, raw: q, worth: Float32Array.from(steps) }));

export const LEAST = 15, MOST = 97;
/** The lowest quality at which a picture still looks this much alike. */
export function qualityFor(all: Waves[], look: number): number {
  const few = someOf(all), before = seenOf(few);
  let low = LEAST, high = MOST;
  while (low < high) { const q = (low + high) >> 1; if (alike(before, seenOf(wavesIn(numbersOf(few, stepsAt(q))))) < look) low = q + 1; else high = q; }
  return low;
}

/** About how many bytes a JPG of this quality has. */
export function sizeAt(all: Waves[], quality: number): number {
  const few = someOf(all);
  return Math.round((bitsOf(numbersOf(few, stepsAt(quality))) * all[0].raw.length) / few[0].raw.length / 8);
}
/**
 * Whether the colors have to be as sharp as light. In a photo nobody sees that they are not, and it costs a tenth to a third more. But text and
 * lines in a color of their own on a plain ground get a colored seam.
 */
export function sharp(width: number, height: number, strip: (y: number, rows: number) => Uint8Array | Uint8ClampedArray): boolean {
  let edges = 0, color = 0, light = 0, many = 0;
  for (let y = 0; y + 2 <= height; y += 2 * Math.max(1, Math.floor(height / 400))) {
    const p = strip(y, 2), row = width * 4;
    for (let x = 0; x + 8 <= row; x += 8) {
      // Four pixels that will share one color: how far they are from it.
      let r = 0, g = 0, b = 0, rr = 0, gg = 0, bb = 0;
      for (const at of [x, x + 4, x + row, x + row + 4]) { const l = 0.299 * p[at] + 0.587 * p[at + 1] + 0.114 * p[at + 2], u = 0.564 * (p[at + 2] - l), v = 0.713 * (p[at] - l); r += l; g += u; b += v; rr += l * l; gg += u * u; bb += v * v; }
      const off = (gg + bb) / 4 - (g * g + b * b) / 16;
      if (off > 400) edges++;
      color += off; light += rr / 4 - (r * r) / 16; many++;
    }
  }
  return edges > many * 0.001 && color < light * 0.06;
}

interface Whole { width: number; height: number; waves: Waves[]; segments: Segment[] }
export const jpegAt = ({ width, height, waves, segments }: Whole, quality: number) => writeJpeg({ width, height, segments, parts: numbersOf(waves, stepsAt(quality)) });

/** The best JPG of at most `most` bytes, or null when it would look worse than `look`. */
export function jpegWithin(all: Whole, most: number, look: number): { data: Uint8Array; look: number } | null {
  const few = someOf(all.waves), floor = qualityFor(all.waves, look), known = new Map<number, number>();
  const guess = (q: number) => { let s = known.get(q); if (s === undefined) { s = bitsOf(numbersOf(few, stepsAt(q))); known.set(q, s); } return s; };
  // How much larger the whole is than a few blocks: a first guess, and then what it turned out to be.
  let rate = all.waves[0].raw.length / few[0].raw.length / 8, best: { data: Uint8Array; quality: number } | null = null, top = MOST;
  if (guess(floor) * rate > most * 1.2) return null;
  for (let turn = 0; turn < 5; turn++) {
    let low = LEAST - 1, high = top;
    while (low < high) { const q = (low + high + 1) >> 1; if (guess(q) * rate <= most) low = q; else high = q - 1; }
    const q = Math.max(low, floor);
    if (best && q <= best.quality) break;
    const data = jpegAt(all, q);
    rate = (data.length / guess(q)) * 1.002;
    if (data.length <= most) { best = { data, quality: q }; if (q === top) break; } else { top = q - 1; if (top < floor) break; }
  }
  return best && { data: best.data, look: alike(seenOf(few), seenOf(wavesIn(numbersOf(few, stepsAt(best.quality))))) };
}

/* ---------- pictures with few colors ---------- */

/** What can be seen through is looked at on gray. */
function onGray({ width, height, data }: Pixels): Seen[] {
  const row = new Uint8Array(width * 16 * 4);
  return seenOf(wavesOf(width, height, false, (y, rows) => {
    for (let i = 0, p = y * width * 4; i < rows * width * 4; i += 4, p += 4) { const a = data[p + 3] / 255; for (let c = 0; c < 3; c++) row[i + c] = 128 + (data[p + c] - 128) * a; }
    return row;
  }));
}
/** Bands of 16 rows, spread evenly, of a very large picture. Not of others: a small thing in a color of its own would be missed. */
function bandsOf({ width, height, data }: Pixels, most = 2.5e6): Pixels {
  const all = Math.floor(height / 16), n = Math.max(1, Math.floor(most / width / 16));
  if (all <= n) return { width, height, data };
  const out = new Uint8Array(n * 16 * width * 4), long = 16 * width * 4;
  for (let i = 0; i < n; i++) { const at = Math.floor((i * all) / n) * long; out.set(data.subarray(at, at + long), i * long); }
  return { width, height: n * 16, data: out };
}
const painted = ({ width, height }: Pixels, index: Uint8Array, colors: Uint8Array): Pixels => { const data = new Uint8Array(index.length * 4), to = new Uint32Array(data.buffer), from = new Uint32Array(colors.slice().buffer); for (let i = 0; i < index.length; i++) to[i] = from[index[i]]; return { width, height, data }; };

/** With few colors a picture looks better than the measure says, by about so much. */
const KINDER = 5;
/**
 * At most 256 colors, or as few as make the smallest file while it still looks this much alike. Null when even 256 are not enough.
 * With `most` bytes to keep to, as many as fit.
 */
export async function fewColors(pixels: Pixels, look: number, most = 0): Promise<{ rows: Rows[]; colors: number; look: number; size: number } | null> {
  const count = countOf(pixels), part = bandsOf(pixels), before = onGray(part);
  let best: { made: ReturnType<typeof fewer>; look: number; size: number } | null = null;
  for (let many = 256; many >= 8; many /= 2) {
    const made = fewer(pixels, count, many), index = made.drawn(part), now = count.color.length <= many ? 100 : alike(before, onGray(painted(part, index, made.colors))) + KINDER;
    if (now < look) break;
    const size = ((await bestOf(rowsOf(part, index, made.colors))).size * pixels.height) / part.height;
    if (!best || size < best.size * 0.97) best = { made, look: now, size };
    // What is written here is about a tenth smaller than what the browser packs.
    if (size * 0.92 < most) break;
  }
  if (!best) return null;
  const { made: { colors, drawn }, ...rest } = best;
  return { ...rest, rows: rowsOf(pixels, drawn(pixels), colors), colors: colors.length / 4 };
}
