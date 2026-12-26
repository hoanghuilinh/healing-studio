'use client';

import { useState } from 'react';
import { Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Row, card } from '@/components/maker';
import { ratioText } from '@/engine/color';
import { classesOf, cssOf, imagesOf, utilityOf } from './code';
import { enough, standing, type Gradient } from './gradient';
import { useMaking } from './maker-parts';
import type { Ready } from './ready';

const NEEDS = [{ id: '3', label: 'Large text, 3:1' }, { id: '4.5', label: 'All text, 4.5:1' }, { id: '7', label: 'AAA, 7:1' }] as const;
const PHOTOS = [{ id: 'lake', label: 'A photo' }, { id: 'white', label: 'All white' }] as const;
const PLACE = { x: ['left-4 sm:left-6 text-left', 'left-1/2 -translate-x-1/2 text-center', 'right-4 sm:right-6 text-right'], y: ['top-4 sm:top-5', 'top-1/2 -translate-y-1/2', 'bottom-4 sm:bottom-5'] };
const sides = (g: Gradient) => JSON.stringify([g.shape, g.angle, g.soft, g.stops.map((s) => s.at)]);

/** White words on a photo, over a shade just as strong as they need. `looks` are the sides it comes from. */
export function OverlayMaker({ looks }: { looks: Ready[] }) {
  const { set, update } = useMaking(), g = set.shade, at = standing(g);
  const [need, setNeed] = useState<(typeof NEEDS)[number]['id']>('4.5'), [photo, setPhoto] = useState<(typeof PHOTOS)[number]['id']>('lake');
  const make = (from: Gradient, hex = g.stops[0].hex, goal = need) => update({ shade: enough({ ...from, stops: from.stops.map((s) => ({ ...s, hex })) }, Number(goal)) });
  const classes = classesOf(g, 'overlay');
  return (
    <div className={card}>
      <div role="img" aria-label={`White words on ${photo === 'lake' ? 'a photo of a lake' : 'a white picture'}, with the overlay between them`} className="relative aspect-video overflow-clip rounded-xl bg-white">
        {photo === 'lake' && <span aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: 'url(/tools/sample-landscape.svg)' }} />}
        <span aria-hidden="true" data-gradient className="absolute inset-0" style={{ backgroundImage: imagesOf(g).now }} />
        <span aria-hidden="true" className={`absolute flex max-w-[80%] flex-col text-white ${PLACE.x[at.x]} ${PLACE.y[at.y]}`}>
          <span className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">A quiet morning</span>
          <span className="text-xs sm:text-sm">And a line of small words.</span>
        </span>
      </div>
      <p role="status" className="text-xs text-muted-foreground"><span className="block">White words reach {ratioText(at.ratio)} where they stand, on any photo{at.ratio < Number(need) - 0.01 ? '. This color is too light for more' : ''}.</span></p>
      <Row label="The words are"><Chips label="The words are" value={looks.find((l) => sides(l.set) === sides(g))?.name ?? null} options={looks.map((l) => ({ id: l.name, label: l.name }))} onChange={(name) => make(looks.find((l) => l.name === name)!.set)} /></Row>
      <Row label="Strong enough for"><Chips label="Strong enough for" value={need} options={NEEDS} onChange={(v) => { setNeed(v); make(g, undefined, v); }} /></Row>
      <div className="grid grid-cols-1 items-end gap-x-6 gap-y-3 min-[22rem]:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
        <Hex label="color of the overlay" hex={g.stops[0].hex} onHex={(hex) => make(g, hex)} />
        <Row label="Shown on"><Chips label="Shown on" value={photo} options={PHOTOS} onChange={setPhoto} /></Row>
      </div>
      <Output pieces={[
        { id: 'css', label: 'CSS', code: cssOf(g, { ...set, use: 'overlay' }) },
        classes ? { id: 'classes', label: 'Tailwind', code: classes, wrap: true } : { id: 'tailwind', label: 'Tailwind', code: utilityOf(g, { ...set, use: 'overlay' }), note: 'A class of your own: soft ends take more colors than from, via and to have room for.' },
      ]} />
    </div>
  );
}
