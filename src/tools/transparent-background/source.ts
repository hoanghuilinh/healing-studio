// The pixels of a picture that somebody brought: not more of them than a device can take.
import { drawPicture, isDrawing, newCanvas } from '@/lib/draw-picture';
import { mustRead } from '@/lib/reads';
import type { Source } from './bench';

/** Taking a background out needs some 25 bytes for each pixel, and a phone has less room. */
const most = () => (matchMedia('(pointer: coarse)').matches ? 6e6 : 12e6);

/** `drawing`: an SVG, which is as sharp at any size. */
export function sourceOf(image: HTMLImageElement, drawing: boolean): Source {
  const { naturalWidth: w, naturalHeight: h } = image, long = Math.max(w, h), k = Math.min(drawing ? Math.max(1, 2048 / long) : 1, 4096 / long, Math.sqrt(most() / (w * h)));
  const width = Math.max(1, Math.round(w * k)), height = Math.max(1, Math.round(h * k));
  if (drawing) isDrawing(image);
  return {
    width, height,
    read: (longest) => {
      mustRead();
      const s = Math.min(1, longest / Math.max(width, height)), W = Math.max(1, Math.round(width * s)), H = Math.max(1, Math.round(height * s)), g = newCanvas(W, H).getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
      drawPicture(g, image, 0, 0, W, H);
      return { width: W, height: H, data: g.getImageData(0, 0, W, H).data };
    },
  };
}
