'use client';

import { useMemo } from 'react';
import { Paths } from './drawn';
import { MORE, pictureLayers } from './layers';
import { sizeOf, type Picture } from './settings';

export function PictureStage({ p, label }: { p: Picture; label: string }) {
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
