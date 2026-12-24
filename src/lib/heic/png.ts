// A picture out of its planes of light and color, turned and cut, as a PNG with its color profile. Nothing in it is packed: it is made and opened in a moment,
// and stays in the memory of the page. Whatever opens a PNG then does with its colors what it does with those of every other photo.
import type { Heif, Step } from './read';

/** Light, and blue and red against it, of the squares put together. `half`: one number of color for two pixels, across and down. */
export interface Planes { is: 'yuv'; width: number; y: Uint8Array; u: Uint8Array; v: Uint8Array; half: [boolean, boolean] }
/** Four numbers for each pixel: what a decoder gives that does not hand out more than the picture. */
export interface Pixels { is: 'rgba'; width: number; data: Uint8Array | Uint8ClampedArray }

/** Where the pixel (x, y) goes: to (xx·x + xy·y + x0, yx·x + yy·y + y0). */
interface Way { xx: number; xy: number; x0: number; yx: number; yy: number; y0: number; width: number; height: number }
export function wayOf({ width, height, steps }: { width: number; height: number; steps: Step[] }): Way {
  let w: Way = { xx: 1, xy: 0, x0: 0, yx: 0, yy: 1, y0: 0, width, height };
  for (const s of steps) {
    if ('turn' in s) for (let i = 0; i < s.turn; i++) w = { xx: w.yx, xy: w.yy, x0: w.y0, yx: -w.xx, yy: -w.xy, y0: w.width - 1 - w.x0, width: w.height, height: w.width };
    else if ('mirror' in s) w = s.mirror === 'left' ? { ...w, xx: -w.xx, xy: -w.xy, x0: w.width - 1 - w.x0 } : { ...w, yx: -w.yx, yy: -w.yy, y0: w.height - 1 - w.y0 };
    else w = { ...w, x0: w.x0 - s.x, y0: w.y0 - s.y, width: s.width, height: s.height };
  }
  return w;
}

/** How much red and blue are in light. */
const LIGHT: Record<number, [red: number, blue: number]> = { 1: [0.2126, 0.0722], 9: [0.2627, 0.0593], 10: [0.2627, 0.0593] };

/** One row after the other, as red, green and blue. */
function rowsOf(p: Planes | Pixels, { width, height, full, matrix }: Pick<Heif, 'width' | 'height' | 'full' | 'matrix'>): (y: number, out: Uint8ClampedArray) => void {
  if (p.is === 'rgba') return (y, out) => { for (let x = 0, at = y * p.width * 4, to = 0; x < width; x++, at += 4) { out[to++] = p.data[at]; out[to++] = p.data[at + 1]; out[to++] = p.data[at + 2]; } };
  const { y: light, u, v, width: long, half: [across, down] } = p, [red, blue] = LIGHT[matrix] ?? [0.299, 0.114], green = 1 - red - blue;
  // In whole numbers, 65,536 times as large; the colors come 16 times as large already.
  const wide = (full ? 1 : 255 / 224) * 4096, vr = Math.round(2 * (1 - red) * wide), ub = Math.round(2 * (1 - blue) * wide), ug = Math.round((2 * blue * (1 - blue) / green) * wide), vg = Math.round((2 * red * (1 - red) / green) * wide);
  const lights = Int32Array.from({ length: 256 }, (_, i) => Math.round((full ? i : ((i - 16) * 255) / 219) * 65536) + 32768);
  // These are green, blue and red already.
  if (matrix === 0) return (y, out) => { for (let x = 0, at = y * long, to = 0; x < width; x++, at++) { out[to++] = lights[v[at]] >> 16; out[to++] = lights[light[at]] >> 16; out[to++] = lights[u[at]] >> 16; } };
  const cw = across ? (long + 1) >> 1 : long, last = across ? ((width + 1) >> 1) - 1 : width - 1, low = down ? ((height + 1) >> 1) - 1 : height - 1, us = new Int32Array(last + 1), vs = new Int32Array(last + 1);
  return (y, out) => {
    // A number of color belongs to the middle of its two or four pixels: in between it is a bit of each neighbor.
    const near = (down ? y >> 1 : y) * cw, far = (down ? Math.min(low, Math.max(0, (y >> 1) + (y & 1 ? 1 : -1))) : y) * cw;
    for (let i = 0; i <= last; i++) { us[i] = 3 * u[near + i] + u[far + i] - 512; vs[i] = 3 * v[near + i] + v[far + i] - 512; }
    for (let x = 0, at = y * long, to = 0; x < width; x++) {
      const i = across ? x >> 1 : x, j = across ? (x & 1 ? (i < last ? i + 1 : i) : i ? i - 1 : 0) : i, cu = 3 * us[i] + us[j], cv = 3 * vs[i] + vs[j], l = lights[light[at++]];
      out[to++] = (l + vr * cv) >> 16;
      out[to++] = (l - ug * cu - vg * cv) >> 16;
      out[to++] = (l + ub * cu) >> 16;
    }
  };
}

let tables: Int32Array[] | null = null;
/** The check that a PNG has of each of its pieces, four bytes at a time. */
function check(b: Uint8Array, from: number, to: number): number {
  if (!tables) {
    tables = Array.from({ length: 4 }, () => new Int32Array(256));
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tables[0][n] = c; }
    for (let n = 0; n < 256; n++) for (let t = 1; t < 4; t++) tables[t][n] = tables[0][tables[t - 1][n] & 255] ^ (tables[t - 1][n] >>> 8);
  }
  const [a, d, e, f] = tables;
  let c = -1, i = from;
  for (; i + 4 <= to; i += 4) { c ^= b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24); c = f[c & 255] ^ e[(c >>> 8) & 255] ^ d[(c >>> 16) & 255] ^ a[c >>> 24]; }
  for (; i < to; i++) c = a[(c ^ b[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
const words = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
/** Bytes as they are, in the pieces that a ZIP allows: up to 65,535 bytes, each with five in front. */
function unpacked(data: Uint8Array): Uint8Array {
  const many = Math.max(1, Math.ceil(data.length / 65535)), out = new Uint8Array(2 + many * 5 + data.length + 4), v = new DataView(out.buffer);
  out.set([0x78, 1]);
  let a = 1, b = 0, at = 2;
  for (let i = 0; i < many; i++) { const part = data.subarray(i * 65535, (i + 1) * 65535); out[at] = i === many - 1 ? 1 : 0; v.setUint16(at + 1, part.length, true); v.setUint16(at + 3, ~part.length & 0xffff, true); out.set(part, at + 5); at += 5 + part.length; }
  for (const n of data) { a = (a + n) % 65521; b = (b + a) % 65521; }
  v.setUint32(at, ((b << 16) | a) >>> 0);
  return out;
}

/** The widest a PNG can be here: a row has to fit into one piece. */
export const WIDEST = 16383;
export function pngOf(heif: Heif, planes: Planes | Pixels, see?: Uint8Array | null): Uint8Array<ArrayBuffer> {
  const way = wayOf(heif), { width, height } = way, each = see ? 4 : 3, row = 1 + width * each, stride = row + 5;
  const beside: [string, Uint8Array][] = [];
  if (heif.icc) beside.push(['iCCP', unpackedWith('icc\0\0', heif.icc)]);
  // No profile, and not the colors of every screen: by their numbers, and for those who do not know these, by where they lie.
  else if (heif.primaries === 12 || heif.primaries === 9 || heif.transfer === 16 || heif.transfer === 18) beside.push(['cICP', Uint8Array.of(heif.primaries, heif.transfer === 2 ? 13 : heif.transfer, 0, 1)]);
  const long = 2 + stride * height + 4, size = 8 + 25 + beside.reduce((n, [, d]) => n + 12 + d.length, 0) + 12 + long + 12, out = new Uint8Array(size), v = new DataView(out.buffer);
  let at = 8;
  const piece = (type: string, long: number, fill: (at: number) => void) => { v.setUint32(at, long); out.set(words(type), at + 4); fill(at + 8); v.setUint32(at + 8 + long, check(out, at + 4, at + 8 + long)); at += 12 + long; };
  out.set([137, 80, 78, 71, 13, 10, 26, 10]);
  piece('IHDR', 13, (at) => { v.setUint32(at, width); v.setUint32(at + 4, height); out.set([8, see ? 6 : 2, 0, 0, 0], at + 8); });
  for (const [type, data] of beside) piece(type, data.length, (at) => out.set(data, at));
  piece('IDAT', long, (start) => {
    out.set([0x78, 1], start);
    const first = start + 2;
    for (let y = 0; y < height; y++) out.set([y === height - 1 ? 1 : 0, row & 255, row >> 8, ~row & 255, (~row >> 8) & 255], first + y * stride);
    // The part of the picture that is left after it is cut, from corner to corner.
    const back = (x: number, y: number) => { const dx = x - way.x0, dy = y - way.y0; return way.xx ? [dx * way.xx, dy * way.yy] : [dy * way.yx, dx * way.xy]; }, [ax, ay] = back(0, 0), [bx, by] = back(width - 1, height - 1);
    const left = Math.min(ax, bx), right = Math.max(ax, bx), top = Math.min(ay, by), bottom = Math.max(ay, by), line = new Uint8ClampedArray(heif.width * 3), read = rowsOf(planes, heif), step = way.yx * stride + way.xx * each;
    for (let y = top; y <= bottom; y++) {
      read(y, line);
      let to = first + 6 + (way.yx * left + way.yy * y + way.y0) * stride + (way.xx * left + way.xy * y + way.x0) * each;
      if (step === 3) { out.set(line.subarray(left * 3, (right + 1) * 3), to); continue; }
      for (let x = left, i = left * 3; x <= right; x++, i += 3, to += step) {
        out[to] = line[i]; out[to + 1] = line[i + 1]; out[to + 2] = line[i + 2];
        if (!see) continue;
        const a = (out[to + 3] = see[y * heif.width + x]);
        if (heif.times && a && a < 255) for (let c = 0; c < 3; c++) out[to + c] = Math.min(255, Math.round((out[to + c] * 255) / a));
      }
    }
    let a = 1, b = 0;
    for (let y = 0; y < height; y++) for (let i = first + y * stride + 5, end = i + row; i < end;) { for (const stop = Math.min(end, i + 3800); i < stop; i++) { a += out[i]; b += a; } a %= 65521; b %= 65521; }
    v.setUint32(start + long - 4, ((b << 16) | a) >>> 0);
  });
  piece('IEND', 0, () => {});
  return out;
}
function unpackedWith(name: string, data: Uint8Array) { const zip = unpacked(data), out = new Uint8Array(name.length + zip.length); out.set(words(name)); out.set(zip, name.length); return out; }
