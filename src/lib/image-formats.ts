import type { ImageType } from '@/engine/renderer';

/** Safari cannot make WebP from a canvas: it hands back a PNG without a word. */
export const canWebp = typeof document !== 'undefined' && document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');

/** The formats this browser can save a picture in. For tools that only run in the browser. */
export const IMAGE_FORMATS: { id: ImageType; label: string; ext: string }[] = [
  { id: 'image/png' as const, label: 'PNG', ext: 'png' },
  { id: 'image/jpeg' as const, label: 'JPG', ext: 'jpg' },
  { id: 'image/webp' as const, label: 'WebP', ext: 'webp' },
].filter((f) => f.id !== 'image/webp' || canWebp);
