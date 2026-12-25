'use client';

import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { appAround } from '@/lib/in-app';
import { hearReads, lastRead, reads } from '@/lib/reads';
import { btn, iconBtn } from '@/lib/ui';
import { Icon } from './icon';

/** Tools whose yellow button copies: that works everywhere. */
const COPIED = /^\/tools\/(css-gradient|color-converter|contrast-checker)/;
const never = () => () => {};
/** On the home screen of an iPhone a page has no browser around it either, and saves well. */
const around = () => ((navigator as { standalone?: boolean }).standalone ? null : appAround(navigator.userAgent));

/** Above a tool, when the browser stands in the way of what is made there. Else nobody would learn of it before a file is opened. */
export function BrowserNote() {
  const path = usePathname(), app = useSyncExternalStore(never, around, () => null), [closed, setClosed] = useState(false);
  if (closed || !path.startsWith('/tools/')) return null;
  const close = <button type="button" className={iconBtn} onClick={() => setClosed(true)} aria-label="Close"><Icon name="xmark" /></button>;
  if (app) return COPIED.test(path) ? null : <InApp app={app} close={close} />;
  return <Hiding close={close} />;
}

function Note({ title, children, act }: { title: string; children: ReactNode; act: ReactNode }) {
  return (
    <aside aria-label="Your browser" className="flex items-center gap-2 border-b border-border bg-muted py-2 pr-1 pl-4">
      <p aria-live="polite" className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-pretty"><strong className="font-semibold">{title}</strong> {children}</p>
      {act}
    </aside>
  );
}

/** Opened from a link in a post: the browser inside an app such as LinkedIn's often drops what a page saves, without a word. Said at the start: the work cannot be taken along to another browser. */
function InApp({ app, close }: { app: string; close: ReactNode }) {
  const [said, setSaid] = useState('');
  const copy = () => navigator.clipboard.writeText(location.href).then(() => setSaid('Copied'), () => setSaid('Not copied'));
  return (
    <Note title={`${app} may not save files.`} act={<><button type="button" className={btn} onClick={copy}><span aria-live="polite">{said || 'Copy link'}</span></button>{close}</>}>
      Open this page in your browser first, from the app’s menu.
    </Note>
  );
}

/**
 * Something had to be read from a canvas, and the browser gave out noise. Firefox, and those made of it, ask the person when
 * that happens in a press. Nothing tells a page that they have allowed it: this goes away with the next thing that is read and is right.
 */
function Hiding({ close }: { close: ReactNode }) {
  const hides = useSyncExternalStore(hearReads, () => lastRead() === 'noise', () => false), [asked, setAsked] = useState(0);
  if (!hides) return null;
  // Not with the second half of a double click.
  const act = <><button type="button" className={btn} onClick={(e) => { if (e.detail < 2) { reads(); setAsked(asked + 1); } }}>{asked ? 'Done' : 'Allow'}</button>{close}</>;
  if (!asked) return <Note title="Your browser hides pictures from this page." act={act}>What you save here would be noise until you allow it. Nothing leaves your device.</Note>;
  return asked < 2
    ? <Note title="Pick Allow in the question beside the address." act={act}>Then press Done.</Note>
    : <Note title="They are still hidden." act={act}>Your answer is kept beside the address. Change it there, then press Done.</Note>;
}
