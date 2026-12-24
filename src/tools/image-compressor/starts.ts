import { DEFAULTS, MOST, type Settings } from './settings';

// What each page under /tools/image-compressor opens the tool with. The page of a slug is in src/data/compressor-pages.ts.

export type Panel = 'quality' | 'file' | 'about';
export interface Start { set: Settings; /** What a phone shows first under the picture. */ panel: Panel }
const start = (set: Partial<Settings> = {}, panel: Panel = 'quality'): Start => ({ set: { ...DEFAULTS, ...set }, panel });

export const STARTS: Record<string, Start> = {
  'compress-jpeg': start(),
  'compress-png': start(),
  'compress-image-to-100kb': start({ how: 'size', most: 100 }),
  'remove-exif-data': start({ how: 'exact' }, 'about'),
  'optimize-images-for-web': start({ as: 'best', side: 1920 }, 'file'),
};

/** From the end of an address: ?template=<slug>, and &most=<KB> where somebody has picked a size on the page. */
export function startOf(query: string): Start | null {
  const q = new URLSearchParams(query), slug = q.get('template') ?? '', most = Number(q.get('most')), side = Number(q.get('side'));
  if (!Object.hasOwn(STARTS, slug)) return null;
  const { set, panel } = STARTS[slug];
  return { panel, set: { ...set, ...(most >= MOST.min && most <= MOST.max && { most }), ...(side >= 16 && side <= 16000 && { side }) } };
}
