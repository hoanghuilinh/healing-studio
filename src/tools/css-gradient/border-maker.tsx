'use client';

import { Check, Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Row, card, ring } from '@/components/maker';
import { PAGE, cssOf, imagesOf, utilityOf } from './code';
import type { Gradient } from './gradient';
import { WORDS, borderStyle } from './look';
import { Colours, Looks, useMaking } from './maker-parts';
import type { Ready } from './ready';

const LINES = [1, 2, 4, 8], CORNERS = [{ id: '0', label: 'Square' }, { id: '8', label: 'Small' }, { id: '16', label: 'Medium' }, { id: '32', label: 'Round' }];

export function BorderMaker({ looks }: { looks: Ready[] }) {
  const { set, update } = useMaking(), g = set.main, image = imagesOf(g).now, pick = (main: Gradient) => update({ main });
  return (
    <div className={card}>
      <div role="img" aria-label="A card with this border, on a light and on a dark page" className={`grid grid-cols-2 overflow-clip rounded-xl ${ring}`}>
        {[{ page: PAGE.light, ink: WORDS.dark, quiet: '#52525B', dots: '#D4D4D8' }, { page: PAGE.dark, ink: '#F4F4F5', quiet: '#D4D4D8', dots: '#52525B' }].map((p) => {
          const { box, ring: line } = borderStyle(image, set, p.page);
          return (
            <span key={p.page} aria-hidden="true" className="grid min-w-0 items-center p-3 sm:p-5" style={{ color: p.ink, background: set.hollow ? `radial-gradient(${p.dots} 1.5px, transparent 2px) 0 0 / 14px 14px, ${p.page}` : p.page }}>
              <span data-gradient className="relative flex min-w-0 flex-col gap-1 p-4 sm:p-5" style={box}>
                {line && <span className="pointer-events-none absolute inset-0 rounded-[inherit]" style={line} />}
                <span className="truncate font-semibold tracking-tight">Pro plan</span>
                <span className="text-xs sm:text-sm" style={{ color: p.quiet }}>For a card, a button or a field.</span>
              </span>
            </span>
          );
        })}
      </div>
      <Looks looks={looks} on={g} draw={(x) => ({ background: imagesOf(x).now })} onPick={pick} />
      <Colours />
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Row label="Width"><Chips label="Width" value={`${set.line}`} options={LINES.map((v) => ({ id: `${v}`, label: `${v}px` }))} onChange={(v) => update({ line: Number(v) })} /></Row>
        <Row label="Corners"><Chips label="Corners" value={`${set.radius}`} options={CORNERS} onChange={(v) => update({ radius: Number(v) })} /></Row>
      </div>
      <Check checked={set.hollow} onChange={(hollow) => update({ hollow })} title="See-through inside">What is behind shows through. Otherwise the inside has a color of its own.</Check>
      <Output pieces={[
        { id: 'css', label: 'CSS', code: cssOf(g, { ...set, use: 'border' }), note: set.hollow ? undefined : 'Set --gradient-border-inside to the color of your surface.' },
        { id: 'tailwind', label: 'Tailwind', code: utilityOf(g, { ...set, use: 'border' }), note: 'Tailwind has no classes for this. With this in your CSS file, gradient-border is one, and md:gradient-border works too.' },
      ]} />
    </div>
  );
}
