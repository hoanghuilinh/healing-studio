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

/**
 * Takes image files dropped anywhere on the page or pasted with Cmd/Ctrl+V (outside text fields).
 * onDragging tells the tool when to show its drop hint.
 */
export function useImageDrop(onFile: (file: File, all: File[]) => void, onDragging?: (on: boolean) => void) {
  const handlers = useRef({ onFile, onDragging });
  useEffect(() => { handlers.current = { onFile, onDragging }; });
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const enter = (e: DragEvent) => { if (!hasFiles(e)) return; depth++; handlers.current.onDragging?.(true); };
    const leave = (e: DragEvent) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) handlers.current.onDragging?.(false); };
    const over = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      handlers.current.onDragging?.(false);
      // With no picture among them the first file goes on, and the person is told what works.
      const files = Array.from(e.dataTransfer?.files ?? []), file = files.find((f) => typeOf(f).startsWith('image/')) ?? files[0];
      if (file) handlers.current.onFile(file, files);
    };
    const paste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, textarea, [contenteditable]')) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => typeOf(f).startsWith('image/'));
      if (file) { e.preventDefault(); handlers.current.onFile(file, [file]); }
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
    };
  }, []);
}
