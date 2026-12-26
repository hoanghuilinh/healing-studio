'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { templateBySlug } from '@/data/screenshot-templates';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ShareButton } from '@/components/share-button';
import { AboutFile, ChoosePicture, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import type { ImageType } from '@/engine/renderer';
import { useImageDrop } from '@/lib/drop';
import { IMAGE_FORMATS } from '@/lib/image-formats';
import { BackgroundPicker } from '@/components/background-picker';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useNewest } from '@/state/newest';
import { useSharp } from '@/state/sharp';
import { useStill } from '@/state/still';
import { btn, btnPrimary, checkbox, chip, focusRing, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { canvasFamily, loadCanvasFont, useCanvasFont } from '@/lib/text';
import { IMAGE_ACCEPT, loadImageFile, takeHandOff, type LoadedImage } from '@/lib/upload';
import { BACKGROUNDS } from '@/lib/backgrounds';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { toastWith } from '@/lib/toast-with';
import { askedBackground, drawStill, findBackground, pickerProps, stillBackgrounds } from '@/lib/pattern-backgrounds';
import { canvasBlob, fileSlug, saveBlob } from '@/lib/save';
import { SIZES, compose, defaultShot, frameFor, isLong, isPage, isShot, shownOf, sizeOf, type Shot } from './compose';

const DRAFT_KEY = toolKey('screenshot', 'draft');
/** Pixels on the longer side of the preview: up to twice as many on a dense screen (`useSharp`). */
const PREVIEW = 1200;

const WEIGHTS = '500 600 700';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[0.8125rem] text-muted-foreground">{title}</h3>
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
  const newestShot = useNewest(), newestLogo = useNewest();
  // A template page opens the tool with ?template=<slug>: its settings over the person's own.
  const [template] = useState(() => templateBySlug(new URLSearchParams(location.search).get('template')));
  const [shot, setShot, hist] = useDraft<Shot>(DRAFT_KEY, () => ({ ...(readStored(DRAFT_KEY, isShot) ?? defaultShot()), ...template?.shot, ...askedBackground() }), isShot);
  useEffect(() => {
    if (!location.search) return;
    const from = new URLSearchParams(location.search).get('from');
    history.replaceState(null, '', location.pathname);
    if (template) toast(`${template.name} template ready`);
    // Another tool sent a picture ("Send to Screenshot studio" in the logo grid, image effects or transparent background).
    if (from) {
      takeHandOff().then(async (file) => {
        const loaded = file && await newestShot(loadImageFile(file));
        if (!loaded) return;
        // A logo without its background stands on the gradient by itself, not on a card. A tall one is no page: all of it is shown.
        setShot((s) => ({ ...s, mode: 'screenshot', size: 'dribbble', frame: 'none', ...(isPage(loaded) ? { show: 'whole' } : {}), ...(from === 'transparent-background' ? { shadow: 0, radius: 0 } : {}) }));
        setShotImage((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
        say(`Picture from ${from === 'logo-grid' ? 'the logo grid' : from.replace(/-/g, ' ')} added`);
      }).catch(() => toast('The picture could not be opened'));
    }
  }, [template, setShot, newestShot]);
  const [format, setFormat] = useChosen(toolKey('screenshot', 'format'), oneOf(IMAGE_FORMATS), 'image/png');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [offer] = useState(() => stillBackgrounds(BACKGROUNDS));
  const bg = findBackground(offer, shot.bg) ?? BACKGROUNDS[0];
  const size = sizeOf(shot);
  const image = shot.mode === 'screenshot' ? shotImage : logo;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const wordsRef = useRef<HTMLSpanElement>(null);
  // The text is drawn with the page's font, once the parts it needs have loaded.
  const font = useCanvasFont(WEIGHTS, shot.title + shot.subtitle);

  const update = (patch: Partial<Shot>) => setShot((s) => ({ ...s, ...patch }));

  const { w: pw, h: ph, wide, high, ready, shown } = useSharp(canvasRef, size, PREVIEW);
  // Set once here, then with each drawing: the last picture stays until the next one is there.
  const [opened] = useState({ width: pw, height: ph });
  const background = useStill(`${bg.id}|${pw}x${ph}`, () => drawStill(bg, pw, ph), ready);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !font || background === undefined) return;
    c.width = pw;
    c.height = ph;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const middle = compose(ctx, pw, ph, shot, {
      background,
      image: image ? { image: image.image, width: image.width, height: image.height } : null,
      font: font.family,
      hint: true,
    });
    if (middle && wordsRef.current) wordsRef.current.style.top = `${middle * 100}%`;
  }, [shot, image, background, pw, ph, font]);

  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await (shot.mode === 'screenshot' ? newestShot : newestLogo)(loadImageFile(file));
      if (!loaded) return;
      const set = shot.mode === 'screenshot' ? setShotImage : setLogo;
      set((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      // Another page begins at its top.
      setShot((s) => { const frame = s.mode === 'screenshot' ? frameFor(s.frame, loaded) : s.frame; return frame === s.frame && !s.down ? s : { ...s, frame, down: undefined }; });
      say(`${shot.mode === 'screenshot' ? 'Screenshot' : 'Logo'} added`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [newestLogo, newestShot, shot.mode, setShot]);
  useImageDrop(takeFile, setDragging);

  const removeImage = () => {
    const set = shot.mode === 'screenshot' ? setShotImage : setLogo;
    set((old) => { if (old) URL.revokeObjectURL(old.url); return null; });
  };

  const fileName = () => {
    const base = image?.name ?? (shot.mode === 'social' ? shot.title : 'screenshot');
    return `${fileSlug(base, 'image')}-${size.id}`;
  };

  /** The picture at full size, drawn afresh. */
  const renderFull = async (type: ImageType) => {
    const bitmap = await drawStill(bg, size.w, size.h);
    const c = document.createElement('canvas');
    c.width = size.w;
    c.height = size.h;
    const ctx = c.getContext('2d')!;
    await loadCanvasFont(WEIGHTS, shot.title + shot.subtitle);
    if (type === 'image/jpeg') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, size.w, size.h); }
    compose(ctx, size.w, size.h, shot, {
      background: bitmap,
      image: image ? { image: image.image, width: image.width, height: image.height } : null,
      font: canvasFamily(),
      hint: false,
    });
    return canvasBlob(c, type);
  };

  const needsImage = shot.mode === 'screenshot' && !shotImage;
  const long = shot.mode === 'screenshot' && shotImage && isLong(shot.frame, shotImage) ? shotImage : null;
  const choose = () => fileRef.current?.click();
  const askForImage = () => toastWith('Add a screenshot first', 'Choose', choose);

  const fileType = IMAGE_FORMATS.find((x) => x.id === format)!;
  const makeFile = async () => ({ blob: await renderFull(format), name: `${fileName()}.${fileType.ext}` });

  const download = async () => {
    if (needsImage) { askForImage(); return; }
    setBusy(true);
    try {
      const { blob, name } = await makeFile();
      saveBlob(blob, name);
      toast(`Downloaded ${size.w}×${size.h} ${fileType.label}`);
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try a smaller size or another browser.'));
    } finally {
      setBusy(false);
    }
  };

  const copyImage = async () => {
    if (needsImage) { askForImage(); return; }
    setBusy(true);
    await copyPicture(renderFull('image/png'), `Image copied (${size.w}×${size.h}). Paste it anywhere`);
    setBusy(false);
  };

  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={choose}
      aria-label={short && !image ? `Add a ${shot.mode === 'screenshot' ? 'screenshot' : 'logo'}` : undefined}>
      <Icon name="image" />
      <span>{image ? 'Replace' : short ? 'Add' : shot.mode === 'screenshot' ? 'Choose screenshot' : 'Choose logo'}</span>
    </button>
  );
  const copyButton = canCopyPicture && (
    <button className={barIcon} onClick={copyImage} {...off(busy)} aria-label="Copy image" title="Copy image">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const shareButton = (
    <ShareButton label="Share picture" disabled={busy} make={async () => {
      if (needsImage) { askForImage(); return null; }
      return [await makeFile()];
    }} />
  );
  const downloadButton = (
    <button className={btnPrimary} onClick={download} {...off(busy)}>
      <Icon name="download" />{busy ? 'Working…' : 'Download'}
    </button>
  );

  const backgroundPanel = <BackgroundPicker {...pickerProps(offer)} value={shot.bg} onPick={(id) => update({ bg: id })} />;

  const contentPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Content</h2>
      <Chips label="Kind of image" value={shot.mode} onChange={(mode) => update({ mode, size: SIZES[mode][0].id })}
        options={[{ id: 'screenshot', label: 'Screenshot' }, { id: 'social', label: 'Social image' }]} />
      <Group title={shot.mode === 'screenshot' ? 'Screenshot' : 'Logo (optional)'}>
        <div className="flex flex-wrap items-center gap-2">
          {chooseButton(false)}
          {image && <button className={iconBtn} onClick={removeImage} aria-label={`Remove ${image.name}`} title="Remove"><Icon name="xmark" /></button>}
        </div>
        <AboutFile file={image} kinds="PNG, JPG, HEIC, WebP, GIF or SVG." />
      </Group>
      {long && (
        <Group title="How much to show">
          <Chips label="How much to show" value={shownOf(shot, long)} onChange={(show) => update({ show })} options={[{ id: 'screen', label: 'One screen' }, { id: 'whole', label: 'The whole page' }]} />
          {shownOf(shot, long) === 'screen' && <Slider label="Scrolled down" value={(shot.down ?? 0) / 100} defaultValue={0} onChange={(v) => update({ down: Math.round(v * 100) })} />}
        </Group>
      )}
      {shot.mode === 'screenshot' && (
        <label className="flex items-center gap-2.5 text-[0.8125rem]">
          <input type="checkbox" className={checkbox} checked={!!shot.heading} onChange={(e) => update({ heading: e.target.checked })} />
          Add a title above the screenshot
        </label>
      )}
      {(shot.mode === 'social' || shot.heading) && (
        <>
          <label className="flex flex-col gap-1.5 text-[0.8125rem]">
            <span className="text-muted-foreground">Title</span>
            <input className={field} value={shot.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1.5 text-[0.8125rem]">
            <span className="text-muted-foreground">Line under the title</span>
            <input className={field} value={shot.subtitle} maxLength={160} onChange={(e) => update({ subtitle: e.target.value })} />
          </label>
          <Group title="Text">
            {shot.mode === 'social' && <Chips label="Text position" value={shot.align} onChange={(align) => update({ align })} options={[{ id: 'left', label: 'Left' }, { id: 'center', label: 'Center' }]} />}
            <Chips label="Text color" value={shot.ink} onChange={(ink) => update({ ink })} options={[{ id: 'light', label: 'White' }, { id: 'dark', label: 'Black' }]} />
          </Group>
        </>
      )}
    </div>
  );

  const layoutPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Layout</h2>
      <Group title="Size">
        <Chips label="Size" value={size.id} onChange={(id) => update({ size: id })} options={SIZES[shot.mode].map((z) => ({ id: z.id, label: z.label }))} />
        <p className="text-xs text-muted-foreground tabular-nums">{size.w}×{size.h} px</p>
      </Group>
      <Slider label="Padding" value={shot.padding / 100} defaultValue={0.4} onChange={(v) => update({ padding: Math.round(v * 100) })} />
      {shot.mode === 'screenshot' && (
        <>
          <Group title="Frame">
            <Chips label="Frame" value={shot.frame} onChange={(frame) => update({ frame })} options={[{ id: 'none', label: 'None' }, { id: 'browser', label: 'Browser' }, { id: 'phone', label: 'Phone' }]} />
            {shot.frame !== 'none' && <Chips label="Frame color" value={shot.chrome} onChange={(chrome) => update({ chrome })} options={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} />}
          </Group>
          {shot.frame !== 'phone' && <Slider label="Corners" value={shot.radius / 100} defaultValue={0.3} onChange={(v) => update({ radius: Math.round(v * 100) })} />}
          <Slider label="Shadow" value={shot.shadow / 100} defaultValue={0.5} onChange={(v) => update({ shadow: Math.round(v * 100) })} />
        </>
      )}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} onChange={setFormat} options={IMAGE_FORMATS} />
      </Group>
      <label className="flex items-center gap-2.5 text-[0.8125rem]">
        <input type="checkbox" className={checkbox} checked={shot.badge} onChange={(e) => update({ badge: e.target.checked })} />
        Add a small &ldquo;Made with Healing Studio&rdquo; label
      </label>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Screenshot studio" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{shot.mode === 'screenshot' ? 'Screenshot' : 'Social image'}</strong>
              <span className="text-[0.8125rem] text-muted-foreground tabular-nums">{size.label} · {size.w}×{size.h}</span>
            </p>
            {/* Absolute with auto margins: the canvas keeps its shape and fits both ways. */}
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} {...opened} role="img" aria-label={`Preview, ${size.w} by ${size.h}`}
                className="absolute inset-0 m-auto rounded-lg shadow-[0_0_0_1px_var(--border)]" style={shown} />
              {needsImage && <ChoosePicture w={wide} h={high} what="a screenshot" wordsRef={wordsRef} onChoose={choose} />}
            </div>
          </>
        }
        left={{ id: 'background', label: 'Background', node: backgroundPanel }}
        right={[
          { id: 'content', label: 'Content', node: contentPanel },
          { id: 'layout', label: 'Layout', node: layoutPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add your {shot.mode === 'screenshot' ? 'screenshot' : 'logo'}
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
