'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Chips, CodeBlock, ColourField, Group, copyText, downloadText } from '@/components/tool-controls';
import { InKit, Reads } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { glassPageBySlug } from '@/data/glass-pages';
import { useImageDrop } from '@/lib/drop';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary } from '@/lib/ui';
import { barIcon, samplePair } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, loadImageFile, type LoadedImage } from '@/lib/upload';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useNewest } from '@/state/newest';
import { DRAFT_KEY, GLASS_FORMATS, PRESETS, RANGES, filterOf, glassCode, isGlass, readingOf, surfaceOf, type Dial, type GlassSettings } from './glass';

const DIALS: { id: Dial; label: string; text: (v: number) => string }[] = [
  { id: 'fill', label: 'Fill', text: (v) => `${v}%` },
  { id: 'blur', label: 'Blur', text: (v) => `${v} px` },
  { id: 'colour', label: 'Color behind', text: (v) => `${v}%` },
  { id: 'edge', label: 'Edge', text: (v) => `${v}%` },
  { id: 'radius', label: 'Corners', text: (v) => `${v} px` },
];
type Behind = 'sunset' | 'lagoon' | 'orchid' | 'hard' | 'own';
const BEHIND: { id: Exclude<Behind, 'own'>; label: string; css: string }[] = [
  { id: 'sunset', label: 'Sunset', css: 'center / cover url(/gradients/mesh-gradient-sunset.webp)' },
  { id: 'lagoon', label: 'Lagoon', css: 'center / cover url(/gradients/flow-gradient-lagoon.webp)' },
  { id: 'orchid', label: 'Orchid', css: 'center / cover url(/gradients/aurora-gradient-orchid.webp)' },
  { id: 'hard', label: 'Black and white', css: 'repeating-linear-gradient(115deg, #000 0 56px, #fff 56px 112px)' },
];

/** Glass where it belongs: a bar and a player over a picture. */
function Sample({ set, dark, css }: { set: GlassSettings; dark: boolean; css: string }) {
  const s = surfaceOf(set, dark), f = filterOf(set);
  const glass: CSSProperties = {
    color: s.text, background: s.fill, border: `1px solid ${s.edge}`, borderRadius: set.radius,
    boxShadow: `inset 0 1px 0 ${s.shine}, 0 8px 32px rgb(0 0 0 / 12%)`, WebkitBackdropFilter: f, backdropFilter: f,
  };
  const title = dark ? 'Dark mode' : 'Light mode';
  return (
    <div role="img" aria-label={`${title}: a bar and a player made of glass over a picture`} data-glass={dark ? 'dark' : 'light'} className="relative flex min-h-52 min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-xl p-4 text-[0.8125rem] lg:p-6" style={{ background: css }}>
      <div className="flex items-center gap-4 px-4 py-2.5 font-medium" style={glass}>
        <span className="flex-1 text-sm font-semibold">{title}</span>
        <span className="max-[23rem]:hidden">Albums</span><span>People</span>
        <Icon name="search" />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-3 self-center p-4" style={glass}>
        <div className="flex items-center gap-3">
          <span className="size-12 shrink-0 rounded-lg" style={{ background: 'center / cover url(/gradients/aurora-gradient-orchid.webp)' }} />
          <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-sm font-semibold">Evening light</span><span className="truncate">Three minutes left</span></span>
          <Icon name="media-pause" size={22} />
        </div>
        <span className="h-1 overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${s.text} 25%, transparent)` }}><span className="block h-full w-2/5" style={{ background: s.text }} /></span>
      </div>
    </div>
  );
}

export function GlassTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<GlassSettings>(DRAFT_KEY, () => {
    // An example page opens the tool with ?template=<slug>&look=<n>.
    const q = new URLSearchParams(location.search), page = glassPageBySlug(q.get('template'));
    return page ? (page.looks[Number(q.get('look'))] ?? page.looks[0]).set : readStored(DRAFT_KEY, isGlass) ?? PRESETS[0].set;
  }, isGlass, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [behind, setBehind] = useState<Behind>('sunset');
  const [picture, setPicture] = useState<LoadedImage | null>(null);
  const [format, setFormat] = useChosen(toolKey('glass', 'format'), oneOf(GLASS_FORMATS), 'css');
  const input = useRef<HTMLInputElement>(null);
  const update = (patch: Partial<GlassSettings>) => setSet((s) => ({ ...s, ...patch }));

  // Only ever shown on this page: the picture is read from its own address in the browser.
  const newest = useNewest();
  const take = useCallback(async (file: File) => {
    try {
      const loaded = await newest(loadImageFile(file));
      if (!loaded) return;
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      setBehind('own');
    } catch (e) { toast((e as Error).message); }
  }, [newest]);
  useImageDrop(take);

  const f = GLASS_FORMATS.find((x) => x.id === format)!;
  const code = useMemo(() => glassCode(set, format), [set, format]);
  const preset = PRESETS.find((p) => (Object.keys(p.set) as (keyof GlassSettings)[]).every((k) => k === 'darkBy' || p.set[k] === set[k]));
  const reads = { light: readingOf(set.light, set.fill), dark: readingOf(set.dark, set.fill) };
  const css = behind === 'own' && picture ? `center / cover url("${picture.url}")` : (BEHIND.find((b) => b.id === behind) ?? BEHIND[0]).css;

  const copyButton = (
    <button className={barIcon} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={() => { downloadText(code, `glass.${f.file}`, f.mime); toast(`Downloaded glass.${f.file}`); }}><Icon name="download" />Download</button>;

  const glassPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Glass</h2>
      <Group title="Start from"><Chips label="Start from" value={preset?.id ?? null} options={PRESETS} onChange={(id) => setSet((s) => ({ ...PRESETS.find((p) => p.id === id)!.set, darkBy: s.darkBy }))} /></Group>
      {DIALS.map(({ id, label, text }) => {
        const [a, b] = RANGES[id];
        return <Slider key={id} steps={b - a} label={label} value={(set[id] - a) / (b - a)} format={() => text(set[id])} defaultValue={(PRESETS[0].set[id] - a) / (b - a)} onChange={(v) => update({ [id]: Math.round(a + v * (b - a)) })} />;
      })}
      <ColourField label="Light mode" hex={set.light} onChange={(light) => update({ light })} />
      <ColourField label="Dark mode" hex={set.dark} onChange={(dark) => update({ dark })} />
    </div>
  );

  const textPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Text on it</h2>
      {(['light', 'dark'] as const).map((m) => (
        <Reads key={m} label={m === 'light' ? 'Light mode' : 'Dark mode'} ratio={reads[m].ratio}>
          <button className={btn} onClick={() => update({ fill: reads[m].need })}>Set the fill to {reads[m].need}%</button>
        </Reads>
      ))}
      <p className="text-xs text-muted-foreground">Measured over the worst thing that could be behind the glass, from black to white. 4.5:1 is the WCAG AA level for normal text.</p>
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={GLASS_FORMATS} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <Group title="Dark mode follows"><Chips label="Dark mode follows" value={set.darkBy} options={[{ id: 'system', label: 'The device' }, { id: 'class', label: 'A dark class' }]} onChange={(darkBy) => update({ darkBy })} /></Group>
      <CodeBlock label={f.label} code={code} />
      <InKit part="glass" what="this glass" />
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Frosted glass" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            {/* One line on a phone, where the glass needs the height: the pictures are swiped. */}
            <div className="flex items-center gap-2 lg:flex-wrap">
              <div className="max-lg:-m-1 max-lg:min-w-0 max-lg:overflow-x-auto max-lg:p-1 max-lg:[scrollbar-width:none] max-lg:*:w-max">
                <Chips label="Behind the glass" value={behind} onChange={setBehind} options={[...(picture ? [{ id: 'own' as const, label: 'Your picture' }] : []), ...BEHIND]} />
              </div>
              <button className={btn} onClick={() => input.current?.click()}><Icon name="image" /><span><span className="max-md:sr-only side:sr-only">{picture ? 'Change' : 'Try your'} </span><span className="inline-block max-md:first-letter:uppercase side:first-letter:uppercase">picture</span></span></button>
              <input ref={input} type="file" accept={IMAGE_ACCEPT} className="hidden" aria-label="Picture to put behind the glass" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) take(file); }} />
            </div>
            <div tabIndex={0} role="region" aria-label="Preview" className={`${samplePair} lg:grid-cols-1`}>
              <Sample set={set} dark={false} css={css} />
              <Sample set={set} dark css={css} />
            </div>
          </>
        }
        left={{ id: 'glass', label: 'Glass', node: glassPanel }}
        right={[{ id: 'text', label: 'Text', node: textPanel }, { id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
