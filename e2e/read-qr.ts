import type { Page } from '@playwright/test';
import jsQR from 'jsqr';

// What another program reads in a picture of a QR code. The reader is jsQR, which shares nothing with the tool.

/** A picture made `side` pixels wide, each the mean of what it covers. */
function resized(data: Uint8ClampedArray, w: number, h: number, side: number, high: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(side * high * 4).fill(255);
  // Which rows (or columns) of the picture a new pixel covers, and how much of each.
  const covers = (from: number, to: number) => Array.from({ length: to }, (_, i) => {
    const k = from / to, start = i * k, end = Math.min(from, start + k), all: [number, number][] = [];
    for (let p = Math.floor(start); p < end - 1e-9; p++) all.push([p, Math.min(end, p + 1) - Math.max(start, p)]);
    return all;
  });
  const across = covers(w, side), down = covers(h, high);
  for (let y = 0; y < high; y++) for (let x = 0; x < side; x++) for (let c = 0; c < 3; c++) {
    let sum = 0, all = 0;
    for (const [py, tall] of down[y]) for (const [px, wide] of across[x]) { sum += data[(py * w + px) * 4 + c] * tall * wide; all += tall * wide; }
    out[(y * side + x) * 4 + c] = sum / all;
  }
  return out;
}
/** What the reader finds in a picture. It moves away until it reads, as people do with a phone: close up it sees dots, not squares. */
export function readPixels(data: Uint8ClampedArray, w: number, h = w): string | null {
  for (let side = w; side > 60; side = Math.round(side * 0.93)) {
    const high = Math.round((h * side) / w), read = jsQR(side === w ? data : resized(data, w, h, side, high), side, high)?.data;
    if (read) return read;
  }
  return null;
}
/** A file opened by the browser as a picture `px` wide (its own width without it): the size of the file, and the pixels on white. */
export async function pixelsIn(page: Page, data: Buffer, mime: string, px = 0) {
  const { w, h, wide, bytes } = await page.evaluate(async ([b64, type, px]) => {
    const img = new Image(); img.src = `data:${type};base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'), w = c.width = Number(px) || img.naturalWidth, h = c.height = Math.round((w * img.naturalHeight) / img.naturalWidth), g = c.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h);
    const { data } = g.getImageData(0, 0, w, h);
    let s = ''; for (let k = 0; k < data.length; k += 0x8000) s += String.fromCharCode(...data.subarray(k, k + 0x8000));
    return { w: img.naturalWidth, h: img.naturalHeight, wide: w, bytes: btoa(s) };
  }, [data.toString('base64'), mime, String(px)] as const);
  const all = new Uint8ClampedArray(Buffer.from(bytes, 'base64'));
  return { w, h, data: all, width: wide, height: all.length / 4 / wide };
}
/** What it reads in a file, and the size of the file. */
export async function readFile(page: Page, file: Buffer, mime: string, px = 0) {
  const { w, h, data, width, height } = await pixelsIn(page, file, mime, px);
  return { w, h, says: readPixels(data, width, height) };
}
