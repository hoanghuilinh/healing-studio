'use client';

import { useState } from 'react';
import { Check } from '@/components/choices';
import { NumberField } from '@/components/number-field';
import { Card, Result } from './card';
import { rem } from './scale';
import { onGrid } from './units';

/** Line height from pixels to a plain number and back, on a grid when wanted. */
export function LineHeightMaker({ size: start = 16, line = 24 }: { size?: number; line?: number }) {
  const [size, setSize] = useState(start), [ratio, setRatio] = useState(line / start), [grid, setGrid] = useState(true);
  const px = grid ? onGrid(size * ratio, size) : size * ratio, value = +(px / size).toFixed(4);
  return (
    <Card sample={<p className="min-w-0 flex-1" style={{ fontSize: rem(size), lineHeight: value, background: `repeating-linear-gradient(transparent 0 calc(${rem(px)} - 1px), var(--border) calc(${rem(px)} - 1px) ${rem(px)})` }}>Lines need air between them, more when they are long and less when the text is large.</p>}>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Size of the text" unit="px" value={size} min={6} max={200} onChange={setSize} />
        <NumberField label="Line height" unit="px" value={px} min={Math.ceil(size * 0.8)} max={600} step={grid ? 4 : 1} places={2} onChange={(v) => setRatio(v / size)} />
      </div>
      <Check checked={grid} onChange={setGrid} title="Keep to a grid of 4px">Line heights of 20, 24, 28 and so on, so that text lines up with everything around it.</Check>
      <Result label="CSS" code={`font-size: ${rem(size)};\nline-height: ${value};`} note={`${value} times the size: ${value < 1.15 ? 'only for a few large words.' : value < 1.4 ? 'for titles and short labels.' : value < 1.8 ? 'for running text.' : 'more than most text needs.'}`} />
    </Card>
  );
}
