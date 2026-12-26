'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Chips, CodeBlock, ColourField, Group, copyText, downloadText } from '@/components/tool-controls';
import { InKit } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { wantsLightText } from '@/engine/color';
import { warmGif } from '@/lib/gif';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { barIcon } from '@/lib/ui-tool';
import { saveBlob } from '@/lib/save';
import { loaderPageBySlug } from '@/data/loader-pages';
import { Live } from './live';
import { DEFAULTS, DRAFT_KEY, LOADERS, LOADER_FORMATS, MS, SIZE, countOf, isLook, loaderById, loaderCode, loaderGif, type GifGround, type Look } from './loaders';

const GROUNDS = [{ id: 'clear', label: 'See-through' }, { id: 'white', label: 'White' }, { id: 'black', label: 'Black' }] as const;

export function LoaderTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<Look>(DRAFT_KEY, () => {
    // A loader page opens the tool with ?template=<slug>&look=<n>: that loader, looking like that.
    const q = new URLSearchParams(location.search), page = loaderPageBySlug(q.get('template'));
    return page ? (page.looks[Number(q.get('look'))] ?? page.looks[0]).look : readStored(DRAFT_KEY, isLook) ?? DEFAULTS;
  }, isLook, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [format, setFormat] = useChosen(toolKey('loader', 'format'), oneOf(LOADER_FORMATS), 'svg');
  const [ground, setGround] = useState<GifGround>('clear');
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const update = (patch: Partial<Look>) => setSet((s) => ({ ...s, ...patch }));

  const info = loaderById(set.id), f = LOADER_FORMATS.find((x) => x.id === format)!;
  const code = useMemo(() => (format === 'gif' ? '' : loaderCode(set, format)), [set, format]);
  // Twice the size on screen, so it stays sharp on dense screens.
  const gifPx = set.size * 2;

  const download = async () => {
    const file = `${set.id}-loader.${f.file}`;
    if (format !== 'gif') {
      downloadText(code, file, f.mime);
    } else {
      setBusy(true);
      try {
        saveBlob(await loaderGif(set, gifPx, ground), file);
      } catch (e) {
        toast(whyFailed(e, 'The GIF could not be made. Try a smaller size.'));
        return;
      } finally {
        setBusy(false);
      }
    }
    toast(`Downloaded ${file}`);
  };
  const copyButton = format !== 'gif' && (
    <button className={barIcon} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={download} {...off(busy)}><Icon name="download" />{busy ? 'Drawing' : 'Download'}</button>;

  const loadersPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Loaders</h2>
      <div role="group" aria-label="Loader" className="grid grid-cols-4 gap-2 lg:grid-cols-2">
        {LOADERS.map((l) => (
          <button key={l.id} aria-pressed={set.id === l.id} onClick={() => update({ id: l.id })}
            className={`flex flex-col items-center gap-2 rounded-xl px-2 pt-4 pb-2.5 text-xs font-medium ${set.id === l.id ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`}>
            <Live look={{ ...set, id: l.id }} name={`thumb-${l.id}`} size={32} />{l.name}
          </button>
        ))}
      </div>
    </div>
  );

  const span = (v: number, [a, b]: readonly [number, number]) => (v - a) / (b - a);
  const lookPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Look</h2>
      <ColourField label="Loader" hex={set.colour} onChange={(colour) => update({ colour })} />
      <Slider steps={(SIZE[1] - SIZE[0]) / 2} label="Size" value={span(set.size, SIZE)} format={() => `${set.size} px`} defaultValue={span(DEFAULTS.size, SIZE)} onChange={(v) => update({ size: Math.round((SIZE[0] + v * (SIZE[1] - SIZE[0])) / 2) * 2 })} />
      <Slider label="Weight" value={set.weight} defaultValue={DEFAULTS.weight} onChange={(weight) => update({ weight: +weight.toFixed(2) })} />
      <Slider steps={(MS[1] - MS[0]) / 40} label="One loop" value={span(set.ms, MS)} format={() => `${(set.ms / 1000).toFixed(2)} s`} defaultValue={span(DEFAULTS.ms, MS)} onChange={(v) => update({ ms: Math.round((MS[0] + v * (MS[1] - MS[0])) / 40) * 40 })} />
      {info.counts && <Slider steps={info.counts[1] - info.counts[0]} label="Parts" value={span(countOf(set), info.counts)} format={() => String(countOf(set))} onChange={(v) => update({ count: Math.round(info.counts![0] + v * (info.counts![1] - info.counts![0])) })} />}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={LOADER_FORMATS} onChange={(f) => { setFormat(f); if (f === 'gif') warmGif(); }} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      {format === 'gif'
        ? <Group title="Background"><Chips label="Background" value={ground} options={GROUNDS} onChange={setGround} /><p className="text-xs text-muted-foreground">{gifPx} × {gifPx} px, twice the size on screen. See-through edges are mixed with white, so it suits light backgrounds. Pick black for dark ones.</p></Group>
        : <CodeBlock label={f.label} code={code} />}
      <InKit part="loader" what="this loader" />
    </div>
  );

  const ink = wantsLightText(set.colour) ? '#FFFFFF' : '#17141F';
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Loaders" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      {/* Pause stops every loader on the page, the small ones in the list included. */}
      {paused && <style>{'main svg *, main svg { animation-play-state: paused !important; }'}</style>}
      <ToolLayout
        canvas={
          <>
            <button className={`${btn} self-start`} onClick={() => setPaused((p) => !p)}><Icon name={paused ? 'media-play' : 'media-pause'} />{paused ? 'Play' : 'Pause'}</button>
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 lg:grid-rows-[2fr_1fr]">
              <div role="img" aria-label={`${info.name} loader on white`} className="keep-colours grid min-h-0 place-items-center overflow-hidden rounded-xl border border-border bg-white" style={{ color: set.colour }}><Live look={set} name="on-white" size={set.size} /></div>
              <div role="img" aria-label={`${info.name} loader on black`} className="keep-colours grid min-h-0 place-items-center overflow-hidden rounded-xl border border-border bg-[#111113]" style={{ color: set.colour }}><Live look={set} name="on-black" size={set.size} /></div>
              <div role="img" aria-label="In a button" className="keep-colours grid min-h-0 place-items-center overflow-hidden rounded-xl bg-muted">
                <span className="flex h-11 items-center gap-2.5 rounded-lg px-5 text-sm font-semibold" style={{ background: set.colour, color: ink }}><Live look={set} name="in-button" size={18} />Saving</span>
              </div>
              <div role="img" aria-label="In a card" className="keep-colours grid min-h-0 place-items-center overflow-hidden rounded-xl bg-muted">
                <span className="flex w-4/5 max-w-56 items-center gap-3 rounded-lg bg-card p-3 text-xs"><span style={{ color: set.colour }}><Live look={set} name="in-card" size={28} /></span><span className="flex flex-1 flex-col gap-1.5"><span className="h-2 w-4/5 rounded-full bg-foreground/15" /><span className="h-2 w-1/2 rounded-full bg-foreground/15" /></span></span>
              </div>
            </div>
          </>
        }
        left={{ id: 'loaders', label: 'Loaders', node: loadersPanel }}
        right={[{ id: 'look', label: 'Look', node: lookPanel }, { id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
