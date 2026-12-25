import type { Color, Picture } from '../src/tools/transparent-background/cut';

/** A picture of which everything is known: `truth` is the same without what it was painted on. */
export interface Painted extends Picture { data: Uint8ClampedArray; truth: Uint8ClampedArray }
type Paint = (x: number, y: number) => Color | null;

/** `paint` says which color is at a place, or null for the ground. Each pixel is the mean of four by four places, as a program that draws makes it. */
export function painted(width: number, height: number, ground: Color | ((x: number, y: number) => Color), paint: Paint): Painted {
  const data = new Uint8ClampedArray(width * height * 4), truth = new Uint8ClampedArray(width * height * 4);
  for (let y = 0, o = 0; y < height; y++) for (let x = 0; x < width; x++, o += 4) {
    const sum = [0, 0, 0], under = typeof ground === 'function' ? ground(x, y) : ground; let many = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { const c = paint(x + (p + 0.5) / 4, y + (q + 0.5) / 4); if (c) { many++; for (let k = 0; k < 3; k++) sum[k] += c[k]; } }
    for (let k = 0; k < 3; k++) { data[o + k] = (sum[k] + under[k] * (16 - many)) / 16; if (many) truth[o + k] = sum[k] / many; }
    data[o + 3] = 255; truth[o + 3] = (many * 255) / 16;
  }
  return { width, height, data, truth };
}

/** How coarse a JPG of quality 50 is with each of the 64 waves that a block of eight by eight pixels is made of. */
const STEPS = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const WAVES = Array.from({ length: 64 }, (_, i) => Math.cos(((2 * (i >> 3) + 1) * (i & 7) * Math.PI) / 16) * (i & 7 ? 0.5 : Math.sqrt(1 / 8)));
/** What a JPG makes of a picture: each block is turned into waves, and their heights are rounded. `much`: 1 is a quality of 50, 0.4 one of 80. */
export function asJpg({ width: w, height: h, data }: Picture, much = 0.4): Picture & { data: Uint8ClampedArray } {
  const out = new Uint8ClampedArray(data);
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) for (let k = 0; k < 3; k++) {
    const from = Array.from({ length: 64 }, (_, i) => data[(Math.min(h - 1, y + (i >> 3)) * w + Math.min(w - 1, x + (i & 7))) * 4 + k] - 128), to = new Float64Array(64);
    for (let q = 0; q < 64; q++) { let sum = 0; for (let i = 0; i < 64; i++) sum += from[i] * WAVES[(i >> 3) * 8 + (q >> 3)] * WAVES[(i & 7) * 8 + (q & 7)]; const step = Math.max(1, STEPS[q] * much); to[q] = Math.round(sum / step) * step; }
    for (let i = 0; i < 64; i++) { const Y = y + (i >> 3), X = x + (i & 7); if (Y >= h || X >= w) continue; let sum = 0; for (let q = 0; q < 64; q++) sum += to[q] * WAVES[(i >> 3) * 8 + (q >> 3)] * WAVES[(i & 7) * 8 + (q & 7)]; out[(Y * w + X) * 4 + k] = sum + 128; }
  }
  return { width: w, height: h, data: out };
}

/** How far a picture is from what it should be when both lie on a color: in the mean over the pixels that are not all empty, and at worst. */
export function offBy(made: Uint8ClampedArray, truth: Uint8ClampedArray, on: Color) {
  let sum = 0, many = 0, worst = 0, brighter = 0;
  for (let o = 0; o < truth.length; o += 4) {
    if (!truth[o + 3] && !made[o + 3]) continue;
    many++;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [made, truth].map((d) => (d[o + k] * d[o + 3] + on[k] * (255 - d[o + 3])) / 255), off = Math.abs(a - b);
      sum += off / 3; if (off > worst) worst = off; if (a - b > brighter) brighter = a - b;
    }
  }
  return { mean: sum / Math.max(1, many), worst, brighter };
}

export const disc = (cx: number, cy: number, r: number) => (x: number, y: number) => Math.hypot(x - cx, y - cy) <= r;
/** A line of some width, with round ends. */
export const stroke = (x0: number, y0: number, x1: number, y1: number, wide: number) => (x: number, y: number) => {
  const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= wide / 2;
};
