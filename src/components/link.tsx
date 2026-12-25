'use client';

import NextLink from 'next/link';
import { useState, type ComponentProps } from 'react';

/**
 * A link inside the site. Its page is fetched once somebody is about to press it, not as soon as the link can
 * be seen, which is what Next does: a third of all requests were for pages that nobody opened, and Vercel's
 * free plan has a million of them a month.
 */
export function Link(props: Omit<ComponentProps<typeof NextLink>, 'prefetch'>) {
  const [soon, setSoon] = useState(false);
  const now = () => setSoon(true);
  return <NextLink {...props} prefetch={soon ? null : false} onMouseEnter={now} onTouchStart={now} onFocus={now} />;
}
