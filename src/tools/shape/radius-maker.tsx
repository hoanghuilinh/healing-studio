'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Looks, Range, Row, card } from '@/components/maker';
import { btn } from '@/lib/ui';
import { useLessMotion } from '@/state/less-motion';
import { useMaking } from './maker-parts';
import { SIDES, WAYS, anyTouch, radiusCss, radiusOf, radiusTailwind, turned, type RadiusBlob, type Side, type Touch } from './radius';
import { SECONDS } from './settings';

const NEAR = [0, 100] as const;
const placeOf = (side: Side, v: number) => (side === 'top' || side === 'bottom' ? { left: `${v}%`, top: side === 'top' ? '0' : '100%' } : { top: `${v}%`, left: side === 'left' ? '0' : '100%' });

/** The box with its blob, and a knob on each side where the line touches it. The sliders below do the same for a keyboard. */
export function RadiusMaker({ looks }: { looks: { name: string; set: Touch }[] }) {
  const { set, update } = useMaking(), { colour, second } = set.blob, less = useLessMotion(), [asked, setAsked] = useState<boolean | null>(null), plays = asked ?? !less;
  const [at, setAt] = useState(looks[0].set), [way, setWay] = useState<RadiusBlob['way']>('still'), [seconds, setSeconds] = useState(16), boxRef = useRef<HTMLDivElement>(null);
  const b: RadiusBlob = { at, way, seconds, colour, second }, tailwind = radiusTailwind(b), info = WAYS.find((w) => w.id === way)!;
  const pull = (side: Side) => (e: PointerEvent) => {
    if (!e.buttons || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect(), v = side === 'top' || side === 'bottom' ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    setAt((a) => ({ ...a, [side]: Math.round(Math.min(1, Math.max(0, v)) * 100) }));
  };
  return (
    <div className={card}>
      <style>{`@keyframes radius-turns { to { transform: rotate(1turn); } } @keyframes radius-changes { 50% { border-radius: ${radiusOf(turned(at))}; } }`}</style>
      <div className="relative grid place-items-center px-10 py-8 sm:py-10">
        <div ref={boxRef} className="relative aspect-square w-full max-w-72 outline-1 outline-border outline-dashed">
          <div role="img" aria-label="The blob" data-blob className="size-full" style={{ borderRadius: radiusOf(at), background: `linear-gradient(135deg, ${colour}, ${second})`, ...(way !== 'still' && { animationName: `radius-${way}`, animationDuration: `${seconds}s`, animationTimingFunction: way === 'turns' ? 'linear' : 'ease-in-out', animationIterationCount: 'infinite', animationPlayState: plays ? 'running' : 'paused' }) }} />
          {SIDES.map(({ id }) => (
            <span
              key={id} aria-hidden="true" data-knob={id} style={placeOf(id, at[id])} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={pull(id)}
              className={`absolute grid size-11 -translate-1/2 touch-none place-items-center ${id === 'top' || id === 'bottom' ? 'cursor-ew-resize' : 'cursor-ns-resize'}`}
            ><span className="size-4 rounded-full border-2 border-background bg-foreground shadow-[0_0_0_1px_var(--border)]" /></span>
          ))}
        </div>
        {way !== 'still' && <button type="button" className={`${btn} absolute top-0 left-0`} onClick={() => setAsked(!plays)}><Icon name={plays ? 'media-pause' : 'media-play'} />{plays ? 'Pause' : 'Play'}</button>}
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-2 min-[22rem]:grid-cols-2">
        {SIDES.map(({ id, label }) => <Range key={id} label={label} value={at[id]} within={NEAR} unit="%" onChange={(v) => setAt((a) => ({ ...a, [id]: v }))} />)}
      </div>
      <Looks label="Ready shapes" looks={looks} on={(s) => radiusOf(s) === radiusOf(at)} columns="grid-cols-4 min-[28rem]:grid-cols-6" shape="aspect-square" onPick={setAt}
        draw={(s) => <span className="block size-full p-1.5"><span className="block size-full" style={{ borderRadius: radiusOf(s), background: `linear-gradient(135deg, ${colour}, ${second})` }} /></span>} />
      <Row label="Movement"><Chips label="Movement" value={way} options={WAYS} onChange={setWay} /></Row>
      <p className="-mt-2 text-xs text-muted-foreground">{info.note}</p>
      {way !== 'still' && <Range label="One round" value={seconds} within={SECONDS} unit=" s" onChange={setSeconds} />}
      <div className="flex flex-wrap items-center gap-2"><button type="button" className={btn} onClick={() => setAt(anyTouch(Math.random))}><Icon name="shuffle" />New shape</button></div>
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2">
        <Hex label="first color" hex={colour} onHex={(hex) => update((now) => ({ blob: { ...now.blob, colour: hex } }))} />
        <Hex label="second color" hex={second} onHex={(hex) => update((now) => ({ blob: { ...now.blob, second: hex } }))} />
      </div>
      <Output pieces={[
        { id: 'css', label: 'CSS', code: radiusCss(b), note: 'It takes the width it is given, and is as high as it is wide.' },
        { id: 'tailwind', label: 'Tailwind', code: `${tailwind.classes}\n${tailwind.css && `\n/* and this in your CSS file */\n${tailwind.css}`}`, wrap: !tailwind.css, note: 'For version 4. In version 3 the gradient is bg-gradient-to-br.' },
        { id: 'line', label: 'One line', code: `border-radius: ${radiusOf(at)};\n`, wrap: true },
      ]} />
    </div>
  );
}
