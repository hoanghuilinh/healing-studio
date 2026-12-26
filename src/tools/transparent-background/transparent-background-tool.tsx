'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { ShareButton } from '@/components/share-button';
import { Slider } from '@/components/slider-row';
import { Check, Chips, ColourField, Group } from '@/components/tool-controls';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { useImageDrop } from '@/lib/drop';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { passedFiles, takePassedFiles } from '@/lib/pass-files';
import { useSample } from '@/lib/sample';
import { fileSlug, saveBlob } from '@/lib/save';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, chip, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, handOffImage, loadImageFile, type LoadedImage } from '@/lib/upload';
import { useDraft } from '@/state/draft';
import { useHidden } from '@/state/hidden';
import { useNewest } from '@/state/newest';
import { fileOf, show, type Shown, type Source } from './bench';
import type { Spot } from './cut';
import type { Ask } from './desk';
import type { Kind } from './kind';
import { COLORS, GROUNDS, INSIDE, LONGS, ROOMS, askOf, defaultSettings, hexOf, isSettings, markOf, type Look, type Mark, type Settings } from './settings';
import { pixelsOf, placed, type Frame } from './shape';
import { sourceOf } from './source';
import { Stage } from './stage';
import { startOf, type Start } from './starts';

const DRAFT_KEY = toolKey('transparent-background', 'draft');
const KINDS = [{ id: 'logo', label: 'Logo or drawing' }, { id: 'ink', label: 'Signature or ink on paper' }] as const;
/** What there is to try it on, until somebody brings a picture. */
const SAMPLES = [{ id: 'logo', label: 'Logo', src: '/tools/sample-on-white.svg' }, { id: 'signature', label: 'Signature', src: '/tools/sample-signature.webp' }] as const;
/** Where a logo goes on from here. */
const NEXT = [{ id: 'app-icon', label: 'Favicon and app icon' }, { id: 'qr-code', label: 'QR code' }, { id: 'logo-grid', label: 'Logo grid' }, { id: 'screenshot', label: 'Screenshot studio' }] as const;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const toRoom = (n: number) => (n ? `${n}%` : 'None'), toLong = (n: number) => (n ? `${n}px` : 'Original');

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">{title}</h2>
      {children}
    </div>
  );
}
const Note = ({ children }: { children: ReactNode }) => <p className="text-xs text-muted-foreground">{children}</p>;

export function TransparentBackgroundTool() {
  const [theme, setTheme] = useTheme();
  // A page about one use opened it. On the way from there the address is not in the bar yet.
  const [asked] = useState(() => startOf(passedFiles()?.query ?? location.search));
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => { const had = readStored(DRAFT_KEY, isSettings) ?? defaultSettings(); return asked ? { ...had, look: { ...had.look, ...asked.look } } : had; }, isSettings, false, true);
  const [picture, setPicture] = useState<(LoadedImage & { id: string }) | null>(null);
  const [which, setWhich] = useState<Start['sample']>(asked?.sample ?? 'logo');
  const { src } = SAMPLES.find((s) => s.id === which)!, sample = useSample(src);
  const [view, setView] = useState<(Shown & { of: Source; ask: Ask; whole: boolean }) | null>(null);
  const viewRef = useRef<(Shown & { of: Source }) | null>(null);
  const [stuck, setStuck] = useState<{ of: Source; why: string } | null>(null);
  const [framing, setFraming] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { look } = set, of = picture?.id ?? which, { forget } = hist;
  /** Another picture is there: what was done to the one before cannot be undone in it. */
  const fresh = useCallback(() => { setFraming(false); forget(); }, [forget]);
  const mark = useMemo(() => (set.mark.of === of ? set.mark : markOf(of)), [set.mark, of]);
  const update = (patch: Partial<Look>) => setSet((s) => ({ ...s, look: { ...s.look, ...patch } }));
  const change = (patch: Partial<Mark> | ((now: Mark) => Partial<Mark>)) => setSet((s) => { const now = s.mark.of === of ? s.mark : markOf(of); return { ...s, mark: { ...now, ...(typeof patch === 'function' ? patch(now) : patch) } }; });

  const source = useMemo(() => (picture ? sourceOf(picture.image, !!picture.svg) : sample ? sourceOf(sample, sample.src.endsWith('.svg')) : null), [picture, sample]);
  const ask = useMemo(() => askOf(mark, look.color, look.hex), [mark, look.color, look.hex]), hidden = useHidden();
  useEffect(() => {
    if (!source) return;
    return show(source, ask, (shown, whole) => {
      // The one before may still be on its way to the screen.
      const old = viewRef.current; if (old) setTimeout(() => old.pixels.close(), 1000);
      viewRef.current = { ...shown, of: source };
      setView({ ...shown, of: source, ask, whole });
      setStuck(null);
    }, (e) => {
      const why = whyFailed(e, 'This picture is too large for this device. Try a smaller one.');
      // In the place of the picture, unless what came of it before is there.
      if (viewRef.current?.of === source) toast(why); else setStuck({ of: source, why });
    });
  }, [source, ask, hidden]);

  /** What is on the screen is of this picture, and not of the one before. */
  const now = view?.of === source ? view : null, found = now?.found, kind = mark.kind ?? found?.kind ?? null, why = stuck?.of === source ? stuck.why : undefined;
  const used = source && pixelsOf(source, now ? now.ask.frame : mark.frame), out = used && placed(used, found?.box ?? null, look);

  const newest = useNewest();
  const takeFile = useCallback(async (file: File, kind: Kind | null = null) => {
    try {
      const loaded = await newest(loadImageFile(file)), id = crypto.randomUUID();
      if (!loaded) return;
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return { ...loaded, id }; });
      if (kind) setSet((s) => ({ ...s, mark: { ...markOf(id), kind } }));
      fresh();
      say('Picture added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [fresh, newest, setSet]);
  useImageDrop((file) => takeFile(file), setDragging);
  /** Chosen on a page about one use. The tool may be here already, as it was left: then it is set to that use first. */
  const arrive = useEffectEvent(() => {
    const passed = takePassedFiles(), start = startOf(passed?.query ?? ''); if (!passed) return;
    if (start) { setSet((s) => ({ ...s, look: { ...s.look, ...start.look } })); setWhich(start.sample); }
    takeFile(passed.files[0], start?.kind);
  });
  useEffect(() => { queueMicrotask(arrive); }, []);

  const press = (spot: Spot) => {
    if (!found || !source || !used) return;
    const { near = 0 } = spot, inside = (b: Pick<Frame, 'x' | 'y' | 'width' | 'height'> | null) => !!b && spot.x > b.x - near && spot.x < b.x + b.width + near && spot.y > b.y - near && spot.y < b.y + b.height + near;
    // Around the logo there is nothing to bring back.
    if (!spot.away && kind === 'logo' && !inside(found.box) && !found.areas.some((a) => inside({ ...a, x: a.left, y: a.top }))) return;
    hist.apart();
    change((m) => ({ spots: [...m.spots, { ...spot, x: (used.left + spot.x * used.width) / source.width, y: (used.top + spot.y * used.height) / source.height }].slice(-500) }));
    say(spot.away ? 'Taken out' : 'Brought back');
  };

  /* ---------- out ---------- */

  const baseName = () => (picture ? fileSlug(picture.name, 'picture') : `sample-${which}`);
  /** As it is on the screen, or in another color. */
  const makeBlob = (color = look.color, long = look.long) => {
    if (!source || !found) throw new Error('no picture');
    return fileOf(source, { ...askOf(mark, color, look.hex), kind: found.kind }, { ...look, long });
  };
  const makeFile = async () => ({ blob: await makeBlob(), name: `${baseName()}-transparent.png` });
  const working = async (what: () => Promise<void>, otherwise: string) => {
    setBusy(true);
    try { await what(); } catch (e) { toast(whyFailed(e, otherwise)); } finally { setBusy(false); }
  };
  const FAILED = 'The file could not be made. Try a smaller size.';
  const download = () => working(async () => { const { blob, name } = await makeFile(); saveBlob(blob, name); toast(`Downloaded ${name}`); }, FAILED);
  const copy = () => working(() => copyPicture(makeBlob(), 'Image copied. Paste it anywhere'), FAILED);
  const downloadAll = () => working(async () => {
    const { zip } = await import('@/lib/files'), entries: { path: string; data: Uint8Array }[] = [];
    for (const color of ['own', 'black', 'white'] as const) entries.push({ path: `${baseName()}-${color === 'own' ? 'color' : color}.png`, data: new Uint8Array(await (await makeBlob(color)).arrayBuffer()) });
    saveBlob(zip(entries), `${baseName()}-transparent.zip`);
    toast('Downloaded in color, black and white');
  }, FAILED);
  const goOn = (to: (typeof NEXT)[number]['id']) => working(async () => {
    const link = to === 'qr-code' ? await import('./to-qr-code').then((m) => m.QR_WITH_LOGO) : `/tools/${to}?from=transparent-background`;
    if (!(await handOffImage(await makeBlob(look.color, Math.min(look.long || 2048, 2048)), `${baseName()}.png`))) { toast('The picture is too large to pass on. Download it instead.'); return; }
    // A full load: the next tool looks for it when it starts.
    window.location.assign(new URL(link, window.location.href));
  }, 'Could not pass the picture on. Download it instead.');

  const none = busy || !found?.box;
  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={() => fileRef.current?.click()} aria-label={short && !picture ? 'Add a picture' : undefined}>
      <Icon name="image" /><span>{picture ? 'Replace' : short ? 'Add' : 'Choose picture'}</span>
    </button>
  );
  const copyButton = canCopyPicture && <button className={barIcon} onClick={copy} {...off(none)} aria-label="Copy image" title="Copy image"><Icon name="copy" /><span className="max-sm:sr-only">Copy</span></button>;
  const shareButton = <ShareButton label="Share picture" disabled={none} make={async () => [await makeFile()]} />;
  const downloadButton = <button className={btnPrimary} onClick={download} {...off(none)}><Icon name="download" />{busy ? 'Working…' : 'Download'}</button>;

  /* ---------- panels ---------- */

  const areas = found?.areas ?? [], gone = areas.filter((a) => a.away).length;
  const warning = !found ? null
    : !found.box ? 'Nothing is left of it. Lower the tolerance, or press the picture to bring a part back.'
    : found.photo ? 'This looks like a photo. Only an even background goes here, as behind a logo, a drawing or a thing on plain paper.'
    : found.clear && kind === 'logo' ? 'You can see through this one already. Its parts, its color and its size can still be changed.' : null;
  const hint = 'Press a part of the picture to take it out, or to bring it back.';

  const backgroundPanel = (
    <Panel title="Background">
      <p role="status" className={`flex gap-2 rounded-xl bg-muted p-3 text-xs ${warning ? '' : 'sr-only'}`}>{warning && <><Icon name={found?.box && !found.photo ? 'circle-info' : 'triangle-warning'} /><span>{warning}</span></>}</p>
      <Note>{hint}</Note>
      <Group title="What it is"><Chips label="What it is" value={kind} options={KINDS} onChange={(kind) => change({ kind, spots: [] })} /></Group>
      <Slider label="Tolerance" value={mark.reach / 100} defaultValue={0.5} onChange={(v) => change({ reach: Math.round(v * 100) })}
        format={(v) => { const by = Math.round(v * 100) - 50; return by ? `${by > 0 ? '+' : '\u2212'}${Math.abs(by)}` : 'Automatic'; }} />
      {kind === 'ink' ? (
        <>
          <Group title="Color of the ink">
            <Chips label="Color of the ink" value={(mark.one ?? !found?.many) ? 'one' : 'many'} options={[{ id: 'one', label: 'One' }, { id: 'many', label: 'Several' }]} onChange={(v) => change({ one: v === 'one' })} />
          </Group>
          {!!found?.lines && <Check checked={mark.lines} onChange={(lines) => change({ lines })} title="Keep straight lines">The one to sign on, or a box around it.</Check>}
        </>
      ) : (
        <>
          <Group title="Color that goes">
            <ColourField label={mark.ground ? 'Your own' : 'Found'} hex={mark.ground ?? (found ? hexOf(found.ground) : '#FFFFFF')} onChange={(ground) => change({ ground })} />
            {mark.ground && <button className={`${btn} self-start`} onClick={() => change({ ground: null })}>Find it again</button>}
          </Group>
          {areas.length > 0 && (
            <Group title="Inside the logo">
              <Chips label="Inside the logo" value={mark.inside} options={INSIDE} onChange={(inside) => change({ inside, spots: [] })} />
              <Note>{count(areas.length, 'part looks', 'parts look')} like the background, as in an “o”. {gone === areas.length ? 'Taken out.' : gone ? `${gone} taken out.` : 'Kept.'}</Note>
            </Group>
          )}
          {found?.shadow && <Check checked={mark.shadow} onChange={(shadow) => change({ shadow })} title="Keep the shadow">Soft and see-through, on any color.</Check>}
        </>
      )}
      <button className={`${btn} self-start`} {...off(JSON.stringify(mark) === JSON.stringify(markOf(of)))} onClick={() => { change(markOf(of)); setFraming(false); }}>Start over</button>
    </Panel>
  );

  const picturePanel = (
    <Panel title="Picture">
      <div className="flex flex-wrap items-center gap-2">
        {chooseButton(false)}
        {picture && <button className={iconBtn} onClick={() => { setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return null; }); fresh(); }} aria-label={`Remove ${picture.name}`} title="Remove"><Icon name="xmark" /></button>}
      </div>
      <AboutFile file={picture} lead="Showing a sample." what="a picture" />
      {!picture && <Group title="Samples"><Chips label="Samples" value={which} options={SAMPLES} onChange={(id) => { setWhich(id); fresh(); }} /></Group>}
      <Group title="Only a part of it">
        <div className="flex flex-wrap gap-1.5">
          <button className={`${chip(framing)} inline-flex items-center gap-1.5`} aria-pressed={framing} onClick={() => setFraming(!framing)}><Icon name="crop" size={14} />Choose a part</button>
          {mark.frame && <button className={chip(false)} onClick={() => change({ frame: null })}>Whole picture</button>}
        </div>
      </Group>
    </Panel>
  );

  const colourPanel = (
    <Panel title="Color">
      <Group title="Of the logo or the ink">
        <Chips label="Color of the logo or the ink" value={look.color} options={COLORS} onChange={(color) => update({ color })} />
        {look.color === 'one' && <ColourField label="Your own" hex={look.hex} onChange={(hex) => update({ hex })} />}
      </Group>
      <Group title="See it on">
        <Chips label="See it on" value={look.behind} options={GROUNDS} onChange={(behind) => update({ behind })} />
        {look.behind === 'one' && <ColourField label="Behind it" hex={look.behindHex} onChange={(behindHex) => update({ behindHex })} />}
        <Note>Only here, not in the file.</Note>
      </Group>
      {/* It comes with the answer, a moment after a color is picked. Above, it would push away what is pressed next. */}
      {found && found.shades !== null && <Check checked={found.shades} onChange={(shades) => change({ shades })} title="Keep lighter parts lighter">Two colors that touch would grow together.</Check>}
    </Panel>
  );

  const exportPanel = (
    <Panel title="Export">
      <Check checked={look.trim} onChange={(trim) => update({ trim })} title="Trim">Without the empty room around it.</Check>
      <Check checked={look.square} onChange={(square) => update({ square })} title="Square">As icons and profile pictures want it.</Check>
      <Group title="Room around it"><Chips label="Room around it" value={toRoom(look.room)} options={ROOMS.map((n) => ({ id: toRoom(n), label: toRoom(n) }))} onChange={(v) => update({ room: ROOMS.find((n) => toRoom(n) === v)! })} /></Group>
      <Group title="Longest side"><Chips label="Longest side" value={toLong(look.long)} options={LONGS.map((n) => ({ id: toLong(n), label: toLong(n) }))} onChange={(v) => update({ long: LONGS.find((n) => toLong(n) === v)! })} /></Group>
      {out && found?.box && <Note>A PNG of {out.width}×{out.height} pixels.</Note>}
      <Group title="Every version">
        <button className={`${btn} self-start`} onClick={downloadAll} {...off(none)}><Icon name="download" />Download a ZIP</button>
        <Note>In its own colors, all black and all white.</Note>
      </Group>
      {kind === 'logo' && (
        <Group title="Go on with it">
          <div className="flex flex-wrap gap-1.5">{NEXT.map((n) => <button key={n.id} className={chip(false)} {...off(none)} onClick={() => goOn(n.id)}>{n.label}</button>)}</div>
        </Group>
      )}
    </Panel>
  );

  const name = picture ? picture.name : 'Sample';
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Transparent background" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={source && out ? (
          <Stage key={of} shown={now} busy={!why && (now?.ask !== ask || !now.whole)} stuck={why} image={picture?.image ?? sample} size={source} frame={now && !framing ? now.ask.frame : mark.frame} out={out}
            ground={look.behind === 'checks' ? null : look.behind === 'white' ? '#FFFFFF' : look.behind === 'black' ? '#000000' : look.behindHex}
            label={`${name} without its background`} onPress={press} onFrame={framing ? (frame) => change({ frame, spots: mark.spots }) : undefined}
            title={framing ? (
              <>
                <p className="min-w-0 flex-1 text-sm">Draw a frame around the part to use, or press two corners.</p>
                <button className={btn} onClick={() => setFraming(false)}>Done</button>
              </>
            ) : (
              <p className="flex min-w-0 items-baseline gap-2 max-[20rem]:sr-only">
                <strong className="truncate text-base font-semibold tracking-tight lg:text-lg">{name}</strong>
                {found?.box && <span className="flex-none text-[0.8125rem] text-muted-foreground tabular-nums max-sm:hidden">{out.width}×{out.height}</span>}
              </p>
            )} />
        ) : <div className="flex-1" />}
        left={{ id: 'background', label: 'Background', node: backgroundPanel }}
        right={[
          { id: 'picture', label: 'Picture', node: picturePanel },
          { id: 'color', label: 'Color', node: colourPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add your picture
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
