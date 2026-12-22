import type { MetadataRoute } from 'next';
import { CHANGELOG } from '@/data/changelog';
import { COLLECTIONS } from '@/data/collections';
import { examplesOf } from '@/data/examples';
import { STYLE_PAGES } from '@/data/style-pages';
import { TOOLS, type ToolSlug } from '@/data/tools';
import { siteUrl } from '@/lib/site';

/** How the pictures of a tool's pages start: /tools/icon-<page>.webp, then -2, -3... for its other looks. The other tools draw theirs in the page. */
const PICTURES: Partial<Record<ToolSlug, string>> = {
  screenshot: 'screenshot', mockup: 'mockup', 'showcase-video': 'showcase', 'logo-intro': 'logo-intro', 'app-icon': 'icon',
  'image-effects': 'effect', 'image-palette': 'palette', 'design-kit': 'kit', wallpaper: 'wallpaper', pattern: 'pattern',
};

export default function sitemap(): MetadataRoute.Sitemap {
  // Pages change with a release. The time of the build would say that all of them changed at every deploy, and be ignored.
  const lastModified = CHANGELOG[0].date;
  const page = (path: string, images: string[] = []) => ({ url: `${siteUrl}${path}`, lastModified, images: images.map((i) => `${siteUrl}${i}`) });
  return [
    page('/', TOOLS.map((t) => t.image)),
    ...TOOLS.flatMap((t) => [
      // The gradient generator opens on another picture than the one on its card.
      page(t.href, [t.slug === 'gradient' ? '/gradients/flow-gradient.webp' : t.image]),
      ...examplesOf(t.slug, Infinity).map((e) => {
        const name = PICTURES[t.slug], all = name ? Array.from({ length: e.looks }, (_, i) => `/tools/${name}-${e.slug}${i ? `-${i + 1}` : ''}.webp`) : [];
        // The first look of a design kit is drawn in its page, for people to put their own colour in.
        return page(e.href, t.slug === 'design-kit' ? all.slice(1) : all);
      }),
    ]),
    ...STYLE_PAGES.map((p) => page(`/gradients/${p.slug}`, ['', ...p.variants.map((v) => `-${v.key}`)].map((v) => `/gradients/${p.slug}${v}.webp`))),
    ...COLLECTIONS.map((c) => page(`/for/${c.slug}`)),
    page('/whats-new'),
    page('/privacy'),
  ];
}
