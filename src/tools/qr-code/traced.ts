// A code out of a picture, drawn anew: the very same squares, each where it belongs. For the page; what a worker makes of a picture
// comes from trace.ts, as that brings the reader along.
import { shapesOf } from './drawing';
import type { Code } from './encode';
import { LOOKS } from './looks';

/** The room around it that goes along, in squares: as much as the standard asks for. */
export const ROOM = 4;
export interface Traced {
  /** Its squares and its corner marks, as paths. */
  body: string;
  marks: string;
  /** Squares that looked like something else in the picture and are right now. */
  mended: number;
  /** It was, in the picture. */
  mirrored: boolean;
  /** The code in the picture as if it were seen from straight above, with the room around it: a square of so many pixels, or a file. */
  flat: string | { side: number; data: Uint8ClampedArray<ArrayBuffer> };
}
const PLAIN = LOOKS[0].set;
export const drawnAnew = ({ size, dark }: Pick<Code, 'size' | 'dark'>) => shapesOf(size, (x, y) => dark[y * size + x] === 1, PLAIN);
