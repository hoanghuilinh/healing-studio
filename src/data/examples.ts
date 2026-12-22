// The pages under each tool (templates, single patterns, single loaders...), for links to them.
import { LOADER_PAGES } from './loader-pages';
import { MOCKUP_TEMPLATES } from './mockup-templates';
import { PATTERN_PAGES } from './pattern-pages';
import { SCREENSHOT_TEMPLATES } from './screenshot-templates';
import { SHOWCASE_TEMPLATES } from './showcase-templates';
import { EASING_PAGES, GLASS_PAGES, SHADOW_PAGES, SHIMMER_PAGES } from './surface-pages';
import type { ToolSlug } from './tools';

const PAGES: Partial<Record<ToolSlug, { slug: string; title: string }[]>> = {
  screenshot: SCREENSHOT_TEMPLATES, 'showcase-video': SHOWCASE_TEMPLATES, mockup: MOCKUP_TEMPLATES,
  pattern: PATTERN_PAGES, loader: LOADER_PAGES, glass: GLASS_PAGES, shimmer: SHIMMER_PAGES, shadow: SHADOW_PAGES, easing: EASING_PAGES,
};

/** The first few pages of a tool; none for a tool without. */
export const examplesOf = (tool: ToolSlug, most = 5) => (PAGES[tool] ?? []).slice(0, most)
  .map((p) => ({ href: `/tools/${tool}/${p.slug}`, title: p.title.replace(/ (generator|in CSS)$/, '') }));
