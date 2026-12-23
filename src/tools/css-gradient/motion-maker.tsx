'use client';

import { useState } from 'react';
import { Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Icon } from '@/components/icon';
import { Row, card, ring } from '@/components/maker';
import { btn } from '@/lib/ui';
import { useLessMotion } from '@/state/less-motion';
import { PAGE, imagesOf } from './code';
import type { Gradient } from './gradient';
import { WORDS, bestWords } from './look';
import { Colours, Looks, useMaking } from './maker-parts';
import { MOTIONS, PACES, motionCss, motionTailwind, type Motion } from './motion';
import type { Ready } from './ready';

const SPEEDS = [{ id: '0', label: 'Slow' }, { id: '1', label: 'Medium' }, { id: '2', label: 'Fast' }];

/** Drawn by the very code that is copied. It moves until somebody stops it, or stands still where people ask for that. */
export function MotionMaker({ looks }: { looks: Ready[] }) {
  const { set, update } = useMaking(), g = set.main, pick = (main: Gradient) => update({ main });
  const [motion, setMotion] = useState<Motion>('drift'), [speed, setSpeed] = useState('1'), [asked, setAsked] = useState<boolean | null>(null);
  const less = useLessMotion(), plays = asked ?? !less;
  const made = { g, motion, seconds: PACES[motion][Number(speed)] }, edge = motion === 'border';
  return (
    <div className={card}>
      <style>{`${motionCss(made, asked === true)}${plays ? '' : '[data-sample].moving-gradient { animation-play-state: paused; }'}`}</style>
      <div className={`relative overflow-clip rounded-xl ${edge ? ring : ''}`} style={edge ? { background: PAGE.light, color: WORDS.dark } : { color: bestWords(g).colour }}>
        <div className={edge ? 'grid h-52 place-items-center px-6' : ''}>
          <div data-sample className={`moving-gradient grid place-items-center text-center ${edge ? 'w-full max-w-72 px-6 py-7 [--moving-gradient-inside:#FFFFFF]' : 'h-52 p-6'}`}>
            <span className="text-2xl font-semibold tracking-tight">{edge ? 'Look here' : 'It moves by itself'}</span>
          </div>
        </div>
        <button type="button" className={`${btn} absolute right-3 bottom-3`} onClick={() => setAsked(!plays)}><Icon name={plays ? 'media-pause' : 'media-play'} />{plays ? 'Pause' : 'Play'}</button>
      </div>
      <Row label="How it moves"><Chips label="How it moves" value={motion} options={MOTIONS} onChange={setMotion} /></Row>
      <p className="-mt-2 text-xs text-muted-foreground">{MOTIONS.find((m) => m.id === motion)!.note}</p>
      <Row label="Speed"><Chips label="Speed" value={speed} options={SPEEDS} onChange={setSpeed} /></Row>
      <Looks looks={looks} on={g} draw={(x) => ({ background: imagesOf(x).now })} onPick={pick} />
      <Colours />
      <Output pieces={[
        { id: 'css', label: 'CSS', code: motionCss(made) },
        { id: 'tailwind', label: 'Tailwind', code: motionTailwind(made), note: 'With this in your CSS file, moving-gradient is a class of Tailwind CSS 4.' },
      ]} />
    </div>
  );
}
