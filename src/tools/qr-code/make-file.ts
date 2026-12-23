// The code, or the card around it, as a file. What writes it comes with the first one.
import type { LoadedImage } from '@/lib/upload';
import type { Drawing } from './drawing';
import type { Settings } from './settings';

export interface Made { set: Settings; password: string; drawing: Drawing; own: LoadedImage | null; title: string }
/** `px`: how wide a code by itself is at most, `cm`: how wide the file says it is on paper. A card has a size of its own. */
export async function makeFile({ set, ...rest }: Made, format: 'png' | 'svg', px: number, cm?: number): Promise<Blob> {
  if (set.card) return (await import('./card-files')).cardFile({ set, card: set.card, ...rest }, format);
  const { pngOf, svgFile } = await import('./files');
  return format === 'png' ? pngOf(rest.drawing, set, px, rest.own, cm) : new Blob([await svgFile(rest.drawing, set, rest.title, rest.own, cm && `${+cm.toFixed(3)}cm`)], { type: 'image/svg+xml' });
}
