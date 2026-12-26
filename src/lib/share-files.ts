import { toast } from 'sonner';
import { isIos } from './device';
import { toastWith } from './toast-with';

/** A file made by a tool, before it goes anywhere. */
export interface Made { blob: Blob; name: string }

const asFiles = (made: Made[]) => made.map((m) => new File([m.blob], m.name, { type: m.blob.type }));

/**
 * A phone or tablet that hands files to its own share sheet. On an iPhone that is the way to Photos
 * ("Save Image"): what a page downloads goes to Files. A computer has Download, and needs no more.
 */
export const canShareFiles = () => {
  if (!navigator.canShare || !matchMedia('(pointer: coarse)').matches) return false;
  try { return navigator.canShare({ files: [new File(['.'], 'a.png', { type: 'image/png' })] }); } catch { return false; }
};

/** An iPhone or iPad, where a download is not in Photos. */
export const downloadsToFiles = () => canShareFiles() && isIos();

/** The share sheet for a tap just made. Closing it is not a failure; `late` hears that the tap was too long ago. */
async function open(files: File[], late?: () => void) {
  try {
    await navigator.share({ files });
  } catch (e) {
    const { name } = e as Error;
    if (name === 'NotAllowedError' && late) late();
    else if (name !== 'AbortError') toast('Your browser could not share this. Download it instead.');
  }
}

/** Says that something was made. Where there is a share sheet, with a button for it. */
export const sayMade = (words: string, ...made: Made[]) => {
  const files = asFiles(made);
  if (canShareFiles() && navigator.canShare({ files })) toastWith(words, 'Share', () => void open(files), 30_000); else toast(words);
};

/** Browsers open the sheet only shortly after a tap. When drawing took longer, the files wait in a message with a button. */
export const shareFiles = (made: Made[]) => open(asFiles(made), () => sayMade('Ready to share', ...made));
