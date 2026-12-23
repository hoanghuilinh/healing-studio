// The code, or the card around it, as a file. All of this comes with the first one: import('./make-file') once a button is pressed.
import { saveBlob } from '@/lib/save';
import type { LoadedImage } from '@/lib/upload';
import type { Drawn } from './drawing';
import { fileOf } from './file-name';
import { pngOf, svgFile } from './files';
import type { Settings } from './settings';

/** `says`: what happens when somebody scans it. */
export interface Made { set: Settings; password: string; drawing: Drawn; own: LoadedImage | null; says: string }
export type Format = 'png' | 'svg' | 'pdf' | 'eps';
export const nameOf = ({ set, says }: Made, format: Format) => `${fileOf(says, !!set.card)}.${format}`;
/** `px`: how wide a code by itself is at most, `cm`: how wide the file says it is on paper. A card has a size of its own, and only the first two. */
export async function makeFile({ set, says, ...rest }: Made, format: Format, px: number, cm?: number): Promise<Blob> {
  const title = `QR code. ${says}`;
  if (format === 'pdf' || format === 'eps') return (await import('./print-code')).printFile(rest.drawing, set, format, cm!, title, rest.own);
  if (set.card) return (await import('./card-files')).cardFile({ set, card: set.card, title, ...rest }, format);
  return format === 'png' ? pngOf(rest.drawing, set, px, rest.own, cm) : new Blob([await svgFile(rest.drawing, set, title, rest.own, cm && `${+cm.toFixed(3)}cm`)], { type: 'image/svg+xml' });
}
/** Made, and handed to the browser to keep. */
export const saveFile = async (made: Made, format: Format, px: number, cm?: number) => saveBlob(await makeFile(made, format, px, cm), nameOf(made, format));
