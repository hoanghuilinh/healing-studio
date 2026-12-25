// The pages under each tool (templates, single patterns, single loaders...), for links to them.
import { LOADER_PAGES } from './loader-pages';
import { MOCKUP_TEMPLATES } from './mockup-templates';
import { PATTERN_PAGES } from './pattern-pages';
import { SCREENSHOT_TEMPLATES } from './screenshot-templates';
import { SHOWCASE_TEMPLATES } from './showcase-templates';
import { COMPRESSOR_PAGES } from './compressor-pages';
import { CONTRAST_PAGES } from './contrast-pages';
import { TYPE_PAGES } from './type-pages';
import { GRADIENT_PAGES } from './css-gradient-pages';
import { SHAPE_PAGES } from './shape-pages';
import { CONVERTER_PAGES } from './converter-pages';
import { CUT_PAGES } from './cut-pages';
import { EASING_PAGES } from './easing-pages';
import { GLASS_PAGES } from './glass-pages';
import { SCALE_PAGES } from './scale-pages';
import { SHADOW_PAGES } from './shadow-pages';
import { SHIMMER_PAGES } from './shimmer-pages';
import { SOUND_PAGES } from './sound-pages';
import { STYLES, styleSlug } from './styles';
import { EFFECT_PAGES } from './effect-pages';
import { GRID_PAGES } from './grid-pages';
import { ICON_PAGES } from './icon-pages';
import { PALETTE_PAGES } from './palette-pages';
import { QR_PAGES } from './qr-pages';
import { LOGO_INTRO_PAGES } from './logo-intro-pages';
import { KIT_PAGES } from './kit-pages';
import { WALLPAPER_PAGES } from './wallpaper-pages';
import type { ToolSlug } from './tools';
import { shortTitle } from '../lib/seo';

export const PAGES: Partial<Record<ToolSlug, { slug: string; title: string; name?: string; uses?: string; looks?: unknown[] }[]>> = {
  screenshot: SCREENSHOT_TEMPLATES, 'showcase-video': SHOWCASE_TEMPLATES, mockup: MOCKUP_TEMPLATES,
  'app-icon': ICON_PAGES, 'logo-grid': GRID_PAGES, 'image-effects': EFFECT_PAGES, 'image-compressor': COMPRESSOR_PAGES, 'transparent-background': CUT_PAGES, 'design-kit': KIT_PAGES, 'logo-intro': LOGO_INTRO_PAGES, 'image-palette': PALETTE_PAGES, wallpaper: WALLPAPER_PAGES, pattern: PATTERN_PAGES, loader: LOADER_PAGES, glass: GLASS_PAGES, shimmer: SHIMMER_PAGES, shadow: SHADOW_PAGES, easing: EASING_PAGES,
  'color-scale': SCALE_PAGES, 'color-converter': CONVERTER_PAGES, 'contrast-checker': CONTRAST_PAGES, 'type-scale': TYPE_PAGES, 'css-gradient': GRADIENT_PAGES, shape: SHAPE_PAGES, 'ui-sounds': SOUND_PAGES, 'qr-code': QR_PAGES,
};

/** The first few pages of a tool; none for a tool without. */
export const examplesOf = (tool: ToolSlug, most = 5) => (PAGES[tool] ?? []).slice(0, most)
  .map((p) => ({ slug: p.slug, looks: p.looks?.length ?? 1, href: `/tools/${tool}/${p.slug}`, full: p.title, find: `${p.title} ${p.name ?? ''} ${p.uses ?? ''}`.trim(), title: shortTitle(p.title) }));

/** Every example and gradient style, for the search on the home page. */
export const ALL_EXAMPLES: { href: string; title: string; full: string; find: string }[] = [
  ...(Object.keys(PAGES) as ToolSlug[]).flatMap((t) => examplesOf(t, Infinity).map(({ href, title, full, find }) => ({ href, title, full, find }))),
  ...STYLES.map((s) => ({ href: `/gradients/${styleSlug(s)}`, title: `${s.name} gradient`, full: `${s.name} gradient`, find: '' })),
];
