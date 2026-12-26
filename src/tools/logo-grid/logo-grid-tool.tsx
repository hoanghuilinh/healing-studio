'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ShareButton } from '@/components/share-button';
import { AboutFile, ChoosePicture, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { useImageDrop } from '@/lib/drop';
import { whyFailed } from '@/lib/not-loaded';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { gridPageBySlug } from '@/data/grid-pages';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { drawPicture, newCanvas } from '@/lib/draw-picture';
import { off } from '@/lib/off';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useHanded } from '@/state/handed';
import { useNewest } from '@/state/newest';
import { btn, btnPrimary, checkbox, chip, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, handOffImage, loadImageFile, type LoadedImage } from '@/lib/upload';
import { canvasBlob, fileSlug, saveBlob } from '@/lib/save';
import { BOX, GUIDES, LINE_COLOURS, PAPER, defaultGrid, isGrid, strokeOf, type GridSettings } from './grid';
import { Guides } from './grid-picture';

const DRAFT_KEY = toolKey('logo-grid', 'draft');
type Format = 'svg' | 'png';
const FORMATS: { id: Format; label: string }[] = [{ id: 'svg', label: 'SVG' }, { id: 'png', label: 'PNG' }];
const PNG_SIZES = [1024, 2048, 4096];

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

export function LogoGridTool() {
  const [theme, setTheme] = useTheme();
  const [grid, setGrid, hist] = useDraft<GridSettings>(DRAFT_KEY, () => {
    // An example page opens the tool with ?template=<slug>&look=<n>.
    const q = new URLSearchParams(location.search), page = gridPageBySlug(q.get('template'));
    return page ? (page.looks[Number(q.get('look'))] ?? page.looks[0]).set : readStored(DRAFT_KEY, isGrid) ?? defaultGrid();
  }, isGrid);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [logo, setLogo] = useState<LoadedImage | null>(null);
  const [format, setFormat] = useChosen(toolKey('logo-grid', 'format'), oneOf(FORMATS), 'svg');
  const [pngSize, setPngSize] = useState(2048);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<GridSettings>) => setGrid((g) => ({ ...g, ...patch }));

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

  const toggle = (id: GridSettings['guides'][number]) =>
    update({ guides: grid.guides.includes(id) ? grid.guides.filter((g) => g !== id) : [...grid.guides, id] });

  const paper = PAPER[grid.paper];
  // The logo fits a square from 30% to 95% of the box, keeping its shape.
  const logoBox = BOX * (0.3 + (grid.logoSize / 100) * 0.65);
  const lk = logo ? Math.min(logoBox / logo.width, logoBox / logo.height) : 0;
  const lw = logo ? logo.width * lk : 0, lh = logo ? logo.height * lk : 0;

  const baseName = () => fileSlug(logo?.name ?? '', 'logo');
  /** The picture on the page as a file, with `own` where the logo is; without that, the lines alone. Its parts have names for the list of layers, and none that a logo may have in use. */
  const svgText = (own?: string) => {
    const el = svgRef.current!.cloneNode(true) as SVGSVGElement, [sheet, image, lines] = ['rect', 'image', 'g'].map((tag) => el.querySelector(`:scope > ${tag}`));
    for (const name of ['class', 'role', 'aria-label']) el.removeAttribute(name);
    sheet?.setAttribute('id', 'grid-paper');
    lines?.setAttribute('id', 'grid-guides');
    image?.replaceWith(document.createComment('logo'));
    if (own === undefined) sheet?.remove();
    return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(el).replace('<!--logo-->', () => own ?? '')}`;
  };
  const toSvg = async () => {
    if (!logo) return svgText('');
    const own = (await (await import('@/lib/inside-svg')).insideSvg(logo, 2048))({ x: (BOX - lw) / 2, y: (BOX - lh) / 2, w: lw, h: lh });
    return svgText(`<g id="grid-logo"${grid.logoOpacity < 100 ? ` opacity="${grid.logoOpacity / 100}"` : ''}>${own}</g>`);
  };
  const toPng = async (size: number) => {
    const lines = new Image(), url = URL.createObjectURL(new Blob([svgText()], { type: 'image/svg+xml' })), c = newCanvas(size, size) as HTMLCanvasElement, g = c.getContext('2d'), k = size / BOX;
    if (!g) throw new Error('This picture is too large for your browser.');
    try {
      lines.src = url;
      await lines.decode();
      if (paper) { g.fillStyle = paper; g.fillRect(0, 0, size, size); }
      // Not as a picture inside the SVG: Safari may draw one before that is there.
      if (logo) { g.globalAlpha = grid.logoOpacity / 100; drawPicture(g, logo.image, ((BOX - lw) / 2) * k, ((BOX - lh) / 2) * k, lw * k, lh * k); g.globalAlpha = 1; }
      g.drawImage(lines, 0, 0, size, size);
      return await canvasBlob(c);
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const download = async () => {
    setBusy(true);
    try {
      if (format === 'svg') {
        saveBlob(new Blob([await toSvg()], { type: 'image/svg+xml' }), `${baseName()}-grid.svg`);
        toast('Downloaded SVG');
      } else {
        saveBlob(await toPng(pngSize), `${baseName()}-grid-${pngSize}.png`);
        toast(`Downloaded ${pngSize}×${pngSize} PNG`);
      }
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try another format or browser.'));
    } finally {
      setBusy(false);
    }
  };
  const copyImage = async () => {
    setBusy(true);
    await copyPicture(toPng(pngSize), `Image copied (${pngSize}×${pngSize}). Paste it anywhere`);
    setBusy(false);
  };

  // Opens the screenshot studio with this picture, ready to set on a gradient and post.
  const sendToScreenshot = async () => {
    setBusy(true);
    try {
      if (!(await handOffImage(await toPng(2048), `${baseName()}-grid.png`))) { toast('The picture is too large to pass on. Download it instead.'); return; }
      // A full load: the screenshot studio reads ?from= when it starts.
      window.location.assign(new URL('/tools/screenshot?from=logo-grid', window.location.href));
    } catch (e) {
      toast(whyFailed(e, 'Could not pass the picture on. Download it instead.'));
    } finally {
      setBusy(false);
    }
  };

  const choose = () => fileRef.current?.click();
  const chooseButton = (short: boolean) => (
    <button className={short ? barWords : btn} onClick={choose} aria-label={short && !logo ? 'Add a logo' : undefined}>
      <Icon name="image" /><span>{logo ? 'Replace' : short ? 'Add' : 'Choose logo'}</span>
    </button>
  );
  const copyButton = canCopyPicture && (
    <button className={barIcon} onClick={copyImage} {...off(busy)} aria-label="Copy image" title="Copy image (PNG)">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const shareButton = <ShareButton label="Share picture" disabled={busy} make={async () => [{ blob: await toPng(pngSize), name: `${baseName()}-grid-${pngSize}.png` }]} />;
  const downloadButton = (
    <button className={btnPrimary} onClick={download} {...off(busy)}>
      <Icon name="download" />{busy ? 'Working…' : 'Download'}
    </button>
  );

  const guidesPanel = (
    <div className="flex flex-col gap-3">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Guides</h2>
      <ul className="flex flex-col gap-1">
        {GUIDES.map((g) => (
          <li key={g.id}>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-muted">
              <input type="checkbox" className={`mt-0.5 ${checkbox}`} checked={grid.guides.includes(g.id)} onChange={() => toggle(g.id)} />
              <span className="flex flex-col">
                <span className="text-sm font-medium">{g.label}</span>
                <span className="text-xs text-muted-foreground">{g.hint}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {grid.guides.includes('square') && (
        <Slider steps={22} label="Grid cells" value={(grid.divisions - 2) / 22} defaultValue={6 / 22} format={() => `${grid.divisions}×${grid.divisions}`}
          onChange={(v) => update({ divisions: Math.round(2 + v * 22) })} />
      )}
    </div>
  );

  const logoPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Logo</h2>
      <div className="flex flex-wrap items-center gap-2">
        {chooseButton(false)}
        {logo && <button className={iconBtn} onClick={() => setLogo((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} aria-label={`Remove ${logo.name}`} title="Remove"><Icon name="xmark" /></button>}
      </div>
      <AboutFile file={logo} kinds="SVG works best; PNG, JPG and WebP too." />
      {logo && (
        <>
          <Slider label="Logo size" value={grid.logoSize / 100} defaultValue={0.6} onChange={(v) => update({ logoSize: Math.round(v * 100) })} />
          <Slider label="Logo opacity" value={grid.logoOpacity / 100} defaultValue={1} onChange={(v) => update({ logoOpacity: Math.round(v * 100) })} />
        </>
      )}
    </div>
  );

  const linesPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Lines</h2>
      <Group title="Color">
        <Chips label="Line color" value={grid.colour} onChange={(c) => update({ colour: c })} options={LINE_COLOURS.map((c) => ({ id: c.id, label: c.label }))} />
      </Group>
      <Slider label="Weight" value={grid.weight / 100} defaultValue={0.3} format={() => `${strokeOf(grid).toFixed(1)} px`} onChange={(v) => update({ weight: Math.round(v * 100) })} />
      <Slider label="Opacity" value={grid.opacity / 100} defaultValue={0.7} onChange={(v) => update({ opacity: Math.round(v * 100) })} />
      <Group title="Paper">
        <Chips label="Paper" value={grid.paper} onChange={(paper) => update({ paper })} options={[{ id: 'light', label: 'White' }, { id: 'dark', label: 'Dark' }, { id: 'none', label: 'Transparent' }]} />
      </Group>
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} onChange={setFormat} options={FORMATS} />
      </Group>
      {format === 'png' ? (
        <Group title="PNG size">
          <Chips label="PNG size" value={pngSize} onChange={setPngSize} options={PNG_SIZES.map((s) => ({ id: s, label: `${s}px` }))} />
        </Group>
      ) : <p className="text-xs text-muted-foreground">SVG keeps every guide as a vector, with your logo inside, ready for Figma or Illustrator.</p>}
      <Group title="Post it">
        <button className={`${btn} self-start`} onClick={sendToScreenshot} {...off(busy)}>
          <Icon name="image" />Send to Screenshot studio
        </button>
        <p className="text-xs text-muted-foreground">Opens the picture on a gradient, ready for Dribbble or a case study.</p>
      </Group>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Logo grid" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{logo ? logo.name : 'Logo grid'}</strong>
              <span className="text-[0.8125rem] text-muted-foreground">{grid.guides.length ? `${grid.guides.length} ${grid.guides.length === 1 ? 'guide' : 'guides'}` : 'No guides'}</span>
            </p>
            <div className="relative min-h-0 flex-1">
              {/* Transparent paper shows the checkerboard behind; it is not part of the file. */}
              <svg
                ref={svgRef}
                xmlns="http://www.w3.org/2000/svg"
                viewBox={`0 0 ${BOX} ${BOX}`}
                width={BOX}
                height={BOX}
                role="img"
                aria-label={`Logo grid preview with ${grid.guides.length ? GUIDES.filter((g) => grid.guides.includes(g.id)).map((g) => g.label.toLowerCase()).join(', ') : 'no guides'}`}
                className="absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full rounded-lg bg-[repeating-conic-gradient(var(--muted)_0_25%,var(--background)_0_50%)] bg-[length:24px_24px] shadow-[0_0_0_1px_var(--border)]"
              >
                {paper && <rect width={BOX} height={BOX} fill={paper} />}
                {logo && (
                  <image href={logo.url} x={(BOX - lw) / 2} y={(BOX - lh) / 2} width={lw} height={lh} opacity={grid.logoOpacity / 100} preserveAspectRatio="xMidYMid meet" />
                )}
                <Guides grid={grid} />
              </svg>
              {!logo && <ChoosePicture w={BOX} h={BOX} what="your logo" at={0.92} onChoose={choose} />}
            </div>
          </>
        }
        left={{ id: 'guides', label: 'Guides', node: guidesPanel }}
        right={[
          { id: 'logo', label: 'Logo', node: logoPanel },
          { id: 'lines', label: 'Lines', node: linesPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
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
