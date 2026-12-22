'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { BackgroundPicker } from '@/components/background-picker';
import { wallpaperPageBySlug } from '@/data/wallpaper-pages';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { BACKGROUNDS, DRAFT_BG } from '@/lib/backgrounds';
import { askedBackground, findBackground, isPatternBackground, pickerProps, stillBackgrounds } from '@/lib/pattern-backgrounds';
import { zip, type ZipEntry } from '@/lib/files';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { SCENE, SCREENS, SIZES, STILL, defaultWall, drawScene, drawWallpaper, isWall, thisDevice, type Kind, type Pictures, type Size, type WallSettings } from './wallpaper';

const DRAFT_KEY = toolKey('wallpaper', 'draft');
const KINDS: { id: Kind; label: string }[] = [{ id: 'phone', label: 'Phones' }, { id: 'tablet', label: 'Tablets' }, { id: 'desktop', label: 'Computers' }];
const checkbox = `size-4 flex-none accent-foreground ${focusRing}`;

export function WallpaperTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<WallSettings>(DRAFT_KEY, () => {
    const saved = readStored(DRAFT_KEY, isWall) ?? defaultWall(BACKGROUNDS[0].id);
    const q = new URLSearchParams(location.search);
    // A page about one screen opens the tool with ?template=<slug>&look=<n>: its gradient, for that screen.
    const page = wallpaperPageBySlug(q.get('template'));
    if (page) return { ...saved, ...(page.looks[Number(q.get('look'))] ?? page.looks[0]), start: 0, sizes: page.sizes };
    // "Make wallpapers" in the gradient tool: that gradient, at the moment it showed.
    const at = Number(q.get('at'));
    return q.get('from') === 'gradient' ? { ...saved, bg: DRAFT_BG, moment: 0, start: at >= 0 && at <= 1e6 ? at : 0 } : { ...saved, ...askedBackground() };
  }, isWall);
  const [offer] = useState(() => stillBackgrounds(BACKGROUNDS));
  const bg = findBackground(offer, set.bg) ?? BACKGROUNDS[0];
  const [device] = useState(thisDevice);
  /** This screen first, unless it is one of the listed sizes: that one is then marked. */
  const same = device && SIZES.find((s) => s.w === device.w && s.h === device.h);
  const sizes: Size[] = device && !same ? [device, ...SIZES] : SIZES;
  const chosen = sizes.filter((s) => set.sizes.includes(s.id));
  const [pics, setPics] = useState<Pictures | null>(null);
  const [font, setFont] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const update = (patch: Partial<WallSettings>) => setSet((s) => ({ ...s, ...patch }));
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  useEffect(() => {
    const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
    document.fonts.load(`600 40px ${family}`).catch(() => undefined).then(() => setFont(family));
  }, []);

  const { moment, dim } = set;
  const start = bg.id === DRAFT_BG ? set.start : undefined;
  useEffect(() => {
    let live = true;
    // A short wait, so dragging a slider draws the last position and not every one on the way.
    const id = setTimeout(async () => {
      try {
        const draw = (k: Kind) => drawWallpaper(bg, SCREENS[k].w, SCREENS[k].h, { moment, dim, start });
        const next = { desktop: await draw('desktop'), tablet: await draw('tablet'), phone: await draw('phone') };
        if (live) setPics(next);
      } catch {
        if (live) toast('The background could not be drawn');
      }
    }, 60);
    return () => { live = false; clearTimeout(id); };
  }, [bg, moment, dim, start]);

  useEffect(() => {
    const g = canvasRef.current?.getContext('2d');
    if (g && pics && font) drawScene(g, pics, set.screen, font);
  }, [pics, font, set.screen]);

  const slug = bg.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const fileFor = async (s: Size) => {
    const c = await drawWallpaper(bg, s.w, s.h, { moment, dim, start });
    const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), set.type === 'jpg' ? 'image/jpeg' : 'image/png', 0.95));
    const name = `${slug}-${s.id}-${c.width}x${c.height}.${set.type}`;
    c.width = c.height = 0; // gives the memory back at once: a 4K picture holds 33 MB
    return { blob, name };
  };
  const save = (blob: Blob, name: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const run = async (first: string, work: () => Promise<string>) => {
    setBusy(first);
    try { toast(await work()); } catch { toast('Export failed. Try fewer or smaller sizes.'); } finally { setBusy(null); }
  };
  const downloadOne = (s: Size) => run('Working…', async () => {
    const { blob, name } = await fileFor(s);
    save(blob, name);
    return `${s.label} wallpaper downloaded`;
  });
  const downloadAll = () => {
    if (chosen.length === 1) return downloadOne(chosen[0]);
    return run(`Drawing 1 of ${chosen.length}`, async () => {
      const entries: ZipEntry[] = [];
      for (const [i, s] of chosen.entries()) {
        setBusy(`Drawing ${i + 1} of ${chosen.length}`);
        const { blob, name } = await fileFor(s);
        entries.push({ path: `${s.kind}/${name}`, data: new Uint8Array(await blob.arrayBuffer()) });
        await new Promise((r) => setTimeout(r)); // lets the page show how far it is
      }
      save(zip(entries), `${slug}-wallpapers.zip`);
      return `Downloaded ${entries.length} wallpapers`;
    });
  };

  const downloadButton = (
    <button className={`${btnPrimary} whitespace-nowrap`} onClick={downloadAll} disabled={!!busy || !chosen.length}>
      <Icon name="download" />{busy ?? (chosen.length === 1 ? 'Download' : `Download ${chosen.length}`)}
    </button>
  );
  const shuffleButton = (
    <button className={btn} onClick={() => {
      // Another of the same kind: gradients stay gradients, patterns stay patterns.
      const others = (isPatternBackground(bg) ? offer.patterns : offer.gradients).filter((b) => b.id !== bg.id);
      update({ bg: others[Math.floor(Math.random() * others.length)].id, moment: Math.round(Math.random() * 100) / 100 });
    }}>
      <Icon name="shuffle" />Shuffle
    </button>
  );

  const lookPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Look</h2>
      {!isPatternBackground(bg) && !STILL.has(bg.design().style) && (
        <>
          <Slider label="Moment" value={set.moment} defaultValue={0} onChange={(v) => update({ moment: v })} />
          <p className="-mt-2 text-xs text-muted-foreground">The gradient moves. Pick the moment you like.</p>
        </>
      )}
      <Slider label="Darken" value={set.dim} defaultValue={0} onChange={(v) => update({ dim: Math.min(0.7, v) })} />
      <p className="-mt-2 text-xs text-muted-foreground">Helps app icons and widgets stand out. Up to 70%.</p>
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className={checkbox} checked={set.screen} onChange={(e) => update({ screen: e.target.checked })} />
        Show a clock and a dock in the preview
      </label>
    </div>
  );

  const sizesPanel = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold tracking-[0.02em]">Sizes</h2>
        <button className={`rounded-md text-xs font-medium underline underline-offset-2 ${focusRing}`} onClick={() => update({ sizes: chosen.length === sizes.length ? [] : sizes.map((s) => s.id) })}>
          {chosen.length === sizes.length ? 'Clear all' : 'Select all'}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="File type">
        {([['jpg', 'JPG'], ['png', 'PNG, larger files']] as const).map(([id, label]) => (
          <button key={id} className={chip(set.type === id)} aria-pressed={set.type === id} onClick={() => update({ type: id })}>{label}</button>
        ))}
      </div>
      {KINDS.map((k) => (
        <div key={k.id} role="group" aria-label={k.label} className="flex flex-col gap-1">
          <h3 className="text-[13px] text-muted-foreground">{k.label}</h3>
          <ul className="flex flex-col">
            {sizes.filter((s) => s.kind === k.id).map((s) => (
              <li key={s.id} className="flex items-center gap-1">
                <label className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm">
                  <input type="checkbox" className={checkbox} checked={set.sizes.includes(s.id)}
                    onChange={() => update({ sizes: set.sizes.includes(s.id) ? set.sizes.filter((x) => x !== s.id) : [...set.sizes, s.id] })} />
                  <span className="min-w-0 flex-1 truncate">{s.label}{s === same && <span className="text-xs text-muted-foreground"> (this device)</span>}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{s.w}×{s.h}</span>
                </label>
                <button className={iconBtn} onClick={() => downloadOne(s)} disabled={!!busy} aria-label={`Download ${s.label}`} title={`Download ${s.label}`}><Icon name="download" /></button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Wallpapers" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shuffleButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{bg.name}</strong>
              <span className="text-[13px] text-muted-foreground max-sm:sr-only side:sr-only">Drawn again at every screen&apos;s own size</span>
            </p>
            <div className="relative min-h-0 flex-1">
              <canvas ref={canvasRef} width={SCENE.w} height={SCENE.h} role="img" aria-label={`${bg.name} on a computer, a tablet and a phone`} data-ready={pics && font ? '1' : undefined}
                className="absolute inset-0 m-auto max-h-full max-w-full" />
            </div>
          </>
        }
        left={{ id: 'background', label: 'Background', node: <BackgroundPicker {...pickerProps(offer)} value={bg.id} onPick={(id) => update({ bg: id })} /> }}
        right={[
          { id: 'look', label: 'Look', node: lookPanel },
          { id: 'sizes', label: 'Sizes', node: sizesPanel },
        ]}
        actions={<>{shuffleButton}<div className="flex-1" />{downloadButton}</>}
      />
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
