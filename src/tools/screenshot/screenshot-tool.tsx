'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { templateBySlug } from '@/data/screenshot-templates';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { renderThumb, renderToBlob, type ImageType } from '@/engine/renderer';
import { readStored, toolKey, writeStored } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { IMAGE_ACCEPT, loadImageFile, takeHandOff, useImageDrop, type LoadedImage } from '@/lib/upload';
import { BACKGROUNDS, draftBackground, type Background } from './backgrounds';
import { SIZES, compose, defaultShot, isShot, sizeOf, type Shot } from './compose';

const DRAFT_KEY = toolKey('screenshot', 'draft');
const PREVIEW_MAX = 1600;
const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
const FORMATS: { type: ImageType; label: string; ext: string }[] = [
  { type: 'image/png', label: 'PNG', ext: 'png' },
  { type: 'image/jpeg', label: 'JPG', ext: 'jpg' },
  { type: 'image/webp', label: 'WebP', ext: 'webp' },
];

const fontFamily = () => getComputedStyle(document.body).fontFamily || 'sans-serif';

/** Draws the background gradient at a size, as a bitmap ready for the 2D canvas. */
async function drawBackground(bg: Background, w: number, h: number) {
  return createImageBitmap(await renderToBlob(bg.design(), w, h));
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[13px] text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} className={chip(value === o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

const field = `h-9 w-full rounded-lg border border-border bg-background px-3 text-sm ${focusRing}`;

export function ScreenshotTool() {
  const [theme, setTheme] = useTheme();
  const [shotImage, setShotImage] = useState<LoadedImage | null>(null);
  const [logo, setLogo] = useState<LoadedImage | null>(null);
  // A template page opens the tool with ?template=<slug>: its settings over the person's own.
  const [template] = useState(() => templateBySlug(new URLSearchParams(location.search).get('template')));
  const [shot, setShot] = useState<Shot>(() => ({ ...(readStored(DRAFT_KEY, isShot) ?? defaultShot()), ...template?.shot }));
  useEffect(() => {
    if (!location.search) return;
    const from = new URLSearchParams(location.search).get('from');
    history.replaceState(null, '', location.pathname);
    if (template) toast(`${template.title} template ready`);
    // Another tool sent a picture (the logo grid's "Send to Screenshot studio").
    if (from) {
      takeHandOff().then(async (file) => {
        if (!file) return;
        const loaded = await loadImageFile(file);
        setShot((s) => ({ ...s, mode: 'screenshot', size: 'dribbble', frame: 'none' }));
        setShotImage((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
        toast('Picture from the logo grid added');
      }).catch(() => toast('The picture could not be opened'));
    }
  }, [template]);
  const [format, setFormat] = useState<ImageType>('image/png');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft] = useState(draftBackground);
  const backgrounds = useMemo(() => (draft ? [draft, ...BACKGROUNDS] : BACKGROUNDS), [draft]);
  const bg = backgrounds.find((b) => b.id === shot.bg) ?? BACKGROUNDS[0];
  const size = sizeOf(shot);
  const image = shot.mode === 'screenshot' ? shotImage : logo;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ key: string; bitmap: ImageBitmap } | null>(null);
  const [font, setFont] = useState<string | null>(null);

  const update = (patch: Partial<Shot>) => setShot((s) => ({ ...s, ...patch }));
  useEffect(() => { writeStored(DRAFT_KEY, shot); }, [shot]);

  // The text is drawn with the page's font, once its weights have loaded.
  useEffect(() => {
    const family = fontFamily();
    Promise.all([document.fonts.load(`700 40px ${family}`), document.fonts.load(`500 40px ${family}`), document.fonts.load(`600 40px ${family}`)])
      .catch(() => undefined)
      .then(() => setFont(family));
  }, []);

  const k = Math.min(1, PREVIEW_MAX / Math.max(size.w, size.h));
  const pw = Math.round(size.w * k), ph = Math.round(size.h * k);
  const previewKey = `${bg.id}|${pw}x${ph}`;

  useEffect(() => {
    let live = true;
    drawBackground(bg, pw, ph).then((bitmap) => { if (live) setPreview({ key: previewKey, bitmap }); }).catch(() => toast('The background could not be drawn'));
    return () => { live = false; };
  }, [bg, pw, ph, previewKey]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !font) return;
    c.width = pw;
    c.height = ph;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    compose(ctx, pw, ph, shot, {
      background: preview?.key === previewKey ? preview.bitmap : null,
      image: image ? { image: image.image, width: image.width, height: image.height } : null,
      font,
      hint: true,
    });
  }, [shot, image, preview, previewKey, pw, ph, font]);

  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await loadImageFile(file);
      const set = shot.mode === 'screenshot' ? setShotImage : setLogo;
      set((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      toast(`${shot.mode === 'screenshot' ? 'Screenshot' : 'Logo'} added`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [shot.mode]);
  useImageDrop(takeFile, setDragging);

  const removeImage = () => {
    const set = shot.mode === 'screenshot' ? setShotImage : setLogo;
    set((old) => { if (old) URL.revokeObjectURL(old.url); return null; });
  };

  const fileName = () => {
    const base = (image?.name ?? (shot.mode === 'social' ? shot.title : 'screenshot')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';
    return `${base}-${size.id}`;
  };

  /** The picture at full size, drawn afresh. */
  const renderFull = async (type: ImageType) => {
    const bitmap = await drawBackground(bg, size.w, size.h);
    const c = document.createElement('canvas');
    c.width = size.w;
    c.height = size.h;
    const ctx = c.getContext('2d')!;
    if (type === 'image/jpeg') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, size.w, size.h); }
    compose(ctx, size.w, size.h, shot, {
      background: bitmap,
      image: image ? { image: image.image, width: image.width, height: image.height } : null,
      font: font ?? fontFamily(),
      hint: false,
    });
    bitmap.close();
    return new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), type, 0.92));
  };

  const needsImage = shot.mode === 'screenshot' && !shotImage;

  const download = async () => {
    if (needsImage) { toast('Add a screenshot first'); return; }
    setBusy(true);
    try {
      const f = FORMATS.find((x) => x.type === format)!;
      const blob = await renderFull(format);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${fileName()}.${f.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast(`Downloaded ${size.w}×${size.h} ${f.label}`);
    } catch {
      toast('Export failed. Try a smaller size or another browser.');
    } finally {
      setBusy(false);
    }
  };

  const copyImage = async () => {
    if (needsImage) { toast('Add a screenshot first'); return; }
    setBusy(true);
    try {
      // A promise inside ClipboardItem keeps Safari's user gesture while it renders.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderFull('image/png') })]);
      toast(`Image copied (${size.w}×${size.h}). Paste it anywhere`);
    } catch {
      toast('Copy failed. Your browser blocked the clipboard.');
    } finally {
      setBusy(false);
    }
  };

  const chooseButton = (short: boolean) => (
    <button className={`${btn} whitespace-nowrap`} onClick={() => fileRef.current?.click()}
      aria-label={short && !image ? `Add a ${shot.mode === 'screenshot' ? 'screenshot' : 'logo'}` : undefined}>
      <Icon name="image" />
      {image ? 'Replace' : short ? 'Add' : shot.mode === 'screenshot' ? 'Choose screenshot' : 'Choose logo'}
    </button>
  );
  const copyButton = canCopyImage && (
    <button className={`${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0`} onClick={copyImage} disabled={busy} aria-label="Copy image" title="Copy image">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = (
    <button className={btnPrimary} onClick={download} disabled={busy}>
      <Icon name="download" />{busy ? 'Working…' : 'Download'}
    </button>
  );

  const backgroundPanel = (
    <div className="flex flex-col gap-3">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Background</h2>
      <ul className="grid grid-cols-2 gap-2.5">
        {backgrounds.map((b) => (
          <li key={b.id}>
            <button className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={shot.bg === b.id} onClick={() => update({ bg: b.id })}>
              {b.thumb
                // eslint-disable-next-line @next/next/no-img-element -- small static pictures, already sized
                ? <img src={b.thumb} alt="" width={640} height={360} loading="lazy" className={`aspect-video w-full rounded-lg object-cover ${shot.bg === b.id ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />
                : <DraftThumb bg={b} on={shot.bg === b.id} />}
              <span className="truncate text-xs">{b.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!draft && <p className="text-xs text-muted-foreground">Gradients you make in the <a className="underline underline-offset-2" href="/tools/gradient">gradient tool</a> show here too.</p>}
    </div>
  );

  const contentPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Content</h2>
      <Chips label="Kind of image" value={shot.mode} onChange={(mode) => update({ mode, size: SIZES[mode][0].id })}
        options={[{ id: 'screenshot', label: 'Screenshot' }, { id: 'social', label: 'Social image' }]} />
      <Group title={shot.mode === 'screenshot' ? 'Screenshot' : 'Logo (optional)'}>
        <div className="flex flex-wrap items-center gap-2">
          {chooseButton(false)}
          {image && <button className={iconBtn} onClick={removeImage} aria-label={`Remove ${image.name}`} title="Remove"><Icon name="xmark" /></button>}
        </div>
        <p className="text-xs text-muted-foreground">
          {image ? `${image.name}, ${image.width}×${image.height}.` : 'Or drop a file anywhere, or paste with Cmd/Ctrl+V. PNG, JPG, WebP, GIF or SVG.'} It never leaves your device.
        </p>
      </Group>
      {shot.mode === 'screenshot' && (
        <label className="flex items-center gap-2.5 text-[13px]">
          <input type="checkbox" className={`size-4 accent-foreground ${focusRing}`} checked={!!shot.heading} onChange={(e) => update({ heading: e.target.checked })} />
          Add a title above the screenshot
        </label>
      )}
      {(shot.mode === 'social' || shot.heading) && (
        <>
          <label className="flex flex-col gap-1.5 text-[13px]">
            <span className="text-muted-foreground">Title</span>
            <input className={field} value={shot.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px]">
            <span className="text-muted-foreground">Line under the title</span>
            <input className={field} value={shot.subtitle} maxLength={160} onChange={(e) => update({ subtitle: e.target.value })} />
          </label>
          <Group title="Text">
            {shot.mode === 'social' && <Chips label="Text position" value={shot.align} onChange={(align) => update({ align })} options={[{ id: 'left', label: 'Left' }, { id: 'center', label: 'Centre' }]} />}
            <Chips label="Text colour" value={shot.ink} onChange={(ink) => update({ ink })} options={[{ id: 'light', label: 'White' }, { id: 'dark', label: 'Black' }]} />
          </Group>
        </>
      )}
    </div>
  );

  const layoutPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Layout</h2>
      <Group title="Size">
        <Chips label="Size" value={size.id} onChange={(id) => update({ size: id })} options={SIZES[shot.mode].map((z) => ({ id: z.id, label: z.label }))} />
        <p className="text-xs text-muted-foreground tabular-nums">{size.w}×{size.h} px</p>
      </Group>
      <Slider label="Padding" value={shot.padding / 100} defaultValue={0.4} onChange={(v) => update({ padding: Math.round(v * 100) })} />
      {shot.mode === 'screenshot' && (
        <>
          <Group title="Frame">
            <Chips label="Frame" value={shot.frame} onChange={(frame) => update({ frame })} options={[{ id: 'none', label: 'None' }, { id: 'browser', label: 'Browser' }, { id: 'phone', label: 'Phone' }]} />
            {shot.frame !== 'none' && <Chips label="Frame colour" value={shot.chrome} onChange={(chrome) => update({ chrome })} options={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} />}
          </Group>
          {shot.frame !== 'phone' && <Slider label="Corners" value={shot.radius / 100} defaultValue={0.3} onChange={(v) => update({ radius: Math.round(v * 100) })} />}
          <Slider label="Shadow" value={shot.shadow / 100} defaultValue={0.5} onChange={(v) => update({ shadow: Math.round(v * 100) })} />
        </>
      )}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} onChange={setFormat} options={FORMATS.map((f) => ({ id: f.type, label: f.label }))} />
      </Group>
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className={`size-4 accent-foreground ${focusRing}`} checked={shot.badge} onChange={(e) => update({ badge: e.target.checked })} />
        Add a small &ldquo;Made with Healing Studio&rdquo; label
      </label>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Screenshot studio">
        <ThemeButton theme={theme} onTheme={setTheme} />
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{shot.mode === 'screenshot' ? 'Screenshot' : 'Social image'}</strong>
              <span className="text-[13px] text-muted-foreground tabular-nums">{size.label} · {size.w}×{size.h}</span>
            </p>
            {/* Absolute with auto margins: the canvas keeps its shape and fits both ways. */}
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} width={pw} height={ph} role="img" aria-label={`Preview, ${size.w} by ${size.h}`}
                className="absolute inset-0 m-auto max-h-full max-w-full rounded-lg shadow-[0_0_0_1px_var(--border)]" />
            </div>
          </>
        }
        left={{ id: 'background', label: 'Background', node: backgroundPanel }}
        right={[
          { id: 'content', label: 'Content', node: contentPanel },
          { id: 'layout', label: 'Layout', node: layoutPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add your {shot.mode === 'screenshot' ? 'screenshot' : 'logo'}
        </div>
      )}
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}

/** The gradient-tool draft has no picture on disk: draw a small one. */
function DraftThumb({ bg, on }: { bg: Background; on: boolean }) {
  const [src] = useState(() => { try { return renderThumb(bg.design(), 192, 108); } catch { return ''; } });
  // eslint-disable-next-line @next/next/no-img-element -- a data URL drawn here
  return <img src={src} alt="" width={192} height={108} className={`aspect-video w-full rounded-lg object-cover ${on ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />;
}

