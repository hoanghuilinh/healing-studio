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
