// The part of a picture that lies behind a code, as a scanner sees it. Comes with the first picture somebody opens.
import { drawPicture, newCanvas } from '@/lib/draw-picture';
import { mustRead } from '@/lib/reads';
import type { LoadedImage } from '@/lib/upload';
import { PER, seenIn, type Behind } from './behind';

/** `squares`: how many of them the code is wide, with the room around it. `stage` is as wide for its height as the box that the picture fills, and the code takes `part` of that height. */
export function seenBehind({ image, width, height }: LoadedImage, squares: number, stage: number, part: number): Behind {
  mustRead();
  const side = squares * PER, tall = Math.min(height, width / stage), wide = tall * part, c = newCanvas(side, side) as HTMLCanvasElement, g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, side, side);
  drawPicture(g, image, 0, 0, side, side, [(width - wide) / 2, (height - wide) / 2, wide, wide]);
  return seenIn(g.getImageData(0, 0, side, side).data, side);
}
