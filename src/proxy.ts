import { NextResponse, type NextRequest } from 'next/server';
import { STYLES, styleSlug } from '@/data/styles';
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
import { CONTRAST_PAGES } from '@/data/contrast-pages';
import { CONVERTER_PAGES } from '@/data/converter-pages';
import { EASING_PAGES } from '@/data/easing-pages';
import { GLASS_PAGES } from '@/data/glass-pages';
import { SCALE_PAGES } from '@/data/scale-pages';
import { SHADOW_PAGES } from '@/data/shadow-pages';
import { SHIMMER_PAGES } from '@/data/shimmer-pages';
import { SOUND_PAGES } from '@/data/sound-pages';

// Unknown style pages answer 404 straight away. Without this, the first visit to an
// unknown /gradients/<slug> gets a 200 while Next renders it in the background
// (cacheComponents), which search engines would read as a real page.
// The same for the pages under each tool (the matcher below names them) and collections under /for.
const SLUGS = new Set(STYLES.map(styleSlug));
const TEMPLATES = new Set(SCREENSHOT_TEMPLATES.map((t) => t.slug));
const FOR = new Set(COLLECTIONS.map((c) => c.slug));
const SHOWCASE = new Set(SHOWCASE_TEMPLATES.map((t) => t.slug));
const MOCKUP = new Set(MOCKUP_TEMPLATES.map((t) => t.slug));

const PATTERN = new Set(PATTERN_PAGES.map((p) => p.slug));
const TOOL_PAGES: Record<string, Set<string>> = { screenshot: TEMPLATES, 'showcase-video': SHOWCASE, mockup: MOCKUP, pattern: PATTERN, 'design-kit': new Set(KIT_PAGES.map((p) => p.slug)), 'logo-intro': new Set(LOGO_INTRO_PAGES.map((p) => p.slug)), 'image-palette': new Set(PALETTE_PAGES.map((p) => p.slug)), 'logo-grid': new Set(GRID_PAGES.map((p) => p.slug)), 'app-icon': new Set(ICON_PAGES.map((p) => p.slug)), 'image-effects': new Set(EFFECT_PAGES.map((p) => p.slug)), wallpaper: new Set(WALLPAPER_PAGES.map((p) => p.slug)), loader: new Set(LOADER_PAGES.map((p) => p.slug)), glass: new Set(GLASS_PAGES.map((p) => p.slug)), shimmer: new Set(SHIMMER_PAGES.map((p) => p.slug)), shadow: new Set(SHADOW_PAGES.map((p) => p.slug)), easing: new Set(EASING_PAGES.map((p) => p.slug)), 'color-scale': new Set(SCALE_PAGES.map((p) => p.slug)), 'color-converter': new Set(CONVERTER_PAGES.map((p) => p.slug)), 'contrast-checker': new Set(CONTRAST_PAGES.map((p) => p.slug)), 'ui-sounds': new Set(SOUND_PAGES.map((p) => p.slug)) };

export function proxy(request: NextRequest) {
  const parts = request.nextUrl.pathname.split('/');
  const known = parts[1] === 'tools' ? TOOL_PAGES[parts[2]] : parts[1] === 'for' ? FOR : SLUGS;
  const slug = parts[1] === 'tools' ? parts[3] : parts[2];
  // Pictures live under /gradients too (flow-gradient.webp): leave files alone, and the data Next asks for.
  const file = slug && (parts[1] === 'gradients' ? slug.includes('.') : /\.(rsc|segments)$/.test(slug));
  if (slug && !file && !known.has(slug)) {
    return NextResponse.rewrite(new URL('/not-found-page', request.url), { status: 404 });
  }
}

export const config = {
  matcher: ['/gradients/:slug', '/tools/screenshot/:slug', '/tools/showcase-video/:slug', '/tools/mockup/:slug', '/tools/pattern/:slug', '/tools/loader/:slug', '/tools/design-kit/:slug', '/tools/logo-intro/:slug', '/tools/image-palette/:slug', '/tools/logo-grid/:slug', '/tools/app-icon/:slug', '/tools/image-effects/:slug', '/tools/wallpaper/:slug', '/tools/glass/:slug', '/tools/shimmer/:slug', '/tools/shadow/:slug', '/tools/easing/:slug', '/tools/color-scale/:slug', '/tools/color-converter/:slug', '/tools/contrast-checker/:slug', '/tools/ui-sounds/:slug', '/for/:slug'],
};
