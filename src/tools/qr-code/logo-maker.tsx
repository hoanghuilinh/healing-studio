'use client';

// The maker on the page about codes with a logo: a picture of one's own in the middle, and what it costs.
import { useCallback, useRef, useState } from 'react';
import { Check } from '@/components/choices';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Range, Row, card } from '@/components/maker';
import { useImageAccept, useImageDrop } from '@/lib/drop';
import { focusRing } from '@/lib/ui';
import { useNewest } from '@/state/newest';
import { SAFE } from './drawing';
import { LinkField, Preview, ReadyColours, columns } from './look-parts';
import { Take, useBeside, useMaking } from './maker-parts';
import { SHARE } from './settings';
import { SIGNS, signOf } from './signs';
import { useCode } from './use-code';

const percent = (v: number) => Math.round(v * 100);

export function LogoMaker() {
  const { set, update } = useMaking(), { logo, setLogo } = useBeside(), code = useCode(set, '', logo?.image ?? null, signOf(set.sign)), { drawing, look } = code;
  const [failed, setFailed] = useState(''), inputRef = useRef<HTMLInputElement>(null);
  // Only ever shown on this page: read from its own address in the browser.
  const newest = useNewest();
  const take = useCallback(async (file: File) => {
    setFailed('');
    try {
      const image = await newest(import('@/lib/upload').then((m) => m.loadImageFile(file)));
      if (!image) return;
      setLogo({ image, file });
      setFailed('');
      update({ sign: 'own' });
    } catch (e) { setFailed((e as Error).name === 'ChunkLoadError' ? 'The picture could not be opened. Check your connection and try again.' : (e as Error).message); }
  }, [newest, setLogo, update]);
  useImageDrop(take);
  const pick = (on: boolean, words = false) => `inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium ${words ? 'px-3' : 'w-9'} ${on ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`;
  return (
    <div className={`@container ${card}`}>
      <div className={columns}>
        <Preview code={code} label={`QR code with ${look.sign === 'own' ? 'your logo' : 'a sign'} in the middle`} />
        <div className="flex min-w-0 flex-col gap-3">
          <LinkField />
          <Row label="In the middle">
            <div className="flex flex-wrap gap-1" role="group" aria-label="In the middle">
              <button type="button" className={pick(set.sign === 'own', true)} aria-pressed={set.sign === 'own'} onClick={() => { if (logo && set.sign !== 'own') update({ sign: 'own' }); else inputRef.current?.click(); }}><Icon name="image" />{logo && set.sign === 'own' ? 'Another logo' : 'Your logo'}</button>
              {SIGNS.map((s) => <button key={s.id} type="button" className={pick(set.sign === s.id)} aria-pressed={set.sign === s.id} aria-label={s.label} title={s.label} onClick={() => update({ sign: s.id })}><svg viewBox="0 0 18 18" aria-hidden="true" className="size-4" fill="currentColor" fillRule="evenodd">{s.d.map((d) => <path key={d} d={d} />)}</svg></button>)}
            </div>
          </Row>
          {failed && <p role="alert" className="text-xs">{failed}</p>}
          <Range label="Size" value={percent(set.share)} within={[percent(SHARE[0]), percent(SHARE[1])]} step={2} unit="%" onChange={(v) => update({ share: v / 100 })} />
          <Range label="Round corners" value={percent(set.corners)} within={[0, 100]} step={5} unit="%" onChange={(v) => update({ corners: v / 100 })} />
          {drawing && <p className="text-xs text-muted-foreground">It hides <strong className="font-semibold text-foreground">{percent(drawing.cost)}%</strong> of what this code can repair. {drawing.cost <= SAFE ? 'Up to half is fine.' : 'More than half, and dirt or a bad photo is too much for some scanners.'}</p>}
        </div>
      </div>
      <Check checked={!!set.badge} onChange={(on) => update({ badge: on ? set.marks ?? set.ink : undefined })} title="On a plate">A color of its own behind the logo, for a white one or to make it stand out.</Check>
      <ReadyColours />
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 @md:grid-cols-3">
        <Row label={set.second ? 'Squares, where they begin' : 'Squares'}><Hex label="color of the squares" hex={set.ink} onHex={(ink) => update({ ink })} /></Row>
        <Row label="Background"><Hex label="background" hex={set.ground} onHex={(ground) => update({ ground })} /></Row>
        {set.badge && <Row label="Plate"><Hex label="color of the plate" hex={set.badge} onHex={(badge) => update({ badge })} /></Row>}
      </div>
      <Take code={code} password="" />
      <input ref={inputRef} type="file" accept={useImageAccept()} className="hidden" aria-label="Your logo" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void take(f); }} />
    </div>
  );
}
