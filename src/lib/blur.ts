// A blur for canvas pictures that looks the same in every browser. Safari has no canvas filters
// (`ctx.filter`): setting one there does nothing, and says nothing.
import { drawPicture, newCanvas } from './draw-picture';
import { reads } from './reads';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Whether canvas filters work here. Read from the prototype: any object takes a new property, so setting one proves nothing. */
export const hasFilter = (ctx: Ctx) => 'filter' in Object.getPrototypeOf(ctx);

/** The most blur worked out pixel by pixel; for more, the picture is made smaller first, which nobody sees. */
const SHARPEST = 3;
/** Largest picture worked on, in pixels: a 6000 px export stays quick and light. */
const MAX_WORK = 8e6;
const PASSES = 3;

/**
 * Blurs one line of 4-channel pixels in place, `PASSES` times with a box whose ends count in part,
 * which comes very close to a Gaussian of any width. Past the ends the last pixel goes on.
 */
function blurLine(line: Float32Array, spare: Float32Array, n: number, r: number, part: number) {
  const size = 2 * r + 1 + 2 * part, last = n - 1;
  let from = line, to = spare;
  for (let pass = 0; pass < PASSES; pass++) {
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let j = -r; j <= r; j++) sum += from[Math.min(last, Math.max(0, j)) * 4 + c];
      for (let i = 0; i < n; i++) {
        const next = from[Math.min(last, i + r + 1) * 4 + c];
        to[i * 4 + c] = (sum + part * (from[Math.max(0, i - r - 1) * 4 + c] + next)) / size;
        sum += next - from[Math.max(0, i - r) * 4 + c];
      }
    }
    [from, to] = [to, from];
  }
  if (from !== line) line.set(from.subarray(0, n * 4));
}

function blurPixels({ data, width, height }: ImageData, sigma: number) {
  const v = (sigma * sigma) / PASSES;
  const r = Math.floor((Math.sqrt(12 * v + 1) - 1) / 2);
  const part = ((2 * r + 1) * (r * (r + 1) - 3 * v)) / (6 * (v - (r + 1) ** 2));
  const n = Math.max(width, height) * 4, line = new Float32Array(n), spare = new Float32Array(n);
  // Colours weigh by how solid they are, so what is see-through does not darken the edges.
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255) continue;
    data[i] = (data[i] * a) / 255; data[i + 1] = (data[i + 1] * a) / 255; data[i + 2] = (data[i + 2] * a) / 255;
  }
  const run = (start: number, step: number, count: number) => {
    for (let i = 0, p = start; i < count; i++, p += step) for (let c = 0; c < 4; c++) line[i * 4 + c] = data[p + c];
    blurLine(line, spare, count, r, part);
    for (let i = 0, p = start; i < count; i++, p += step) for (let c = 0; c < 4; c++) data[p + c] = line[i * 4 + c];
  };
  for (let y = 0; y < height; y++) run(y * width * 4, 4, width);
  for (let x = 0; x < width; x++) run(x * 4, width * 4, height);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255 || a === 0) continue;
    data[i] = (data[i] * 255) / a; data[i + 1] = (data[i + 1] * 255) / a; data[i + 2] = (data[i + 2] * 255) / a;
  }
}

/**
 * Draws a picture at x, y, w, h, blurred by `sigma` pixels (as CSS `blur()` counts them).
 * Its edges spread outwards; with `solid` they stay in place and as solid as they were.
 */
export function drawBlurred(ctx: Ctx, src: CanvasImageSource, x: number, y: number, w: number, h: number, sigma: number, solid = false) {
  if (sigma < 0.05) { drawPicture(ctx, src, x, y, w, h); return; }
  const pad = solid ? 0 : Math.ceil(sigma * 3), fullW = w + 2 * pad, fullH = h + 2 * pad;
  const k = Math.min(1, SHARPEST / sigma, Math.sqrt(MAX_WORK / (fullW * fullH)));
  const c = newCanvas(Math.max(1, Math.round(fullW * k)), Math.max(1, Math.round(fullH * k)));
  const kx = c.width / fullW, ky = c.height / fullH;
  const g = c.getContext('2d', { willReadFrequently: true }) as Ctx;
  // Where a page reads nothing but noise, the browser has to do it.
  const own = reads() !== 'noise';
  if (!own) g.filter = `blur(${sigma * k}px)`;
  drawPicture(g, src, pad * kx, pad * ky, w * kx, h * ky);
  if (own) {
    const pixels = g.getImageData(0, 0, c.width, c.height);
    blurPixels(pixels, sigma * k);
    g.putImageData(pixels, 0, 0);
  }
  const quality = ctx.imageSmoothingQuality;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, x - pad, y - pad, fullW, fullH);
  ctx.imageSmoothingQuality = quality;
}
