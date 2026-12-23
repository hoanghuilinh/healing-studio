'use client';

import { useRef, useState } from 'react';
import { Check, Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Range, Row, card } from '@/components/maker';
import { wantsLightText } from '@/engine/color';
import { asClass, asUtility } from '@/lib/css-rule';
import { useMaking } from './maker-parts';
import { ANGLES, EDGES_OF, asDivider, corners, cutAt, slantRule, type Slant } from './slant';

const DESK = { w: 1440, h: 1040 }, HAND = { w: 390, h: 780 };

/** A page with three sections, the one in the middle cut. */
function Page({ s, w, h }: { s: Slant; w: number; h: number }) {
  const phone = w === HAND.w, cut = cutAt(s.angle, w), high = Math.min(h * 0.72, h * 0.3 + cut * 2), top = (h - high) / 2 + (phone ? 6 : 30), bottom = top + high, side = phone ? 24 : 80;
  const bar = (x: number, y: number, wide: number, tall: number, faint = 1) => <rect x={x} y={y - tall / 2} width={wide} height={tall} rx={tall / 2} opacity={faint} />;
  const ink = (c: string) => (wantsLightText(c) ? '#FFFFFF' : '#17141F'), mid = (top + bottom) / 2, [head, foot] = [top / 2, (bottom + h) / 2];
  return (
    <>
      <rect width={w} height={mid} fill={s.before} />
      <rect y={mid} width={w} height={h - mid} fill={s.over ? s.after : s.before} />
      <polygon points={corners(s, w, top, bottom).map((p) => p.map((v) => Math.round(v * 10) / 10).join(',')).join(' ')} fill={s.colour} />
      <g fill={ink(s.before)}>{phone ? <>{bar(side, head - 10, 220, 22)}{bar(side, head + 24, 270, 10, 0.45)}</> : <>{bar(side, head - 16, 460, 40)}{bar(side, head + 30, 620, 14, 0.45)}</>}</g>
      <g fill={ink(s.colour)}>{phone ? <>{bar(side, mid - 30, 250, 24)}{bar(side, mid + 4, 300, 10, 0.55)}{bar(side, mid + 28, 230, 10, 0.55)}</> : <>{bar(w / 2 - 300, mid - 26, 600, 48)}{bar(w / 2 - 240, mid + 34, 480, 14, 0.55)}</>}</g>
      <g fill={ink(s.over ? s.after : s.before)}>{phone ? <>{bar(side, foot - 8, 190, 20)}{bar(side, foot + 22, 290, 10, 0.45)}</> : [0, 1, 2].map((i) => <g key={i}>{bar(side + i * 440, foot - 12, 200, 20)}{bar(side + i * 440, foot + 22, 340, 12, 0.45)}</g>)}</g>
    </>
  );
}

/** A section between two others, on a computer and on a phone: the angle is the same on both. */
export function SlantMaker({ start }: { start: Slant }) {
  const { update } = useMaking(), [s, setS] = useState(start), k = 0.72, x = DESK.w + 40 - HAND.w * k, y = DESK.h + 40 - HAND.h * k;
  // Two fields may speak up at once: each goes on from what the other left.
  const latestRef = useRef(start), change = (patch: Partial<Slant>) => { const next = latestRef.current = { ...latestRef.current, ...patch }; setS(next); update((now) => ({ divider: { ...now.divider, ...asDivider(next) } })); };
  const rule = slantRule(s), room = `Give the section ${s.edges === 'both' ? 'before it that much more room at its end, and the one after it at its start' : s.edges === 'top' ? 'before it that much more room at its end' : 'after it that much more room at its start'}: calc(4rem + ${rule.set[0].match(/[\d.]+vw/)![0]}).`;
  return (
    <div className={card}>
      <div className="keep-colours">
        <svg role="img" aria-label={`A section cut at ${s.angle} degrees, on a computer and on a phone`} viewBox={`-2 -2 ${DESK.w + 56} ${DESK.h + 56}`} className="block w-full">
          <clipPath id="slant-desk"><rect width={DESK.w} height={DESK.h} rx="20" /></clipPath><clipPath id="slant-hand"><rect width={HAND.w} height={HAND.h} rx="44" /></clipPath>
          <g clipPath="url(#slant-desk)"><Page s={s} {...DESK} /></g>
          <rect width={DESK.w} height={DESK.h} rx="20" fill="none" className="stroke-border" strokeWidth="2" />
          <rect x={x - 10} y={y - 10} width={HAND.w * k + 20} height={HAND.h * k + 20} rx="41" fill="#111113" stroke="rgb(255 255 255 / 0.35)" strokeWidth="2" />
          <g transform={`translate(${x} ${y}) scale(${k})`} clipPath="url(#slant-hand)"><Page s={s} {...HAND} /></g>
        </svg>
      </div>
      <Range label="Angle" value={s.angle} within={ANGLES} step={0.5} unit="°" onChange={(angle) => change({ angle })} />
      <Row label="Which edges"><Chips label="Which edges" value={s.edges} options={EDGES_OF} onChange={(edges) => change({ edges })} /></Row>
      <Row label="Direction">
        <span className="flex flex-wrap gap-1.5">
          <Chips label="Direction" value={s.rises ? 'up' : 'down'} options={[{ id: 'up', label: 'Up to the right' }, { id: 'down', label: 'Down to the right' }]} onChange={(v) => change({ rises: v === 'up' })} />
          {s.edges === 'both' && <Chips label="Both edges" value={s.parallel ? 'same' : 'other'} options={[{ id: 'same', label: 'The same way' }, { id: 'other', label: 'Against each other' }]} onChange={(v) => change({ parallel: v === 'same' })} />}
        </span>
      </Row>
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 sm:grid-cols-3">
        <Hex label="color of the section" hex={s.colour} onHex={(colour) => change({ colour })} />
        <Hex label={s.over ? 'color before it' : 'color of the page'} hex={s.before} onHex={(before) => change({ before })} />
        {s.over && <Hex label="color after it" hex={s.after} onHex={(after) => change({ after })} />}
      </div>
      <Check checked={s.over} onChange={(over) => change({ over })} title="The sections around it have backgrounds of their own">They go on behind the cut corners. Without this, the page shows there.</Check>
      <Output pieces={[
        { id: 'css', label: 'CSS', code: asClass('slanted', rule), note: s.over ? room : 'One class on the section. Its background may be a gradient or a photo too.' },
        { id: 'tailwind', label: 'Tailwind', code: asUtility('slanted', rule), note: `With this in your CSS file, slanted is a class of Tailwind CSS 4.${s.over ? ` ${room}` : ''}` },
      ]} />
    </div>
  );
}
