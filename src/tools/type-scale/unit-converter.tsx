'use client';

import { useState } from 'react';
import { NumberField } from '@/components/number-field';
import { Card, Result } from './card';
import { rem } from './scale';
import { UNITS, convert, say, type Unit } from './units';

/** One size in two units: either may be typed. */
export function UnitConverter({ from, to, value }: { from: Unit; to: Unit; value: number }) {
  const [amount, setAmount] = useState(value), [around, setAround] = useState(16);
  const relative = [from, to].find((u) => u === 'rem' || u === 'em'), px = convert(amount, from, 'px', around), out = convert(amount, from, to, around);
  const most = (u: Unit) => (u === 'px' || u === 'pt' ? 4000 : 250);
  return (
    <Card sample={<span className="leading-none font-medium tracking-tight whitespace-nowrap" style={{ fontSize: rem(Math.min(px, 400)) }}>Read me</span>}>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={UNITS[from].label} unit={from} value={amount} min={0} max={most(from)} step={from === 'px' || from === 'pt' ? 1 : 0.125} onChange={setAmount} />
        <NumberField label={UNITS[to].label} unit={to} value={out} min={0} max={most(to)} step={to === 'px' || to === 'pt' ? 1 : 0.125} onChange={(v) => setAmount(+convert(v, to, from, around).toFixed(6))} />
      </div>
      {relative && <NumberField label={relative === 'rem' ? 'Text size of the browser' : 'Size of the text around it'} unit="px" value={around} min={6} max={200} onChange={setAround} />}
      <Result label="To copy" code={say(out, to)} note={relative === 'rem' ? '16px unless the reader, or your CSS, set another size on html.' : relative === 'em' ? 'For padding and margins, “around” is the text of the element itself.' : 'This holds on every screen: in CSS, both are parts of the same inch.'} />
    </Card>
  );
}
