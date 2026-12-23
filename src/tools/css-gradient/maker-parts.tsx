'use client';

// What the makers of the pages under /tools/css-gradient share besides src/components/maker.tsx.
import type { CSSProperties } from 'react';
import { Hex } from '@/components/hex-field';
import { Looks as Ready, makingOf } from '@/components/maker';
import type { Gradient } from './gradient';
import type { Ready as Look } from './ready';
import type { Settings } from './settings';

const making = makingOf<Settings>('/tools/css-gradient');
export const Maker = making.Maker, ToolLink = making.ToolLink, useMaking = making.useMaking;

/** The colors of the gradient, each to change. */
export function Colours() {
  const { set: { main: g }, update } = useMaking();
  const names = g.stops.length > 2 ? ['first color', 'middle color', 'last color'] : ['first color', 'last color'];
  return (
    <div className={`grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 ${g.stops.length > 2 ? 'sm:grid-cols-3' : ''}`}>
      {g.stops.slice(0, 3).map((s, i) => <Hex key={i} label={names[i]} hex={s.hex} onHex={(hex) => update(({ main }) => ({ main: { ...main, stops: main.stops.map((x, k) => (k === i ? { ...x, hex } : x)) } }))} />)}
    </div>
  );
}

/** The ready gradients of a page. `draw` is what one looks like in small. */
export function Looks({ looks, on, draw, onPick }: { looks: Look[]; on: Gradient; draw: (g: Gradient) => CSSProperties; onPick: (g: Gradient) => void }) {
  return <Ready label="Ready gradients" looks={looks} on={(g) => JSON.stringify(g) === JSON.stringify(on)} draw={(g) => <span className="block size-full" style={draw(g)} />} onPick={onPick} />;
}
