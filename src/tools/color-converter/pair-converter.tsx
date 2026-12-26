'use client';

import { useState } from 'react';
import { Icon } from '@/components/icon';
import { btnPrimary, focusRing } from '@/lib/ui';
import { ColourInput } from './colour-input';
import { fits, labelOf, readColour, write, type Notation } from './convert';

/** One conversion, on the page about it. */
export function PairConverter({ from, to, hex }: { from: Notation; to: Notation; hex: string }) {
  const [colour, setColour] = useState(() => readColour(hex)!);
  const [said, setSaid] = useState('');
  const text = write(colour, to);
  const copy = () => navigator.clipboard.writeText(text).then(() => setSaid('Copied'), () => setSaid('Copy failed. Your browser blocked the clipboard.'));
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div aria-hidden="true" data-swatch className="aspect-[5/2] rounded-xl shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]" style={{ background: write(colour, 'oklch') }} />
      <div className="flex flex-col gap-1.5">
        <span aria-hidden="true" className="text-sm font-medium">{labelOf(from)}</span>
        <ColourInput label={`${labelOf(from)}, or any other format`} value={colour} start={from} pick={false} onColour={(c) => { setColour(c); setSaid(''); }} />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{labelOf(to)}</span>
        <div className="flex flex-wrap items-center gap-3">
          {/* No name, and a block inside: else Orca passes over the words when it reads the page. */}
          <output translate="no" className="min-w-0 flex-1 basis-52 rounded-2xl bg-muted px-4 py-3 font-mono text-sm break-words select-all pointer-coarse:text-base"><span className="block">{text}</span></output>
          <button type="button" className={btnPrimary} onClick={copy}><Icon name="copy" />Copy</button>
        </div>
        <p role="status" className="min-h-4 text-xs text-muted-foreground"><span className="block">{said || (to !== 'oklch' && !fits(colour, to === 'p3' ? 'p3' : 'srgb') ? `Stronger than ${labelOf(to)} can say: this is what an ordinary screen makes of it.` : '')}</span></p>
      </div>
      <a href={`/tools/color-converter#c=${encodeURIComponent(write(colour, fits(colour) ? 'hex' : 'oklch'))}&to=${to}`} className={`self-start rounded-sm text-sm font-medium underline underline-offset-2 ${focusRing}`}>Change this color in the tool</a>
    </div>
  );
}
