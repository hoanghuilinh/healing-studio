'use client';

import NextLink, { useLinkStatus } from 'next/link';
import { useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';

/** The page changes in place, and a browser shows nothing while it is fetched. On a weak network that takes seconds: a line then runs along the top. */
const OnItsWay = () => useLinkStatus().pending && createPortal(<span aria-hidden="true" className="on-its-way" />, document.body);

/**
 * A link inside the site. Its page is fetched once somebody is about to press it, not as soon as the link can
 * be seen, which is what Next does: a third of all requests were for pages that nobody opened, and Vercel's
 * free plan has a million of them a month.
 */
export function Link({ children, ...props }: Omit<ComponentProps<typeof NextLink>, 'prefetch'>) {
  const [soon, setSoon] = useState(false);
  const now = () => setSoon(true);
  return <NextLink {...props} prefetch={soon ? null : false} onMouseEnter={now} onTouchStart={now} onFocus={now}>{children}<OnItsWay /></NextLink>;
}
