'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { selectsAll, useEarlyText } from '@/lib/fields';
import { passText } from '@/lib/pass-text';
import { btnPrimary, focusRing } from '@/lib/ui';
import { pxText, ratioName, rem } from './scale';
import { EXAMPLE, nearestScale, readSizes } from './stylesheet';

/** Two sizes less than this apart look the same, or like a mistake. */
const APART = 1.09;

/** Every size of text in what is pasted, how often it is used, and which ones could go. `tool`: where the file is put on a scale. */
export function SizeFinder({ tool }: { tool: string }) {
  const [text, setText] = useState(EXAMPLE), [said, setSaid] = useState(''), fieldRef = useRef<HTMLTextAreaElement>(null);
  useEarlyText(fieldRef, setText);
  const late = useDeferredValue(text), { sizes, left, fit } = useMemo(() => { const found = readSizes(late); return { ...found, fit: nearestScale(found) }; }, [late]);
  const close = sizes.map((s, i) => (i && sizes[i - 1].px / s.px < APART ? sizes[i - 1].px : null)), few = close.filter(Boolean).length;
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="css-to-check" className="text-sm font-medium">Your CSS</label>
        <textarea ref={fieldRef} id="css-to-check" className={`h-40 resize-y overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre ${focusRing}`} value={text} spellCheck={false} autoCapitalize="none" autoCorrect="off" wrap="off"
          placeholder="Paste a stylesheet, a component or design tokens" {...(text === EXAMPLE && selectsAll)} onChange={(e) => { setText(e.target.value); setSaid(''); }} />
      </div>
      <div role="status" className="text-sm">
        <p className="font-medium">{sizes.length ? `${sizes.length} ${sizes.length === 1 ? 'size' : 'sizes'}${few ? `, ${few} of them close to the one above` : ''}` : text ? 'There is no size of text in it that holds everywhere.' : 'Nothing yet.'}</p>
        {left > 0 && <p className="mt-0.5 text-xs text-muted-foreground">{left} more in em, % or vw, which go by the text around them or by the screen.</p>}
      </div>
      {sizes.length > 0 && (
        <div tabIndex={0} role="region" aria-label="Every size in it" className={`max-h-72 overflow-y-auto rounded-xl border border-border ${focusRing}`}>
          <table className="w-full text-left text-sm tabular-nums [&_:is(td,th)]:px-3 [&_:is(td,th)]:py-1.5">
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground"><tr>{['Size', 'REM', 'Used', 'Close to'].map((h) => <th key={h} scope="col" className="font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {sizes.map((s, i) => <tr key={s.px}><th scope="row" className="font-medium">{pxText(s.px)}px</th><td translate="no" className="font-mono text-xs">{rem(s.px)}</td><td>{s.uses}</td><td>{close[i] ? `${pxText(close[i])}px` : ''}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <a className={btnPrimary} href={tool} onClick={(e) => { if (!passText(text)) { e.preventDefault(); setSaid('This file is too long to pass on. Open it in the tool instead.'); } }}>Put them on a scale</a>
        <p role="status" className="min-w-0 flex-1 basis-40 text-xs text-muted-foreground"><span className="block">{said || (fit && `${fit.up + fit.down + 1} sizes from ${fit.base}px × ${fit.ratio}${ratioName(fit.ratio) ? `, ${ratioName(fit.ratio)},` : ''} come nearest.`)}</span></p>
      </div>
    </div>
  );
}
