import { readHeif } from '../../lib/heic/read';
import type { Opened } from './press';
import { asScreen } from './profile';
import { small } from './strong';

// Pictures for HDR screens. Camera programs save them as AVIF, and the numbers in there are light: up to 10,000 nits, where white paper on a screen has 203. Chrome and
// Safari bring that down to what every screen can show. Firefox takes the largest number for white, and draws them nearly black.

/** White paper, in nits. */
const PAPER = 203;
/** How much light each number from 0 to 255 is (SMPTE ST 2084, called PQ). 1 is white paper. */
const LIGHT = Float64Array.from({ length: 256 }, (_, i) => { const p = (i / 255) ** (32 / 2523); return ((Math.max(0, p - 0.8359375) / (18.8515625 - 18.6875 * p)) ** (8192 / 1305) * 10000) / PAPER; });
/** From the light of wide colors (9: BT.2020, 12: P3) to that of sRGB. */
const TO: Record<number, number[]> = { 9: [1.660491, -0.587641, -0.07285, -0.12455, 1.1329, -0.008349, -0.018151, -0.100579, 1.11873], 12: [1.22494, -0.22494, 0, -0.042057, 1.042057, 0, -0.019638, -0.078636, 1.098274] };
/** Light that a screen shows as such a number, for its root in 1,023 steps: there are more for what is dark. */
const NUMBER = Uint8ClampedArray.from({ length: 1024 }, (_, i) => { const l = (i / 1023) ** 2; return (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055) * 255; });
/** From here on, 1,000 nits, everything is white; and how sharp the bend up to there is. */
const END = 1000 / PAPER, BEND = END - 2.3;
/** How much of its light something keeps. White paper and all that is darker keep half. From there it goes on in an even bend (the curve for reference white in SMPTE ST 2094-50, and that of Chrome). */
const keeps = (l: number) => { if (l <= 1) return 0.5; if (l >= END) return 1 / l; const t = (Math.sqrt(1.69 + 4 * BEND * (l - 1)) - 1.3) / (2 * BEND); return (0.5 + 0.65 * t - 0.15 * t * t) / l; };
/** Numbers of light turned into those of every screen, where they stand. */
export function toned(data: Uint8ClampedArray, primaries: number): Uint8ClampedArray {
  const m = TO[primaries] ?? [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (let i = 0; i < data.length; i += 4) {
    const r = LIGHT[data[i]], g = LIGHT[data[i + 1]], b = LIGHT[data[i + 2]], k = keeps(Math.max(r, g, b));
    for (let c = 0; c < 3; c++) data[i + c] = NUMBER[Math.round(Math.sqrt(Math.min(1, Math.max(0, (m[c * 3] * r + m[c * 3 + 1] * g + m[c * 3 + 2] * b) * k))) * 1023)];
  }
  return data;
}

/** Opens such a picture. Null when it is none, or when this browser does it right. */
export async function openBright(file: Uint8Array): Promise<Opened | null> {
  const { transfer, primaries, icc, numbers } = readHeif(file);
  if (transfer !== 16 || icc || !numbers) return null;
  const bare = new Blob([asScreen(file, numbers)]), [theirs, raw] = await Promise.all([small(new Blob([file as Uint8Array<ArrayBuffer>])), small(bare)]);
  const sum = (d: Uint8ClampedArray, from?: Uint8ClampedArray) => d.reduce((n, v, i) => (i % 4 === 3 ? n : n + Math.abs(v - (from ? from[i] : 0))), 0) / d.length, own = toned(raw.slice(), primaries);
  // It is nearly black, or the numbers are taken for those of a screen, and it is gray. Two that both do it right are not quite alike either.
  if (sum(theirs) > sum(own) / 2 && sum(theirs, raw) > 2) return null;
  const p = await createImageBitmap(bare), { width, height } = p, c = new OffscreenCanvas(width, height), g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(p, 0, 0);
  p.close();
  for (let y = 0; y < height; y += 256) { const part = g.getImageData(0, y, width, Math.min(256, height - y)); toned(part.data, primaries); g.putImageData(part, 0, y); }
  return { bitmap: await createImageBitmap(c), dark: true };
}
