'use client';

// The maker on the page about codes with a logo: a picture of one's own in the middle, and what it costs.
import { useCallback, useRef, useState } from 'react';
import { Check } from '@/components/choices';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Looks, Range, Row, card } from '@/components/maker';
import { IMAGE_ACCEPT, useImageDrop } from '@/lib/drop';
import { focusRing } from '@/lib/ui';
import { SAFE } from './drawing';
import { TextField } from './field';
import { Stripe, Take, Verdict, useBeside, useMaking } from './maker-parts';
import { COLOURINGS } from './looks';
import { SHARE } from './settings';
import { SIGNS, signOf } from './signs';
import { useCode } from './use-code';

const percent = (v: number) => Math.round(v * 100);

export function LogoMaker() {
  const { set, update } = useMaking(), { logo, setLogo } = useBeside(), code = useCode(set, '', logo?.image ?? null, signOf(set.sign)), { said, svg, wrong, drawing, look } = code;
  const [failed, setFailed] = useState(''), inputRef = useRef<HTMLInputElement>(null);
  // Only ever shown on this page: read from its own address in the browser.
  const take = useCallback(async (file: File) => {
    setFailed('');
    try {
      const { loadImageFile } = await import('@/lib/upload');
      setLogo({ image: await loadImageFile(file), file });
      update({ sign: 'own' });
    } catch (e) { setFailed((e as Error).name === 'ChunkLoadError' ? 'The picture could not be opened. Check your connection and try again.' : (e as Error).message); }
  }, [setLogo, update]);
  useImageDrop(take);
  const pick = (on: boolean, words = false) => `inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium ${words ? 'px-3' : 'w-9'} ${on ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`;
  return (
    <div className={`@container ${card}`}>
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-[minmax(0,13fr)_minmax(0,15fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <div role="img" aria-label={wrong ? 'No QR code yet' : `QR code with ${look.sign === 'own' ? 'your logo' : 'a sign'} in the middle. ${said.says}`} className={`mx-auto w-full max-w-80 overflow-clip rounded-lg forced-color-adjust-none shadow-[0_0_0_1px_var(--border)] [&>svg]:block [&>svg]:w-full ${wrong ? '[&>svg]:opacity-10' : ''}`} dangerouslySetInnerHTML={{ __html: svg }} />
          <Verdict code={code} />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <TextField label="Link" example="example.com" value={set.words.link ?? ''} most={2000} type="url" whole onChange={(link) => update((now) => ({ words: { ...now.words, link } }))} />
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
      <Looks label="Ready colors" looks={COLOURINGS.map(({ name, set }) => ({ name, set }))} on={(c) => set.ink === c.ink && set.second === c.second && set.ground === c.ground && !set.marks} columns="grid-cols-4 min-[30rem]:grid-cols-6" shape="h-7" onPick={(c) => update({ ...c, marks: undefined })}
        draw={(c) => <Stripe {...c} />} />
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 @md:grid-cols-3">
        <Hex label="color of the squares" hex={set.ink} onHex={(ink) => update({ ink })} />
        <Hex label="background" hex={set.ground} onHex={(ground) => update({ ground })} />
        {set.badge && <Hex label="color of the plate" hex={set.badge} onHex={(badge) => update({ badge })} />}
      </div>
      <Take code={code} password="" />
      <input ref={inputRef} type="file" accept={IMAGE_ACCEPT} className="hidden" aria-label="Your logo" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void take(f); }} />
    </div>
  );
}
