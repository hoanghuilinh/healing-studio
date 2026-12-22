'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { IMAGE_ACCEPT, handOffImage, loadImageFile, useImageDrop, type LoadedImage } from '@/lib/upload';
import { BOX, GUIDES, LINE_COLOURS, PAPER, defaultGrid, guideShapes, isGrid, strokeOf, type GridSettings, type Shape } from './grid';

const DRAFT_KEY = toolKey('logo-grid', 'draft');
const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
type Format = 'svg' | 'png';
const PNG_SIZES = [1024, 2048, 4096];

interface Logo extends LoadedImage {
  /** The file as a data URL, so the exported SVG carries the logo inside it. */
  dataUrl: string;
}

const blobToDataUrl = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result as string);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});

function ShapeEl({ s }: { s: Shape }) {
  switch (s.kind) {
    case 'line': return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />;
    case 'circle': return <circle cx={s.cx} cy={s.cy} r={s.r} />;
    case 'rect': return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} />;
    case 'path': return <path d={s.d} />;
  }
}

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

export function LogoGridTool() {
  const [theme, setTheme] = useTheme();
  const [grid, setGrid, hist] = useDraft<GridSettings>(DRAFT_KEY, () => readStored(DRAFT_KEY, isGrid) ?? defaultGrid(), isGrid);
  const [logo, setLogo] = useState<Logo | null>(null);
  const [format, setFormat] = useState<Format>('svg');
  const [pngSize, setPngSize] = useState(2048);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<GridSettings>) => setGrid((g) => ({ ...g, ...patch }));

  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await loadImageFile(file);
      const dataUrl = await blobToDataUrl(await (await fetch(loaded.url)).blob());
      setLogo((old) => { if (old) URL.revokeObjectURL(old.url); return { ...loaded, dataUrl }; });
      toast('Logo added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, []);
  useImageDrop(takeFile, setDragging);

  const toggle = (id: GridSettings['guides'][number]) =>
    update({ guides: grid.guides.includes(id) ? grid.guides.filter((g) => g !== id) : [...grid.guides, id] });

  const colour = LINE_COLOURS.find((c) => c.id === grid.colour)!.hex;
  const paper = PAPER[grid.paper];
  // The logo fits a square from 30% to 95% of the box, keeping its shape.
  const logoBox = BOX * (0.3 + (grid.logoSize / 100) * 0.65);
  const lk = logo ? Math.min(logoBox / logo.width, logoBox / logo.height) : 0;
  const lw = logo ? logo.width * lk : 0, lh = logo ? logo.height * lk : 0;

  const baseName = () => (logo?.name ?? 'logo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'logo';
  const svgText = () => {
    const el = svgRef.current!.cloneNode(true) as SVGSVGElement;
    el.removeAttribute('class');
    el.removeAttribute('role');
    el.removeAttribute('aria-label');
    el.querySelector('[data-hint]')?.remove();
    return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(el)}`;
  };
  const toPng = async (size: number) => {
    const url = URL.createObjectURL(new Blob([svgText()], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d')!.drawImage(img, 0, 0, size, size);
      return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export failed'))), 'image/png'));
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  const save = (blob: Blob, name: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const download = async () => {
    setBusy(true);
    try {
      if (format === 'svg') {
        save(new Blob([svgText()], { type: 'image/svg+xml' }), `${baseName()}-grid.svg`);
        toast('Downloaded SVG');
      } else {
        save(await toPng(pngSize), `${baseName()}-grid-${pngSize}.png`);
        toast(`Downloaded ${pngSize}×${pngSize} PNG`);
      }
    } catch {
      toast('Export failed. Try another format or browser.');
    } finally {
      setBusy(false);
    }
  };
  const copyImage = async () => {
    setBusy(true);
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(pngSize) })]);
      toast(`Image copied (${pngSize}×${pngSize}). Paste it anywhere`);
    } catch {
      toast('Copy failed. Your browser blocked the clipboard.');
    } finally {
      setBusy(false);
    }
  };

  // Opens the screenshot studio with this picture, ready to set on a gradient and post.
  const sendToScreenshot = async () => {
    setBusy(true);
    try {
      if (!(await handOffImage(await toPng(2048), `${baseName()}-grid.png`))) { toast('The picture is too large to pass on. Download it instead.'); return; }
      // A full load: the screenshot studio reads ?from= when it starts.
      window.location.assign(new URL('/tools/screenshot?from=logo-grid', window.location.href));
    } catch {
      toast('Could not pass the picture on. Download it instead.');
    } finally {
      setBusy(false);
    }
  };

  const chooseButton = (short: boolean) => (
    <button className={`${btn} whitespace-nowrap`} onClick={() => fileRef.current?.click()} aria-label={short && !logo ? 'Add a logo' : undefined}>
      <Icon name="image" />{logo ? 'Replace' : short ? 'Add' : 'Choose logo'}
    </button>
  );
  const copyButton = canCopyImage && (
    <button className={`${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0`} onClick={copyImage} disabled={busy} aria-label="Copy image" title="Copy image (PNG)">
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = (
    <button className={btnPrimary} onClick={download} disabled={busy}>
      <Icon name="download" />{busy ? 'Working…' : 'Download'}
    </button>
  );

  const guidesPanel = (
    <div className="flex flex-col gap-3">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Guides</h2>
      <ul className="flex flex-col gap-1">
        {GUIDES.map((g) => (
          <li key={g.id}>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-muted">
              <input type="checkbox" className={`mt-0.5 size-4 flex-none accent-foreground ${focusRing}`} checked={grid.guides.includes(g.id)} onChange={() => toggle(g.id)} />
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
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Logo</h2>
      <div className="flex flex-wrap items-center gap-2">
        {chooseButton(false)}
        {logo && <button className={iconBtn} onClick={() => setLogo((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} aria-label={`Remove ${logo.name}`} title="Remove"><Icon name="xmark" /></button>}
      </div>
      <p className="text-xs text-muted-foreground">
        {logo ? `${logo.name}, ${logo.width}×${logo.height}.` : 'Or drop a file anywhere, or paste with Cmd/Ctrl+V. SVG works best; PNG, JPG and WebP too.'} It never leaves your device.
      </p>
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
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Lines</h2>
      <Group title="Colour">
        <Chips label="Line colour" value={grid.colour} onChange={(c) => update({ colour: c })} options={LINE_COLOURS.map((c) => ({ id: c.id, label: c.label }))} />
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
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} onChange={setFormat} options={[{ id: 'svg', label: 'SVG' }, { id: 'png', label: 'PNG' }]} />
      </Group>
      <Group title="PNG size">
        <Chips label="PNG size" value={pngSize} onChange={setPngSize} options={PNG_SIZES.map((s) => ({ id: s, label: `${s}px` }))} />
      </Group>
      <p className="text-xs text-muted-foreground">SVG keeps every guide as a vector, with your logo inside, ready for Figma or Illustrator.</p>
      <Group title="Post it">
        <button className={`${btn} self-start`} onClick={sendToScreenshot} disabled={busy}>
          <Icon name="image" />Send to Screenshot studio
        </button>
        <p className="text-xs text-muted-foreground">Opens the picture on a gradient, ready for Dribbble or a case study.</p>
      </Group>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Logo grid" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f); e.target.value = ''; }} />
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{logo ? logo.name : 'Logo grid'}</strong>
              <span className="text-[13px] text-muted-foreground">{grid.guides.length ? `${grid.guides.length} ${grid.guides.length === 1 ? 'guide' : 'guides'}` : 'No guides'}</span>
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
                  <image href={logo.dataUrl} x={(BOX - lw) / 2} y={(BOX - lh) / 2} width={lw} height={lh} opacity={grid.logoOpacity / 100} preserveAspectRatio="xMidYMid meet" />
                )}
                <g fill="none" stroke={colour} strokeWidth={strokeOf(grid)} strokeOpacity={grid.opacity / 100}>
                  {grid.guides.flatMap((id) => guideShapes(id, grid.divisions)).map((s, i) => <ShapeEl key={i} s={s} />)}
                </g>
                {!logo && (
                  <text data-hint="" x={BOX / 2} y={BOX - 48} textAnchor="middle" fontSize={28} fontFamily="inherit" fill={grid.paper === 'dark' ? '#FFFFFF' : '#16161A'} opacity={0.55}>
                    Drop, paste or choose your logo
                  </text>
                )}
              </svg>
            </div>
          </>
        }
        left={{ id: 'guides', label: 'Guides', node: guidesPanel }}
        right={[
          { id: 'logo', label: 'Logo', node: logoPanel },
          { id: 'lines', label: 'Lines', node: linesPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{chooseButton(true)}<div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to add your logo
        </div>
      )}
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
