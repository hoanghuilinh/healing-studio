// A logo in one color. Two of its parts that touch would grow together then: where that happens, the lighter one lets some of the background through.
import type { Color, Cut } from './cut';

export interface Tones {
  /** How light its darkest and its lightest part are, from 0 to 255. */
  dark: number;
  light: number;
  /** Two of its colors touch, without a gap between them. */
  touch: boolean;
}
const SOLID = 250;
/** Less than this apart they are one color, which a JPG has made uneven. */
export const APART = 30;
const lightOf = (d: ArrayLike<number>, o: number) => (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) / 256;
/** What was brought back of the background, such as the inside of an "o", is to be filled, whatever is beside it. */
const filled = (d: ArrayLike<number>, o: number, [r, g, b]: Color) => Math.abs(d[o] - r) < 14 && Math.abs(d[o + 1] - g) < 14 && Math.abs(d[o + 2] - b) < 14;

export function tonesOf({ width: w, height: h, data: d, ground }: Pick<Cut, 'width' | 'height' | 'data' | 'ground'>): Tones {
  const many = new Uint32Array(256), least = Math.min(w, h), step = Math.max(1, Math.round(least / 400)), far = Math.max(4, Math.round(least / 80)), near = far >> 1, runs = far + 2 * near;
  let all = 0, rims = 0, steps = 0;
  const own = (o: number) => d[o + 3] >= SOLID && !filled(d, o, ground);
  for (let o = 0; o < d.length; o += 4) if (own(o)) { many[Math.round(lightOf(d, o))]++; all++; }
  const at = (share: number) => { let sum = 0; for (let v = 0; v < 256; v++) if ((sum += many[v]) >= all * share) return v; return 255; }, dark = all ? at(0.03) : 0, light = all ? at(0.97) : 0;
  if (light - dark <= APART) return { dark, light, touch: false };
  /** Along a row or a column: how often the logo begins and ends, and how often one even color meets another. */
  const along = (from: number, by: number, long: number) => {
    let since = 0, last = -far;
    for (let k = 0; k < long; k++) {
      const o = (from + k * by) * 4; if (!own(o)) { if (since) rims++; since = 0; continue; }
      if (!since++) rims++;
      if (since <= runs || k - last < far) continue;
      const a = lightOf(d, o), b = lightOf(d, o - near * by * 4), c = lightOf(d, o - (near + far) * by * 4), e = lightOf(d, o - runs * by * 4);
      if (Math.abs(b - c) > APART && Math.abs(a - b) < 10 && Math.abs(c - e) < 10) { steps++; last = k; }
    }
    if (since) rims++;
  };
  for (let y = 0; y < h; y += step) along(y * w, 1, w);
  for (let x = 0; x < w; x += step) along(x, w, h);
  return { dark, light, touch: steps > rims * 0.04 };
}

/** All of it in one color. With `tones`, its darkest part is solid, and the others are as much less so as they were lighter; what was white goes. */
export function inOne({ data, ground }: Pick<Cut, 'data' | 'ground'>, color: Color, tones: Tones | null) {
  const out = data.slice(), share = new Float32Array(256).fill(1);
  if (tones && tones.light - tones.dark > APART) {
    const from = tones.dark + 6, over = tones.light - 6 - from, least = tones.light > 236 ? 0 : 0.35;
    for (let v = 0; v < 256; v++) share[v] = 1 - Math.min(1, Math.max(0, (v - from) / over)) * (1 - least);
  }
  for (let o = 0; o < out.length; o += 4) if (out[o + 3]) { if (tones && !filled(data, o, ground)) out[o + 3] = Math.round(out[o + 3] * share[Math.round(lightOf(data, o))]); [out[o], out[o + 1], out[o + 2]] = color; }
  return out;
}
