'use client';

// The shape where it is used: between two sections of a page, as a picture, or by itself.
import { useEffect, useMemo, useRef } from 'react';
import { wantsLightText } from '@/engine/color';
import { SIDE, blobsOf, closed } from './blob';
import { MORE, WIDTH, boxOf, dividerLayers, groundOf, heightAt, isMoving, lineAt, passOf, pictureLayers, stopsOf, type Layer } from './code';
import { sizeOf, type BlobLook, type Divider, type Picture, type Settings } from './settings';

export const Paths = ({ layers }: { layers: Layer[] }) => layers.map((l, i) => <path key={i} d={l.d} fill={l.colour} fillOpacity={l.opacity} />);

/** A photo with the size it has by itself. */
export interface Photo { url: string; w: number; h: number }
/** It fills the box; what sticks out is for something else to cut or cover. (An image element does not heed `slice` for an SVG.) */
function Cover({ photo: { url, w, h }, x = 0, y = 0, wide, tall, clip }: { photo: Photo; x?: number; y?: number; wide: number; tall: number; clip?: string }) {
  const k = Math.max(wide / w, tall / h);
  return <image href={url} x={x + (wide - w * k) / 2} y={y + (tall - h * k) / 2} width={w * k} height={h * k} preserveAspectRatio="none" clipPath={clip} />;
}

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
function DividerStage({ d, photo, plays, label }: { d: Divider; photo: Photo; plays: boolean; label: string }) {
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

function PictureStage({ p, label }: { p: Picture; label: string }) {
  const { w, h } = sizeOf(p), layers = useMemo(() => pictureLayers(p, MORE), [p]);
  return (
    <div className="keep-colours relative min-h-0 flex-1">
      <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 size-full">
        <clipPath id="picture-corners"><rect width={w} height={h} rx={Math.min(w, h) * 0.02} /></clipPath>
        <g clipPath="url(#picture-corners)"><rect width={w} height={h} fill={p.colours[0]} /><Paths layers={layers} /></g>
      </svg>
    </div>
  );
}

/** A blob with what it is filled with. `name` keeps two of them on one page apart; more `turns` than one make it move. */
export function BlobShape({ b, name, photo, turns = 1 }: { b: BlobLook; name: string; photo?: Photo; turns?: number }) {
  const shapes = useMemo(() => blobsOf(b, turns).map(closed), [b, turns]), [x1, y1, x2, y2] = lineAt(b.angle, SIDE);
  const change = turns > 1 && <animate attributeName="d" dur={`${b.seconds}s`} repeatCount="indefinite" calcMode="spline" keyTimes={[...shapes.map((_, i) => i / turns), 1].join(';')} keySplines={shapes.map(() => '0.45 0 0.55 1').join(';')} values={[...shapes, shapes[0]].join(';')} />;
  if (b.fill === 'photo' && photo) {
    return <><clipPath id={`${name}-photo`}><path d={shapes[0]}>{change}</path></clipPath><Cover photo={photo} wide={SIDE} tall={SIDE} clip={`url(#${name}-photo)`} /></>;
  }
  const blend = b.fill === 'gradient' || b.fill === 'photo';
  return (
    <>
      {blend && <linearGradient id={`${name}-fill`} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>{stopsOf(b).map((c, i) => <stop key={i} offset={i * 0.25} stopColor={c} />)}</linearGradient>}
      <path d={shapes[0]} {...(b.fill === 'outline' ? { fill: 'none', stroke: b.colour, strokeWidth: b.line } : { fill: blend ? `url(#${name}-fill)` : b.colour })}>{change}</path>
    </>
  );
}
export const blobBox = (b: BlobLook) => { const { from, side } = boxOf(b); return `${from} ${from} ${side} ${side}`; };

function BlobStage({ b, photo, plays, label }: { b: BlobLook; photo: Photo; plays: boolean; label: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => { if (plays) svgRef.current?.unpauseAnimations(); else svgRef.current?.pauseAnimations(); }, [plays, b.moves]);
  return (
    <div className="keep-colours relative min-h-0 flex-1 rounded-2xl bg-card shadow-[inset_0_0_0_1px_var(--border)]">
      <svg ref={svgRef} role="img" aria-label={label} viewBox={blobBox(b)} className="absolute inset-0 size-full p-5 lg:p-12"><BlobShape b={b} name="stage" photo={photo} turns={b.moves ? 4 : 1} /></svg>
    </div>
  );
}

/* ---------- the ready ones, small ---------- */

/** The bend of a divider in a small picture, a flat one higher than it would be. */
export function DividerThumb({ d }: { d: Divider }) {
  const layers = useMemo(() => dividerLayers(d, false, MORE * d.layers), [d]), w = WIDTH, h = 810, tall = 150 + d.height * 1.3, y = d.hangs ? 190 : h - 190 - tall;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="block size-full">
      <rect width={w} height={h} fill={groundOf(d)} />
      {d.hangs ? <rect width={w} height={y + 2} fill={d.above} /> : <rect y={y + tall - 2} width={w} height={h} fill={d.below} />}
      <svg y={y} width={w} height={tall} viewBox={`0 0 ${WIDTH} ${d.height}`} preserveAspectRatio="none" overflow="visible"><Paths layers={layers} /></svg>
    </svg>
  );
}
export function PictureThumb({ p }: { p: Picture }) {
  const { w, h } = sizeOf(p), layers = useMemo(() => pictureLayers(p, MORE), [p]);
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="block size-full"><rect width={w} height={h} fill={p.colours[0]} /><Paths layers={layers} /></svg>;
}

/** `photo`: what is behind a divider that lets it through, or in a blob. */
export function Stage({ set, photo, plays, label }: { set: Settings; photo: Photo; plays: boolean; label: string }) {
  if (set.kind === 'divider') return <DividerStage d={set.divider} photo={photo} plays={plays} label={label} />;
  if (set.kind === 'picture') return <PictureStage p={set.picture} label={label} />;
  return <BlobStage b={set.blob} photo={photo} plays={plays} label={label} />;
}
