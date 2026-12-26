'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Chips, CodeBlock, ColourField, Group, copyText, downloadText } from '@/components/tool-controls';
import { PRESETS as GLASS } from '@/tools/glass/glass';
import { framesOf } from '@/tools/shimmer/shimmer';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { zip } from '@/lib/files';
import { keepTrying } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { KIT_LOOKS } from '@/data/kit-looks';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { barIcon, samplePair } from '@/lib/ui-tool';
import { saveBlob } from '@/lib/save';
import { PRESETS as MOTIONS } from '@/tools/easing/easing';
import { PRESETS as SHADOWS } from '@/tools/shadow/shadow';
import { onDevice } from '@/tools/type-scale/font-file';
import { fontOf } from '@/tools/type-scale/settings';
import { COLOURS, DEFAULTS, DRAFT_KEY, KIT_FORMATS, LOADERS, RADIUS_MAX, SIZES, SOUNDS, STARTS, formatsOf, isHex, isKit, kitOf, kitVars, loadOwn, settled, type KitFormat, type KitSettings, type Own } from './kit';
import { buttonNote } from './note';
import { Sample } from './sample';

/** What may come from another tool. */
const PARTS = ['colour', 'type', 'shadow', 'motion', 'loader', 'sound', 'glass'] as const satisfies readonly (keyof KitSettings)[];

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
  // An example page opens the tool with ?template=<slug>&look=<n>: its kit, on its file, with what was
  // chosen there as &colour=3A5BFF and &corners=10. Another tool opens it with ?yours=<part>: the person's
  // own work there, in the kit they have. The colour converter sends its colour alone.
  const [asked] = useState(() => {
    const q = new URLSearchParams(location.search), page = Object.entries(KIT_LOOKS).find(([slug]) => slug === q.get('template'))?.[1], colour = `#${q.get('colour')?.toUpperCase()}`, corners = Number(q.get('corners') || NaN);
    return {
      page, look: page && (page.looks[Number(q.get('look'))] ?? page.looks[0]), yours: PARTS.find((p) => p === q.get('yours')),
      typed: { ...(isHex(colour) && { colour }), ...(Number.isInteger(corners) && corners >= 0 && corners <= RADIUS_MAX && { radius: corners }) },
    };
  });
  const [set, setSet, hist] = useDraft<KitSettings>(DRAFT_KEY, () => ({ ...(asked.look?.set ?? readStored(DRAFT_KEY, isKit) ?? DEFAULTS), ...(asked.yours && { [asked.yours]: 'own' }), ...asked.typed }), isKit);
  // Who comes from a tool without having changed anything there still gets what they saw.
  const [ownNow] = useState(() => () => { const mine = loadOwn(), { yours } = asked; return yours && !mine[yours] ? { ...mine, [yours]: STARTS[yours] } : mine; });
  const [own, setOwn] = useState<Own>(ownNow);
  const [format, setFormat] = useChosen<KitFormat>(toolKey('design-kit', 'format'), oneOf(KIT_FORMATS), 'css', asked.page?.format);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  // Changes made in another tab show here at once.
  useEffect(() => {
    const read = () => setOwn(ownNow());
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, [ownNow]);
  const update = (patch: Partial<KitSettings>) => setSet((s) => ({ ...s, ...patch }));

  const kit = useMemo(() => kitOf(set, own), [set, own]), now = settled(set, own);
  const formats = formatsOf(kit), f = formats.find((x) => x.id === format) ?? formats[0];
  const [write, setWrite] = useState<typeof import('./files') | null>(null);
  useEffect(() => {
    let here = true;
    keepTrying(() => import('./files'), () => here).then((files) => { if (here && files) setWrite(files); });
    return () => { here = false; };
  }, []);
  /** Empty for the moment before what writes the files is there. */
  const code = useMemo(() => write?.kitCode(kit, f.id) ?? '', [write, kit, f.id]);
  /** A font of the person's own that this device does not have. Files opened in Type scale are not kept. */
  const missing = useMemo(() => kit.type && (['text', 'heading'] as const).map((k) => fontOf(kit.type!, k)).find((f) => f.id === 'own' && f.name && !onDevice(f.name))?.name, [kit.type]);
  /** One library has main buttons of its own in dark mode, and the sample shows them. */
  const theirs = f.id === 'mantine' && write;
  const light = useMemo(() => kitVars(kit, false), [kit]), dark = useMemo(() => (theirs ? theirs.shownVars(kit, true, 'mantine') : kitVars(kit, true)), [kit, theirs]);
  /** What there is to choose from: the person's own first, once they have made it. */
  const mine = <T extends { id: string; label: string }>(made: unknown, list: readonly T[]) => [...(made ? [{ id: 'own', label: 'Yours' }] : []), ...list.map(({ id, label }) => ({ id, label }))];
  const main = COLOURS.some((c) => c.id === now.colour) ? light['--primary'] : kit.colour.colours[0].hex;

  const downloadAll = () => {
    const enc = new TextEncoder(), files = write!.kitFiles(kit);
    saveBlob(zip(files.map(([path, text]) => ({ path, data: enc.encode(text) }))), 'design-kit.zip');
    toast(`Downloaded the kit: ${files.length} files`);
  };
  const copyButton = (
    <button className={barIcon} {...off(!write)} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} {...off(!write)} onClick={downloadAll}><Icon name="download" />Download all</button>;

  const partsPanel = (
    <div className="flex flex-col gap-6">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Parts</h2>
      <Part title="Colors" tool="Color scales" href="/tools/color-scale" own={!!own.colour}>
        <ColourField label="Main" hex={main} onChange={(colour) => update({ colour })} />
        <p className="text-xs text-muted-foreground">{buttonNote(main, light, dark)}</p>
        <Chips label="Colors" value={now.colour} options={mine(own.colour, COLOURS)} onChange={(colour) => update({ colour })} />
      </Part>
      <Part title="Type" tool="Type scale" href="/tools/type-scale" own={!!own.type}>
        <Chips label="Type" value={now.type ?? 'none'} options={[{ id: 'none', label: 'None' }, ...mine(own.type, SIZES)]} onChange={(type) => update({ type })} />
        {missing && <p className="text-xs text-muted-foreground">“{missing}” is not on this device, so the sample shows another font. Your files name it.</p>}
      </Part>
      <Part title="Shadows" tool="Shadows" href="/tools/shadow" own={!!own.shadow}><Chips label="Shadows" value={now.shadow} options={mine(own.shadow, SHADOWS)} onChange={(shadow) => update({ shadow })} /></Part>
      <Part title="Motion" tool="Easing" href="/tools/easing" own={!!own.motion}><Chips label="Motion" value={now.motion} options={mine(own.motion, MOTIONS)} onChange={(motion) => update({ motion })} /></Part>
      <Part title="Loader" tool="Loaders" href="/tools/loader" own={!!own.loader}><Chips label="Loader" value={now.loader!} options={mine(own.loader, LOADERS)} onChange={(loader) => update({ loader })} /></Part>
      <Part title="Sounds" tool="UI sounds" href="/tools/ui-sounds" own={!!own.sound}><Chips label="Sounds" value={now.sound ?? 'none'} options={[{ id: 'none', label: 'None' }, ...mine(own.sound, SOUNDS)]} onChange={(sound) => update({ sound })} /></Part>
      <Part title="Glass" tool="Frosted glass" href="/tools/glass" own={!!own.glass}><Chips label="Glass" value={now.glass ?? 'none'} options={[{ id: 'none', label: 'None' }, ...mine(own.glass, GLASS)]} onChange={(glass) => update({ glass })} /></Part>
      <Slider steps={RADIUS_MAX} label="Corners" value={set.radius / RADIUS_MAX} format={() => `${set.radius} px`} defaultValue={DEFAULTS.radius / RADIUS_MAX} onChange={(x) => update({ radius: Math.round(x * RADIUS_MAX) })} />
    </div>
  );
  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Dark mode"><Chips label="Dark mode" value={set.dark} options={[{ id: 'system', label: 'System' }, { id: 'class', label: f.dark ?? '.dark class' }]} onChange={(d) => update({ dark: d })} /></Group>
      <Group title="Format">
        <Chips label="Format" value={f.id} options={formats} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      {write ? <CodeBlock label={f.label} code={code} /> : <div className="h-64 rounded-lg bg-muted" />}
      <button className={`${btn} self-start`} {...off(!write)} onClick={() => { downloadText(code, f.file, f.mime); toast(`Downloaded ${f.file}`); }}><Icon name="download" />{f.file}</button>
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
          <div tabIndex={0} role="region" aria-label="Preview" className={`${samplePair} lg:grid-cols-1 xl:grid-cols-2`}>
            <Sample title="Light" vars={light} kit={kit} />
            <Sample title="Dark" vars={dark} kit={kit} />
          </div>
        }
        left={{ id: 'parts', label: 'Parts', node: partsPanel }}
        right={[{ id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
