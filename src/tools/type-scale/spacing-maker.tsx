'use client';

import { useState } from 'react';
import { NumberField } from '@/components/number-field';
import { Card, Result } from './card';
import { rem } from './scale';

/** Letter spacing as a design tool has it, in percent, and as CSS wants it. */
export function SpacingMaker({ size: start = 48, percent: first = -2 }: { size?: number; percent?: number }) {
  const [size, setSize] = useState(start), [percent, setPercent] = useState(first);
  const em = +(percent / 100).toFixed(5) + 0;
  return (
    <Card sample={<span className="leading-tight font-semibold whitespace-nowrap" style={{ fontSize: rem(size), letterSpacing: `${em}em` }}>Good type</span>}>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="In Figma" unit="%" value={percent} min={-20} max={100} step={0.5} onChange={setPercent} />
        <NumberField label="In pixels" unit="px" value={(size * percent) / 100} min={-40} max={200} step={0.1} onChange={(v) => setPercent(+((v / size) * 100).toFixed(5))} />
      </div>
      <NumberField label="Size of the text" unit="px" value={size} min={6} max={400} onChange={setSize} />
      <Result label="CSS" code={`letter-spacing: ${em === 0 ? '0' : `${em}em`};`} note="In em it stays right when the text changes size." />
    </Card>
  );
}
