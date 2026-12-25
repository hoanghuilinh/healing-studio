import { DEFAULTS, MOST, SHOWN, SIDE, type Settings } from './settings';
import { widthsFor } from './widths';

// What each page under /tools/image-compressor opens the tool with. The page of a slug is in src/data/compressor-pages.ts.

export type Panel = 'quality' | 'file' | 'about';
export interface Start { set: Settings; /** What a phone shows first under the picture. */ panel: Panel }
const start = (set: Partial<Settings> = {}, panel: Panel = 'quality'): Start => ({ set: { ...DEFAULTS, ...set }, panel });

export const STARTS: Record<string, Start> = {
  'compress-jpeg': start(),
  'compress-png': start(),
  // The day stays, so that photos of a trip stay in order.
  'heic-to-jpg': start({ as: 'jpg', keep: 'date' }),
  'png-to-jpg': start({ as: 'jpg' }, 'file'),
  'jpg-to-png': start({ as: 'png' }),
  'webp-to-jpg': start({ as: 'jpg' }, 'file'),
  'avif-to-jpg': start({ as: 'jpg' }, 'file'),
  // It is one already: only its name is another, and not one pixel has to change.
  'jfif-to-jpg': start({ as: 'jpg', how: 'exact', keep: 'date' }),
  'webp-to-png': start({ as: 'png' }, 'file'),
  'compress-image-to-100kb': start({ how: 'size', most: 100 }),
  'remove-exif-data': start({ how: 'exact' }, 'about'),
  'optimize-images-for-web': start({ as: 'best', side: 1920 }, 'file'),
  'responsive-images': start({ as: 'best', widths: widthsFor(0), shown: 0 }, 'file'),
};

/** From the end of an address: ?template=<slug>, and what somebody has picked on the page: &most=<KB>, &side=<px>, &shown=<CSS px> for several widths, &ground=<hex>, the color behind a JPG, or &how=exact, with every pixel as it is. */
export function startOf(query: string): Start | null {
  const q = new URLSearchParams(query), ground = /^[\da-f]{6}$/i.exec(q.get('ground') ?? '')?.[0], slug = q.get('template') ?? '', [most, side, shown] = ['most', 'side', 'shown'].map((k) => Number(q.get(k))), within = (v: number, { min, max }: { min: number; max: number }) => v >= min && v <= max;
  if (!Object.hasOwn(STARTS, slug)) return null;
  const { set, panel } = STARTS[slug];
  return { panel, set: { ...set, ...(within(most, MOST) && { most }), ...(within(side, SIDE) && { side }), ...(q.get('how') === 'exact' && { how: 'exact' as const }), ...(ground && { ground: `#${ground.toUpperCase()}` }), ...(set.widths && within(shown, SHOWN) && { shown, widths: widthsFor(shown) }) } };
}
