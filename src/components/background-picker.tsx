'use client';

import { useState } from 'react';
import { renderThumb } from '@/engine/renderer';
import type { Background } from '@/lib/backgrounds';
import { focusRing } from '@/lib/ui';

/**
 * The gradient backgrounds a tool can sit its work on: the 34 styles, and the person's own gradient if any.
 * The first pictures load at once: on phones they are the largest thing on screen (LCP).
 */
export function BackgroundPicker({ backgrounds, value, onPick, hasDraft }: { backgrounds: Background[]; value: string; onPick: (id: string) => void; hasDraft: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Background</h2>
      <ul className="grid grid-cols-2 gap-2.5">
        {backgrounds.map((b, i) => (
          <li key={b.id}>
            <button className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={value === b.id} onClick={() => onPick(b.id)}>
              {b.thumb
                 
                ? <img src={b.thumb} alt="" width={640} height={360} loading={i < 4 ? 'eager' : 'lazy'} fetchPriority={i < 2 ? 'high' : 'auto'} className={`aspect-video w-full rounded-lg object-cover ${value === b.id ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />
                : <DraftThumb bg={b} on={value === b.id} />}
              <span className="truncate text-xs">{b.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!hasDraft && <p className="text-xs text-muted-foreground">Gradients you make in the <a className="underline underline-offset-2" href="/tools/gradient">gradient tool</a> show here too.</p>}
    </div>
  );
}

/** The gradient-tool draft has no picture on disk: draw a small one. */
function DraftThumb({ bg, on }: { bg: Background; on: boolean }) {
  const [src] = useState(() => { try { return renderThumb(bg.design(), 192, 108); } catch { return ''; } });
   
  return <img src={src} alt="" width={192} height={108} className={`aspect-video w-full rounded-lg object-cover ${on ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />;
}
