'use client';

import { useState } from 'react';
import { Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Row, card, ring } from '@/components/maker';
import { ratioText } from '@/engine/color';
import { btn } from '@/lib/ui';
import { BUTTON, HOVERS, buttonCss, buttonTailwind, type Hover } from './button';
import { imagesOf } from './code';
import { fit, type Gradient } from './gradient';
import { WORDS, bestWords } from './look';
import { Colours, Looks, useMaking } from './maker-parts';
import type { Ready } from './ready';

const CORNERS = [{ id: '0', label: 'Square' }, { id: '8', label: 'Small' }, { id: '14', label: 'Medium' }, { id: '999', label: 'Pill' }];

/** The button itself, drawn by the very code that is copied, at rest and under the pointer. */
export function ButtonMaker({ looks }: { looks: Ready[] }) {
  const { set, update } = useMaking(), g = set.main, pick = (main: Gradient) => update({ main });
  const [hover, setHover] = useState<Hover>('slide'), [radius, setRadius] = useState('999');
  const made = { g, hover, radius: Number(radius) }, words = bestWords(g), reads = Math.max(words.white, words.dark);
  return (
    <div className={card}>
      <style>{buttonCss(made) + buttonCss(made, '.is-over')}</style>
      <div className={`grid grid-cols-2 gap-3 rounded-xl px-2 py-8 text-sm sm:text-base ${ring}`} style={{ background: '#FFFFFF', color: WORDS.dark }}>
        <span className="flex min-w-0 flex-col items-center gap-3"><button type="button" className={BUTTON}>Get started</button><span className="text-xs">Try it</span></span>
        <span className="flex min-w-0 flex-col items-center gap-3"><span aria-hidden="true" className={`${BUTTON} is-over`}>Get started</span><span className="text-xs">Under the pointer</span></span>
      </div>
      <Looks looks={looks} on={g} draw={(x) => ({ background: imagesOf(x).now })} onPick={pick} />
      <Colours />
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span role="status" className="flex-1 basis-48"><span className="block">{words.colour === WORDS.white ? 'White' : 'Dark'} words on it: {ratioText(reads)} at worst.{reads < 4.5 && ' A label needs 4.5:1.'}</span></span>
        {reads < 4.5 && <button type="button" className={btn} onClick={() => pick(fit(g, words.colour, 4.5))}>{words.colour === WORDS.white ? 'Darken it enough' : 'Lighten it enough'}</button>}
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Row label="Under the pointer"><Chips label="Under the pointer" value={hover} options={HOVERS} onChange={setHover} /></Row>
        <Row label="Corners"><Chips label="Corners" value={radius} options={CORNERS} onChange={setRadius} /></Row>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">{HOVERS.find((h) => h.id === hover)!.note}</p>
      <Output pieces={[
        { id: 'css', label: 'CSS', code: buttonCss(made) },
        { id: 'tailwind', label: 'Tailwind', code: buttonTailwind(made), note: 'With this in your CSS file, gradient-button is a class of Tailwind CSS 4, and md:gradient-button works too.' },
      ]} />
    </div>
  );
}
