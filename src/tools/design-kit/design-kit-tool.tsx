'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Chips, CodeBlock, Group, copyText, downloadText } from '@/components/tool-controls';
import { PRESETS as GLASS } from '@/tools/glass/glass';
import { framesOf } from '@/tools/shimmer/shimmer';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { zip } from '@/lib/files';
import { readStored } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { kitPageBySlug } from '@/data/kit-pages';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { PRESETS as MOTIONS } from '@/tools/easing/easing';
import { PRESETS as SHADOWS } from '@/tools/shadow/shadow';
import { COLOURS, DEFAULTS, DRAFT_KEY, LOADERS, RADIUS_MAX, SOUNDS, formatsOf, isKit, kitCode, kitFiles, kitOf, kitVars, loadOwn, type KitFormat, type KitSettings, type Own } from './kit';
import { Sample } from './sample';

const DARK = [{ id: 'system', label: 'System' }, { id: 'class', label: '.dark class' }] as const;

function Part({ title, tool, href, own, children }: { title: string; tool: string; href: string; own: boolean; children: ReactNode }) {
  return (
    <Group title={title}>
      {children}
      <p className="text-xs text-muted-foreground">
        {own ? 'Yours comes from ' : 'Make your own in '}
        {/* A plain link: the tool there reads its draft as it opens. */}
        <a href={href} className={`rounded text-foreground underline underline-offset-2 ${focusRing}`}>{tool}</a>.
      </p>
    </Group>
  );
}

export function DesignKitTool() {
  const [theme, setTheme] = useTheme();
  // An example page opens the tool with ?template=<slug>&look=<n>: its kit, on its file.
  const [asked] = useState(() => { const q = new URLSearchParams(location.search), page = kitPageBySlug(q.get('template')); return page && { page, look: page.looks[Number(q.get('look'))] ?? page.looks[0] }; });
  const [set, setSet, hist] = useDraft<KitSettings>(DRAFT_KEY, () => asked?.look.set ?? readStored(DRAFT_KEY, isKit) ?? DEFAULTS, isKit);
  const [own, setOwn] = useState<Own>(loadOwn);
  const [format, setFormat] = useState<KitFormat>(asked?.page.format ?? 'css');
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  // Changes made in another tab show here at once.
  useEffect(() => {
    const read = () => setOwn(loadOwn());
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, []);
  const update = (patch: Partial<KitSettings>) => setSet((s) => ({ ...s, ...patch }));

  const kit = useMemo(() => kitOf(set, own), [set, own]);
  const formats = formatsOf(kit), f = formats.find((x) => x.id === format) ?? formats[0];
  const code = useMemo(() => kitCode(kit, f.id), [kit, f.id]);
  const light = useMemo(() => kitVars(kit, false), [kit]), dark = useMemo(() => kitVars(kit, true), [kit]);
  const mine = <T extends { id: string; label: string }>(list: readonly T[]) => [{ id: 'own', label: 'Yours' }, ...list.map(({ id, label }) => ({ id, label }))];

  const downloadAll = () => {
    const enc = new TextEncoder();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zip(kitFiles(kit).map(([path, text]) => ({ path, data: enc.encode(text) }))));
    a.download = 'design-kit.zip';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Downloaded the kit: ${kitFiles(kit).length} files`);
  };
  const copyButton = (
    <button className={`${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0`} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={downloadAll}><Icon name="download" />Download all</button>;

  const partsPanel = (
    <div className="flex flex-col gap-6">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Parts</h2>
      <Part title="Colours" tool="Colour scales" href="/tools/color-scale" own={!!own.colour}><Chips label="Colours" value={set.colour} options={mine(COLOURS)} onChange={(colour) => update({ colour })} /></Part>
      <Part title="Shadows" tool="Shadows" href="/tools/shadow" own={!!own.shadow}><Chips label="Shadows" value={set.shadow} options={mine(SHADOWS)} onChange={(shadow) => update({ shadow })} /></Part>
      <Part title="Motion" tool="Easing" href="/tools/easing" own={!!own.motion}><Chips label="Motion" value={set.motion} options={mine(MOTIONS)} onChange={(motion) => update({ motion })} /></Part>
      <Part title="Loader" tool="Loaders" href="/tools/loader" own={!!own.loader}><Chips label="Loader" value={set.loader ?? 'own'} options={mine(LOADERS)} onChange={(loader) => update({ loader })} /></Part>
      <Part title="Sounds" tool="UI sounds" href="/tools/ui-sounds" own={!!own.sound}><Chips label="Sounds" value={set.sound ?? 'none'} options={[{ id: 'none', label: 'None' }, ...mine(SOUNDS)]} onChange={(sound) => update({ sound })} /></Part>
      <Part title="Glass" tool="Frosted glass" href="/tools/glass" own={!!own.glass}><Chips label="Glass" value={set.glass ?? 'none'} options={[{ id: 'none', label: 'None' }, ...mine(GLASS)]} onChange={(glass) => update({ glass })} /></Part>
      <Slider steps={RADIUS_MAX} label="Corners" value={set.radius / RADIUS_MAX} format={() => `${set.radius} px`} defaultValue={DEFAULTS.radius / RADIUS_MAX} onChange={(x) => update({ radius: Math.round(x * RADIUS_MAX) })} />
    </div>
  );
  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Dark mode"><Chips label="Dark mode" value={set.dark} options={DARK} onChange={(d) => update({ dark: d })} /></Group>
      <Group title="Format">
        <Chips label="Format" value={f.id} options={formats} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <CodeBlock label={f.label} code={code} />
      <button className={`${btn} self-start`} onClick={() => { downloadText(code, f.file, f.mime); toast(`Downloaded ${f.file}`); }}><Icon name="download" />{f.file}</button>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <style>{framesOf(kit.skeleton, 'kit-shimmer')}</style>
      <ToolHeader name="Design kit" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <div tabIndex={0} role="region" aria-label="Preview" className={`flex min-h-0 flex-1 gap-3 overflow-y-auto rounded-xl max-md:flex-col lg:flex-col xl:flex-row ${focusRing}`}>
            <Sample title="Light" vars={light} kit={kit} />
            <Sample title="Dark" vars={dark} kit={kit} />
          </div>
        }
        left={{ id: 'parts', label: 'Parts', node: partsPanel }}
        right={[{ id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
