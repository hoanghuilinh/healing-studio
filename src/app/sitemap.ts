import type { MetadataRoute } from 'next';
import { SCREENSHOT_TEMPLATES } from '@/data/screenshot-templates';
import { COLLECTIONS } from '@/data/collections';
import { SHOWCASE_TEMPLATES } from '@/data/showcase-templates';
import { MOCKUP_TEMPLATES } from '@/data/mockup-templates';
import { PATTERN_PAGES } from '@/data/pattern-pages';
import { WALLPAPER_PAGES } from '@/data/wallpaper-pages';
import { EFFECT_PAGES } from '@/data/effect-pages';
import { ICON_PAGES } from '@/data/icon-pages';
import { GRID_PAGES } from '@/data/grid-pages';
import { PALETTE_PAGES } from '@/data/palette-pages';
import { LOGO_INTRO_PAGES } from '@/data/logo-intro-pages';
import { KIT_PAGES } from '@/data/kit-pages';
import { LOADER_PAGES } from '@/data/loader-pages';
import { EASING_PAGES, GLASS_PAGES, SCALE_PAGES, SHADOW_PAGES, SHIMMER_PAGES, SOUND_PAGES } from '@/data/surface-pages';
import { STYLE_PAGES } from '@/data/style-pages';
import { siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/tools/gradient`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/screenshot`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/logo-intro`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/showcase-video`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/image-effects`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/image-palette`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/color-scale`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/wallpaper`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/pattern`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/shadow`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/easing`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/shimmer`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/glass`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/ui-sounds`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/loader`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/design-kit`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    ...LOADER_PAGES.map((p) => ({ url: `${siteUrl}/tools/loader/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...GLASS_PAGES.map((p) => ({ url: `${siteUrl}/tools/glass/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...SHADOW_PAGES.map((p) => ({ url: `${siteUrl}/tools/shadow/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...EASING_PAGES.map((p) => ({ url: `${siteUrl}/tools/easing/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...SCALE_PAGES.map((p) => ({ url: `${siteUrl}/tools/color-scale/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...SOUND_PAGES.map((p) => ({ url: `${siteUrl}/tools/ui-sounds/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...SHIMMER_PAGES.map((p) => ({ url: `${siteUrl}/tools/shimmer/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...WALLPAPER_PAGES.map((p) => ({ url: `${siteUrl}/tools/wallpaper/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...EFFECT_PAGES.map((p) => ({ url: `${siteUrl}/tools/image-effects/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...ICON_PAGES.map((p) => ({ url: `${siteUrl}/tools/app-icon/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...GRID_PAGES.map((p) => ({ url: `${siteUrl}/tools/logo-grid/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...PALETTE_PAGES.map((p) => ({ url: `${siteUrl}/tools/image-palette/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...LOGO_INTRO_PAGES.map((p) => ({ url: `${siteUrl}/tools/logo-intro/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...KIT_PAGES.map((p) => ({ url: `${siteUrl}/tools/design-kit/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...PATTERN_PAGES.map((p) => ({ url: `${siteUrl}/tools/pattern/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    { url: `${siteUrl}/tools/app-icon`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/tools/logo-grid`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    ...COLLECTIONS.map((c) => ({ url: `${siteUrl}/for/${c.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${siteUrl}/tools/mockup`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    ...MOCKUP_TEMPLATES.map((t) => ({ url: `${siteUrl}/tools/mockup/${t.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...SHOWCASE_TEMPLATES.map((t) => ({ url: `${siteUrl}/tools/showcase-video/${t.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...SCREENSHOT_TEMPLATES.map((t) => ({ url: `${siteUrl}/tools/screenshot/${t.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    { url: `${siteUrl}/gradients`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    ...STYLE_PAGES.map((p) => ({ url: `${siteUrl}/gradients/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ];
}
