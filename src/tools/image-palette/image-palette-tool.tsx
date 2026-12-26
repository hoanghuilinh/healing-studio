'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { ShareButton } from '@/components/share-button';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { lightness, rgbToHex } from '@/engine/color';
import { drawPicture } from '@/lib/draw-picture';
import { useImageDrop } from '@/lib/drop';
import { across, letGo, movable } from '@/lib/movable';
import { whyFailed } from '@/lib/not-loaded';
import { HIDDEN } from '@/lib/reads';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { copyText } from '@/lib/copy';
import { useSample } from '@/lib/sample';
import { useDraft } from '@/state/draft';
import { useHidden } from '@/state/hidden';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, loadImageFile, type LoadedImage } from '@/lib/upload';
import { MAX_SCALES } from '@/tools/color-scale/scale';
import { paletteLink } from '@/tools/contrast-checker/link';
import { MAX_COLOURS, MIN_COLOURS, defaultDesign, encodeShare, evenStops } from '@/state/design';
import { useNewest } from '@/state/newest';
import { useSharp } from '@/state/sharp';
import { palettePageBySlug } from '@/data/palette-pages';
import { drawCard } from './card';
import { READ_MAX, type Pick } from './extract';
import { findColours } from './find';
import { COUNTS, DEFAULTS, LOOKS, ORDERS, isSettings, type Settings } from './settings';
import { FORMATS, colourText, toCode } from '@/lib/tokens';
import { nameAll } from '@/lib/colour-names';
import { off } from '@/lib/off';
import { canvasBlob, fileSlug, saveBlob } from '@/lib/save';

const DRAFT_KEY = toolKey('image-palette', 'draft');
/** Pixels on the longer side of the preview: up to twice as many on a dense screen (`useSharp`). */
const PREVIEW = 1200, OPENED = { w: 1200, h: 750 };
const SAMPLE = '/tools/sample-landscape.svg';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[0.8125rem] text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Chips<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} className={chip(value === o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

/** Colours moved by hand, for one picture and one set of settings; any other set starts afresh. */
interface Moved { key: string; picks: Record<number, Pick> }

export function ImagePaletteTool() {
  const [theme, setTheme] = useTheme();
  // An example page opens the tool with ?template=<slug>&look=<n>: its picture and settings.
  const [asked] = useState(() => { const q = new URLSearchParams(location.search), page = palettePageBySlug(q.get('template')); return page && (page.looks[Number(q.get('look'))] ?? page.looks[0]); });
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => asked?.set ?? readStored(DRAFT_KEY, isSettings) ?? DEFAULTS, isSettings);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [picture, setPicture] = useState<LoadedImage | null>(null);
  // Until a picture is added, the colours of a small landscape are shown.
  const sample = useSample(asked?.picture ?? SAMPLE);
  const [moved, setMoved] = useState<Moved>({ key: '', picks: {} });
  const [drag, setDrag] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));

  const source = useMemo(() => (picture ? { image: picture.image, w: picture.width, h: picture.height, id: picture.url }
    : sample ? { image: sample, w: sample.naturalWidth, h: sample.naturalHeight, id: 'sample' } : null), [picture, sample]);
  const { w: pw, h: ph, wide, high, ready } = useSharp(canvasRef, source ?? OPENED, PREVIEW);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !source || !ready) return;
    c.width = pw;
    c.height = ph;
    drawPicture(c.getContext('2d', { willReadFrequently: true })!, source.image, 0, 0, pw, ph);
  }, [source, pw, ph, ready]);

  const hidden = useHidden();
  const pixels = useMemo(() => {
    if (!source || hidden) return null;
    const s = Math.min(1, READ_MAX / Math.max(source.w, source.h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(source.w * s));
    c.height = Math.max(1, Math.round(source.h * s));
    const g = c.getContext('2d', { willReadFrequently: true })!;
    drawPicture(g, source.image, 0, 0, c.width, c.height);
    return g.getImageData(0, 0, c.width, c.height);
  }, [source, hidden]);
  const [result, setResult] = useState<{ pixels: ImageData; key: string; picks: Pick[] } | null>(null);
  useEffect(() => {
    if (!pixels) return;
    let stale = false;
    const key = `${source?.id} ${set.count} ${set.look}`;
    void findColours(pixels, set.count, set.look).then((picks) => { if (!stale) setResult({ pixels, key, picks }); });
    return () => { stale = true; };
  }, [pixels, source, set.count, set.look]);
  // Colours of the picture before are not shown on a new one.
  const shown = result && result.pixels === pixels ? result : null;
  const found = shown?.picks ?? [], key = shown?.key ?? '';
  const hand = moved.key === key ? moved.picks : {};
  // `id` is the place in `found`: it stays put when the order changes or a colour is moved.
  const picks = found.map((p, id) => ({ id, ...(hand[id] ?? p) }));
  if (set.order === 'light') picks.sort((a, b) => lightness(b.hex) - lightness(a.hex));
  const names = nameAll(picks.map((p) => p.hex));
  const swatches = picks.map((p, i) => ({ name: names[i], hex: p.hex }));

  /** The ring that goes where the picture is pressed next: for who cannot drag one there (WCAG 2.5.7). */
  const [held, setHeld] = useState<number | null>(null), movedRef = useRef(false);
  const pointTo = (id: number, e: { clientX: number; clientY: number }) => {
    const box = canvasRef.current!.getBoundingClientRect();
    movePick(id, clamp01((e.clientX - box.left) / box.width), clamp01((e.clientY - box.top) / box.height));
  };

  /** Takes a colour from another spot: the average of 3 by 3 pixels, so noise does not decide it. */
  const movePick = (id: number, x: number, y: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const px = Math.min(c.width - 1, Math.floor(x * c.width)), py = Math.min(c.height - 1, Math.floor(y * c.height));
    const { data } = c.getContext('2d')!.getImageData(px - 1, py - 1, 3, 3);
    let r = 0, g = 0, b = 0, a = 0;
    for (let i = 0; i < data.length; i += 4) { r += data[i] * data[i + 3]; g += data[i + 1] * data[i + 3]; b += data[i + 2] * data[i + 3]; a += data[i + 3]; }
    // Over a see-through part the ring moves and keeps its colour.
    const hex = a ? rgbToHex([r / a / 255, g / a / 255, b / a / 255]) : null;
    setMoved((m) => {
      const old = m.key === key ? m.picks : {};
      const from = old[id] ?? found[id];
      return { key, picks: { ...old, [id]: { ...from, x, y, hex: hex ?? from.hex } } };
    });
  };

  const newest = useNewest();
  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await newest(loadImageFile(file));
      if (!loaded) return;
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      say('Picture added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [newest]);
  useImageDrop(takeFile, setDragging);

  const format = FORMATS.find((f) => f.id === set.format)!;
  const code = set.format === 'png' || !swatches.length ? null : toCode(swatches, set.format, set.notation);
  const baseName = `${fileSlug(picture?.name ?? 'sample', 'picture')}-palette`;
  /** The picture with its colours beside it. */
  const card = () => canvasBlob(drawCard(source!.image, source!.w, source!.h, swatches, 1600, 1200, getComputedStyle(document.body).fontFamily || 'sans-serif'));
  const download = async () => {
    if (!source || !swatches.length) return;
    try {
      saveBlob(code !== null ? new Blob([code], { type: format.mime }) : await card(), `${baseName}.${format.file}`);
      toast(`Downloaded ${swatches.length} colors as ${format.label}`);
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try another format.'));
    }
  };

  // A gradient of the same colours, each where it sits on the picture. It holds up to six: the most used.
  const gradientLink = () => {
    const used = [...picks].sort((a, b) => b.share - a.share).slice(0, MAX_COLOURS);
    const stops = evenStops(used.length);
    const colours = used.map((p, i) => ({ hex: p.hex, x: Math.min(0.95, Math.max(0.05, p.x)), y: Math.min(0.95, Math.max(0.05, p.y)), stop: stops[i] }));
    return `/tools/gradient#d=${encodeShare({ ...defaultDesign(), style: 'mesh', colours, paletteName: 'From a picture' })}`;
  };

  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={() => fileRef.current?.click()} aria-label={short && !picture ? 'Add a picture' : undefined}>
      <Icon name="image" /><span>{picture ? 'Replace' : short ? 'Add' : 'Choose picture'}</span>
    </button>
  );
  const copyButton = (
    <button className={barIcon} onClick={() => copyText(swatches.map((s) => colourText(s.hex, set.notation)).join('\n'), 'Colors copied')} {...off(!swatches.length)} aria-label="Copy all colors" title="Copy all colors">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const shareButton = <ShareButton label="Share the picture with its colors" disabled={!source || !swatches.length} make={async () => [{ blob: await card(), name: `${baseName}.png` }]} />;
  const downloadButton = (
    <button className={btnPrimary} onClick={download} {...off(!swatches.length)}><Icon name="download" />Download</button>
  );

  const picturePanel = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Picture</h2>
        <div className="flex flex-wrap items-center gap-2">
          {chooseButton(false)}
          {picture && <button className={iconBtn} onClick={() => setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} aria-label={`Remove ${picture.name}`} title="Remove"><Icon name="xmark" /></button>}
        </div>
        <AboutFile file={picture} lead="Showing a sample." what="a picture" />
      </div>
      <Group title="Colors"><Chips label="Number of colors" value={set.count} onChange={(count) => update({ count })} options={COUNTS} /></Group>
      <Group title="Look">
        <Chips label="Look" value={set.look} onChange={(look) => update({ look })} options={LOOKS} />
        <p className="text-xs text-muted-foreground">
          {set.look === 'main' ? 'The colors that cover the most of the picture.' : set.look === 'vivid' ? 'The brightest colors, even from small details.' : 'The quiet colors: grays, earths and pastels.'}
        </p>
      </Group>
      <Group title="Order"><Chips label="Order" value={set.order} onChange={(order) => update({ order })} options={ORDERS} /></Group>
    </div>
  );

  const palettePanel = (
    // Until the colors are found the panel has the height it is about to need, so what stands below it does not jump.
    <div className="flex flex-col gap-4" style={shown || (source && !pixels) ? undefined : { minHeight: `${set.count * 3.5 + 17.2}rem` }}>
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Palette</h2>
      {source && (!pixels || (shown && !picks.length)) && <p className="text-xs text-muted-foreground">{pixels ? 'This picture is fully see-through, so it has no colors to take.' : HIDDEN}</p>}
      <span id="colors-name" hidden>Colors</span>
      <ul className="flex flex-col gap-1" aria-labelledby="colors-name">
        {picks.map((p, i) => (
          <li key={p.id}>
            <button className={`group flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-muted ${focusRing}`}
              onClick={() => copyText(colourText(p.hex, set.notation), `${colourText(p.hex, set.notation)} copied`)} title="Copy this color">
              <span className="sr-only">Copy</span>
              <span aria-hidden="true" className="size-10 flex-none rounded-lg shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ background: p.hex }} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{names[i]}</span>
                <span translate="no" className="truncate font-mono text-xs text-muted-foreground">{colourText(p.hex, set.notation)}</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{hand[p.id] ? 'Moved' : `${Math.max(1, Math.round(p.share * 100))}%`}</span>
              <Icon name="copy" />
            </button>
          </li>
        ))}
      </ul>
      {picks.length > 0 && picks.length < set.count && <p className="text-xs text-muted-foreground">This picture has {picks.length} clearly different {picks.length === 1 ? 'color' : 'colors'}.</p>}
      {Object.keys(hand).length > 0 && (
        <button className={`${btn} self-start`} onClick={() => setMoved({ key: '', picks: {} })}><Icon name="undo" />Reset moved colors</button>
      )}
      {picks.length >= MIN_COLOURS && (
        <div className="flex flex-col gap-2">
          <a className={`${btn} self-start`} href={gradientLink()}><Icon name="magic-wand" />Open as a gradient</a>
          <p className="text-xs text-muted-foreground">
            A mesh gradient with each color where it sits on the picture{picks.length > MAX_COLOURS ? `, from the ${MAX_COLOURS} most used` : ''}.
          </p>
          <a className={`${btn} self-start`} href={`/tools/color-scale#c=${[...picks].sort((a, b) => b.share - a.share).slice(0, MAX_SCALES).map((p) => p.hex.slice(1)).join('-')}`}><Icon name="expand" />Make color scales</a>
          <p className="text-xs text-muted-foreground">Eleven steps of each color{picks.length > MAX_SCALES ? ` (the ${MAX_SCALES} most used)` : ''}, from 50 to 950, with contrast checked.</p>
          <a className={`${btn} self-start`} href={paletteLink(picks.map((p, i) => ({ name: names[i], hex: p.hex })))}><Icon name="check" />Check the contrast</a>
          <p className="text-xs text-muted-foreground">Which of these can carry text on which others.</p>
        </div>
      )}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={set.format} onChange={(f) => update({ format: f })} options={FORMATS} />
        <p className="text-xs text-muted-foreground">{format.note}</p>
      </Group>
      <Group title="Color values">
        <Chips label="Color values" value={set.notation} onChange={(notation) => update({ notation })} options={[{ id: 'hex', label: 'Hex' }, { id: 'oklch', label: 'OKLCH' }]} />
      </Group>
      {code !== null && (
        <>
          <pre translate="no" tabIndex={0} role="region" aria-label={`${format.label} code`} className={`max-h-64 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed ${focusRing}`}>{code}</pre>
          <button className={`${btn} self-start`} onClick={() => copyText(code, `${format.label} copied`)}><Icon name="code" />Copy {format.label}</button>
        </>
      )}
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Image palette" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="truncate text-base font-semibold tracking-tight lg:text-lg">{picture ? picture.name : 'Sample'}</strong>
              {source && <span className="text-[0.8125rem] text-muted-foreground tabular-nums">{source.w}×{source.h}</span>}
            </p>
            <div className="relative min-h-0 flex-1">
              <div className="absolute inset-0 grid place-items-center [container-type:size]">
                <div className="relative" style={{ width: `min(100cqw, calc(100cqh * ${wide / high}))`, aspectRatio: `${wide} / ${high}` }}>
                  <canvas ref={canvasRef} width={OPENED.w} height={OPENED.h} role="img" aria-label="Your picture" className={`block size-full rounded-lg shadow-[0_0_0_1px_var(--border)] ${held === null ? '' : 'cursor-crosshair'}`}
                    onClick={(e) => { if (held !== null) pointTo(held, e); setHeld(null); }} />
                  {picks.map((p, i) => (
                    <button key={p.id} className={`stage-ring ${drag === p.id || held === p.id ? 'is-drag' : ''}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, ['--c' as string]: p.hex }}
                      {...movable(`${names[i]}: drag or use the arrow keys to take another color`, `${p.hex}, ${across(p.x, p.y)}`, p.x * 100, true)}
                      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); movedRef.current = false; setDrag(p.id); }}
                      onPointerMove={(e) => {
                        if (drag !== p.id) return;
                        if (letGo(e)) { setDrag(null); return; }
                        movedRef.current = true;
                        pointTo(p.id, e);
                      }}
                      onClick={() => setHeld(movedRef.current || held === p.id ? null : p.id)}
                      onPointerUp={() => setDrag(null)}
                      onPointerCancel={() => setDrag(null)}
                      onKeyDown={(e) => {
                        const step = e.shiftKey ? 0.05 : 0.01;
                        const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
                        if (!d) return;
                        e.preventDefault();
                        movePick(p.id, clamp01(p.x + d[0]), clamp01(p.y + d[1]));
                      }}>
                      <span className="stage-ring-label">{names[i]} <em translate="no">{p.hex}</em></span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex h-10 flex-none overflow-hidden rounded-lg max-lg:hidden" aria-hidden="true">
              {picks.map((p) => <span key={p.id} className="flex-1" style={{ background: p.hex }} />)}
            </div>
            <p className="hidden text-xs text-muted-foreground lg:block">Drag a ring to take a color from another spot, or press the ring and then the spot. Arrow keys nudge a focused ring.</p>
          </>
        }
        left={{ id: 'picture', label: 'Picture', node: picturePanel }}
        right={[
          { id: 'palette', label: 'Palette', node: palettePanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to take its colors
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
