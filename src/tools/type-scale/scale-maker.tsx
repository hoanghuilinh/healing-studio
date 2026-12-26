'use client';

import { useState } from 'react';
import { Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { NumberField } from '@/components/number-field';
import { btnPrimary, focusRing } from '@/lib/ui';
import { nameOf, pxText, rem } from './scale';
import { linkFor } from './settings';

export interface RatioChoice { ratio: number; label: string }

/** Sizes from one size and one ratio. */
export function ScaleMaker({ base = 16, ratio, ratios, up, down }: { base?: number; ratio: number; ratios: RatioChoice[]; up: number; down: number }) {
  const [size, setSize] = useState(base), [by, setBy] = useState(ratio), [said, setSaid] = useState('');
  const steps = Array.from({ length: up + down + 1 }, (_, i) => up - i).map((step) => ({ step, name: nameOf(step), px: size * by ** step }));
  const css = `:root {\n${[...steps].reverse().map((x) => `  --text-${x.name}: ${rem(x.px)};`).join('\n')}\n}\n`;
  const copy = () => navigator.clipboard.writeText(css).then(() => setSaid('Copied as CSS variables'), () => setSaid('Copy failed. Your browser blocked the clipboard.'));
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <NumberField label="Size of the text" unit="px" value={size} min={8} max={40} step={0.5} onChange={(v) => { setSize(v); setSaid(''); }} />
      <Chips label="Ratio" value={String(by)} options={ratios.map((r) => ({ id: String(r.ratio), label: r.label }))} onChange={(v) => { setBy(Number(v)); setSaid(''); }} />
      <ul aria-label="The sizes" className="flex flex-col overflow-hidden">
        {steps.map((x) => (
          <li key={x.step} className="flex items-center gap-4 border-b border-border py-1.5 last:border-b-0">
            <span className="w-24 flex-none text-xs text-muted-foreground tabular-nums"><span translate="no" className="block font-mono text-foreground">{pxText(x.px)}px</span>{rem(x.px)}</span>
            <span aria-hidden="true" className="min-w-0 flex-1 overflow-hidden leading-[1.15] font-medium tracking-tight whitespace-nowrap" style={{ fontSize: rem(x.px) }}>Good type</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className={btnPrimary} onClick={copy}><Icon name="copy" />Copy as CSS</button>
        <a href={`/tools/type-scale${linkFor({ base: Math.min(28, Math.max(12, size)), ratio: by }, { up, down })}`} className={`rounded-sm text-sm font-medium underline underline-offset-2 ${focusRing}`}>See it on a page</a>
        <p role="status" className="text-xs text-muted-foreground"><span className="block">{said}</span></p>
      </div>
    </div>
  );
}
