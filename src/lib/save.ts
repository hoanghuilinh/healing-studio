import type { ImageType } from '@/engine/renderer';
import { mustRead } from './reads';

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

/**
 * What is on a canvas, as a picture file. The canvas has to stay as it is until then.
 * Chromium makes a PNG or JPG on the page only while there is nothing else to do there: a busy page waits up to 6.7
 * seconds for its file, and then stands still for it. So there a worker makes it. Other browsers do not wait.
 */
export async function canvasBlob(canvas: HTMLCanvasElement | OffscreenCanvas, type: ImageType = 'image/png', quality = 0.92): Promise<Blob> {
  mustRead();
  if ('convertToBlob' in canvas) return canvas.convertToBlob({ type, quality });
  const made = 'userAgentData' in navigator && await import('./encode').then((m) => m.encoded(canvas, type, quality)).catch(() => undefined);
  return made || new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), type, quality));
}

/**
 * The name of a file, from the person's own file or words: "Ảnh màn hình 1" gives "anh-man-hinh-1".
 * Latin letters lose their accents, so the name is easy to use in code. Other scripts stay as they are.
 */
export const fileSlug = (text: string, fallback: string) => text
  .normalize('NFD').replace(/[\u0300-\u036f\ufe0e\ufe0f]/g, '').normalize('NFC')
  .toLowerCase().replace(/đ/g, 'd')
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || fallback;
