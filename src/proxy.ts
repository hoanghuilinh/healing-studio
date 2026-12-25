import { NextResponse, type NextRequest } from 'next/server';
import { COLLECTIONS } from '@/data/collections';
import { PAGES } from '@/data/examples';
import { STYLES, styleSlug } from '@/data/styles';
import type { ToolSlug } from '@/data/tools';

// Unknown style pages answer 404 straight away. Without this, the first visit to an
// unknown /gradients/<slug> gets a 200 while Next renders it in the background
// (cacheComponents), which search engines would read as a real page.
// The same for the pages under each tool and the collections under /for.
const STYLE_SLUGS = new Set(STYLES.map(styleSlug));
const FOR = new Set(COLLECTIONS.map((c) => c.slug));
const TOOL_SLUGS = new Map(Object.entries(PAGES).map(([tool, pages]) => [tool as ToolSlug, new Set(pages.map((p) => p.slug))]));

export function proxy(request: NextRequest) {
  const [, first, second, third] = request.nextUrl.pathname.split('/');
  const known = first === 'tools' ? TOOL_SLUGS.get(second as ToolSlug) : first === 'for' ? FOR : STYLE_SLUGS;
  const slug = first === 'tools' ? third : second;
  // The data Next asks for goes through.
  if (slug && !/\.(rsc|segments)$/.test(slug) && !known?.has(slug)) {
    return NextResponse.rewrite(new URL('/not-found-page', request.url), { status: 404 });
  }
}

// Pictures live under /gradients too (flow-gradient.webp). They are left out here and not above: each time this runs
// counts on Vercel, and a page of styles has 34 of them.
export const config = { matcher: ['/gradients/:slug([^.]+)', '/tools/:tool/:slug', '/for/:slug'] };
