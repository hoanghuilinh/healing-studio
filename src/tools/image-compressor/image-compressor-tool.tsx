'use client';

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/icon';
import { NumberField } from '@/components/number-field';
import { ShareButton } from '@/components/share-button';
import { Slider } from '@/components/slider-row';
import { Check, Chips, ColourField, Group } from '@/components/tool-controls';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { Toaster } from '@/components/ui/sonner';
import { newCanvas, drawPicture } from '@/lib/draw-picture';
import { IMAGE_ACCEPT, IMAGE_TYPES, typeOf, useImageDrop } from '@/lib/drop';
import { canWebp } from '@/lib/image-formats';
import { saveBlob } from '@/lib/save';
import { passedFiles, takePassedFiles } from '@/lib/pass-files';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { barWords } from '@/lib/ui-tool';
import { loadImageFile } from '@/lib/upload';
import { useDraft } from '@/state/draft';
import { useRun } from '@/state/run';
import { makeBench, type Shown } from './bench';
import { Compare } from './compare';
import { changeText, DEFAULTS, HOWS, isSettings, LOOK, MOST, SIDE, sizeText, wishOf, type Settings } from './settings';
import { Several } from './several';
import { startOf } from './starts';
import { htmlOf, widthsFor } from './widths';
import { bytesOf, FACTS, GOES, namesByWidth, namesOf, resultText, sumOf } from './words';

const DRAFT_KEY = toolKey('image-compressor', 'draft');
const AT_ONCE = 200, MAX_BYTES = 100e6;
const TITLE = 'text-[0.8125rem] font-semibold tracking-[0.02em]', NOTE = 'text-xs leading-relaxed text-muted-foreground';
const KINDS: { id: Settings['as']; label: string; note: string }[] = [
  { id: 'same', label: 'Same', note: 'A JPG stays a JPG, and a PNG a PNG. HEIC photos become JPG.' },
  { id: 'best', label: 'Best', note: 'Tries them all for each picture and takes the smallest. Takes longer.' },
  { id: 'jpg', label: 'JPG', note: 'For photos. What was see-through gets a background.' },
  { id: 'png', label: 'PNG', note: 'For screenshots, logos and drawings. Photos become large.' },
  { id: 'webp', label: 'WebP', note: 'Mostly smaller than both. Browsers show it, and some older programs do not.' },
];
const SIDES = [0, 2560, 1920, 1280, 1080], SIZES = [50, 100, 200, 500, 1000];

/** What a worker cannot open, the page often can: drawings, and photos of an iPhone in Safari. */
async function openHere(file: File): Promise<ImageBitmap | string> {
  try {
    const { image, width, height, url } = await loadImageFile(file), c = newCanvas(width, height);
    // In ordinary memory, as in src/tools/image-effects/draw.ts.
    drawPicture(c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D, image, 0, 0, width, height);
    URL.revokeObjectURL(url);
    return await createImageBitmap(c);
  } catch (e) {
    return e instanceof Error ? e.message : 'This file could not be opened';
  }
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
/** The picture itself, small. Only those in sight are opened. */
function Thumb({ p, onOdd }: { p: Shown; onOdd: () => void }) {
  const url = p.last?.files[0].url ?? (p.why ? undefined : p.url);
  return url
    ? <img src={url} alt="" loading="lazy" decoding="async" onError={onOdd} className="size-10 flex-none rounded-md bg-muted object-cover shadow-[0_0_0_1px_var(--border)]" />
    : <span className="grid size-10 flex-none place-items-center rounded-md bg-muted text-muted-foreground"><Icon name={p.why ? 'triangle-warning' : 'image'} /></span>;
}

export function ImageCompressorTool() {
  const [theme, setTheme] = useTheme();
  // A page about one use of the tool says how it is to begin. With pictures on their way, the address is not there yet.
  const [asked, setAsked] = useState(() => startOf(passedFiles()?.query ?? location.search));
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => asked?.set ?? readStored(DRAFT_KEY, isSettings) ?? DEFAULTS, isSettings, true);
  const [bench] = useState(() => makeBench(openHere));
  const all = useSyncExternalStore(bench.subscribe, bench.pictures);
  const [chosen, setChosen] = useState('');
  const [wide, setWide] = useState(0);
  const [dragging, setDragging] = useState(false);
  const saving = useRun();
  const fileRef = useRef<HTMLInputElement>(null);
  const now = all.find((p) => p.id === chosen) ?? all[0], many = all.length > 1;
  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));
  useEffect(() => { bench.wish((p) => wishOf(set, p.as)); }, [bench, set]);
  useEffect(() => { bench.look(now?.id ?? ''); }, [bench, now?.id]);
  useEffect(() => () => bench.rest(), [bench]);

  const take = (files: File[]) => {
    const good = files.filter((f) => (IMAGE_TYPES.includes(typeOf(f)) || /^image\/(hei[cf]|bmp|x-ms-bmp)/.test(typeOf(f))) && f.size <= MAX_BYTES), room = AT_ONCE - all.length, out = files.length - good.length;
    if (good.length) {
      const first = bench.add(good.slice(0, room));
      if (first) setChosen(first);
      say(good.length > 1 ? `${good.length} pictures added` : 'Picture added');
    }
    if (good.length > room) toast(`There is room for ${AT_ONCE} pictures at a time. The rest was left out.`);
    else if (out) toast(files.some((f) => f.size > MAX_BYTES) ? `Left out: ${out === 1 ? 'a file' : `${out} files`} over 100 MB or of another kind.` : files.length === 1 ? 'Use a PNG, JPG, HEIC, WebP, AVIF, GIF or SVG file' : `${out} of ${files.length} files are no pictures and were left out.`);
  };
  useImageDrop((_, files) => take(files), setDragging);
  /** Pictures from a page. The tool may still be there from the visit before: then it begins anew, as this page asks. */
  const arrive = useEffectEvent(() => { const passed = takePassedFiles(); if (!passed) return; const start = startOf(passed.query); if (start) { setAsked(start); setSet(start.set); } take(passed.files); });
  useEffect(() => { queueMicrotask(arrive); }, []);
  const choose = () => fileRef.current?.click();
  const trySample = () => saving.run(async () => { const { sampleFile } = await import('./sample'); take([await sampleFile()]); }, 'The sample could not be made. Try a picture of your own.');

  /* ---------- what they came to ---------- */

  const done = all.filter((p) => p.done), working = all.filter((p) => !p.done && !p.why), sum = sumOf(done);
  /** Files of several widths are named with those in mind that are still being made: the HTML of one can be on a page already. */
  const byWidth = set.widths && namesByWidth(all.map(({ file, last }) => ({ file, files: last?.files ?? [] }))), namesFor = (p: Shown) => (byWidth || [])[all.indexOf(p)];
  const filesFor = (some: Shown[]) => { const names = byWidth ? some.map(namesFor) : namesOf(some.map((p) => ({ file: p.file, mime: p.done!.files[0].mime }))).map((n) => [n]); return some.flatMap((p, k) => p.done!.files.map((f, i) => ({ blob: f.blob, name: names[k][i] }))); };
  const htmlFor = (p: Shown) => htmlOf(p.last!.files.map((f, i) => ({ name: namesFor(p)[i], width: f.width, height: f.height })), set.shown ?? 0);
  const save = (some: Shown[], failed = 0) => saving.run(async () => {
    const made = filesFor(some);
    if (made.length === 1) { saveBlob(made[0].blob, made[0].name); toast(`Downloaded ${made[0].name}, ${sizeText(made[0].blob.size)}`); return; }
    const [{ zip }, parts] = await Promise.all([import('@/lib/files'), Promise.all(made.map(async (m) => ({ path: m.name, data: new Uint8Array(await m.blob.arrayBuffer()) })))]);
    if (set.widths) { const { pageFile } = await import('./page-file'); parts.push({ path: 'pictures.html', data: new TextEncoder().encode(pageFile(some.map((p) => ({ name: p.file.name, code: htmlFor(p) })))) }); }
    saveBlob(zip(parts), some.length === 1 ? `${namesFor(some[0])[0].replace(/-\d+\.\w+$/, '')}.zip` : 'pictures.zip');
    toast(`Downloaded ${set.widths ? `${made.length} files and their HTML` : `${made.length} pictures`}${failed ? `. ${failed} could not be made smaller and ${failed === 1 ? 'is' : 'are'} not in it` : ''}`);
  }, 'The file could not be made. Try fewer pictures at a time.');

  const waits = working.length > 0 || !done.length;
  const downloadButton = all.length > 0 && (
    <button className={btnPrimary} onClick={() => save(done, all.length - done.length)} disabled={waits || saving.busy}>
      <Icon name="download" /><span className="tabular-nums">{working.length ? (many ? `${all.length - working.length} of ${all.length}…` : 'Working…') : many ? 'Download all' : 'Download'}</span>
    </button>
  );
  const shareButton = all.length > 0 && <ShareButton label={many ? 'Share all pictures' : 'Share picture'} disabled={waits} make={async () => filesFor(done)} />;

  /* ---------- the panels ---------- */

  const listPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={TITLE}>Pictures{many && <span className="font-normal text-muted-foreground tabular-nums"> ({all.length})</span>}</h2>
      <button className={`${btn} self-start`} onClick={choose}><Icon name="plus" />{all.length ? 'Add more' : 'Choose pictures'}</button>
      {all.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Your pictures">
          {all.map((p) => (
            <li key={p.id} className="flex items-center gap-1">
              <button className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-left ${p === now ? 'bg-muted outline-2 outline-foreground' : 'hover:bg-muted'} ${focusRing}`} aria-pressed={p === now} onClick={() => setChosen(p.id)}>
                <Thumb p={p} onOdd={() => bench.odd(p.id)} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[0.8125rem]">{p.file.name}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{p.done ? `${p.done.files.length > 1 ? `${p.done.files.length} files, ` : ''}${sizeText(bytesOf(p.done))}${p.done.files.length > 1 ? '' : `, ${changeText(p.file.size, bytesOf(p.done))}`}` : p.why ? (p.failed?.lost ? `${sizeText(p.file.size)}, waiting…` : 'Could not be done') : `${sizeText(p.file.size)}, working…`}</span>
                </span>
              </button>
              <button className={iconBtn} aria-label={`Remove ${p.file.name}`} title="Remove" onClick={() => bench.remove(p.id)}><Icon name="xmark" /></button>
            </li>
          ))}
        </ul>
      )}
      {many && done.length > 0 && <p className="text-sm tabular-nums">{set.widths ? <><strong className="font-semibold">In all {sizeText(sum.after)}</strong> in {done.reduce((n, p) => n + p.done!.files.length, 0)} files.</> : <><strong className="font-semibold">In all {changeText(sum.before, sum.after)}</strong>: {sizeText(sum.before)} became {sizeText(sum.after)}.</>}</p>}
      <p className={NOTE}><span className="pointer-coarse:hidden">Or drop pictures anywhere, or paste with Cmd/Ctrl+V. </span>They never leave your device.</p>
    </div>
  );

  const qualityPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={TITLE}>Quality</h2>
      <Chips label="Quality" value={set.how} options={HOWS.map(({ id, name }) => ({ id, label: name }))} onChange={(how) => update({ how })} />
      <p className={NOTE}>{HOWS.find((h) => h.id === set.how)!.note}</p>
      {set.how === 'own' && <Slider label="How close to the original" value={(set.look - LOOK.min) / (LOOK.max - LOOK.min)} steps={LOOK.max - LOOK.min} format={(v) => `${Math.round(LOOK.min + v * (LOOK.max - LOOK.min))} of 100`} defaultValue={(DEFAULTS.look - LOOK.min) / (LOOK.max - LOOK.min)} onChange={(v) => update({ look: Math.round(LOOK.min + v * (LOOK.max - LOOK.min)) })} />}
      {set.how === 'size' && (
        <>
          <NumberField label="Each at most" unit="KB" value={set.most} {...MOST} step={10} places={0} onChange={(most) => update({ most })} />
          <Chips label="File sizes people ask for" value={String(set.most)} options={SIZES.map((s) => ({ id: String(s), label: s < 1000 ? `${s} KB` : `${s / 1000} MB` }))} onChange={(s) => update({ most: Number(s) })} />
        </>
      )}
    </div>
  );

  const kind = KINDS.find((k) => k.id === set.as)!;
  const filePanel = (
    <div className="flex flex-col gap-5">
      <h2 className={TITLE}>File</h2>
      <Group title="Save as">
        <Chips label="Save as" value={set.as} options={KINDS.filter((k) => k.id !== 'webp' || canWebp || set.as === 'webp')} onChange={(as) => { for (const p of all) if (p.as) bench.as(p.id, undefined); update({ as }); }} />
        <p className={NOTE}>{kind.note}{!canWebp && ' Safari cannot write WebP: Chrome, Edge and Firefox can.'}</p>
        {set.as === 'jpg' && <ColourField label="Background" hex={set.ground} onChange={(ground) => update({ ground })} />}
      </Group>
      {!set.widths && (
        <Group title="Longest side">
          <Chips label="Longest side" value={String(set.side)} options={SIDES.map((s) => ({ id: String(s), label: s ? `${s} px` : 'As it is' }))} onChange={(s) => update({ side: Number(s) })} />
          {set.side > 0 && <NumberField label="At most" unit="px" value={set.side} {...SIDE} step={10} places={0} onChange={(side) => update({ side })} />}
        </Group>
      )}
      <Check checked={!!set.widths} onChange={(on) => update({ widths: on ? widthsFor(set.shown ?? 0) : undefined })} title="Several widths, for a website">Phones load a small file, and large screens a large one. The HTML for it comes along.</Check>
      {set.widths && <Several widths={set.widths} shown={set.shown ?? 0} html={now?.last && { code: htmlFor(now), of: now.file.name }} ready={!!now?.done} onChange={update} />}
    </div>
  );

  const facts = now?.last?.facts ?? [], says = now?.last?.files.some((f) => f.says);
  const aboutPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={TITLE}>Hidden in the file</h2>
      {!now ? <p className={NOTE}>Photos carry more than their picture: often the place, the day and the phone they were taken with. Here you see what is in yours, and it is taken out.</p>
        : !now.last ? <p className={NOTE}>{now.why ? 'This file could not be read.' : 'Reading the file…'}</p>
          : !facts.length ? <p className={NOTE}>{now.file.name} says nothing about where, when or with what it was made.</p> : (
            <>
              <dl className="flex flex-col gap-2 text-sm">
                {facts.map((f) => <div key={f.kind} className="flex flex-col"><dt className={f.text ? 'text-xs text-muted-foreground' : ''}>{FACTS[f.kind]}</dt>{f.text && <dd className="wrap-anywhere">{f.text}</dd>}</div>)}
              </dl>
              <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-[0.8125rem] leading-relaxed"><span className="mt-0.5"><Icon name={says ? 'circle-info' : 'check'} /></span>{!says ? 'Taken out: the smaller file says none of this.' : set.keep ? `Still in the smaller file, for everybody to read.${facts.some(GOES) ? ' All but the film and the second picture.' : ''}` : 'Still in it: this kind of file stays as it is. Save it as another kind, and it is gone.'}</p>
            </>
          )}
      <Check checked={set.keep} onChange={(keep) => update({ keep })} title="Keep it in the file">For your archive, or to keep your name in it.</Check>
    </div>
  );

  /* ---------- the picture ---------- */

  /** Of several widths, the one that was looked at before, or the widest. */
  const seen = now?.last?.files.find((f) => f.width === wide) ?? now?.last?.files.at(-1), result = now?.done && seen, why = now?.why && `${now.why}.`.replace(/\.\.$/, '.');
  /** While a photo of an iPhone is being opened, the result is on both sides. */
  const before = now?.url ?? seen?.url;
  const canvas = now ? (
    <>
      <div className="flex min-w-0 items-center gap-2">
        <p className="flex min-w-0 flex-1 items-baseline gap-2">
          <strong className="truncate text-base font-semibold tracking-tight lg:text-lg">{now.file.name}</strong>
          {seen && <span className="flex-none text-[0.8125rem] text-muted-foreground tabular-nums">{seen.width}×{seen.height}</span>}
        </p>
        {many && <button className={`${btn} max-sm:w-9 max-sm:justify-center max-sm:px-0`} disabled={!result || saving.busy} onClick={() => save([now])} aria-label={`Download ${now.file.name}`}><Icon name="download" /><span className="max-sm:sr-only">Download</span></button>}
      </div>
      {now.last && now.last.files.length > 1 && (
        <div role="group" aria-label="Width of the file" className="flex flex-wrap gap-1.5">
          {now.last.files.map((f) => <button key={f.width} className={`${chip(f === seen)} tabular-nums`} aria-pressed={f === seen} onClick={() => setWide(f.width)}>{f.width} px<span className="font-normal opacity-75 max-sm:sr-only">, {sizeText(f.blob.size)}</span></button>)}
        </div>
      )}
      {!before || (why && !seen) ? (
        <div className="grid min-h-0 flex-1 place-items-center rounded-2xl bg-muted p-4 text-center">
          <p role="status" className="flex max-w-prose flex-col items-center gap-3 text-sm text-balance">{why ? <><Icon name="triangle-warning" />{why}</> : 'Opening the photo…'}</p>
        </div>
      ) : <Compare key={now.id} before={before} after={seen?.url} size={seen} bytes={[sizeText(now.file.size), result ? sizeText(result.blob.size) : '…']} onOdd={() => bench.odd(now.id)}>
        <p role="status">{result ? <><strong className="font-medium text-foreground">{capital(changeText(now.file.size, result.blob.size))}.</strong> {resultText(result, set.how, now.file)}</> : why ?? 'Trying how small it can be…'}</p>
        {result?.photo && !now.as && <button className={btn} onClick={() => bench.as(now.id, 'jpg')}><Icon name="magic-wand" /><span>{result.shrunk ? 'Make it a JPG' : `As a JPG: ${sizeText(result.photo)}`}</span></button>}
        {now.as && <button className={btn} onClick={() => bench.as(now.id, undefined)}><Icon name="undo" />Back to PNG</button>}
      </Compare>}
    </>
  ) : (
    <div className="relative grid min-h-0 flex-1 place-items-center rounded-2xl border-2 border-dashed border-border p-4 text-center">
      <button className={`absolute inset-0 rounded-2xl hover:bg-muted/50 ${focusRing}`} onClick={choose} tabIndex={-1} aria-hidden="true" />
      <div className="pointer-events-none relative flex flex-col items-center gap-3 *:pointer-events-auto">
        <button className={btnPrimary} onClick={choose}><Icon name="image" />Choose pictures</button>
        <p className="max-w-prose text-sm text-balance text-muted-foreground"><span className="pointer-coarse:hidden">Or drop them anywhere, or paste with Cmd/Ctrl+V. </span>JPG, PNG, HEIC, WebP, AVIF, GIF and SVG. They never leave your device.</p>
        <button className={btn} onClick={trySample} disabled={saving.busy}>{saving.busy ? 'One moment…' : 'Try it with a sample'}</button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Image compressor" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        {all.length > 0 && <div className="flex gap-2 max-lg:hidden">{shareButton}{downloadButton}</div>}
      </ToolHeader>
      <input ref={fileRef} type="file" multiple accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = Array.from(e.target.files ?? []); if (f.length) take(f); e.target.value = ''; }} />
      <ToolLayout
        key={asked?.panel}
        canvas={canvas}
        left={{ id: 'pictures', label: 'Pictures', node: listPanel }}
        right={[
          { id: 'quality', label: 'Quality', node: qualityPanel },
          { id: 'file', label: 'File', node: filePanel },
          { id: 'about', label: 'Hidden', node: aboutPanel },
        ]}
        start={asked?.panel ?? 'quality'}
        actions={<><button className={barWords} onClick={choose} aria-label={all.length ? 'Add pictures' : undefined}><Icon name="image" /><span>{all.length ? 'Add' : 'Choose pictures'}</span></button><div className="flex-1" />{shareButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to make them smaller
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
