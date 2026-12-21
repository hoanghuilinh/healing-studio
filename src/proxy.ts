import { NextResponse, type NextRequest } from 'next/server';
import { STYLES, styleSlug } from '@/data/styles';
import { SCREENSHOT_TEMPLATES } from '@/data/screenshot-templates';
import { COLLECTIONS } from '@/data/collections';
import { SHOWCASE_TEMPLATES } from '@/data/showcase-templates';
import { MOCKUP_TEMPLATES } from '@/data/mockup-templates';

// Unknown style pages answer 404 straight away. Without this, the first visit to an
// unknown /gradients/<slug> gets a 200 while Next renders it in the background
// (cacheComponents), which search engines would read as a real page.
// The same for templates under /tools/screenshot, /tools/showcase-video and /tools/mockup, and collections under /for.
const SLUGS = new Set(STYLES.map(styleSlug));
const TEMPLATES = new Set(SCREENSHOT_TEMPLATES.map((t) => t.slug));
const FOR = new Set(COLLECTIONS.map((c) => c.slug));
const SHOWCASE = new Set(SHOWCASE_TEMPLATES.map((t) => t.slug));
const MOCKUP = new Set(MOCKUP_TEMPLATES.map((t) => t.slug));

export function proxy(request: NextRequest) {
  const parts = request.nextUrl.pathname.split('/');
  const known = parts[1] === 'tools' ? (parts[2] === 'showcase-video' ? SHOWCASE : parts[2] === 'mockup' ? MOCKUP : TEMPLATES) : parts[1] === 'for' ? FOR : SLUGS;
  const slug = parts[1] === 'tools' ? parts[3] : parts[2];
  // Pictures live under /gradients too (flow-gradient.webp): leave files alone.
  if (slug && !slug.includes('.') && !known.has(slug)) {
    return NextResponse.rewrite(new URL('/not-found-page', request.url), { status: 404 });
  }
}

export const config = {
  matcher: ['/gradients/:slug', '/tools/screenshot/:slug', '/tools/showcase-video/:slug', '/tools/mockup/:slug', '/for/:slug'],
};
