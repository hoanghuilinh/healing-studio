'use client';

// Shown in place of a page that stopped with an error. The tools keep their work as it changes, so
// loading the page again brings it back; when that work is what stops the tool, it can open as new.
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Brand } from '@/components/tool-poster';
import { notLoaded } from '@/lib/not-loaded';
import { reportUrl } from '@/lib/site';
import { btn, btnPrimary } from '@/lib/ui';
import { hasDraft, startFresh } from '@/state/fresh';

const reload = () => location.reload();

export default function PageError({ error }: { error: unknown }) {
  const path = usePathname();
  const tool = /^\/tools\/([a-z-]+)$/.exec(path)?.[1];
  const missing = notLoaded(error);
  const [work] = useState(() => !!tool && !missing && hasDraft(tool));
  const [full, setFull] = useState(false);
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex h-[calc(3.5rem+1px)] items-center border-b border-border bg-card px-4"><Brand /></header>
      <main className="flex flex-1 flex-col items-center justify-center gap-5 px-5 py-10 text-center">
        <div role="alert" className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{missing ? 'A part of this page did not load' : `This ${tool ? 'tool' : 'page'} stopped working`}</h1>
          <p className="mx-auto max-w-md text-balance text-muted-foreground">
            {missing ? 'Check your connection, then reload the page.' : work ? 'Reload to go on with your work. It is kept on this device.' : 'Reload the page to try again.'}
          </p>
        </div>
        <button className={btnPrimary} onClick={reload}>Reload</button>
        {work && (
          <div className="flex flex-col items-center gap-2.5">
            <p className="max-w-md text-sm text-balance text-muted-foreground">If it stops again, open the tool as new. Your work moves to your saved versions.</p>
            <button className={btn} onClick={() => { if (startFresh(tool!)) reload(); else setFull(true); }}>Start fresh</button>
            {full && <p role="alert" className="max-w-md text-sm">The storage of your browser is full or turned off, so your work could not be moved.</p>}
          </div>
        )}
        {!missing && <p className="text-sm text-muted-foreground"><a className="underline underline-offset-2 hover:text-foreground" href={reportUrl(path, error)} target="_blank" rel="noreferrer">Report this problem</a></p>}
      </main>
    </div>
  );
}
