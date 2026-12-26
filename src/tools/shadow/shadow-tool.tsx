'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Check, Chips, CodeBlock, ColourField, Group, copyText, downloadText } from '@/components/tool-controls';
import { InKit } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { shadowPageBySlug } from '@/data/shadow-pages';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { btnPrimary, focusRing } from '@/lib/ui';
import { barIcon } from '@/lib/ui-tool';
import { LEVELS, PRESETS, RANGES, SHADOW_FORMATS, isShadow, layersOf, shadowCode, shadowCss, type Dial, type ShadowSettings } from './shadow';

const DRAFT_KEY = toolKey('shadow', 'draft');
const LAYERS = [{ id: '1', label: '1' }, { id: '2', label: '2' }, { id: '3', label: '3' }, { id: '4', label: '4' }] as const;
const DIALS: { id: Dial; label: string; text: (v: number) => string }[] = [
  { id: 'light', label: 'Light', text: (v) => (Math.abs(v) < 1 ? 'From above' : `${Math.abs(Math.round(v))}° ${v < 0 ? 'left' : 'right'}`) },
  { id: 'lift', label: 'Distance', text: (v) => `${v.toFixed(1)} px` },
  { id: 'growth', label: 'Step between levels', text: (v) => `${v.toFixed(2)}×` },
  { id: 'softness', label: 'Softness', text: (v) => `${v.toFixed(1)}×` },
  { id: 'strength', label: 'Strength', text: (v) => `${Math.round(v * 100)}%` },
];
const GROUNDS = [
  { id: 'light', title: 'Light', dark: false, page: '#F6F6F7', card: '#FFFFFF', text: '#18181B', quiet: '#5B5B66', fill: '#EDEDF0' },
  { id: 'dark', title: 'Dark', dark: true, page: '#18181B', card: '#27272A', text: '#F4F4F5', quiet: '#B4B4BD', fill: '#3A3A40' },
] as const;
type Ground = (typeof GROUNDS)[number];

/** Each shadow where it belongs: a dialog over a menu over cards. */
function Interface({ g, css }: { g: Ground; css: (level: number) => string }) {
  const card = { background: g.card };
  return (
    <div role="img" aria-label={`Sample interface, ${g.title.toLowerCase()}`} className="grid flex-1 content-center gap-5 text-[0.8125rem] sm:grid-cols-2 lg:gap-7" style={{ color: g.text }}>
      <div className="flex flex-col gap-2.5 rounded-xl p-4" style={{ ...card, boxShadow: css(1) }}>
        <span className="font-semibold">Weekly report</span>
        <span style={{ color: g.quiet }}>12 pages, ready to read</span>
        <span className="flex flex-wrap gap-2 pt-1">
          <span className="rounded-md px-3 py-1.5 font-medium" style={{ ...card, boxShadow: css(0) }}>Open</span>
          <span className="rounded-md px-3 py-1.5 font-medium" style={{ ...card, boxShadow: css(0) }}>Share</span>
        </span>
      </div>
      <div className="flex flex-col rounded-lg p-1.5" style={{ ...card, boxShadow: css(3) }}>
        <span className="rounded-md px-3 py-2" style={{ background: g.fill }}>Rename</span>
        <span className="px-3 py-2">Duplicate</span>
        <span className="px-3 py-2">Move to folder</span>
      </div>
      <div className="flex flex-col gap-2.5 rounded-2xl p-5 sm:col-span-2" style={{ ...card, boxShadow: css(4) }}>
        <span className="text-[0.9375rem] font-semibold">Delete this report?</span>
        <span style={{ color: g.quiet }}>You can bring it back for 30 days.</span>
        <span className="flex justify-end gap-2 pt-1">
          <span className="rounded-md px-3 py-1.5 font-medium" style={{ background: g.fill }}>Keep it</span>
          <span className="rounded-md px-3 py-1.5 font-medium" style={{ background: g.text, color: g.card }}>Delete</span>
        </span>
      </div>
    </div>
  );
}

export function ShadowTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<ShadowSettings>(DRAFT_KEY, () => {
    // An example page opens the tool with ?template=<slug>&look=<n>.
    const q = new URLSearchParams(location.search), page = shadowPageBySlug(q.get('template'));
    return page ? (page.looks[Number(q.get('look'))] ?? page.looks[0]).set : readStored(DRAFT_KEY, isShadow) ?? PRESETS[0].set;
  }, isShadow, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [view, setView] = useState<'scale' | 'ui'>('scale');
  const [format, setFormat] = useChosen(toolKey('shadow', 'format'), oneOf(SHADOW_FORMATS), 'css');
  const update = (patch: Partial<ShadowSettings>) => setSet((s) => ({ ...s, ...patch }));

  const f = SHADOW_FORMATS.find((x) => x.id === format)!;
  const code = useMemo(() => shadowCode(set, format), [set, format]);
  const preset = PRESETS.find((p) => (Object.keys(p.set) as (keyof ShadowSettings)[]).every((k) => p.set[k] === set[k]));

  const copyButton = (
    <button className={barIcon} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={() => { downloadText(code, `shadows.${f.file}`, f.mime); toast(`Downloaded shadows as ${f.label}`); }}><Icon name="download" />Download</button>;

  const shadowPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Shadow</h2>
      <Group title="Start from"><Chips label="Start from" value={preset?.id ?? null} options={PRESETS} onChange={(id) => setSet({ ...PRESETS.find((p) => p.id === id)!.set })} /></Group>
      {DIALS.map(({ id, label, text }) => {
        const [a, b] = RANGES[id];
        return <Slider key={id} steps={id === 'light' ? b - a : 100} label={label} value={(set[id] - a) / (b - a)} format={() => text(set[id])} defaultValue={(PRESETS[0].set[id] - a) / (b - a)}
          onChange={(v) => update({ [id]: Math.min(b, Math.max(a, +(a + v * (b - a)).toFixed(id === 'light' ? 0 : 3))) })} />;
      })}
      <Group title="Layers"><Chips label="Layers" value={String(set.layers) as '1'} options={LAYERS} onChange={(v) => update({ layers: Number(v) })} /></Group>
      <ColourField label="Shadow" hex={set.tint} onChange={(tint) => update({ tint })} />
      <Check checked={set.edge} onChange={(edge) => update({ edge })} title="Hairline edge">A thin line around each surface, part of the shadow. Use it in place of a border.</Check>
    </div>
  );

  const levelsPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Levels</h2>
      <table className="w-full text-sm">
        <caption className="sr-only">What each level is for</caption>
        <thead className="sr-only"><tr><th scope="col">Level</th><th scope="col">Use it for</th><th scope="col">Falls</th></tr></thead>
        <tbody>
          {LEVELS.map((l, i) => {
            const last = layersOf(set, i, false).at(-1)!;
            return (
              <tr key={l.id}>
                <th scope="row" className="py-1.5 pr-3 text-left font-medium">{l.id}</th>
                <td className="py-1.5 pr-2">{l.use}</td>
                <td className="py-1.5 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">{Math.hypot(last.x, last.y).toFixed(1)} px</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={SHADOW_FORMATS} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <CodeBlock label={f.label} code={code} />
      <InKit part="shadow" what="these shadows" rest="colors, type and motion" />
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Shadows" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <Chips label="View" value={view} onChange={setView} options={[{ id: 'scale', label: 'Levels' }, { id: 'ui', label: 'In an interface' }]} />
            <div tabIndex={0} role="region" aria-label="Preview" className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl ${focusRing}`}>
              {GROUNDS.map((g) => (
                <section key={g.id} aria-label={`${g.title} mode`} className="flex flex-1 flex-col gap-2 rounded-xl p-4 lg:p-6" style={{ background: g.page, color: g.text }}>
                  <p className="text-xs" style={{ color: g.quiet }}>{g.title}</p>
                  {view === 'ui' ? <Interface g={g} css={(i) => shadowCss(set, i, g.dark)} /> : (
                    <div className="grid flex-1 grid-cols-5 items-center gap-3 sm:gap-6 side:gap-3 lg:gap-8">
                      {LEVELS.map((l, i) => (
                        <button key={l.id} className={`flex aspect-square max-h-36 w-full items-end justify-center rounded-xl pb-2 text-sm font-medium sm:pb-3 side:pb-2 ${focusRing}`} style={{ background: g.card, boxShadow: shadowCss(set, i, g.dark) }}
                          title={`Copy shadow ${l.id}`} onClick={() => copyText(`box-shadow: ${shadowCss(set, i, g.dark)};`, `Shadow ${l.id}, ${g.title.toLowerCase()}, copied`)}>
                          <span className="sr-only">Copy the {g.title.toLowerCase()} shadow </span>{l.id}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          </>
        }
        left={{ id: 'shadow', label: 'Shadow', node: shadowPanel }}
        right={[{ id: 'levels', label: 'Levels', node: levelsPanel }, { id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
