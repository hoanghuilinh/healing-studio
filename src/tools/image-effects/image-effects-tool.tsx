'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ColourField } from '@/components/tool-controls';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { PALETTES } from '@/data/palettes';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { effectPageBySlug } from '@/data/effect-pages';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { IMAGE_ACCEPT, handOffImage, loadImageFile, useImageDrop, type LoadedImage } from '@/lib/upload';
import { DUOTONES, MAX_MAP, OWN, applyEffects, defaultEffects, duoOf, isEffects, mapOf, type Effects } from './effects';

const DRAFT_KEY = toolKey('image-effects', 'draft');
const PREVIEW_MAX = 1200;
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
const SAMPLE = '/tools/screenshot.webp';
const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
type Format = 'image/png' | 'image/jpeg' | 'image/webp';
const FORMATS: { id: Format; label: string; ext: string }[] = [
  { id: 'image/png', label: 'PNG', ext: 'png' },
  { id: 'image/jpeg', label: 'JPG', ext: 'jpg' },
  { id: 'image/webp', label: 'WebP', ext: 'webp' },
];
const SIZES = [{ id: 0, label: 'Original' }, { id: 2048, label: '2048px' }, { id: 1080, label: '1080px' }];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[13px] text-muted-foreground">{title}</h3>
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
  const [sample, setSample] = useState<HTMLImageElement | null>(null);
  const [format, setFormat] = useState<Format>('image/png');
  const [maxSize, setMaxSize] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<Effects>) => setFx((e) => ({ ...e, ...patch }));

  // Until a picture is added, effects show on a sample: the screenshot studio's own picture.
  useEffect(() => {
    const img = new Image();
    img.src = samplePath;
    img.decode().then(() => setSample(img)).catch(() => undefined);
  }, [samplePath]);

  const source = useMemo(() => (picture ? { image: picture.image as CanvasImageSource, w: picture.width, h: picture.height }
    : sample ? { image: sample as CanvasImageSource, w: sample.naturalWidth, h: sample.naturalHeight } : null), [picture, sample]);
  const k = source ? Math.min(1, PREVIEW_MAX / Math.max(source.w, source.h)) : 1;
  const pw = source ? Math.round(source.w * k) : 800, ph = source ? Math.round(source.h * k) : 500;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !source) return;
    c.width = pw;
    c.height = ph;
    c.getContext('2d')!.drawImage(applyEffects(source.image, pw, ph, fx), 0, 0);
  }, [fx, source, pw, ph]);

  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await loadImageFile(file);
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      toast('Picture added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, []);
  useImageDrop(takeFile, setDragging);

  const renderFull = async (type: Format) => {
    if (!source) throw new Error('no picture');
    const s = maxSize ? Math.min(1, maxSize / Math.max(source.w, source.h)) : Math.min(1, 6000 / Math.max(source.w, source.h));
    const w = Math.round(source.w * s), h = Math.round(source.h * s);
    let c = applyEffects(source.image, w, h, fx);
    if (type === 'image/jpeg') {
      const flat = document.createElement('canvas');
      flat.width = w; flat.height = h;
      const g = flat.getContext('2d')!;
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.drawImage(c, 0, 0);
      c = flat;
    }
    const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), type, 0.92));
    return { blob, w, h };
  };
  const baseName = () => (picture?.name ?? 'sample').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';

  const download = async () => {
    setBusy(true);
    try {
      const f = FORMATS.find((x) => x.id === format)!;
      const { blob, w, h } = await renderFull(format);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${baseName()}-effects.${f.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast(`Downloaded ${w}×${h} ${f.label}`);
    } catch {
      toast('Export failed. Try a smaller size.');
    } finally {
      setBusy(false);
    }
  };
  const copyImage = async () => {
    setBusy(true);
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderFull('image/png').then((r) => r.blob) })]);
      toast('Image copied. Paste it anywhere');
    } catch {
      toast('Copy failed. Your browser blocked the clipboard.');
    } finally {
      setBusy(false);
    }
  };

  // Opens the screenshot studio with this picture, ready to frame and post (at most 2048 px, to fit the tab's storage).
  const sendToScreenshot = async () => {
    if (!source) return;
    setBusy(true);
    try {
      const s = Math.min(1, 2048 / Math.max(source.w, source.h));
      const c = applyEffects(source.image, Math.round(source.w * s), Math.round(source.h * s), fx);
      const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), 'image/png'));
      if (!(await handOffImage(blob, `${baseName()}-effects.png`))) { toast('The picture is too large to pass on. Download it instead.'); return; }
      // A full load: the screenshot studio reads ?from= when it starts.
      window.location.assign(new URL('/tools/screenshot?from=image-effects', window.location.href));
    } catch {
      toast('Could not pass the picture on. Download it instead.');
    } finally {
      setBusy(false);
    }
  };

  const chooseButton = (short: boolean) => (
    <button className={`${btn} whitespace-nowrap`} onClick={() => fileRef.current?.click()} aria-label={short && !picture ? 'Add a picture' : undefined}>
      <Icon name="image" />{picture ? 'Replace' : short ? 'Add' : 'Choose picture'}
    </button>
  );
  const copyButton = canCopyImage && (
    <button className={`${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0`} onClick={copyImage} disabled={busy || !source} aria-label="Copy image" title="Copy image">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = (
    <button className={btnPrimary} onClick={download} disabled={busy || !source}>
      <Icon name="download" />{busy ? 'Working…' : 'Download'}
    </button>
  );

  const colourPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Colour</h2>
      <Chips label="Colour effect" value={fx.colour} onChange={(colour) => update({ colour })}
        options={[{ id: 'none', label: 'None' }, { id: 'duotone', label: 'Duotone' }, { id: 'map', label: 'Gradient map' }]} />
      {fx.colour === 'duotone' && (
        <ul className="grid grid-cols-2 gap-2.5" aria-label="Duotone colours">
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
              <ColourField label={`Colour ${i + 1}`} hex={h} onChange={(v) => update({ ownMap: all.map((x, k) => (k === i ? v : x)) })} />
              <button className={iconBtn} disabled={all.length <= 2} onClick={(e) => {
                // The button goes with its colour: the focus moves on to the one that adds a colour.
                const add = e.currentTarget.parentElement?.parentElement?.querySelector<HTMLElement>('[data-add]');
                update({ ownMap: all.filter((_, k) => k !== i) });
                setTimeout(() => add?.focus());
              }} aria-label={`Remove colour ${i + 1}`} title="Remove"><Icon name="xmark" /></button>
            </div>
          ))}
          <button data-add className={`${btn} self-start`} disabled={fx.ownMap.length >= MAX_MAP} onClick={() => update({ ownMap: [...fx.ownMap!, '#FFFFFF'] })}><Icon name="plus" />Add a colour</button>
          <p className="text-xs text-muted-foreground">Darker colours go to the shadows, lighter ones to the highlights, in any order you add them.</p>
        </div>
      )}
      {fx.colour === 'none' && <p className="text-xs text-muted-foreground">The picture keeps its own colours.</p>}
    </div>
  );

  const picturePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Picture</h2>
      <div className="flex flex-wrap items-center gap-2">
        {chooseButton(false)}
        {picture && <button className={iconBtn} onClick={() => setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} aria-label={`Remove ${picture.name}`} title="Remove"><Icon name="xmark" /></button>}
      </div>
      <p className="text-xs text-muted-foreground">
        {picture ? `${picture.name}, ${picture.width}×${picture.height}.` : 'Showing a sample. Drop a picture anywhere, or paste with Cmd/Ctrl+V.'} It never leaves your device.
      </p>
    </div>
  );

  const texturePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Texture</h2>
      <Slider label="Blur" value={fx.blur / 100} defaultValue={0} onChange={(v) => update({ blur: Math.round(v * 100) })} />
      <Slider label="Colour split" value={fx.chroma / 100} defaultValue={0} onChange={(v) => update({ chroma: Math.round(v * 100) })} />
      <Slider label="Halftone" value={fx.halftone / 100} defaultValue={0} onChange={(v) => update({ halftone: Math.round(v * 100) })} />
      <Slider label="Grain" value={fx.grain / 100} defaultValue={0.25} onChange={(v) => update({ grain: Math.round(v * 100) })} />
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format"><Chips label="Format" value={format} onChange={setFormat} options={FORMATS.map((f) => ({ id: f.id, label: f.label }))} /></Group>
      <Group title="Longest side"><Chips label="Longest side" value={maxSize} onChange={setMaxSize} options={SIZES} /></Group>
      <Group title="Post it">
        <button className={`${btn} self-start`} onClick={sendToScreenshot} disabled={busy || !source}>
          <Icon name="image" />Send to Screenshot studio
        </button>
        <p className="text-xs text-muted-foreground">Opens the picture on a gradient, with a frame and a title if you like.</p>
      </Group>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Image effects" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="truncate text-base font-semibold tracking-tight lg:text-lg">{picture ? picture.name : 'Sample'}</strong>
              {source && <span className="text-[13px] text-muted-foreground tabular-nums">{source.w}×{source.h}</span>}
            </p>
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} width={pw} height={ph} role="img" aria-label="Preview with effects"
                className="absolute inset-0 m-auto max-h-full max-w-full rounded-lg shadow-[0_0_0_1px_var(--border)]" />
            </div>
          </>
        }
        left={{ id: 'colour', label: 'Colour', node: colourPanel }}
        right={[
          { id: 'picture', label: 'Picture', node: picturePanel },
          { id: 'texture', label: 'Texture', node: texturePanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add your picture
        </div>
      )}
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
