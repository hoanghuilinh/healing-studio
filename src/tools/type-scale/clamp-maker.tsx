'use client';

import { useState } from 'react';
import { Chips } from '@/components/choices';
import { NumberField } from '@/components/number-field';
import { Card, Result } from './card';
import { clampOf, pxText, rem, sizeAt } from './scale';

const WIDTHS = [320, 375, 768, 1024, 1280, 1440, 1920], BY = [{ id: 'vw', label: 'Screen' }, { id: 'cqi', label: 'Container' }] as const;

/** One size that grows with the screen, as clamp(). */
export function ClampMaker({ small = 20, large = 32, from = 360, to = 1280 }: { small?: number; large?: number; from?: number; to?: number }) {
  const [s, setS] = useState({ small, large, from, to }), [by, setBy] = useState<'vw' | 'cqi'>('vw');
  const set = (patch: Partial<typeof s>) => setS((now) => ({ ...now, ...patch }));
  const right = s.to > s.from, code = right ? clampOf(s.small, s.large, s.from, s.to, by) : `${+(s.small / 16).toFixed(4)}rem`;
  const ends = { small: { width: s.from, base: 0, ratio: 1 }, large: { width: s.to, base: 0, ratio: 1 } }, at = (width: number) => (right ? sizeAt(ends, s, width) : s.small);
  const stuck = Math.max(s.small, s.large) > 2.5 * Math.min(s.small, s.large);
  return (
    <Card sample={<span className="leading-tight font-medium tracking-tight text-balance" style={{ fontSize: by === 'vw' ? code : rem(s.small) }}>Text that grows with the page</span>}>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Smallest" unit="px" value={s.small} min={1} max={400} onChange={(v) => set({ small: v })} />
        <NumberField label="Largest" unit="px" value={s.large} min={1} max={400} onChange={(v) => set({ large: v })} />
        <NumberField label="Up to a width of" unit="px" value={s.from} min={200} max={4000} step={10} onChange={(v) => set({ from: v })} />
        <NumberField label="From a width of" unit="px" value={s.to} min={200} max={4000} step={10} onChange={(v) => set({ to: v })} />
      </div>
      <Chips label="Grow with" value={by} options={BY} onChange={setBy} />
      <Result label="CSS" code={`font-size: ${code};`} note={!right ? 'The second width has to be larger than the first.' : stuck ? 'Careful: this grows to more than two and a half times its smallest size. People who zoom in cannot make it twice as large, which WCAG 1.4.4 asks for.' : by === 'cqi' ? 'Give the box around it container-type: inline-size.' : 'People can zoom in to twice the size, as WCAG 1.4.4 asks.'} />
      <table className="w-full table-fixed text-center text-xs tabular-nums">
        <caption className="sr-only">The size at some widths</caption>
        <thead><tr className="text-muted-foreground">{WIDTHS.map((w) => <th key={w} scope="col" className="pb-1 font-normal">{w}</th>)}</tr></thead>
        <tbody><tr>{WIDTHS.map((w) => <td key={w} className="font-medium">{pxText(at(w))}</td>)}</tr></tbody>
      </table>
    </Card>
  );
}
