'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { BackgroundPicker } from '@/components/background-picker';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { BACKGROUNDS } from '@/lib/backgrounds';
import { useImageDrop } from '@/lib/drop';
import { whyFailed } from '@/lib/not-loaded';
import { askedBackground, drawStill, findBackground, pickerProps, stillBackgrounds, type StillBackground } from '@/lib/pattern-backgrounds';
import { ico, pngRgb, zip, type ZipEntry } from '@/lib/files';
import { off } from '@/lib/off';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { iconPageBySlug } from '@/data/icon-pages';
import { useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useHanded } from '@/state/handed';
import { useNewest } from '@/state/newest';
import { useSharp } from '@/state/sharp';
import { useStill } from '@/state/still';
import { btn, btnPrimary, checkbox, chip, focusRing, iconBtn } from '@/lib/ui';
import { barWords } from '@/lib/ui-tool';
import { canvasFamily, loadCanvasFont, useCanvasFont } from '@/lib/text';
import { IMAGE_ACCEPT, loadImageFile, type LoadedImage } from '@/lib/upload';
import { canvasBlob, fileSlug, saveBlob } from '@/lib/save';
import { APP_MAX, MASKS, PLATFORMS, defaultIcon, drawIcon, drawInstalled, drawLayer, drawMacIcon, drawMasked, filesFor, isIcon, notesFor, type IconArt, type IconFile, type IconSettings, type Platform } from './icon';

const DRAFT_KEY = toolKey('app-icon', 'draft');
/** The largest file, and how large the preview shows at most. */
const FILE = { w: 1024, h: 1024 }, PREVIEW = 512;
/** Drawn at three times the size it shows at, for phones. */
const MASKED = 192;
/** Each at the size of its name, the first at half of it. */
const SMALL = [180, 64, 32, 16], shownAt = (s: number) => Math.min(s, 90);

/** Icons are seen small: patterns are drawn three times as large, so their shapes stay clear. */
const drawBackground = (bg: StillBackground) => drawStill(bg, 1024, 1024, { zoom: 3 });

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
const canvasPng = async (c: HTMLCanvasElement) => new Uint8Array(await (await canvasBlob(c)).arrayBuffer());

/** The icon as phones cut it, that of an app and that of an installed site. It draws itself, since on a phone the Export panel opens long after the main icon was drawn. */
function PhoneShapes({ set, art }: { set: IconSettings; art: (() => IconArt) | null }) {
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => {
    if (art) MASKS.forEach((m, i) => {
      const ctx = refs.current[i]?.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, MASKED, MASKED);
      drawMasked(ctx, MASKED, m.id, set, art());
    });
  }, [set, art]);
  return (
    <Group title="On Android phones">
      <ul className="flex gap-4">
        {MASKS.map((m, i) => (
          <li key={m.id} className="flex flex-col items-center gap-1.5">
            <canvas ref={(el) => { refs.current[i] = el; }} width={MASKED} height={MASKED} role="img" aria-label={`Icon cut to a ${m.label.toLowerCase()}`} className="size-16" />
            <span className="text-xs text-muted-foreground">{m.label}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Each phone cuts its own shape. If a corner of your logo is missing in one, make the logo smaller.</p>
    </Group>
  );
}

const arePlatforms = (v: unknown): v is Platform[] => Array.isArray(v) && v.length > 0 && v.every((id) => PLATFORMS.some((p) => p.id === id));

export function AppIconTool() {
  const [theme, setTheme] = useTheme();
  // An example page opens the tool with ?template=<slug>&look=<n>: its icon, for its platform.
  const [asked] = useState(() => { const q = new URLSearchParams(location.search), page = iconPageBySlug(q.get('template')); return page && { page, look: page.looks[Number(q.get('look'))] ?? page.looks[0] }; });
  const [set, setSet, hist] = useDraft<IconSettings>(DRAFT_KEY, () => {
    const old = readStored(DRAFT_KEY, isIcon);
    return asked ? { ...asked.look.set, app: old?.app } : { ...(old ?? defaultIcon()), ...askedBackground() };
  }, isIcon);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [logo, setLogo] = useState<LoadedImage | null>(null);
  const [platforms, setPlatforms] = useChosen(toolKey('app-icon', 'platforms'), arePlatforms, PLATFORMS.map((p) => p.id), asked && [asked.page.platform]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [offer] = useState(() => stillBackgrounds(BACKGROUNDS));
  const bg = findBackground(offer, set.bg) ?? BACKGROUNDS[0];
  const background = useStill(bg.id, () => drawBackground(bg));
  const font = useCanvasFont('700', set.letters);
  const mainRef = useRef<HTMLCanvasElement>(null), { w: side, wide, ready: measured, shown } = useSharp(mainRef, FILE, PREVIEW);
  const smallRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<IconSettings>) => setSet((s) => ({ ...s, ...patch })), appName = set.app ?? 'My app';

  const art = useCallback((): IconArt => ({
    background: background ?? null,
    logo: logo ? { image: logo.image, width: logo.width, height: logo.height } : null,
    font: font?.family ?? canvasFamily(),
  }), [background, logo, font]);
  const ready = background !== undefined && !!font && measured;

  useEffect(() => {
    if (!ready) return;
    const draw = (c: HTMLCanvasElement | null, size: number) => {
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      // Cleared with it.
      c.width = c.height = size;
      drawIcon(ctx, 0, 0, size, set, art());
    };
    draw(mainRef.current, side);
    SMALL.forEach((s, i) => draw(smallRefs.current[i], Math.round(Math.max(s, (shownAt(s) * side) / wide))));
  }, [set, art, ready, side, wide]);

  const newest = useNewest();
  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await newest(loadImageFile(file));
      if (!loaded) return;
      setLogo((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      say('Logo added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [newest]);
  useImageDrop(takeFile, setDragging);
  useHanded(takeFile);

  const render = (size: number, kind: IconFile['kind'], a: IconArt) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    if (kind === 'mac') drawMacIcon(ctx, size, set, a);
    else if (kind === 'installed') drawInstalled(ctx, size, set, a);
    else if (kind === 'shape' || kind === 'round' || kind === 'full') drawIcon(ctx, 0, 0, size, set, a, kind === 'full' ? 'square' : kind === 'round' ? 'circle' : set.shape);
    else drawLayer(ctx, size, kind, set, a);
    return c;
  };
  /** Art at full quality for export: the background drawn at 1024 is enough for every size. */
  const exportArt = async (): Promise<IconArt> => {
    await loadCanvasFont('700', set.letters);
    return { ...art(), background: background ?? await drawBackground(bg) };
  };
  const slug = () => fileSlug(appName, 'app');
  const favicon = async (a: IconArt) => ico(await Promise.all([16, 32, 48].map(async (s) => ({ size: s, data: await canvasPng(render(s, 'shape', a)) }))));

  const downloadZip = async () => {
    if (!platforms.length) { toast('Pick at least one platform'); return; }
    setBusy(true);
    try {
      const a = await exportArt();
      const entries: ZipEntry[] = [];
      const enc = new TextEncoder(), mono = !logo && !!set.letters.trim();
      for (const f of filesFor(platforms, mono)) {
        const c = render(f.size, f.kind, a);
        entries.push({ path: f.path, data: f.opaque ? await pngRgb(c) : await canvasPng(c) });
      }
      if (platforms.includes('web')) entries.push({ path: 'web/favicon.ico', data: await favicon(a) });
      for (const { path, text } of notesFor(platforms, appName.trim() || 'My app', mono)) entries.push({ path, data: enc.encode(text) });
      saveBlob(zip(entries), `${slug()}-icons.zip`);
      toast(`Downloaded ${entries.length} files`);
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try another browser.'));
    } finally {
      setBusy(false);
    }
  };
  const downloadIco = async () => {
    setBusy(true);
    try {
      saveBlob(new Blob([await favicon(await exportArt()) as BlobPart], { type: 'image/x-icon' }), 'favicon.ico');
      toast('Downloaded favicon.ico (16, 32 and 48 px)');
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try another browser.'));
    } finally {
      setBusy(false);
    }
  };
  const downloadPng = async () => {
    setBusy(true);
    try {
      saveBlob(new Blob([await canvasPng(render(1024, 'shape', await exportArt())) as BlobPart], { type: 'image/png' }), `${slug()}-icon-1024.png`);
      toast('Downloaded 1024×1024 PNG');
    } finally {
      setBusy(false);
    }
  };

  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={() => fileRef.current?.click()} aria-label={short && !logo ? 'Add a logo' : undefined}>
      <Icon name="image" /><span>{logo ? 'Replace' : short ? 'Add' : 'Choose logo'}</span>
    </button>
  );
  const downloadButton = (
    <button className={btnPrimary} onClick={downloadZip} {...off(busy)}>
      <Icon name="download" />{busy ? 'Working…' : 'Download all'}
    </button>
  );

  const logoPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Logo</h2>
      <div className="flex flex-wrap items-center gap-2">
        {chooseButton(false)}
        {logo && <button className={iconBtn} onClick={() => setLogo((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} aria-label={`Remove ${logo.name}`} title="Remove"><Icon name="xmark" /></button>}
      </div>
      <AboutFile file={logo} kinds="SVG works best." />
      {!logo && (
        <label className="flex flex-col gap-1.5 text-[0.8125rem]">
          <span className="text-muted-foreground">Letters, when there is no logo</span>
          <input className={field} value={set.letters} maxLength={3} onChange={(e) => update({ letters: e.target.value })} />
        </label>
      )}
      <Slider label="Size" value={set.logoSize / 100} defaultValue={0.55} onChange={(v) => update({ logoSize: Math.round(v * 100) })} />
      <Group title="Color">
        <Chips label="Logo color" value={set.tint} onChange={(tint) => update({ tint })} options={[{ id: 'none', label: logo ? 'Original' : 'White' }, ...(logo ? [{ id: 'white' as const, label: 'White' }] : []), { id: 'black', label: 'Black' }]} />
      </Group>
      <label className="flex items-center gap-2.5 text-[0.8125rem]">
        <input type="checkbox" className={checkbox} checked={set.shadow} onChange={(e) => update({ shadow: e.target.checked })} />
        Soft shadow under the logo
      </label>
    </div>
  );

  const shapePanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Shape</h2>
      <Chips label="Shape" value={set.shape} onChange={(shape) => update({ shape })}
        options={[{ id: 'squircle', label: 'Squircle' }, { id: 'rounded', label: 'Rounded' }, { id: 'circle', label: 'Circle' }, { id: 'square', label: 'Square' }]} />
      <p className="text-xs text-muted-foreground">For favicons, web icons and Android launchers. iOS, the Play Store and macOS use their own shape.</p>
      <label className="flex items-center gap-2.5 text-[0.8125rem]">
        <input type="checkbox" className={checkbox} checked={set.glass} onChange={(e) => update({ glass: e.target.checked })} />
        Glass sheen across the top
      </label>
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <label className="flex flex-col gap-1.5 text-[0.8125rem]">
        <span className="text-muted-foreground">App name, for the web manifest</span>
        <input className={field} value={appName} maxLength={APP_MAX} onChange={(e) => update({ app: e.target.value })} />
      </label>
      <Group title="Platforms">
        <ul className="flex flex-col gap-1">
          {PLATFORMS.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-muted">
                <input type="checkbox" className={`mt-0.5 ${checkbox}`} checked={platforms.includes(p.id)}
                  onChange={() => setPlatforms(platforms.includes(p.id) ? platforms.filter((x) => x !== p.id) : [...platforms, p.id])} />
                <span className="flex flex-col"><span className="text-sm font-medium">{p.label}</span><span className="text-xs text-muted-foreground">{p.hint}</span></span>
              </label>
            </li>
          ))}
        </ul>
      </Group>
      {(platforms.includes('android') || platforms.includes('web')) && font && <PhoneShapes set={set} art={ready ? art : null} />}
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={downloadIco} {...off(busy)}>favicon.ico</button>
        <button className={btn} onClick={downloadPng} {...off(busy)}>PNG 1024</button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="App icon" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="max-lg:hidden">{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{appName.trim() || 'App icon'}</strong>
              <span className="text-[0.8125rem] text-muted-foreground">{bg.name}</span>
            </p>
            <div className="relative min-h-0 flex-1">
              <canvas ref={mainRef} width={PREVIEW} height={PREVIEW} role="img" aria-label="Icon preview" className="absolute inset-0 m-auto" style={shown} />
            </div>
            <ul className="flex items-end justify-center gap-5 max-lg:hidden" aria-label="Icon at small sizes">
              {SMALL.map((s, i) => (
                <li key={s} className="flex flex-col items-center gap-1.5">
                  <canvas ref={(el) => { smallRefs.current[i] = el; }} width={s} height={s} style={{ width: shownAt(s), height: shownAt(s) }} />
                  <span className="text-xs text-muted-foreground tabular-nums">{s}px</span>
                </li>
              ))}
            </ul>
          </>
        }
        left={{ id: 'background', label: 'Background', node: <BackgroundPicker {...pickerProps(offer)} value={set.bg} onPick={(id) => update({ bg: id })} /> }}
        right={[
          { id: 'logo', label: 'Logo', node: logoPanel },
          { id: 'shape', label: 'Shape', node: shapePanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add your logo
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
