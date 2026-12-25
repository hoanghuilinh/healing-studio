// Files dropped or pasted anywhere on a tool. Apart from upload.ts, which reads pictures: not every tool takes those.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { isIos } from './device';

export const SVG_TYPE = 'image/svg+xml', IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif', SVG_TYPE];
/** What a file button asks for, with the photos of an iPhone (HEIC) under all their names, and JPG under the one that Windows gives it. */
export const ANY_IMAGE = `${IMAGE_TYPES.join(',')},.jfif,image/heic,image/heif,.heic,.heif,.hif`;
/** An iPhone itself hands its photos over as JPG when HEIC is not asked for, and those open everywhere. */
export const IMAGE_ACCEPT = isIos() ? IMAGE_TYPES.join(',') : ANY_IMAGE;
const never = () => () => {};
/** The same for a button that is in the page before its script knows the device. */
export const useImageAccept = () => useSyncExternalStore(never, () => IMAGE_ACCEPT, () => ANY_IMAGE);

/** The type of a file, from its name when the system does not know it (HEIC on Windows), says only that it is bytes or packed, or has an old word for a JPG. */
export const typeOf = (file: File) => {
  if (file.type && !/octet|pjpeg|compressed|gzip/.test(file.type)) return file.type;
  const ext = file.name.split('.').pop()!.toLowerCase();
  if (/^svgz?$/.test(ext)) return SVG_TYPE;
  const is = /^(jpe?g|jpe|jfif|jif|pjp(eg)?)$/.test(ext) ? 'jpeg' : /^hei?f$|^hif$/.test(ext) ? 'heic' : /^(png|webp|avif|gif|heic)$/.test(ext) && ext;
  return is ? `image/${is}` : '';
};

/** Whether words are the code of a drawing: "Copy as SVG" in Figma and on the pages of icons puts it into the clipboard. */
export const isSvg = (words: string) => /^\s*(?:<\?xml[^>]*>\s*|<!--(?:(?!-->)[\s\S])*-->\s*|<!doctype[^>[]*(?:\[[^\]]*\]\s*)?>\s*)*<svg[\s>]/i.test(words);
/** What a picture out of another page comes as where the browser hands over its address only: a file that cannot be opened. */
const LINK = 'text/uri-list';
export const isLink = (file: File) => file.type === LINK;
export const ONLY_LINK = 'That was only a link. Save the file first, then drop it here.';
const isField = (target: EventTarget | null) => !!(target as Element | null)?.closest?.('input, textarea, [contenteditable]');

/**
 * Takes image files dropped anywhere on the page or pasted with Cmd/Ctrl+V (outside text fields), and pasted SVG code.
 * onDragging tells the tool when to show its drop hint.
 */
export function useImageDrop(onFile: (file: File, all: File[]) => void, onDragging?: (on: boolean) => void) {
  const handlers = useRef({ onFile, onDragging });
  useEffect(() => { handlers.current = { onFile, onDragging }; });
  useEffect(() => {
    let depth = 0, own = false;
    // Firefox opens what comes from another page (the address of a picture, even a few words) in place of this one, and the work is gone.
    const isStray = (e: DragEvent) => !own && !isField(e.target);
    const start = () => { own = true; }, end = () => { own = false; };
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const enter = (e: DragEvent) => { if (!hasFiles(e)) return; depth++; handlers.current.onDragging?.(true); };
    const leave = (e: DragEvent) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) handlers.current.onDragging?.(false); };
    const over = (e: DragEvent) => { if (hasFiles(e) || isStray(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) {
        if (!isStray(e)) return;
        e.preventDefault();
        if (e.dataTransfer?.types.includes(LINK)) handlers.current.onFile(new File([], 'link', { type: LINK }), []);
        return;
      }
      e.preventDefault();
      depth = 0;
      handlers.current.onDragging?.(false);
      // With no picture among them the first file goes on, and the person is told what works.
      const files = Array.from(e.dataTransfer?.files ?? []), file = files.find((f) => typeOf(f).startsWith('image/')) ?? files[0];
      if (file) handlers.current.onFile(file, files);
    };
    const paste = (e: ClipboardEvent) => {
      if (e.defaultPrevented || isField(e.target)) return;
      const words = e.clipboardData?.getData('text/plain') ?? '';
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => typeOf(f).startsWith('image/')) ?? (isSvg(words) && new File([words], 'image.svg', { type: SVG_TYPE }));
      if (file) { e.preventDefault(); handlers.current.onFile(file, [file]); }
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    window.addEventListener('dragstart', start);
    window.addEventListener('dragend', end);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
      window.removeEventListener('dragstart', start);
      window.removeEventListener('dragend', end);
      window.removeEventListener('paste', paste);
    };
  }, []);
}
