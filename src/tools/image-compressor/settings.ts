import type { Format, Wish } from './press';
import { MANY } from './widths';

// How the pictures are to become smaller, as it is kept on the device and put into a link.

export type How = 'exact' | 'same' | 'less' | 'least' | 'own' | 'size';
export interface Settings {
  how: How;
  /** For `own`: how much alike, from 40 to 95. */
  look: number;
  /** For `size`: at most so many kilobytes. */
  most: number;
  as: 'same' | 'best' | Format;
  /** The longest side at most, in pixels. 0 leaves it as it is. */
  side: number;
  /** Instead of that, several widths at once, for a website that lets the browser choose. */
  widths?: number[];
  /** For those: how wide the picture gets on the page, in CSS pixels. 0 is as wide as the window. */
  shown?: number;
  /** What stands behind see-through parts in a JPG. */
  ground: string;
  /** What a file says beside its picture stays in it. */
  keep: boolean;
}
export const LOOK = { min: 40, max: 95 }, MOST = { min: 5, max: 20000 }, SIDE = { min: 16, max: 16000 }, SHOWN = { min: 16, max: 8000 };
export const DEFAULTS: Settings = { how: 'same', look: 75, most: 200, as: 'same', side: 0, ground: '#FFFFFF', keep: false };

/** Each with how much alike the picture then looks, on the scale of SSIMULACRA2: from 80 on nobody tells two pictures side by side apart, at 70 it is hard without the other one. See alike.ts. */
export const HOWS: { id: How; name: string; note: string; look?: number }[] = [
  { id: 'exact', name: 'Lossless', note: 'Not one pixel changes.', look: 100 },
  { id: 'same', name: 'Looks the same', note: 'Each picture as small as it gets before eyes notice.', look: 80 },
  { id: 'less', name: 'Smaller', note: 'Hard to notice without the original beside it.', look: 70 },
  { id: 'least', name: 'Smallest', note: 'For small pictures and previews: up close, it shows.', look: 58 },
  { id: 'own', name: 'Your own', note: 'Pull until you like it.' },
  { id: 'size', name: 'Up to a file size', note: 'As good as it gets in so many kilobytes.' },
];

const within = (v: unknown, { min, max }: { min: number; max: number }) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
export function isSettings(v: unknown): v is Settings {
  const s = v as Settings | null;
  return typeof s === 'object' && !!s && HOWS.some((h) => h.id === s.how) && within(s.look, LOOK) && within(s.most, MOST) && ['same', 'best', 'jpg', 'png', 'webp'].includes(s.as)
    && (s.side === 0 || within(s.side, SIDE)) && (s.widths === undefined || (Array.isArray(s.widths) && s.widths.length > 0 && s.widths.length <= MANY && s.widths.every((w) => within(w, SIDE))))
    && (s.shown === undefined || s.shown === 0 || within(s.shown, SHOWN)) && typeof s.ground === 'string' && /^#[0-9A-F]{6}$/i.test(s.ground) && typeof s.keep === 'boolean';
}

/** What is asked for one picture. `as`: when this one is to become something else than the others. */
export const wishOf = (s: Settings, as: Settings['as'] = s.as): Wish => ({
  as: as === 'same' ? undefined : as,
  look: s.how === 'own' ? s.look : HOWS.find((h) => h.id === s.how)!.look ?? 100,
  // A thousand bytes each: what fits then also fits where they count 1,024.
  most: s.how === 'size' ? s.most * 1000 : undefined,
  ...(s.widths ? { widths: s.widths } : { side: s.side || undefined }),
  ground: s.ground,
  keep: s.keep,
});

/** "840 B", "84 KB", "1.2 MB": as phones and Macs count. */
export function sizeText(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  const k = bytes / 1000;
  return k < 9.95 ? `${k.toFixed(1)} KB` : k < 999.5 ? `${Math.round(k)} KB` : k < 9950 ? `${(k / 1000).toFixed(1)} MB` : `${Math.round(k / 1000)} MB`;
}
/** How much smaller, in words: "87% smaller". Or larger, as a drawing (SVG) is that became pixels: "12 times as large". */
export function changeText(before: number, after: number): string {
  if (after >= before * 3) return `${Math.round(after / before)} times as large`;
  const p = Math.min(99, Math.round((1 - after / before) * 100));
  return p > 0 ? `${p}% smaller` : p < 0 ? `${-p}% larger` : 'same size';
}
