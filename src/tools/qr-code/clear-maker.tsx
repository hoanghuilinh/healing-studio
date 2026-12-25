'use client';

// The maker on the page about codes without a background: what will be behind the code is there to try it on, and is not part of the file.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Chips } from '@/components/choices';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Range, Row, card } from '@/components/maker';
import { useImageAccept, useImageDrop } from '@/lib/drop';
import { keepTrying, whyFailed } from '@/lib/not-loaded';
import { btn } from '@/lib/ui';
import { useNewest } from '@/state/newest';
import { PART, READY, STAGE, evenly, hardOn, veiled, type Behind } from './behind';
import { inksOf, lightness } from './drawing';
import { LinkField, Shown, stays } from './look-parts';
import { Take, useMaking } from './maker-parts';
import { VEIL, type Settings } from './settings';
import { useCode } from './use-code';

type Place = 'none' | 'veil' | 'plate';
const PLACES: Record<Place, Partial<Settings>> = { none: { clear: true, veil: undefined }, veil: { clear: false, veil: 0.6, ground: '#FFFFFF' }, plate: { clear: false, veil: undefined, ground: '#FFFFFF' } };
const INK = '#17141F';

/** Whether scanners find the code there, why not, and what to press. */
function judged(set: Settings, there: Behind): { grade: 0 | 1 | 2; why?: string; fix?: { label: string; set: Partial<Settings> } } {
  const inks = inksOf(set).map(lightness), ink = Math.max(...inks), much = set.clear ? 0 : set.veil ?? 1, seen = veiled(there, set.ground, much), grade = hardOn(seen, ink);
  if (!set.clear && set.margin < 1) return { grade: 2, why: 'There is no room around the squares.', fix: { label: 'Leave room', set: { margin: 2 } } };
  if ((seen.dark + seen.light) / 2 < Math.min(...inks)) return { grade: 2, why: 'Half of the scanners we tried only read dark on light.', fix: { label: 'Dark squares on a veil', set: { ink: INK, second: undefined, ...PLACES.veil } } };
  if (!grade) return { grade };
  // The thinnest veil that is enough, and none that looks dull; then all of it, and darker squares where even white is too close to them.
  const enough = [0.6, 0.7, 0.8, 0.9].find((v) => v > much && !hardOn(veiled(there, '#FFFFFF', v), ink));
  return {
    grade, why: seen.busy > (seen.dark - ink) * 0.35 ? 'What is behind it looks like squares to a scanner.' : seen.dark - ink < 0.3 ? 'What is behind it is too close to the color of the squares.' : 'What is behind it is dark in one place and light in another.',
    fix: enough ? { label: much ? 'Cover more' : 'Put a veil behind it', set: { ...PLACES.veil, veil: enough } } : hardOn(evenly('#FFFFFF'), ink) ? { label: 'Make the squares dark', set: { ink: INK, second: undefined } } : much < 1 ? { label: 'Put a white plate behind it', set: PLACES.plate } : undefined,
  };
}

export function ClearMaker() {
  const { set, update } = useMaking(), code = useCode(set, '', null, undefined), { said, wrong, shown } = code;
  const [at, setAt] = useState('blend'), [colour, setColour] = useState('#F6C445'), [own, setOwn] = useState<{ url: string; image: Parameters<typeof import('./behind-picture').seenBehind>[0]; seen: Behind } | null>(null), [failed, setFailed] = useState(''), inputRef = useRef<HTMLInputElement>(null);
  const squares = shown.code.size + set.margin * 2, look = READY.find((b) => b.id === at), there = at === 'own' && own ? own.seen : look ? look.seen : evenly(colour);
  // Only ever shown on this page: read from its own address in the browser.
  const newest = useNewest();
  const take = useCallback(async (file: File) => {
    setFailed('');
    try {
      const opened = await newest(Promise.all([import('@/lib/upload'), import('./behind-picture')]).then(async ([{ loadImageFile }, { seenBehind }]) => {
        const image = await loadImageFile(file);
        return { url: image.url, image, seen: seenBehind(image, 41, STAGE, PART) };
      }));
      if (!opened) return;
      setOwn((old) => { if (old) URL.revokeObjectURL(old.url); return opened; });
      setFailed('');
      setAt('own');
    } catch (e) { setFailed(whyFailed(e, (e as Error).message)); }
  }, [newest]);
  useImageDrop(take);
  // Another link has more squares or fewer, and each of them hides another part of the picture.
  const image = own?.image;
  useEffect(() => {
    if (!image) return;
    let live = true;
    void keepTrying(() => import('./behind-picture'), () => live).then((m) => { if (m && live) setOwn((o) => o && { ...o, seen: m.seenBehind(image, squares, STAGE, PART) }); });
    return () => { live = false; };
  }, [image, squares]);
  const place: Place = set.clear ? 'none' : set.veil ? 'veil' : 'plate', { grade, why, fix } = judged(set, there);
  return (
    <div className={`@container ${card}`}>
      <div className={`flex flex-col gap-3 ${stays}`}>
        <div className="relative mx-auto grid aspect-[3/2] w-full max-w-[120svh] grid-rows-[100%] place-items-center overflow-clip rounded-xl forced-color-adjust-none [container-type:size]">
          {/* Lengths of the box count from within it, not on the box itself. */}
          <span className="absolute inset-0" style={{ background: at === 'own' && own ? `#FFFFFF url("${own.url}") center / cover` : look ? look.ground : colour }} />
          <Shown code={code} className="relative w-[84cqh]" />
          <span className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-xs text-muted-foreground">
          <div role="status" className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground wrap-anywhere">{wrong ?? said.says}</p>
            {!wrong && (grade ? <p><strong className="font-semibold text-foreground">{grade === 2 ? 'Hard to scan here.' : 'Some may miss it here.'}</strong> {why}</p> : <p className="flex items-center justify-center gap-1"><Icon name="check" />Easy to scan here</p>)}
          </div>
          {!wrong && fix && <button type="button" className={`${btn} h-8 px-3 text-xs`} onClick={() => update(fix.set)}>{fix.label}</button>}
        </div>
      </div>
      <Row label="Try it on">
        <div className="flex flex-wrap items-center gap-1.5 [&>div]:contents">
          <Chips label="Try it on" value={at} options={[...READY, { id: 'colour', label: 'A color' }, ...(own ? [{ id: 'own', label: 'Your picture' }] : [])]} onChange={setAt} />
          <button type="button" className={`${btn} h-8 px-3 text-xs`} onClick={() => inputRef.current?.click()}><Icon name="image" />{own ? 'Another picture' : 'Your picture'}</button>
        </div>
      </Row>
      {failed && <p role="alert" className="text-xs">{failed}</p>}
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <LinkField />
          <Row label="Squares"><Hex label="color of the squares" hex={set.ink} onHex={(ink) => update({ ink, second: undefined })} /></Row>
          {at === 'colour' && <Row label="Color to try it on"><Hex label="color to try it on" hex={colour} onHex={setColour} /></Row>}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <Row label="Behind the squares"><Chips label="Behind the squares" value={place} options={[{ id: 'none', label: 'Nothing' }, { id: 'veil', label: 'A white veil' }, { id: 'plate', label: 'White' }]} onChange={(id) => update(PLACES[id])} /></Row>
          {place === 'veil' && <Range label="How much the veil covers" value={Math.round(set.veil! * 100)} within={[VEIL[0] * 100, VEIL[1] * 100]} step={5} unit="%" onChange={(v) => update({ veil: v / 100 })} />}
          {place !== 'none' && <Range label="Room around the squares" value={set.margin} within={[0, 6]} onChange={(margin) => update({ margin })} />}
          <p className="text-xs text-muted-foreground">The file has {place === 'none' ? 'the squares and nothing else' : place === 'veil' ? 'the squares and the veil' : 'the squares on white'}. What you try it on is not part of it.</p>
        </div>
      </div>
      <Take code={code} password="" />
      <input ref={inputRef} type="file" accept={useImageAccept()} className="hidden" aria-label="A picture to try it on" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void take(f); }} />
    </div>
  );
}
