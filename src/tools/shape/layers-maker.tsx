'use client';

import { Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Looks, Range, Row, card } from '@/components/maker';
import { along } from '@/lib/blend';
import { btn } from '@/lib/ui';
import { pictureOutput } from './code-picture';
import { SavePng, newSeed, piecesOf, useMaking } from './maker-parts';
import { COLOURINGS, PICTURES, PICTURE_LAYERS, SHARE, SIZES, TALL, sizeOf, type Picture } from './settings';
import { PictureStage } from './stage-picture';
import { PictureThumb } from './thumbs';

const percent = ([a, b]: readonly [number, number]) => [Math.round(a * 100), Math.round(b * 100)] as const;

/** A picture of many layers, at the size it is for. */
export function LayersMaker() {
  const { set, update } = useMaking(), p = set.picture, { w, h } = sizeOf(p), change = (patch: Partial<Picture>) => update((now) => ({ picture: { ...now.picture, ...patch } }));
  const on = (s: Partial<Picture>) => Object.entries(s).every(([k, v]) => p[k as keyof Picture] === v);
  return (
    <div className={card}>
      <div className="flex h-60 flex-col sm:h-72"><PictureStage p={p} label={`A picture of ${p.layers} layers, ${w} by ${h} pixels`} /></div>
      <Looks label="Ready shapes" looks={PICTURES} on={on} columns="grid-cols-3 min-[22rem]:grid-cols-4 min-[28rem]:grid-cols-5" shape="aspect-video" draw={(s) => <PictureThumb p={{ ...p, ...s, size: 'screen' }} />} onPick={change} />
      <Looks label="Ready colors" looks={COLOURINGS.map((c) => ({ name: c.name, set: c.colours }))} on={(c) => String(c) === String(p.colours)} columns="grid-cols-3 min-[22rem]:grid-cols-4 min-[28rem]:grid-cols-5" shape="h-7"
        draw={(c) => <span className="flex size-full">{[0, 0.25, 0.5, 0.75, 1].map((t) => <span key={t} className="flex-1" style={{ background: along(c, t) }} />)}</span>} onPick={(colours) => change({ colours })} />
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 sm:grid-cols-3">
        {p.colours.map((c, i) => <Hex key={i} label={i === 0 ? 'color behind' : i === p.colours.length - 1 ? 'front color' : p.colours.length === 3 ? 'middle color' : `middle color ${i}`} hex={c} onHex={(hex) => update(({ picture }) => ({ picture: { ...picture, colours: picture.colours.map((x, k) => (k === i ? hex : x)) } }))} />)}
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-2 min-[22rem]:grid-cols-2">
        <Range label="Layers" value={p.layers} within={PICTURE_LAYERS} onChange={(layers) => change({ layers })} />
        <Range label="Unevenness" value={Math.round(p.uneven * 100)} within={[0, 100]} step={5} unit="%" onChange={(v) => change({ uneven: v / 100 })} />
        <Range label="How far they reach" value={Math.round(p.share * 100)} within={percent(SHARE)} unit="%" onChange={(v) => change({ share: v / 100 })} />
        <Range label="Up and down" value={Math.round(p.tall * 100)} within={percent(TALL)} unit="%" onChange={(v) => change({ tall: v / 100 })} />
      </div>
      <Row label="Size"><Chips label="Size" value={p.size} options={SIZES.map((s) => ({ id: s.id, label: `${s.label}, ${s.w}×${s.h}` }))} onChange={(size) => change({ size })} /></Row>
      <div className="flex flex-wrap items-center gap-2">
        {p.uneven > 0 && <button type="button" className={btn} onClick={() => change({ seed: newSeed() })}><Icon name="shuffle" />New arrangement</button>}
        <button type="button" className={btn} onClick={() => change({ colours: [...p.colours].reverse() })}>Front to back</button>
        <SavePng set={set} name={`layered-${p.edge}-${w}x${h}`} />
      </div>
      <Output pieces={piecesOf((f) => pictureOutput(p, f), ['svg', 'css', 'tailwind'])} />
    </div>
  );
}
