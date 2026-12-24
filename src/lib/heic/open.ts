// Opens a photo of an iPhone (HEIC) with the decoder for films that the device has anyway, and hands it back as a PNG. For workers: a large one takes a second.
import { pngOf, WIDEST, wayOf, type Pixels, type Planes } from './png';
import { asFilm, codecOf, readHeif, Unread, type Coded, type Layer } from './read';

/** Why it was not opened: this browser cannot, the file is damaged or of another kind, or it is too large. */
export type Why = 'browser' | 'file' | 'large';

/** The most pixels that are opened: with more of them the page would run out of memory. */
const MOST = 110e6;
/** What a decoder says is one format or another: light and color apart, color in planes of its own or in one, with more than 8 bits or not. */
const FORMAT = /^(I4(20|22|44)|NV12)(P1[02])?$/;
/** As a decoder calls them. The last is newer than what TypeScript knows. */
const MATRIX: Record<number, string> = { 0: 'rgb', 1: 'bt709', 9: 'bt2020-ncl' };

/** This device has no decoder for it. */
class Cannot extends Error {}

/** At some widths, such as 480 and 1080, WebKit on Linux takes the rows of a frame to be shorter than they are, and hands out a torn picture without a word. */
const TEARS = /AppleWebKit(?!.* Chrom)/.test(navigator.userAgent);
/**
 * Whether the rows of a frame are as long as it says. If they are longer, what belongs below a pixel is found that much further on, also where this is beyond the
 * end of the next row. A photo of slanted stripes looks much the same, but not there. Nothing when there is too little to see in it to tell.
 */
function inPlace(light: (at: number) => number, row: number, wide: number, high: number): boolean | null {
  const some = Array.from({ length: 24 }, (_, i) => Math.floor(((i + 0.5) / 24) * (high - 2)) * row).filter((at) => {
    let middle = 0, sum = 0;
    for (let x = 0; x < wide; x++) middle += light(at + x) / wide;
    for (let x = 0; x < wide; x++) sum += Math.abs(light(at + x) - middle);
    return sum / wide >= 3;
  });
  if (some.length < 4) return null;
  /** How far these pixels are from those below them, if a row were so much longer. */
  const apart = (more: number, from: number, to: number) => {
    let sum = 0;
    for (const at of some) for (let x = from; x < to; x++) sum += Math.abs(light(at + x) - light(at + x + row + more));
    return sum / some.length / Math.max(1, to - from);
  };
  const third = apart(0, 0, wide) / 3;
  // They begin at a multiple of 16, or of more.
  for (let more = 16 - (row % 16); more < Math.min(row / 2, 512); more += 16) { const end = Math.min(wide, row - more); if (apart(more, 0, end) < third && apart(more, end, wide) < third) return false; }
  return true;
}

/** The squares of a layer put together. */
async function open(layer: Layer): Promise<Planes | Pixels> {
  if (typeof VideoDecoder === 'undefined') throw new Cannot();
  const [{ kind, width, height, setup }] = layer.tiles;
  const configOf = (s: Uint8Array): VideoDecoderConfig => ({
    codec: codecOf({ kind, setup: s }), description: s.slice(), codedWidth: width, codedHeight: height,
    // Only for frames that have to be drawn: their colors stay the numbers they are, and what they mean is said in the PNG.
    colorSpace: { primaries: 'bt709', transfer: 'iec61966-2-1', matrix: (MATRIX[layer.matrix] ?? 'smpte170m') as VideoMatrixCoefficients, fullRange: layer.full },
  });
  let can = false;
  // Some open a film and not a photo, and some say they can and then do not.
  for (const as of kind === 'hvc1' ? [(s: Uint8Array) => s, asFilm] : [(s: Uint8Array) => s]) {
    const first = as(setup);
    if (!first || !(await VideoDecoder.isConfigSupported(configOf(first)).catch(() => null))?.supported) continue;
    can = true;
    try { return await decoded(layer, (s) => configOf(as(s) ?? s)); } catch (e) { if (e instanceof RangeError) throw e; }
  }
  throw can ? new Unread('A square of the picture is damaged') : new Cannot();
}

async function decoded({ tiles, columns }: Layer, configOf: (setup: Uint8Array) => VideoDecoderConfig): Promise<Planes | Pixels> {
  const [{ width: w, height: h }] = tiles, width = columns * w, height = (tiles.length / columns) * h;
  let planes: Planes | null = null, ink: OffscreenCanvasRenderingContext2D | null = null, sure = !TEARS;
  const take = async (frame: VideoFrame) => {
    try {
      const i = Math.round(frame.timestamp / 1000), x0 = (i % columns) * w, y0 = Math.floor(i / columns) * h, is = FORMAT.exec(frame.format ?? '');
      if (!is) { ink ??= new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!; ink.drawImage(frame, x0, y0, w, h); return; }
      const across = is[2] !== '44', down = across && is[2] !== '22', deep = is[3] ? Number(is[3].slice(1)) - 8 : 0, cw = across ? (width + 1) >> 1 : width, ch = down ? (height + 1) >> 1 : height;
      planes ??= { is: 'yuv', width, y: new Uint8Array(width * height), u: new Uint8Array(cw * ch), v: new Uint8Array(cw * ch), half: [across, down] };
      const data = new Uint8Array(frame.allocationSize()), at = await frame.copyTo(data), rect = frame.visibleRect ?? { width: w, height: h }, wide = Math.min(w, rect.width), high = Math.min(h, rect.height), cx = across ? x0 >> 1 : x0, cy = down ? y0 >> 1 : y0, cwide = across ? (wide + 1) >> 1 : wide, chigh = down ? (high + 1) >> 1 : high;
      const put = (to: Uint8Array, long: number, x: number, y: number, many: number, rows: number, { offset, stride }: PlaneLayout, step = 1, first = 0) => {
        for (let r = 0; r < rows; r++) {
          let from = offset + r * stride, p = (y + r) * long + x;
          if (deep) { from += first * 2; for (const end = p + many; p < end; from += step * 2) to[p++] = Math.min(255, (data[from] + data[from + 1] * 256 + (1 << (deep - 1))) >> deep); }
          else if (step > 1) { from += first; for (const end = p + many; p < end; from += step) to[p++] = data[from]; }
          else to.set(data.subarray(from, from + many), p);
        }
      };
      if (!sure) {
        const { offset, stride } = at[0], good = inPlace(deep ? (p) => data[offset + p * 2 + 1] * 256 + data[offset + p * 2] >> deep : (p) => data[offset + p], deep ? stride / 2 : stride, wide, high);
        if (good === false) throw new Error('Its rows are longer than it says');
        sure = !!good;
      }
      put(planes.y, width, x0, y0, wide, high, at[0]);
      put(planes.u, cw, cx, cy, cwide, chigh, at[1], at[2] ? 1 : 2);
      put(planes.v, cw, cx, cy, cwide, chigh, at[2] ?? at[1], at[2] ? 1 : 2, at[2] ? 0 : 1);
    } finally { frame.close(); }
  };

  const taken: Promise<void>[] = [], decoder = new VideoDecoder({ output: (frame) => { taken.push(take(frame)); }, error: () => {} });
  try {
    let now: Coded['setup'] | null = null;
    tiles.forEach((t, i) => {
      if (!now || t.setup.length !== now.length || t.setup.some((v, k) => v !== now![k])) decoder.configure(configOf(now = t.setup));
      decoder.decode(new EncodedVideoChunk({ type: 'key', timestamp: i * 1000, duration: 1000, data: t.data }));
    });
    await decoder.flush();
    await Promise.all(taken);
  } finally { if (decoder.state !== 'closed') decoder.close(); }
  if (taken.length < tiles.length || (planes && ink)) throw new Error('Some squares did not come, or not all in one way');
  return planes ?? { is: 'rgba', width, data: (ink as unknown as OffscreenCanvasRenderingContext2D).getImageData(0, 0, width, height).data };
}

export async function heicToPng(file: Uint8Array): Promise<{ png: Blob } | { why: Why }> {
  try {
    const heif = readHeif(file), way = wayOf(heif), [{ width, height }] = heif.tiles;
    if (Math.max(way.width, way.height) > WIDEST || heif.tiles.length * width * height > MOST) return { why: 'large' };
    const picture = await open(heif);
    let see: Uint8Array | null = null;
    if (heif.alpha && heif.alpha.width === heif.width && heif.alpha.height === heif.height) {
      const a = await open(heif.alpha), { width, height, full } = heif.alpha;
      see = new Uint8Array(width * height);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const v = a.is === 'yuv' ? a.y[y * a.width + x] : a.data[(y * a.width + x) * 4]; see[y * width + x] = full || a.is !== 'yuv' ? v : Math.max(0, Math.min(255, ((v - 16) * 255) / 219)); }
    }
    return { png: new Blob([pngOf(heif, picture, see)], { type: 'image/png' }) };
  } catch (e) { return { why: e instanceof Cannot ? 'browser' : e instanceof RangeError ? 'large' : 'file' }; }
}
