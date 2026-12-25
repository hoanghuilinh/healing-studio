'use client';

import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { appAround } from '@/lib/in-app';
import { btn, iconBtn } from '@/lib/ui';
import { Icon } from './icon';

/** Tools whose yellow button copies: that works everywhere. */
const COPIED = /^\/tools\/(css-gradient|color-converter|contrast-checker)/;
const never = () => () => {};
/** On the home screen of an iPhone a page has no browser around it either, and saves well. */
const around = () => ((navigator as { standalone?: boolean }).standalone ? null : appAround(navigator.userAgent));

/**
 * Above a tool opened from a link in a post: the browser inside an app such as LinkedIn's often drops what a page saves,
 * without a word. Said at the start, as the work done there cannot be taken along.
 */
export function InApp() {
  const path = usePathname(), app = useSyncExternalStore(never, around, () => null);
  const [closed, setClosed] = useState(false), [said, setSaid] = useState('');
  if (!app || closed || !path.startsWith('/tools/') || COPIED.test(path)) return null;
  const copy = () => navigator.clipboard.writeText(location.href).then(() => setSaid('Copied'), () => setSaid('Not copied'));
  return (
    <aside aria-label="Your browser" className="flex items-center gap-2 border-b border-border bg-muted py-2 pr-1 pl-4">
      <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-pretty">
        <strong className="font-semibold">{app} may not save files.</strong> Open this page in your browser first, from the app’s menu.
      </p>
      <button type="button" className={btn} onClick={copy}><span aria-live="polite">{said || 'Copy link'}</span></button>
      <button type="button" className={iconBtn} onClick={() => setClosed(true)} aria-label="Close"><Icon name="xmark" /></button>
    </aside>
  );
}
