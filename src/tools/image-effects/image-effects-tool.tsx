'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ColourField } from '@/components/tool-controls';
import { ShareButton } from '@/components/share-button';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { PALETTES } from '@/data/palettes';
import type { ImageType } from '@/engine/renderer';
import { useImageDrop } from '@/lib/drop';
import { IMAGE_FORMATS } from '@/lib/image-formats';
import { whyFailed } from '@/lib/not-loaded';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { effectPageBySlug } from '@/data/effect-pages';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { off } from '@/lib/off';
import { useSample } from '@/lib/sample';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useHidden } from '@/state/hidden';
import { useNewest } from '@/state/newest';
import { useSharp } from '@/state/sharp';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, handOffImage, loadImageFile, type LoadedImage } from '@/lib/upload';
import { fileSlug, saveBlob } from '@/lib/save';
import { fileOf, pictureAt, preview } from './draw';
import { DUOTONES, MAX_MAP, OWN, defaultEffects, duoOf, isEffects, mapOf, type Effects } from './effects';

const DRAFT_KEY = toolKey('image-effects', 'draft');
/** Pixels on the longer side of the preview: up to twice as many on a dense screen (`useSharp`). */
const PREVIEW = 1200, OPENED = { w: 1200, h: 750 };
/** An example page opens the tool with ?template=<slug>&look=<n>: its effect, on its picture. */
const askedLook = () => {
  const q = new URLSearchParams(location.search), page = effectPageBySlug(q.get('template'));
  return page && (page.looks[Number(q.get('look'))] ?? page.looks[0]);
};
/** The colours of the gradient last made in the gradient tool, if there is one on this device. */
const gradientColours = () => {
  const d = readStored('gs-draft-v1', (v): v is { colours: { hex: string }[] } => Array.isArray((v as { colours?: unknown } | null)?.colours));
  const list = (d?.colours ?? []).map((c) => c?.hex).filter((h) => typeof h === 'string' && /^#[0-9A-F]{6}$/i.test(h));
  // More than fit: evenly from the first to the last, so that neither end is lost.
  return list.length < 2 ? null : list.length <= MAX_MAP ? list : Array.from({ length: MAX_MAP }, (_, i) => list[Math.round((i * (list.length - 1)) / (MAX_MAP - 1))]);
};
const SAMPLE = '/tools/sample-landscape.svg';
const SIZES = [{ id: 0, label: 'Original' }, { id: 2048, label: '2048px' }, { id: 1080, label: '1080px' }];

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

const tile = (on: boolean) => `flex w-full flex-col gap-1.5 rounded-lg p-1.5 text-left ${on ? 'bg-muted outline-2 outline-foreground' : 'hover:bg-muted'} ${focusRing}`;

/** A row of colour chips, as a picture of the colours (the colours are the choice's content). */
function Swatch({ colours }: { colours: string[] }) {
  return <span aria-hidden="true" className="h-6 w-full rounded-md" style={{ background: `linear-gradient(90deg, ${colours.join(', ')})` }} />;
}

export function ImageEffectsTool() {
  const [theme, setTheme] = useTheme();
  const [fx, setFx, hist] = useDraft<Effects>(DRAFT_KEY, () => askedLook()?.set ?? readStored(DRAFT_KEY, isEffects) ?? defaultEffects(), isEffects);
  const [picture, setPicture] = useState<LoadedImage | null>(null);
  const [gradient] = useState(gradientColours);
  const [samplePath] = useState(() => askedLook()?.picture ?? SAMPLE);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  // Until a picture is added, effects show on a sample: a landscape, with light, dark and plain parts.
  const sample = useSample(samplePath);
  const [format, setFormat] = useChosen(toolKey('image-effects', 'format'), oneOf(IMAGE_FORMATS), 'image/png');
  const [maxSize, setMaxSize] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<Effects>) => setFx((e) => ({ ...e, ...patch }));

  const source = useMemo(() => (picture ? { image: picture.image as CanvasImageSource, w: picture.width, h: picture.height }
    : sample ? { image: sample as CanvasImageSource, w: sample.naturalWidth, h: sample.naturalHeight } : null), [picture, sample]);
  const { w, h, ready, shown } = useSharp(canvasRef, source ?? OPENED, PREVIEW);
  const small = useMemo(() => (source && ready ? pictureAt(source.image, w, h) : null), [source, ready, w, h]);
  const hidden = useHidden();
  useEffect(() => { if (small && canvasRef.current) void preview(canvasRef.current, small, fx); }, [fx, small, hidden]);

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

  /** The whole picture as a file, its longest side at most `most` pixels. */
  const renderFull = async (type: ImageType, most = maxSize || 6000) => {
    if (!source) throw new Error('no picture');
    const s = Math.min(1, most / Math.max(source.w, source.h)), w = Math.max(1, Math.round(source.w * s)), h = Math.max(1, Math.round(source.h * s));
    return { blob: await fileOf(pictureAt(source.image, w, h), fx, type), w, h };
  };
  const baseName = () => fileSlug(picture?.name ?? 'sample', 'image');

  const fileType = IMAGE_FORMATS.find((x) => x.id === format)!;
  const makeFile = async () => ({ ...await renderFull(format), name: `${baseName()}-effects.${fileType.ext}` });

  const download = async () => {
    setBusy(true);
    try {
      const { blob, name, w, h } = await makeFile();
      saveBlob(blob, name);
      toast(`Downloaded ${w}×${h} ${fileType.label}`);
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try a smaller size.'));
    } finally {
      setBusy(false);
    }
  };
  const copyImage = async () => {
    setBusy(true);
    await copyPicture(renderFull('image/png').then((r) => r.blob), 'Image copied. Paste it anywhere');
    setBusy(false);
  };

  // Opens the screenshot studio with this picture, ready to frame and post (at most 2048 px, to fit the tab's storage).
  const sendToScreenshot = async () => {
    if (!source) return;
    setBusy(true);
    try {
      const { blob } = await renderFull('image/png', 2048);
      if (!(await handOffImage(blob, `${baseName()}-effects.png`))) { toast('The picture is too large to pass on. Download it instead.'); return; }
      // A full load: the screenshot studio reads ?from= when it starts.
      window.location.assign(new URL('/tools/screenshot?from=image-effects', window.location.href));
    } catch (e) {
      toast(whyFailed(e, 'Could not pass the picture on. Download it instead.'));
    } finally {
      setBusy(false);
    }
  };

  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={() => fileRef.current?.click()} aria-label={short && !picture ? 'Add a picture' : undefined}>
      <Icon name="image" /><span>{picture ? 'Replace' : short ? 'Add' : 'Choose picture'}</span>
    </button>
  );
  const copyButton = canCopyPicture && (
    <button className={barIcon} onClick={copyImage} {...off(busy || !source)} aria-label="Copy image" title="Copy image">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const shareButton = <ShareButton label="Share picture" disabled={busy || !source} make={async () => [await makeFile()]} />;
  const downloadButton = (
    <button className={btnPrimary} onClick={download} {...off(busy || !source)}>
      <Icon name="download" />{busy ? 'Working…' : 'Download'}
    </button>
  );

  const colourPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Color</h2>
      <Chips label="Color effect" value={fx.colour} onChange={(colour) => update({ colour })}
        options={[{ id: 'none', label: 'None' }, { id: 'duotone', label: 'Duotone' }, { id: 'map', label: 'Gradient map' }]} />
      {fx.colour === 'duotone' && (
        <ul className="grid grid-cols-2 gap-2.5" aria-label="Duotone colors">
          {DUOTONES.map((d) => (
            <li key={d.id}>
              <button className={tile(fx.duo === d.id)}
                aria-pressed={fx.duo === d.id} onClick={() => update({ duo: d.id })}>
                <Swatch colours={[d.dark, d.light]} />
                <span className="truncate text-xs">{d.name}</span>
              </button>
            </li>
          ))}
          <li>
            <button className={tile(fx.duo === OWN)} aria-pressed={fx.duo === OWN} onClick={() => update({ duo: OWN, ownDuo: fx.ownDuo ?? duoOf(fx) })}>
              <Swatch colours={fx.ownDuo ?? duoOf(fx)} />
              <span className="truncate text-xs">Your own</span>
            </button>
          </li>
        </ul>
      )}
      {fx.colour === 'duotone' && fx.duo === OWN && fx.ownDuo && (
        <div className="flex flex-col gap-2">
          <ColourField label="Shadows" hex={fx.ownDuo[0]} onChange={(h) => update({ ownDuo: [h, fx.ownDuo![1]] })} />
          <ColourField label="Highlights" hex={fx.ownDuo[1]} onChange={(h) => update({ ownDuo: [fx.ownDuo![0], h] })} />
        </div>
      )}
      {fx.colour === 'map' && (
        <ul className="grid grid-cols-2 gap-2.5" aria-label="Gradient map palettes">
          {PALETTES.map((p) => (
            <li key={p.id}>
              <button className={tile(fx.palette === p.id)}
                aria-pressed={fx.palette === p.id} onClick={() => update({ palette: p.id })}>
                <Swatch colours={p.colours.map((c) => c.hex)} />
                <span className="truncate text-xs">{p.name}</span>
              </button>
            </li>
          ))}
          <li>
            <button className={tile(fx.palette === OWN)} aria-pressed={fx.palette === OWN} onClick={() => update({ palette: OWN, ownMap: fx.ownMap ?? mapOf(fx).slice(0, MAX_MAP) })}>
              <Swatch colours={fx.ownMap ?? mapOf(fx)} />
              <span className="truncate text-xs">Your own</span>
            </button>
          </li>
          {gradient && (
            <li>
              <button className={tile(false)} onClick={() => update({ palette: OWN, ownMap: gradient })}>
                <Swatch colours={gradient} />
                <span className="truncate text-xs">Your gradient</span>
              </button>
            </li>
          )}
        </ul>
      )}
      {fx.colour === 'map' && fx.palette === OWN && fx.ownMap && (
        <div className="flex flex-col gap-2">
          {fx.ownMap.map((h, i, all) => (
            <div key={i} className="flex items-center gap-1 [&>button:first-child]:flex-1">
              <ColourField label={`Color ${i + 1}`} hex={h} onChange={(v) => update({ ownMap: all.map((x, k) => (k === i ? v : x)) })} />
              <button className={iconBtn} {...off(all.length <= 2)} onClick={(e) => {
                // The button goes with its colour: the focus moves on to the one that adds a colour.
                const add = e.currentTarget.parentElement?.parentElement?.querySelector<HTMLElement>('[data-add]');
                update({ ownMap: all.filter((_, k) => k !== i) });
                setTimeout(() => add?.focus());
              }} aria-label={`Remove color ${i + 1}`} title="Remove"><Icon name="xmark" /></button>
            </div>
          ))}
          <button data-add className={`${btn} self-start`} {...off(fx.ownMap.length >= MAX_MAP)} onClick={() => update({ ownMap: [...fx.ownMap!, '#FFFFFF'] })}><Icon name="plus" />Add a color</button>
          <p className="text-xs text-muted-foreground">Darker colors go to the shadows, lighter ones to the highlights, in any order you add them.</p>
        </div>
      )}
      {fx.colour === 'none' && <p className="text-xs text-muted-foreground">The picture keeps its own colors.</p>}
    </div>
  );

  const picturePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Picture</h2>
      <div className="flex flex-wrap items-center gap-2">
        {chooseButton(false)}
        {picture && <button className={iconBtn} onClick={() => setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} aria-label={`Remove ${picture.name}`} title="Remove"><Icon name="xmark" /></button>}
      </div>
      <AboutFile file={picture} lead="Showing a sample." what="a picture" />
    </div>
  );

  const texturePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Texture</h2>
      <Slider label="Blur" value={fx.blur / 100} defaultValue={0} onChange={(v) => update({ blur: Math.round(v * 100) })} />
      <Slider label="Color split" value={fx.chroma / 100} defaultValue={0} onChange={(v) => update({ chroma: Math.round(v * 100) })} />
      <Slider label="Halftone" value={fx.halftone / 100} defaultValue={0} onChange={(v) => update({ halftone: Math.round(v * 100) })} />
      <Slider label="Grain" value={fx.grain / 100} defaultValue={0.25} onChange={(v) => update({ grain: Math.round(v * 100) })} />
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format"><Chips label="Format" value={format} onChange={setFormat} options={IMAGE_FORMATS} /></Group>
      <Group title="Longest side"><Chips label="Longest side" value={maxSize} onChange={setMaxSize} options={SIZES} /></Group>
      <Group title="Post it">
        <button className={`${btn} self-start`} onClick={sendToScreenshot} {...off(busy || !source)}>
          <Icon name="image" />Send to Screenshot studio
        </button>
        <p className="text-xs text-muted-foreground">Opens the picture on a gradient, with a frame and a title if you like.</p>
      </Group>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Image effects" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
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
              <canvas ref={canvasRef} width={OPENED.w} height={OPENED.h} role="img" aria-label="Preview with effects"
                className="absolute inset-0 m-auto rounded-lg shadow-[0_0_0_1px_var(--border)]" style={shown} />
            </div>
          </>
        }
        left={{ id: 'colour', label: 'Color', node: colourPanel }}
        right={[
          { id: 'picture', label: 'Picture', node: picturePanel },
          { id: 'texture', label: 'Texture', node: texturePanel },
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
