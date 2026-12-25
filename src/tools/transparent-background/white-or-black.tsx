'use client';

// A logo in white and in black on any color, with how well each stands out from it.
import { useState } from 'react';
import { Hex } from '@/components/hex-field';
import { contrast } from '@/engine/color';
import { chip } from '@/lib/ui';

const COLOURS = [{ hex: '#F2C14E', name: 'Straw yellow' }, { hex: '#1F6F5C', name: 'Fir green' }, { hex: '#D94F30', name: 'Brick red' }, { hex: '#7FB7E6', name: 'Sky blue' }, { hex: '#8A8F98', name: 'Gray' }];
const KINDS = [{ name: 'White', hex: '#FFFFFF', file: '/cut/logo-white.webp' }, { name: 'Black', hex: '#000000', file: '/cut/logo-black.webp' }];

export function WhiteOrBlack() {
  const [hex, setHex] = useState(COLOURS[0].hex), ratios = KINDS.map((k) => contrast(k.hex, hex)), best = ratios[0] > ratios[1] ? 0 : 1;
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:items-center">
      <div className="flex min-w-0 flex-col gap-4">
        <Hex label="color behind the logo" hex={hex} onHex={setHex} />
        <div role="group" aria-label="Colors to try" className="flex flex-wrap gap-1.5">
          {COLOURS.map((c) => <button key={c.hex} type="button" className={`${chip(c.hex === hex)} inline-flex items-center gap-2`} aria-pressed={c.hex === hex} onClick={() => setHex(c.hex)}><span aria-hidden="true" className="size-3.5 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.4)]" style={{ background: c.hex }} />{c.name}</button>)}
        </div>
        <p aria-live="polite" className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Here {KINDS[best].name.toLowerCase()} reads better.</strong> Its contrast is {ratios[best].toFixed(1)} to 1, that of {KINDS[1 - best].name.toLowerCase()} {ratios[1 - best].toFixed(1)} to 1.</p>
      </div>
      <ul className="grid grid-cols-1 gap-3 min-[28rem]:grid-cols-2">
        {KINDS.map((k, i) => (
          <li key={k.name}>
            <div className="relative aspect-[3/2] overflow-clip rounded-2xl forced-color-adjust-none" style={{ background: hex }}>
              <img src={k.file} alt={`The logo in ${k.name.toLowerCase()} on this color`} width={1024} height={521} loading="lazy" decoding="async" className="absolute inset-0 m-auto h-auto w-[92%]" />
              <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]" />
            </div>
            <p className="mt-2 flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{k.name}</span><span className="text-muted-foreground tabular-nums">{ratios[i].toFixed(1)} to 1</span></p>
          </li>
        ))}
      </ul>
    </div>
  );
}
