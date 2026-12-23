'use client';

// A divider where it is used: between two sections of a page, on a computer and on a phone.
import { useMemo } from 'react';
import { wantsLightText } from '@/engine/color';
import { Cover, Paths, type Photo } from './drawn';
import { MORE, WIDTH, dividerLayers, heightAt, isMoving, passOf, type Layer } from './layers';
import type { Divider } from './settings';

/** The pages a divider is shown on, in px. */
const DESK = { w: WIDTH, h: 1040 }, HAND = { w: 390, h: 780 };

/** A page of `w` by `h` px with two sections. No words on it: drawn this small they could not be read. */
function SamplePage({ d, layers, w, h, photo, plays }: { d: Divider; layers: Layer[]; w: number; h: number; photo: Photo; plays: boolean }) {
  const phone = w === HAND.w, long = isMoving(d), tall = heightAt(d, w), y = (h - tall) * (phone ? 0.56 : 0.62), side = phone ? 24 : 80, mid = w / 2;
  const ground = (from: number, to: number, colour: string, open: boolean) => (open
    ? <Cover photo={photo} y={from} wide={w} tall={to - from} />
    : <rect y={from} width={w} height={to - from} fill={colour} />);
  const bar = (x: number, top: number, wide: number, high: number, faint = 1) => <rect x={x} y={top} width={wide} height={high} rx={high / 2} opacity={faint} />;
  const ink = (colour: string, open: boolean) => (open || wantsLightText(colour) ? '#FFFFFF' : '#17141F');
  const nav = phone ? 40 : 58, head = nav + (y - nav) / 2, foot = y + tall + (h - y - tall) / 2, wide = (w - side * 2 - 80) / 3;
  return (
    <>
      {/* What the shape reaches into goes on behind it. */}
      {d.hangs ? ground(y, h, d.below, d.clear) : ground(0, y + tall, d.above, d.clear)}
      {d.hangs ? ground(0, y + 1, d.above, false) : ground(y + tall - 1, h, d.below, false)}
      <svg y={y} width={w} height={tall} viewBox={`0 0 ${WIDTH} ${d.height}`} preserveAspectRatio="none" overflow="visible">
        {long ? layers.map((l, i) => <g key={i} style={{ animation: `shape-drift ${passOf(d, i)}s linear infinite ${plays ? 'running' : 'paused'}` }}><Paths layers={[l]} /></g>) : <Paths layers={layers} />}
      </svg>
      <g fill={ink(d.above, d.clear && !d.hangs)}>
        <circle cx={side + 14} cy={nav} r={phone ? 12 : 17} />
        {phone ? bar(w - side - 26, nav - 3, 26, 6) : <>{bar(900, nav - 6, 70, 12, 0.45)}{bar(1000, nav - 6, 90, 12, 0.45)}{bar(1120, nav - 6, 60, 12, 0.45)}{bar(w - side - 130, nav - 22, 130, 44)}</>}
        {phone ? <>{bar(side, head - 46, 290, 26)}{bar(side, head - 8, 210, 26)}{bar(side, head + 40, 250, 10, 0.45)}</> : <>{bar(mid - 350, head - 50, 700, 54)}{bar(mid - 240, head + 30, 480, 14, 0.45)}</>}
      </g>
      <g fill={ink(d.below, d.clear && d.hangs)}>
        {(phone ? [0] : [0, 1, 2]).map((i) => { const x = side + i * (wide + 40); return <g key={i}>{bar(x, foot - 34, phone ? 180 : 200, 20)}{bar(x, foot + 6, phone ? 300 : wide - 20, 10, 0.45)}{bar(x, foot + 30, phone ? 240 : wide * 0.7, 10, 0.45)}</g>; })}
      </g>
    </>
  );
}

/** On a computer, and in front of it on a phone: what is calm on one may be steep on the other. */
export function DividerStage({ d, photo, plays, label }: { d: Divider; photo: Photo; plays: boolean; label: string }) {
  const layers = useMemo(() => dividerLayers(d, isMoving(d), MORE * d.layers), [d]), k = 0.72, hand = { w: HAND.w * k, h: HAND.h * k }, x = DESK.w + 40 - hand.w, y = DESK.h + 40 - hand.h;
  return (
    <div className="keep-colours relative min-h-0 flex-1">
      <style>{`@keyframes shape-drift { to { transform: translateX(-${WIDTH}px); } }`}</style>
      <svg role="img" aria-label={label} viewBox={`-2 -2 ${DESK.w + 56} ${DESK.h + 56}`} className="absolute inset-0 size-full">
        <clipPath id="desk"><rect width={DESK.w} height={DESK.h} rx="20" /></clipPath>
        <clipPath id="hand"><rect width={HAND.w} height={HAND.h} rx="44" /></clipPath>
        <g clipPath="url(#desk)"><SamplePage d={d} layers={layers} {...DESK} photo={photo} plays={plays} /></g>
        <rect width={DESK.w} height={DESK.h} rx="20" fill="none" className="stroke-border" strokeWidth="2" />
        <rect x={x - 10} y={y - 10} width={hand.w + 20} height={hand.h + 20} rx="41" fill="#111113" stroke="rgb(255 255 255 / 0.35)" strokeWidth="2" />
        <g transform={`translate(${x} ${y}) scale(${k})`} clipPath="url(#hand)"><SamplePage d={d} layers={layers} {...HAND} photo={photo} plays={plays} /></g>
      </svg>
    </div>
  );
}
