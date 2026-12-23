// The ready ones, small.
import { useMemo } from 'react';
import { Paths } from './drawn';
import { MORE, WIDTH, dividerLayers, groundOf, pictureLayers } from './layers';
import { sizeOf, type Divider, type Picture } from './settings';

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
