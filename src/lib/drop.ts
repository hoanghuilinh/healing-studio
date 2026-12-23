// Files dropped or pasted anywhere on a tool. Apart from upload.ts, which reads pictures: not every tool takes those.
import { useEffect, useRef } from 'react';

export const SVG_TYPE = 'image/svg+xml', IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif', SVG_TYPE];
/** What the file button asks for. Without HEIC, so that an iPhone hands its photos over as JPG. */
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');

/** The type of a file, from its name when the system does not know it (HEIC on Windows). */
export const typeOf = (file: File) => {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()!.toLowerCase();
  return ({ jpg: 'image/jpeg', svg: SVG_TYPE, heif: 'image/heic' } as Record<string, string>)[ext] ?? (/^(png|jpeg|webp|avif|gif|heic)$/.test(ext) ? `image/${ext}` : '');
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
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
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
