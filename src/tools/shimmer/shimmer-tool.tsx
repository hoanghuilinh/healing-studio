'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Chips, CodeBlock, ColourField, Group, copyText, downloadText } from '@/components/tool-controls';
import { InKit, Reads } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { shimmerPageBySlug } from '@/data/shimmer-pages';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary } from '@/lib/ui';
import { barIcon, samplePair } from '@/lib/ui-tool';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { DRAFT_KEY, KINDS, PAGE, RANGES, SHIMMER_FORMATS, coloursOf, framesOf, imageOf, isShimmer, kindById, loopOf, readingOf, shimmerCode, type Dial, type ShimmerSettings } from './shimmer';

const secs = (v: number) => `${(v / 1000).toFixed(2)} s`;
const DIALS: { id: Dial; label: string; text: (v: number) => string }[] = [
  { id: 'strength', label: 'Brightness', text: (v) => `${v}%` },
  { id: 'width', label: 'Width', text: (v) => `${v}%` },
  { id: 'lean', label: 'Lean', text: (v) => `${v}°` },
  { id: 'ms', label: 'One pass', text: secs },
  { id: 'rest', label: 'Wait between', text: (v) => (v ? secs(v) : 'None') },
];

function Sample({ set, dark, paused }: { set: ShimmerSettings; dark: boolean; paused: boolean }) {
  const c = coloursOf(set, dark), mode = dark ? 'dark' : 'light';
  const light: CSSProperties = {
    backgroundImage: imageOf(set, c.base, c.light), backgroundSize: '400% 100%', backgroundRepeat: 'no-repeat',
    animation: `hs-shimmer ${loopOf(set)}ms linear infinite`, animationPlayState: paused ? 'paused' : 'running',
  };
  const shape = (className: string) => <span className={`block ${className}`} style={light} />;
  return (
    <section aria-label={dark ? 'Dark mode' : 'Light mode'} data-mode={mode} className="flex min-h-56 min-w-0 flex-col items-center justify-center rounded-xl border border-border p-5" style={{ background: PAGE[mode] }}>
      {set.kind === 'skeleton' ? (
        <div role="img" aria-label="A card while it loads" className="flex w-full max-w-md flex-col gap-4">
          <div className="flex items-center gap-3">{shape('size-11 shrink-0 rounded-full')}<div className="flex flex-1 flex-col gap-2">{shape('h-3.5 w-2/5 rounded')}{shape('h-3 w-1/4 rounded')}</div></div>
          {shape('h-20 w-full rounded-xl sm:h-28')}
          <div className="flex flex-col gap-2">{shape('h-3 w-full rounded')}{shape('h-3 w-11/12 rounded')}{shape('h-3 w-3/5 rounded')}</div>
        </div>
      ) : set.kind === 'text' ? (
        <div className="flex flex-col items-center gap-3 font-medium">
          <span className="text-3xl tracking-tight" style={{ ...light, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Thinking</span>
          <span className="text-sm" style={{ ...light, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Searching 12 files</span>
        </div>
      ) : (
        <span role="img" aria-label="A button: Start free trial" className="rounded-full px-6 py-3 text-[0.9375rem] font-semibold" style={{ ...light, color: c.label }}>Start free trial</span>
      )}
    </section>
  );
}

export function ShimmerTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<ShimmerSettings>(DRAFT_KEY, () => {
    // An example page opens the tool with ?template=<slug>&look=<n>.
    const q = new URLSearchParams(location.search), page = shimmerPageBySlug(q.get('template'));
    return page ? (page.looks[Number(q.get('look'))] ?? page.looks[0]).set : readStored(DRAFT_KEY, isShimmer) ?? KINDS[0].set;
  }, isShimmer, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [format, setFormat] = useChosen(toolKey('shimmer', 'format'), oneOf(SHIMMER_FORMATS), 'css');
  const update = (patch: Partial<ShimmerSettings>) => setSet((s) => ({ ...s, ...patch }));

  const kind = kindById(set.kind), f = SHIMMER_FORMATS.find((x) => x.id === format)!, file = `${kind.name}.${f.file}`;
  const code = useMemo(() => shimmerCode(set, format), [set, format]);
  const reads = { light: readingOf(set, false), dark: readingOf(set, true) };

  const copyButton = (
    <button className={barIcon} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={() => { downloadText(code, file, f.mime); toast(`Downloaded ${file}`); }}><Icon name="download" />Download</button>;

  const lightPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Shimmer</h2>
      <Group title="On">
        {/* Each kind has colours and a pace of its own. */}
        <Chips label="On" value={set.kind} options={KINDS} onChange={(id) => { if (id !== set.kind) setSet((s) => ({ ...kindById(id).set, darkBy: s.darkBy })); }} />
        <p className="text-xs text-muted-foreground">{kind.use}</p>
      </Group>
      <ColourField label="Light mode" hex={set.light} onChange={(light) => update({ light })} />
      <ColourField label="Dark mode" hex={set.dark} onChange={(dark) => update({ dark })} />
      {DIALS.map(({ id, label, text }) => {
        const [a, b, step] = RANGES[id];
        return <Slider key={id} steps={(b - a) / step} label={label} value={(set[id] - a) / (b - a)} format={() => text(set[id])} defaultValue={(kind.set[id] - a) / (b - a)} onChange={(v) => update({ [id]: a + Math.round((v * (b - a)) / step) * step })} />;
      })}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={SHIMMER_FORMATS} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <Group title="Dark mode follows"><Chips label="Dark mode follows" value={set.darkBy} options={[{ id: 'system', label: 'The device' }, { id: 'class', label: 'A dark class' }]} onChange={(darkBy) => update({ darkBy })} /></Group>
      <CodeBlock label={f.label} code={code} />
      {set.kind === 'skeleton' && <InKit what="this skeleton" />}
    </div>
  );

  const textPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Words</h2>
      {reads.light !== null && reads.dark !== null
        ? <><Reads label="Light mode" ratio={reads.light} /><Reads label="Dark mode" ratio={reads.dark} /><p className="text-xs text-muted-foreground">Measured with and without the light. 4.5:1 is the WCAG AA level for normal text.{set.kind === 'button' ? ' If it falls short, lower the brightness or take a darker color.' : ''}</p></>
        : <p className="text-sm text-muted-foreground">A skeleton has no words to read. Keep it faint: it should not draw more attention than what replaces it.</p>}
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <style>{framesOf(set, 'hs-shimmer')}</style>
      <ToolHeader name="Shimmer" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <button className={`${btn} self-start`} onClick={() => setPaused(!paused)}><Icon name={paused ? 'media-play' : 'media-pause'} />{paused ? 'Play' : 'Pause'}</button>
            <div tabIndex={0} role="region" aria-label="Preview" className={`${samplePair} lg:grid-cols-1`}>
              <Sample set={set} dark={false} paused={paused} />
              <Sample set={set} dark paused={paused} />
            </div>
          </>
        }
        left={{ id: 'shimmer', label: 'Shimmer', node: lightPanel }}
        right={[{ id: 'words', label: 'Words', node: textPanel }, { id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
