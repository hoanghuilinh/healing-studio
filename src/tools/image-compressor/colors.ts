import type { Pixels } from './png-read';

// The few colors that stand best for all the colors of a picture, and which of them each pixel gets.

/** Light for the eye from light in the file: even steps in it look even. */
const LINE = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/**
 * A color as four numbers, in which near means alike: OKLab, times how much of it is there. What cannot be seen is one color then,
 * whatever it says; and `see` weighs how much more or less can be seen through.
 */
export function placeOf(r: number, g: number, b: number, a: number, out: Float32Array, at: number, see = 0.8) {
  const R = LINE[r], G = LINE[g], B = LINE[b], k = a / 255;
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  out[at] = (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s) * k;
  out[at + 1] = (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s) * k;
  out[at + 2] = (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) * k;
  out[at + 3] = k * see;
}

/** Every color of the picture once, and how often it comes. Too many are drawn together: the last bit or two of each part goes. */
export function countOf({ data }: Pixels, most = 1 << 17): { color: Uint32Array; many: Float64Array; cut: number } {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength), n = data.length >>> 2;
  for (let cut = 0; ; cut++) {
    const mask = ((0xff << cut) & 0xff) * 0x01010101 >>> 0, table = new Map<number, number>();
    let last = -1, run = 0, full = false;
    const add = () => { if (run) table.set(last, (table.get(last) ?? 0) + run); };
    for (let i = 0; i < n; i++) {
      const all = v.getUint32(i * 4, true), c = all >>> 24 ? (all & mask) >>> 0 : 0;
      if (c === last) { run++; continue; }
      add(); last = c; run = 1;
      if (table.size > most) { full = true; break; }
    }
    if (full && cut < 4) continue;
    add();
    return { color: Uint32Array.from(table.keys()), many: Float64Array.from(table.values()), cut };
  }
}

/** The best `most` colors: boxes of colors are cut in two where that helps most, and then every color goes to the nearest and pulls it closer. */
export function paletteOf(places: Float32Array, many: ArrayLike<number>, most: number, turns = 8): Float32Array {
  const n = many.length, order = Uint32Array.from({ length: n }, (_, i) => i);
  interface Box { from: number; to: number; way: number; mid: number; gain: number }
  const boxOf = (from: number, to: number): Box => {
    const mean = [0, 0, 0, 0], off = [0, 0, 0, 0]; let sum = 0;
    for (let k = from; k < to; k++) { const i = order[k], w = many[i]; sum += w; for (let c = 0; c < 4; c++) mean[c] += places[i * 4 + c] * w; }
    for (let c = 0; c < 4; c++) mean[c] /= sum;
    for (let k = from; k < to; k++) { const i = order[k], w = many[i]; for (let c = 0; c < 4; c++) { const d = places[i * 4 + c] - mean[c]; off[c] += d * d * w; } }
    const way = off.indexOf(Math.max(...off));
    return { from, to, way, mid: mean[way], gain: to - from > 1 ? off[way] : 0 };
  };
  const boxes = [boxOf(0, n)];
  while (boxes.length < most) {
    let b = 0;
    for (let i = 1; i < boxes.length; i++) if (boxes[i].gain > boxes[b].gain) b = i;
    const { from, to, way, mid, gain } = boxes[b];
    if (gain <= 1e-9) break;
    let i = from, j = to - 1;
    while (i <= j) { if (places[order[i] * 4 + way] < mid) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t; } }
    if (i === from || i === to) { boxes[b].gain = 0; continue; }
    boxes[b] = boxOf(from, i); boxes.push(boxOf(i, to));
  }
  let made = new Float32Array(boxes.length * 4);
  boxes.forEach(({ from, to }, b) => { let sum = 0; for (let k = from; k < to; k++) { const i = order[k], w = many[i]; sum += w; for (let c = 0; c < 4; c++) made[b * 4 + c] += places[i * 4 + c] * w; } for (let c = 0; c < 4; c++) made[b * 4 + c] /= sum; });
  const own = new Uint16Array(n);
  boxes.forEach(({ from, to }, b) => { for (let k = from; k < to; k++) own[order[k]] = b; });
  for (let turn = 0; turn < turns; turn++) {
    const near = nearness(made), sum = new Float64Array(made.length), all = new Float64Array(made.length / 4);
    let moved = 0;
    for (let i = 0; i < n; i++) { const b = near(places, i * 4, own[i]), w = many[i]; if (b !== own[i]) { own[i] = b; moved += w; } all[b] += w; for (let c = 0; c < 4; c++) sum[b * 4 + c] += places[i * 4 + c] * w; }
    const next = made.slice();
    for (let b = 0; b < all.length; b++) if (all[b]) for (let c = 0; c < 4; c++) next[b * 4 + c] = sum[b * 4 + c] / all[b];
    made = next;
    if (!moved) break;
  }
  return made;
}

/** Finds the nearest of some colors, quicker when a guess is given: whoever is more than twice as far from the guess as it is cannot be nearer. */
export function nearness(made: Float32Array) {
  const n = made.length / 4, apart = new Float32Array(n * n), sorted = new Uint16Array(n * n);
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) { let s = 0; for (let c = 0; c < 4; c++) { const d = made[a * 4 + c] - made[b * 4 + c]; s += d * d; } apart[a * n + b] = s; }
    sorted.set(Array.from({ length: n }, (_, b) => b).sort((x, y) => apart[a * n + x] - apart[a * n + y]), a * n);
  }
  return (v: Float32Array, at: number, guess: number): number => {
    const x = v[at], y = v[at + 1], z = v[at + 2], w = v[at + 3], row = guess * n;
    let i = guess * 4, p = x - made[i], q = y - made[i + 1], r = z - made[i + 2], s = w - made[i + 3], best = guess, least = p * p + q * q + r * r + s * s;
    const reach = least * 4;
    for (let k = 1; k < n; k++) {
      const b = sorted[row + k];
      if (apart[row + b] >= reach) break;
      i = b * 4; p = x - made[i]; q = y - made[i + 1]; r = z - made[i + 2]; s = w - made[i + 3];
      const d = p * p + q * q + r * r + s * s;
      if (d < least) { least = d; best = b; }
    }
    return best;
  };
}

/**
 * Which color each pixel gets. With `mix` what a pixel lost goes on to its neighbors (Floyd and Steinberg, row by row to and fro), but only
 * where it helps: a pixel whose color is there stays clean, and so does a plain area.
 */
export function drawnIn(pixels: Pixels, made: Float32Array, mix: number, cut: number): Uint8Array {
  const { data, width: w, height: h } = pixels, v = new DataView(data.buffer, data.byteOffset, data.byteLength), out = new Uint8Array(w * h), near = nearness(made), mask = (((0xff << cut) & 0xff) * 0x01010101) >>> 0;
  // Every color is looked up once.
  const known = new Map<number, number>(), place = new Float32Array(4);
  if (!mix) {
    let last = -1, is = 0;
    for (let i = 0; i < out.length; i++) {
      const all = v.getUint32(i * 4, true), c = all >>> 24 ? (all & mask) >>> 0 : 0;
      if (c !== last) { const had = known.get(c); if (had === undefined) { placeOf(c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24, place, 0); is = near(place, 0, is); known.set(c, is); } else is = had; last = c; }
      out[i] = is;
    }
    return out;
  }
  // What was found last for a color like this one is a good guess for the next.
  const like = new Uint8Array(1 << 18), cell = () => (((place[0] * 63) & 63) << 12) | ((((place[1] + 0.4) * 79) & 63) << 6) | (((place[2] + 0.4) * 79) & 63);
  let now = new Float32Array((w + 2) * 4), next = new Float32Array((w + 2) * 4), at = 0;
  for (let y = 0; y < h; y++) {
    const way = y & 1 ? -1 : 1;
    for (let k = 0, x = y & 1 ? w - 1 : 0; k < w; k++, x += way) {
      const i = y * w + x, p = i * 4, e = (x + 1) * 4;
      placeOf(data[p], data[p + 1], data[p + 2], data[p + 3], place, 0);
      at = cell();
      const straight = like[at] = near(place, 0, like[at]);
      let off = 0;
      for (let c = 0; c < 4; c++) { const d = place[c] - made[straight * 4 + c]; off += d * d; }
      if (off < 1e-7) { out[i] = straight; continue; }
      for (let c = 0; c < 4; c++) place[c] += now[e + c] * mix;
      at = cell();
      const is = out[i] = like[at] = near(place, 0, like[at]);
      for (let c = 0; c < 4; c++) {
        const d = Math.max(-0.12, Math.min(0.12, place[c] - made[is * 4 + c]));
        now[e + way * 4 + c] += d * 7 / 16; next[e - way * 4 + c] += d * 3 / 16; next[e + c] += d * 5 / 16; next[e + way * 4 + c] += d / 16;
      }
    }
    [now, next] = [next, now]; next.fill(0);
  }
  return out;
}

/** The colors of a palette as they stand in a file: back from the four numbers. */
export function colorsOf(made: Float32Array, see = 0.8): Uint8Array {
  const out = new Uint8Array(made.length), line = (c: number) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));
  for (let i = 0; i < made.length; i += 4) {
    const k = Math.min(1, Math.max(0, made[i + 3] / see)), a = Math.round(k * 255);
    if (!a) continue;
    const L = made[i] / k, A = made[i + 1] / k, B = made[i + 2] / k, l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    out[i] = line(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s); out[i + 1] = line(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s); out[i + 2] = line(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s); out[i + 3] = a;
  }
  return out;
}

/** How much of what a pixel lost goes on to its neighbors: the fewer colors there are, the more. */
const mixOf = (most: number) => (most > 100 ? 0.5 : most > 40 ? 0.75 : 0.9);
/** A picture with at most this many colors: which each pixel has, and the colors, those that can be seen through first. */
export function fewer(pixels: Pixels, { color, many, cut }: ReturnType<typeof countOf>, most: number): { made: Float32Array; colors: Uint8Array; drawn: (part: Pixels) => Uint8Array } {
  const places = new Float32Array(color.length * 4);
  color.forEach((c, i) => placeOf(c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24, places, i * 4));
  // Colors that come often count, but not as much as that: a small thing in a color of its own has to keep it.
  const found = paletteOf(places, many.map((n) => n ** 0.75), most), said = colorsOf(found), order = Array.from({ length: found.length / 4 }, (_, i) => i).sort((a, b) => said[a * 4 + 3] - said[b * 4 + 3] || found[a * 4] - found[b * 4]), made = new Float32Array(found.length), colors = new Uint8Array(found.length);
  order.forEach((from, to) => { made.set(found.subarray(from * 4, from * 4 + 4), to * 4); colors.set(said.subarray(from * 4, from * 4 + 4), to * 4); });
  return { made, colors, drawn: (part) => drawnIn(part, made, color.length > most ? mixOf(most) : 0, cut) };
}
