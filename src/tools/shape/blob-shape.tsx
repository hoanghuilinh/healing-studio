// A blob as SVG, with its gradient, its photo or its outline.
import { useMemo } from 'react';
import { lineAt } from '@/lib/blend';
import { SIDE, blobsOf, boxOf, closed, stopsOf } from './blob';
import { Cover, type Photo } from './drawn';
import type { BlobLook } from './settings';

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
