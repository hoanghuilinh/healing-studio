'use client';

import { useRef, useState } from 'react';
import { Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Looks, Range, card } from '@/components/maker';
import { useImageAccept, useImageDrop } from '@/lib/drop';
import { btn } from '@/lib/ui';
import { useLessMotion } from '@/state/less-motion';
import { useNewest } from '@/state/newest';
import { BlobShape, blobBox } from './blob-shape';
import { blobOutput } from './code-blob';
import type { Photo } from './drawn';
import { SavePng, newSeed, piecesOf, useMaking } from './maker-parts';
import type { Format } from './markup';
import { BLOBS, FILLS, POINTS, SECONDS, type BlobLook } from './settings';
import { BlobStage } from './stage-blob';

const SAMPLE: Photo = { url: '/tools/sample-landscape.svg', w: 1600, h: 1000 };

/** Somebody's own photo. It is only ever shown on this page, from its own address in the browser. */
function usePhoto() {
  const [own, setOwn] = useState<(Photo & { name: string }) | null>(null), [failed, setFailed] = useState(''), newest = useNewest();
  const take = async (file: File) => {
    setFailed('');
    try {
      const loaded = await newest(import('@/lib/upload').then((m) => m.loadImageFile(file)));
      if (!loaded) return;
      const { url, width: w, height: h, name } = loaded;
      setOwn((old) => { if (old) URL.revokeObjectURL(old.url); return { url, w, h, name }; });
      setFailed('');
    } catch (e) { setFailed((e as Error).message || 'That file could not be read.'); }
  };
  return { own, failed, take };
}

/** A blob: in colors, around a photo, or on the move. */
export function BlobMaker({ mode, formats }: { mode: 'colour' | 'photo' | 'moving'; formats: Format[] }) {
  const { set, update } = useMaking(), b = set.blob, change = (patch: Partial<BlobLook>) => update((now) => ({ blob: { ...now.blob, ...patch } }));
  const [asked, setAsked] = useState<boolean | null>(null), less = useLessMotion(), plays = asked ?? !less;
  const { own, failed, take } = usePhoto(), inputRef = useRef<HTMLInputElement>(null), accept = useImageAccept(), photo = own ?? SAMPLE;
  useImageDrop((file) => { if (mode === 'photo') void take(file); });
  const on = (s: Partial<BlobLook>) => Object.entries(s).every(([k, v]) => b[k as keyof BlobLook] === v), shown = BLOBS.find((l) => on(l.set))?.name ?? 'Your shape';
  return (
    <div className={card}>
      <div className="relative flex h-72 flex-col sm:h-96">
        <BlobStage b={b} photo={photo} plays={plays} label={`${shown}, a blob`} />
        {b.moves && <button type="button" className={`${btn} absolute top-3 left-3`} onClick={() => setAsked(!plays)}><Icon name={plays ? 'media-pause' : 'media-play'} />{plays ? 'Pause' : 'Play'}</button>}
      </div>
      {mode === 'photo' && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button type="button" className={btn} onClick={() => inputRef.current?.click()}><Icon name="image" />{own ? 'Another photo' : 'Choose your photo'}</button>
          <SavePng set={set} name="blob" photo={photo.url} words="Download the cut-out" />
          <p className="w-full text-xs text-muted-foreground" role={failed ? 'alert' : undefined}>{failed || (own ? `${own.name}, ${own.w}×${own.h}. It never leaves your device.` : <><span className="pointer-coarse:hidden">Or drop it anywhere, or paste it. </span>It never leaves your device.</>)}</p>
          <input ref={inputRef} type="file" accept={accept} className="hidden" aria-label="Your photo" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void take(file); }} />
        </div>
      )}
      <Looks label="Ready shapes" looks={BLOBS} on={on} columns="grid-cols-4 min-[28rem]:grid-cols-6" shape="aspect-square" onPick={change}
        draw={(s, i) => { const x = { ...b, ...s, fill: mode === 'photo' ? 'gradient' as const : b.fill, line: Math.max(b.line, 24) }; return <svg viewBox={blobBox(x)} aria-hidden="true" className="block size-full p-1.5"><BlobShape b={x} name={`ready-${i}`} /></svg>; }} />
      <div className="grid grid-cols-1 gap-x-5 gap-y-2 min-[22rem]:grid-cols-2">
        <Range label="Points" value={b.points} within={POINTS} onChange={(points) => change({ points })} />
        <Range label="Unevenness" value={Math.round(b.uneven * 100)} within={[0, 100]} step={5} unit="%" onChange={(v) => change({ uneven: v / 100 })} />
        {b.moves && <Range label="One round" value={b.seconds} within={SECONDS} unit=" s" onChange={(seconds) => change({ seconds })} />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {b.uneven > 0 && <button type="button" className={btn} onClick={() => change({ seed: newSeed() })}><Icon name="shuffle" />New shape</button>}
        {mode === 'colour' && <SavePng set={set} name="blob" />}
      </div>
      {mode !== 'photo' && (
        <>
          <Chips label="Fill" value={b.fill} options={FILLS.filter((f) => f.id !== 'photo')} onChange={(fill) => change({ fill })} />
          <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2">
            <Hex label={b.fill === 'gradient' ? 'first color' : 'color of the blob'} hex={b.colour} onHex={(colour) => change({ colour })} />
            {b.fill === 'gradient' && <Hex label="second color" hex={b.second} onHex={(second) => change({ second })} />}
          </div>
        </>
      )}
      <Output pieces={piecesOf((f) => blobOutput(b, f), formats)} />
    </div>
  );
}
