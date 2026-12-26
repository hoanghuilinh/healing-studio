'use client';

import { useRef } from 'react';
import { Output } from '@/components/code-output';
import { card, ring } from '@/components/maker';
import { ratioText } from '@/engine/color';
import { useEarlyText } from '@/lib/fields';
import { btn, focusRing } from '@/lib/ui';
import { PAGE, classesOf, cssOf, imagesOf, utilityOf } from './code';
import { fit, type Gradient } from './gradient';
import { WORDS, onPages, textStyle } from './look';
import { Colours, Looks, useMaking } from './maker-parts';
import type { Ready } from './ready';

/** Words on a light and on a dark page, with the contrast of each. */
export function TextMaker({ looks }: { looks: Ready[] }) {
  const { set, update } = useMaking(), g = set.main, on = onPages(g), pick = (main: Gradient) => update({ main });
  const classes = classesOf(g, 'text'), fieldRef = useRef<HTMLInputElement>(null);
  useEarlyText(fieldRef, (words) => update({ words }));
  return (
    <div className={card}>
      <div className={`overflow-clip rounded-xl ${ring}`}>
        {[{ name: 'Light page', page: PAGE.light, ink: WORDS.dark, ratio: on.light }, { name: 'Dark page', page: PAGE.dark, ink: '#F4F4F5', ratio: on.dark }].map((p) => (
          <div key={p.name} className="flex min-h-28 flex-col px-3 py-2" style={{ background: p.page, color: p.ink }}>
            <span className="flex justify-between gap-3 text-xs"><span>{p.name}</span><span className="tabular-nums">{ratioText(p.ratio)}{p.ratio < 3 ? ', hard to read' : ''}</span></span>
            <span className="grid flex-1 place-items-center py-1">
              <span className="max-w-full text-center text-3xl leading-tight font-bold tracking-tight wrap-anywhere sm:text-4xl"><span data-gradient dir="auto" style={textStyle(imagesOf(g).now)}>{set.words || 'Your words'}</span></span>
            </span>
          </div>
        ))}
      </div>
      <input ref={fieldRef} type="text" aria-label="Your words" className={`h-11 w-full rounded-full bg-muted px-4 text-sm ${focusRing}`} placeholder="Your words" value={set.words} maxLength={60} autoComplete="off" onChange={(e) => update({ words: e.target.value })} />
      <Looks looks={looks} on={g} draw={(x) => ({ background: imagesOf(x).now })} onPick={pick} />
      <Colours />
      {Math.min(on.light, on.dark) < 3 && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex-1 basis-48">Large text needs 3:1 at its palest color.</span>
          <button type="button" className={btn} onClick={() => pick(fit(fit(g, PAGE.light, 3, PAGE.light), PAGE.dark, 3, PAGE.dark))}>Make it read on both</button>
        </div>
      )}
      <Output pieces={[
        { id: 'css', label: 'CSS', code: cssOf(g, { ...set, use: 'text' }) },
        classes ? { id: 'classes', label: 'Tailwind', code: classes, wrap: true } : { id: 'tailwind', label: 'Tailwind', code: utilityOf(g, { ...set, use: 'text' }) },
      ]} />
    </div>
  );
}
