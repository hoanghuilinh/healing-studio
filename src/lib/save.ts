import type { ImageType } from '@/engine/renderer';

/**
 * Saves a blob as a file. Its address lives for a minute: Safari on an iPhone asks first, and only
 * reads the file once the person has said yes.
 */
export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

/** What is on a canvas, as a picture file. */
export const canvasBlob = (canvas: HTMLCanvasElement | OffscreenCanvas, type: ImageType = 'image/png', quality = 0.92) => ('convertToBlob' in canvas ? canvas.convertToBlob({ type, quality })
  : new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), type, quality)));

/**
 * The name of a file, from the person's own file or words: "Ảnh màn hình 1" gives "anh-man-hinh-1".
 * Latin letters lose their accents, so the name is easy to use in code. Other scripts stay as they are.
 */
export const fileSlug = (text: string, fallback: string) => text
  .normalize('NFD').replace(/[\u0300-\u036f\ufe0e\ufe0f]/g, '').normalize('NFC')
  .toLowerCase().replace(/đ/g, 'd')
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || fallback;
