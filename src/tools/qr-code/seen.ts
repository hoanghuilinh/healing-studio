// What the camera of a phone gets of a code: no more than so many pixels for each square, each as light as what falls on it on average.
// Worked out by arithmetic and written as a small picture, so that the server and the browser show the same.
import type { Drawing } from './drawing';

/** 0 is black, 15 white. `many` by `many` pixels around the upper left corner of the code, a little turned, as nobody holds a phone quite straight. */
export function seenBy({ code: { size, dark } }: Drawing, margin: number, each: number, many: number): Uint8Array {
  const out = new Uint8Array(many * many), turn = 0.09, cos = Math.cos(turn), sin = Math.sin(turn), from = many * 0.2, fine = 6;
  // The lens spreads what falls on a pixel a little over its neighbors.
  const at = Array.from({ length: fine }, (_, i) => ((i + 0.5) / fine - 0.5) * 1.7 + 0.5);
  for (let y = 0; y < many; y++) for (let x = 0; x < many; x++) {
    let light = 0;
    for (const b of at) for (const a of at) {
      const px = (x + a - from) / each, py = (y + b - from) / each, u = Math.floor(px * cos + py * sin), v = Math.floor(py * cos - px * sin), inside = u >= 0 && v >= 0 && u < size && v < size;
      // Around the white of the code comes the wall.
      light += inside ? 1 - dark[v * size + u] : Math.max(-u, -v, u - size + 1, v - size + 1) > margin ? 0.72 : 1;
    }
    out[y * many + x] = Math.round((0.06 + (light / (fine * fine)) * 0.9) * 15);
  }
  return out;
}

/** Sixteen grays as a picture that every browser opens (a BMP), two pixels to a byte: about 1 KB for 36 by 36. */
export function grayUrl(gray: Uint8Array, wide: number): string {
  const high = gray.length / wide, row = Math.ceil(wide / 8) * 4, start = 14 + 40 + 64, file = new Uint8Array(start + row * high), v = new DataView(file.buffer);
  file.set([0x42, 0x4d]);
  for (const [at, value] of [[2, file.length], [10, start], [14, 40], [18, wide], [22, high]]) v.setUint32(at, value, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 4, true);
  for (let i = 0; i < 16; i++) file.fill(i * 17, 54 + i * 4, 57 + i * 4);
  // From the last row up, as the format has it.
  gray.forEach((g, i) => { const x = i % wide; file[start + (high - 1 - Math.floor(i / wide)) * row + (x >> 1)] |= x & 1 ? g : g << 4; });
  return `data:image/bmp;base64,${btoa(String.fromCharCode(...file))}`;
}
