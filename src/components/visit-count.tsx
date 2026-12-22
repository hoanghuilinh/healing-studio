'use client';

import { Analytics } from '@vercel/analytics/next';
import { pageAddress } from '@/lib/site';

/** Counts visits (Vercel Web Analytics, without cookies): the page, never the work that a shared link carries. */
export function VisitCount() {
  return <Analytics beforeSend={(event) => ({ ...event, url: pageAddress(event.url) })} />;
}
