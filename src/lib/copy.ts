import { toast } from 'sonner';
import { whyFailed } from './not-loaded';

const BLOCKED = 'Copy failed. Your browser blocked the clipboard.';

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast(BLOCKED);
  }
}

export const canCopyPicture = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;

/**
 * Copies a picture, to paste straight into Figma, Notion, Slides or a chat. It takes the promise
 * of one: Safari only copies when asked within the click, so before the picture is drawn.
 */
export async function copyPicture(png: Promise<Blob>, done: string) {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    toast(done);
  } catch {
    // It fails in the same way when there is no picture to copy: tell the two apart.
    await png.then(() => toast(BLOCKED), (e) => toast(whyFailed(e, 'Copy failed. The picture could not be drawn.')));
  }
}
