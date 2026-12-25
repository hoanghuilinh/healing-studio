// A code as a PDF or an EPS, as wide as it is on paper: the shapes of the SVG once more, one color upon the other.
// It comes with the first one of them.
import { lineAt } from '../../lib/blend';
import { drawPicture, newCanvas } from '../../lib/draw-picture';
import { mustRead } from '../../lib/reads';
import { epsOf, pdfOf, type Bitmap, type Layer, type Page } from '../../lib/print-files';
import type { LoadedImage } from '../../lib/upload';
import { REACH, inksOf, sideOf, signInk, type Drawn } from './drawing';
import type { Settings } from './settings';
import { signOf } from './signs';
import { placesOf, plate } from './svg';

/** The most pixels on a side that a picture in the middle takes along: enough for ten centimeters. */
const LARGEST = 1200;
function pixelsOf({ image, width, height, svg }: LoadedImage): Omit<Bitmap, 'box'> {
  mustRead();
  // A drawing can be drawn at any size.
  const k = LARGEST / Math.max(width, height, svg ? 0 : LARGEST), w = Math.max(1, Math.round(width * k)), h = Math.max(1, Math.round(height * k)), g = newCanvas(w, h).getContext('2d') as CanvasRenderingContext2D;
  drawPicture(g, image, 0, 0, w, h);
  const { data } = g.getImageData(0, 0, w, h), alpha = data.filter((_, i) => i % 4 === 3);
  return { width: w, height: h, rgb: Uint8Array.from(data.filter((_, i) => i % 4 !== 3)), ...(alpha.some((a) => a < 250) && { alpha: Uint8Array.from(alpha) }) };
}
/** An EPS has no place for a picture: only for a code without one. */
export const printFile = (d: Drawn, set: Settings, format: 'pdf' | 'eps', cm: number, title: string, own?: LoadedImage | null): Promise<Blob> | Blob =>
  (format === 'pdf' ? pdfOf : epsOf)(pageOf(d, set, cm, title, own ? pixelsOf(own) : undefined));

/** `own`: a picture for the middle, as its pixels. */
export function pageOf(d: Drawn, set: Settings, cm: number, title: string, own?: Omit<Bitmap, 'box'>): Page {
  const { size } = d.code, side = sideOf(d, set), inks = inksOf(set), { margin } = set, at = [margin, margin, 1] as const, mid = size / 2, layers: Layer[] = [];
  const fill = inks.length < 2 ? inks[0] : set.blend === 'linear' ? { inks, line: lineAt(set.angle, size) } : { inks, round: [mid, mid, size * REACH] };
  if (!set.clear) layers.push({ d: `M0 0h${side}v${side}H0z`, fill: set.ground, alpha: set.veil });
  layers.push({ d: d.body, fill, at }, { d: d.marks, fill: set.marks ?? fill, at });
  const places = placesOf(d, set, own ? own.width / own.height : 1);
  if (places) {
    const { plate: behind, thing: t } = places;
    if (behind) layers.push({ d: plate(behind), fill: set.badge!, at });
    if (own) layers.push({ d: t.r > 0 ? plate(t) : '', fill: { ...own, box: [t.x, t.y, t.w, t.h] }, at });
    else for (const one of signOf(set.sign) ?? []) layers.push({ d: one, fill: signInk(set), even: true, at: [margin + t.x, margin + t.y, t.w / 18] });
  }
  return { width: side, height: side, cm, title, layers };
}
