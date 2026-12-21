import { NextResponse, type NextRequest } from 'next/server';
import { STYLES, styleSlug } from '@/data/styles';

// Unknown style pages answer 404 straight away. Without this, the first visit to an
// unknown /gradients/<slug> gets a 200 while Next renders it in the background
// (cacheComponents), which search engines would read as a real page.
const SLUGS = new Set(STYLES.map(styleSlug));

export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split('/')[2];
  // Pictures live under /gradients too (flow-gradient.webp): leave files alone.
  if (slug && !slug.includes('.') && !SLUGS.has(slug)) {
    return NextResponse.rewrite(new URL('/not-found-page', request.url), { status: 404 });
  }
}

export const config = {
  matcher: '/gradients/:slug',
};
