'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Chips, CodeBlock, Group, copyText, downloadText } from '@/components/tool-controls';
import { InKit } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { easingPageBySlug } from '@/data/easing-pages';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary } from '@/lib/ui';
import { barIcon } from '@/lib/ui-tool';
import { CurveEditor } from './curve-editor';
import { BOUNCE_MAX, CURVES, EASING_FORMATS, MS_MAX, MS_MIN, PRESETS, ROLES, Y_MAX, Y_MIN, easingCode, easingCss, isMotionSet, lengthOf, type Curve, type Motion, type MotionSet, type RoleId } from './easing';
import { Samples } from './samples';

const DRAFT_KEY = toolKey('easing', 'draft');
const KINDS = [{ id: 'curve', label: 'Curve' }, { id: 'spring', label: 'Spring' }] as const;
const SPEEDS = [{ id: '1', label: 'Full speed' }, { id: '0.25', label: 'Slow' }] as const;
const HANDLES = ['First handle, time', 'First handle, progress', 'Second handle, time', 'Second handle, progress'];
const PAUSE = 700;

export function EasingTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<MotionSet>(DRAFT_KEY, () => {
    // An example page opens the tool with ?template=<slug>&look=<n>.
    const q = new URLSearchParams(location.search), page = easingPageBySlug(q.get('template'));
    return page ? (page.looks[Number(q.get('look'))] ?? page.looks[0]).set : readStored(DRAFT_KEY, isMotionSet) ?? PRESETS[0].set;
  }, isMotionSet, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [role, setRole] = useState<RoleId>('enter');
  const [format, setFormat] = useChosen(toolKey('easing', 'format'), oneOf(EASING_FORMATS), 'css');
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [speed, setSpeed] = useState<'1' | '0.25'>('1');
  const [open, setOpen] = useState(true);

  // Everything opens, rests, closes, rests. Paused, it stays open.
  const longest = Math.max(...ROLES.map((r) => lengthOf(set[r.id])));
  useEffect(() => {
    if (!playing && open) return;
    const t = setTimeout(() => setOpen((o) => !o), longest / Number(speed) + PAUSE);
    return () => clearTimeout(t);
  }, [playing, open, longest, speed]);

  const m = set[role], info = ROLES.find((r) => r.id === role)!;
  const update = (patch: Partial<Motion>) => setSet((s) => ({ ...s, [role]: { ...s[role], ...patch } }));
  const f = EASING_FORMATS.find((x) => x.id === format)!;
  const code = useMemo(() => easingCode(set, format), [set, format]);
  const preset = PRESETS.find((p) => JSON.stringify(p.set) === JSON.stringify(set));
  const shape = CURVES.find((c) => c.curve.every((x, i) => x === m.curve[i]));

  const copyButton = (
    <button className={barIcon} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={() => { downloadText(code, `motion.${f.file}`, f.mime); toast(`Downloaded motion as ${f.label}`); }}><Icon name="download" />Download</button>;

  const motionPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Motion</h2>
      <Group title="Start from"><Chips label="Start from" value={preset?.id ?? null} options={PRESETS} onChange={(id) => setSet(PRESETS.find((p) => p.id === id)!.set)} /></Group>
      <Group title="Edit">
        <Chips label="Edit" value={role} options={ROLES} onChange={setRole} />
        <p className="text-xs text-muted-foreground">{info.use}.</p>
      </Group>
      <CurveEditor motion={m} label={info.label} onCurve={(curve) => update({ curve })} />
      <Group title="Type"><Chips label="Type" value={m.kind} options={KINDS} onChange={(kind) => update({ kind })} /></Group>
      <Slider steps={(MS_MAX - MS_MIN) / 10} label="Duration" value={(m.ms - MS_MIN) / (MS_MAX - MS_MIN)} format={() => `${m.ms} ms`} onChange={(v) => update({ ms: Math.round((MS_MIN + v * (MS_MAX - MS_MIN)) / 10) * 10 })} />
      {m.kind === 'spring' ? (
        <>
          <Slider steps={Math.round(BOUNCE_MAX * 100)} label="Bounce" value={m.bounce / BOUNCE_MAX} format={() => `${Math.round(m.bounce * 100)}%`} onChange={(v) => update({ bounce: +(v * BOUNCE_MAX).toFixed(2) })} />
          <p className="text-xs text-muted-foreground">Duration is how long the spring feels. It comes fully to rest after {lengthOf(m)} ms.</p>
        </>
      ) : (
        <>
          <Group title="Shape"><Chips label="Shape" value={shape?.id ?? null} options={CURVES} onChange={(id) => update({ curve: [...CURVES.find((c) => c.id === id)!.curve] })} /></Group>
          {m.curve.map((v, i) => {
            const [a, b] = i % 2 ? [Y_MIN, Y_MAX] : [0, 1];
            return <Slider key={i} steps={Math.round((b - a) * 100)} label={HANDLES[i]} value={(v - a) / (b - a)} format={() => v.toFixed(2)} onChange={(x) => { const c = [...m.curve] as Curve; c[i] = +(a + x * (b - a)).toFixed(2); update({ curve: c }); }} />;
          })}
        </>
      )}
    </div>
  );

  const slowExit = lengthOf(set.exit) > lengthOf(set.enter);
  const valuesPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Values</h2>
      <ul className="flex flex-col gap-3 text-sm">
        {ROLES.map((r) => {
          const css = easingCss(set[r.id]);
          return (
            <li key={r.id} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2"><span className="font-medium">{r.label}</span><span className="text-xs text-muted-foreground tabular-nums">{lengthOf(set[r.id])} ms</span></p>
                <p translate="no" className="mt-0.5 truncate font-mono text-xs text-muted-foreground" title={css}>{css}</p>
              </div>
              <button className={`${btn} size-9 flex-none justify-center px-0`} aria-label={`Copy ${r.label} easing`} title="Copy" onClick={() => copyText(css, `${r.label} easing copied`)}><Icon name="copy" /></button>
            </li>
          );
        })}
      </ul>
      {slowExit && <p className="text-xs text-muted-foreground">Exit is longer than Enter. People are already done with what is leaving: a shorter exit feels faster.</p>}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={EASING_FORMATS} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <CodeBlock label={f.label} code={code} />
      <InKit part="motion" what="this motion" rest="colors, type and shadows" />
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Easing" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button className={btn} onClick={() => setPlaying((p) => !p)}><Icon name={playing ? 'media-pause' : 'media-play'} />{playing ? 'Pause' : 'Play'}</button>
              <Chips label="Speed" value={speed} options={SPEEDS} onChange={setSpeed} />
            </div>
            <Samples set={set} open={open} speed={Number(speed)} />
          </>
        }
        left={{ id: 'motion', label: 'Motion', node: motionPanel }}
        right={[{ id: 'values', label: 'Values', node: valuesPanel }, { id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
