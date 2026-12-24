// A code out of a picture, drawn anew, and the picture itself, laid flat, to hold the two against each other. Pure arithmetic, for a
// worker and for a test.
import type { Code } from './encode';
import type { Facts } from './facts';
import { mapOf, put, type Pixels } from './read';
import { ROOM, drawnAnew, type Traced } from './traced';

/** No finer than the picture is, so that it looks as good as it is and no worse. */
const LEAST = 240, MOST = 900;
function flatOf({ data, width, height }: Pixels, corners: Facts['corners'], size: number, each: number): Traced['flat'] {
  const wide = size + ROOM * 2, side = Math.min(MOST, Math.max(LEAST, Math.round(each * wide))), out = new Uint8ClampedArray(side * side * 4), map = mapOf([[0, 0], [size, 0], [size, size], [0, size]], corners)!;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const [px, py] = put(map, ((x + 0.5) / side) * wide - ROOM, ((y + 0.5) / side) * wide - ROOM);
    // Beyond the edge of the picture there is nothing.
    if (px < 0 || py < 0 || px >= width || py >= height) continue;
    // Between four pixels, by how near each is.
    const u = Math.min(width - 1, Math.max(0, px - 0.5)), v = Math.min(height - 1, Math.max(0, py - 0.5)), a = Math.floor(u), b = Math.floor(v), c = Math.min(width - 1, a + 1), d = Math.min(height - 1, b + 1), s = u - a, t = v - b, at = (y * side + x) * 4;
    for (let k = 0; k < 4; k++) out[at + k] = (data[(b * width + a) * 4 + k] * (1 - s) + data[(b * width + c) * 4 + k] * s) * (1 - t) + (data[(d * width + a) * 4 + k] * (1 - s) + data[(d * width + c) * 4 + k] * s) * t;
  }
  return { side, data: out };
}
export const tracedOf = (pixels: Pixels, code: Pick<Code, 'size' | 'dark'>, { corners, each, off, marks, mirrored }: Facts): Traced => ({ ...drawnAnew(code), mended: marks.hidden.reduce((sum, m) => sum + m.off.length, off.length), mirrored, flat: flatOf(pixels, corners, code.size, each) });
