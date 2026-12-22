import { toast } from 'sonner';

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

/** An iPhone or iPad, where a download is not in Photos. An iPad says it is a Mac, one with a touch screen. */
export const downloadsToFiles = () => canShareFiles() && (/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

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

/** For a message: a button that shares what was just made. Nothing where there is no share sheet. */
export const shareAction = (made: Made[]) => {
  const files = asFiles(made);
  return canShareFiles() && navigator.canShare({ files }) ? { duration: 30_000, action: { label: 'Share', onClick: () => void open(files) } } : undefined;
};

/** Browsers open the sheet only shortly after a tap. When drawing took longer, the files wait in a message with a button. */
export const shareFiles = (made: Made[]) => open(asFiles(made), () => toast('Ready to share', shareAction(made)));
