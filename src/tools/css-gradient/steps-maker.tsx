'use client';

import { useRef, useState } from 'react';
import { Chips } from '@/components/choices';
import { contrast } from '@/engine/color';
import { useEarlyText } from '@/lib/fields';
import { focusRing } from '@/lib/ui';
import { BLENDS, colourAt, toldBlend, type Blend, type Gradient } from './gradient';
import { WORDS } from './look';
import { Colours, Output, Row, card, useMaking } from './maker-parts';

const NOTES: Record<Blend, string> = {
  oklab: 'Every step looks as big as the next. Opposite colors meet in gray.',
  oklch: 'Round the color wheel: strong all the way, through the colors in between.',
  srgb: 'The average of the numbers, as older tools and browsers do it.',
};
const share = (i: number, n: number) => (i * 100) / (n - 1);

/** Two colors and those between them, as many as somebody needs. */
export function StepsMaker() {
  const { set, update } = useMaking(), g = set.main, pick = (main: Gradient) => update({ main });
  const [n, setN] = useState(7), [said, setSaid] = useState({ of: '', text: '' }), rangeRef = useRef<HTMLInputElement>(null);
  useEarlyText(rangeRef, (v) => setN(Number(v)));
  const all = Array.from({ length: n }, (_, i) => colourAt(g, share(i, n)).hex), of = all.join();
  const copy = (hex: string) => navigator.clipboard.writeText(hex).then(() => setSaid({ of, text: `${hex} copied` }), () => setSaid({ of, text: 'Copy failed. Your browser blocked the clipboard.' }));
  const [a, b] = [all[0], all[n - 1]].map((c) => c.toLowerCase());
  return (
    <div className={card}>
      <ul aria-label="The colors, press one to copy it" className="flex h-40 overflow-clip rounded-xl shadow-[0_0_0_1px_var(--border)]">
        {all.map((hex, i) => (
          <li key={i} className="flex min-w-0 flex-1">
            <button type="button" aria-label={`Copy ${hex}, step ${i + 1}`} title={hex} onClick={() => void copy(hex)} className="grid min-w-0 flex-1 place-items-center overflow-clip outline-ring focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-4" style={{ background: hex, color: contrast(hex, WORDS.white) >= 4.5 ? WORDS.white : '#000000' }}>
              <span aria-hidden="true" className="font-mono text-xs [writing-mode:vertical-rl] max-sm:text-[0.6875rem]">{n > 12 ? '' : hex}</span>
            </button>
          </li>
        ))}
      </ul>
      <Colours g={g} onChange={pick} />
      <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        <span className="flex justify-between"><span>Steps, with both ends</span><span className="text-foreground tabular-nums">{n}</span></span>
        <input ref={rangeRef} type="range" aria-label="Steps, with both ends" min={3} max={21} value={n} onChange={(e) => setN(Number(e.target.value))} className={`h-6 w-full cursor-pointer accent-foreground ${focusRing}`} />
      </label>
      <Row label="Blend"><Chips label="Blend" value={g.blend} options={BLENDS.map((x) => ({ id: x.id, label: `${x.label}, ${x.space}` }))} onChange={(id: Blend) => pick({ ...g, blend: id })} /></Row>
      <p role="status" className="-mt-2 text-xs text-muted-foreground">{said.of === of ? said.text : NOTES[g.blend]}</p>
      <Output pieces={[
        { id: 'list', label: 'HEX', code: `${all.join('\n')}\n` },
        { id: 'css', label: 'CSS', code: `:root {\n${all.map((c, i) => `  --step-${i + 1}: ${c.toLowerCase()};\n`).join('')}}\n` },
        { id: 'js', label: 'JavaScript', code: `const colors = [${all.map((c) => `'${c.toLowerCase()}'`).join(', ')}];\n` },
        { id: 'mix', label: 'color-mix()', code: `:root {\n${all.map((_, i) => `  --step-${i + 1}: ${i === 0 ? a : i === n - 1 ? b : `color-mix(in ${toldBlend(g)}, ${a}, ${b} ${+share(i, n).toFixed(2)}%)`};\n`).join('')}}\n`, note: 'The browser works them out, in Chrome and Edge from 111, Safari from 16.2 and Firefox from 113.' },
      ]} />
    </div>
  );
}
