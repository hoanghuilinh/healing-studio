'use client';

import { useState } from 'react';
import { Check } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Looks, Range, card, ring } from '@/components/maker';
import { wantsLightText } from '@/engine/color';
import { btn } from '@/lib/ui';
import { useLessMotion } from '@/state/less-motion';
import type { Look } from '@/data/shape-looks';
import { dividerFormats, dividerOutput, nameOf } from './code-divider';
import { Paths, type Photo } from './drawn';
import { MORE, WIDTH, canMove, dividerLayers, groundOf, inkOf } from './layers';
import { SavePng, newSeed, piecesOf, seeThrough, useMaking } from './maker-parts';
import type { Format } from './markup';
import { HEIGHT, LAYERS, SECONDS, edgeById, type Divider } from './settings';
import { DividerStage } from './stage-divider';
import { DividerThumb } from './thumbs';

const SAMPLE: Photo = { url: '/tools/sample-landscape.svg', w: 1600, h: 1000 };
/** The ready ones differ in little else than the shape: a flat one is drawn higher than it is. */
const small = (d: Divider, set: Partial<Divider>): Divider => ({ ...d, ...set, clear: false, moves: false });

/** The shape alone, as large as the card. A line says where the file ends: the section goes on there. */
function Alone({ d, label }: { d: Divider; label: string }) {
  const tall = 600, rest = (tall - d.height) / 2, y = d.hangs ? rest : tall - rest - d.height, end = d.hangs ? rest : tall - rest, ink = inkOf(d);
  return (
    <div className={`keep-colours relative overflow-clip rounded-xl ${ring}`} style={{ background: d.clear ? seeThrough : groundOf(d) }}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${tall}`} className="block w-full">
        <rect y={d.hangs ? 0 : end - 1} width={WIDTH} height={rest + 1} fill={ink} />
        <svg y={y} width={WIDTH} height={d.height} viewBox={`0 0 ${WIDTH} ${d.height}`} overflow="visible"><Paths layers={dividerLayers(d, false, MORE * d.layers)} /></svg>
        <line x2={WIDTH} y1={end} y2={end} stroke={wantsLightText(ink) ? '#FFFFFF' : '#17141F'} strokeOpacity="0.55" strokeWidth="3" strokeDasharray="14 12" />
      </svg>
      <span className={`absolute inset-x-3 flex items-center gap-1 text-xs ${d.hangs ? 'top-0' : 'bottom-0'}`} style={{ height: `${(rest / tall) * 100}%`, color: wantsLightText(ink) ? '#FFFFFF' : '#17141F' }}><span className="max-sm:hidden">{nameOf(d)}.svg, {WIDTH}×{d.height}.</span>Your section goes on here.</span>
    </div>
  );
}

/** An edge between two sections: on a page and a phone, or by itself. `ink` and `ground` are what its two colors are called. */
export function DividerMaker({ looks, formats, alone, png, ink, ground, name }: { looks: Look<Divider>[]; formats: Format[]; alone?: boolean; png?: boolean; ink: string; ground: string; name: string }) {
  const { set, update } = useMaking(), d = set.divider, info = edgeById(d.edge), change = (patch: Partial<Divider>) => update((now) => ({ divider: { ...now.divider, ...patch } }));
  const [asked, setAsked] = useState<boolean | null>(null), less = useLessMotion(), plays = asked ?? !less, moves = d.moves && canMove(d);
  const [inkKey, groundKey] = d.hangs ? ['above', 'below'] as const : ['below', 'above'] as const, on = (s: Partial<Divider>) => Object.entries(s).every(([k, v]) => d[k as keyof Divider] === v);
  const shown = looks.find((l) => on(l.set))?.name ?? 'Your shape';
  return (
    <div className={card}>
      {alone ? <Alone d={d} label={`${shown}, ${name}`} /> : (
        <div className="relative flex aspect-[1496/1096] flex-col">
          <DividerStage d={d} photo={SAMPLE} plays={plays} label={`${shown} between two sections of a page, on a computer and on a phone`} />
          {moves && <button type="button" className={`${btn} absolute top-3 left-3`} onClick={() => setAsked(!plays)}><Icon name={plays ? 'media-pause' : 'media-play'} />{plays ? 'Pause' : 'Play'}</button>}
        </div>
      )}
      <Looks label="Ready shapes" looks={looks} on={on} shape="aspect-video" draw={(s) => <DividerThumb d={small(d, s)} />} onPick={change} />
      <div className="grid grid-cols-1 gap-x-5 gap-y-2 min-[22rem]:grid-cols-2">
        {info.most > 1 && <Range label={info.parts} value={d.count} within={[1, info.most]} onChange={(count) => change({ count })} />}
        <Range label="Height" value={d.height} within={HEIGHT} step={2} unit=" px" onChange={(height) => change({ height })} />
        <Range label="Unevenness" value={Math.round(d.uneven * 100)} within={[0, 100]} step={5} unit="%" onChange={(v) => change({ uneven: v / 100 })} />
        <Range label="Layers" value={d.layers} within={LAYERS} onChange={(layers) => change({ layers })} />
        {moves && <Range label="One page width" value={d.seconds} within={SECONDS} unit=" s" onChange={(seconds) => change({ seconds })} />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(d.uneven > 0 || d.edge === 'torn') && <button type="button" className={btn} onClick={() => change({ seed: newSeed() })}><Icon name="shuffle" />New arrangement</button>}
        <button type="button" className={btn} onClick={() => change({ hangs: !d.hangs, above: d.below, below: d.above })}>Turn over</button>
        {png && <SavePng set={set} name={nameOf(d)} />}
      </div>
      <div className={`grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 ${d.behind && d.layers > 1 ? 'sm:grid-cols-3' : ''}`}>
        <Hex label={ink} hex={d[inkKey]} onHex={(hex) => change({ [inkKey]: hex })} />
        {d.behind && d.layers > 1 && <Hex label="color behind it" hex={d.behind} onHex={(behind) => change({ behind })} />}
        {!d.clear && <Hex label={ground} hex={d[groundKey]} onHex={(hex) => change({ [groundKey]: hex })} />}
      </div>
      {alone && <Check checked={d.clear} onChange={(clear) => change({ clear })} title="Nothing behind it">See-through, for a photo or any other background.</Check>}
      <Output pieces={piecesOf((f) => dividerOutput(d, f), dividerFormats(d, formats))} />
    </div>
  );
}
