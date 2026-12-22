'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Slider as UiSlider } from '@/components/ui/slider';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Chips, CodeBlock, Group, InKit, copyText, downloadText } from '@/components/tool-controls';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { readStored } from '@/lib/storage';
import { canvasFamily, useCanvasFont } from '@/lib/text';
import { useTheme } from '@/lib/theme';
import { barIcon, btnPrimary, chip } from '@/lib/ui';
import { useImageDrop } from '@/lib/upload';
import { useDraft } from '@/state/draft';
import { TYPE_FORMATS, typeCode, type TypeFormat } from './export';
import { onDevice, openFont, type OpenedFont } from './font-file';
import { HEADING, ScalePanel, TextPanel, WatchPanel } from './panels';
import { LONG_WORD, adviceOf, rolesOf, sizeAt, sizeCss, stepsOf, type Step } from './scale';
import { DEFAULTS, DRAFT_KEY, FONTS, VIEWS, askedFor, cleanName, familyOf, fontOf, isSettings, type Kind, type Settings } from './settings';
import { AppPage, ArticlePage, Frame, LandingPage, SizesView, type Look } from './views';

const NARROWEST = 320, WIDEST = 1600;
const PAGES = { article: ArticlePage, landing: LandingPage, app: AppPage };
/** Where the name of a font of one's own is kept. */
const NAMES = { text: 'textName', heading: 'headingName' } as const satisfies Record<Kind, keyof Settings>;

/** How wide a word is in a font, for each pixel of its size. */
function wordWidth(word: string, family: string, weight: number): number {
  const g = document.createElement('canvas').getContext('2d');
  if (!g) return word.length * 0.55;
  g.font = `${weight} 100px ${family}`;
  return g.measureText(word).width / 100;
}

export function TypeScaleTool() {
  const [theme, setTheme] = useTheme();
  const [start] = useState(() => askedFor(location.hash));
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => ({ ...(readStored(DRAFT_KEY, isSettings) ?? DEFAULTS), ...start }), isSettings, true);
  const [format, setFormat] = useState<TypeFormat>('css');
  /** The screen on show: one of the two ends, wherever they are set, or a width between. */
  const [at, setAt] = useState<'small' | 'large' | number>(() => (matchMedia('(min-width: 1024px)').matches ? 'large' : 'small'));
  /** The files opened on this page, by the names they go by. None is closed: undo may bring it back. */
  const [opened, setOpened] = useState<ReadonlyMap<string, OpenedFont>>(new Map());
  const [dragging, setDragging] = useState(false);
  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));

  useEffect(() => {
    // A link has done its work once it is read: the address goes back to the tool's own.
    const clean = () => history.replaceState(null, '', location.pathname);
    if (askedFor(location.hash)) clean();
    const onHash = () => {
      const next = askedFor(location.hash);
      if (next) { clean(); setSet((s) => ({ ...s, ...next })); }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [setSet]);

  const takeFonts = async (kind: Kind, files: File[]) => {
    if (!files.length) return;
    try {
      const font = await openFont(files, opened), now = cleanName(set[NAMES[kind]]);
      // Another weight of the font on show: it keeps the name it was given.
      const name = opened.get(now)?.family === font.family ? now : font.name;
      setOpened((o) => new Map([...o].map(([n, f]) => [n, f.family === font.family ? font : f] as const)).set(name, font));
      update({ [kind]: 'own', [NAMES[kind]]: name });
      toast(`${name} is open`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That font could not be opened');
    }
  };
  /** A name typed over that of a file is a better name for it, unless this device has a font called that. */
  const nameFont = (kind: Kind, name: string) => {
    const file = opened.get(cleanName(set[NAMES[kind]])), next = cleanName(name);
    if (file && !opened.has(next) && !onDevice(next)) setOpened((o) => new Map(o).set(next, file));
    update({ [NAMES[kind]]: name });
  };
  useImageDrop((_, files) => takeFonts(set.heading === 'own' && set.text !== 'own' ? 'heading' : 'text', files), setDragging);

  const steps = useMemo(() => stepsOf(set), [set]), roles = rolesOf(set), f = TYPE_FORMATS.find((x) => x.id === format)!;
  const code = useMemo(() => typeCode(set, format), [set, format]);
  const width = at === 'small' ? set.small.width : at === 'large' ? set.large.width : at, widest = Math.max(WIDEST, set.large.width);
  const sizeOf = (x: Step) => sizeAt(set, x, width);
  /** What a font is called on this page: opened from a file, or Inter as the site has it. */
  const shownIn = (kind: Kind) => {
    const { id, name } = fontOf(set, kind), file = opened.get(name);
    return id === 'own' && file ? `"${file.family}", system-ui, sans-serif` : id === 'inter' ? FONTS[0].show : familyOf(set, kind);
  };
  const families = { text: shownIn('text'), heading: shownIn('heading') };
  const look: Look = (step, kind = 'text') => {
    const x = steps.find((s) => s.step === step)!;
    return { fontSize: sizeOf(x), lineHeight: x.leading, letterSpacing: `${x.tracking}em`, fontFamily: families[kind], fontWeight: kind === 'heading' ? set.weight : 400 };
  };
  // Measured again once the site's own font is here.
  const site = useCanvasFont(String(set.weight), LONG_WORD), plainFamily = families.heading === FONTS[0].show ? site?.family ?? canvasFamily() : families.heading;
  const wordEm = useMemo(() => wordWidth(LONG_WORD, plainFamily, set.weight), [plainFamily, set.weight]);
  const advice = useMemo(() => adviceOf(set, wordEm), [set, wordEm]);

  const copyButton = (
    <button className={barIcon} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={() => { downloadText(code, f.file, f.mime); toast(`Downloaded ${f.file}`); }}><Icon name="download" />Download</button>;

  const { view } = set, Page = view === 'sizes' ? null : PAGES[view];
  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={HEADING}>Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={TYPE_FORMATS} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <CodeBlock label={f.label} code={code} />
      <InKit part="type" what="this scale" rest="colours, shadows and motion" />
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Type scale" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <Chips label="Show" value={view} options={VIEWS} onChange={(view) => update({ view })} />
            {(set.fluid || Page) && (
              <div className="flex items-center gap-2 text-xs sm:gap-3">
                <button className={chip(at === 'small')} aria-pressed={at === 'small'} onClick={() => setAt('small')}>Phone</button>
                <UiSlider className="min-w-0 flex-1" min={NARROWEST} max={widest} step={5} largeStep={100} value={[width]} thumbLabel="Width of the screen" valueText={`${width} pixels`} onValueChange={(v) => setAt(Array.isArray(v) ? v[0] : (v as number))} />
                <button className={chip(at === 'large')} aria-pressed={at === 'large'} onClick={() => setAt('large')}>Large</button>
                <span className="w-14 flex-none text-right text-muted-foreground tabular-nums">{width} px</span>
              </div>
            )}
            {Page
              ? <Frame width={width} label={`${VIEWS.find((v) => v.id === view)!.label}, on a screen ${width} pixels wide`}><Page width={width} look={look} roles={roles} /></Frame>
              : <SizesView steps={steps} sizeOf={sizeOf} look={look} words={set.words} onCopy={(x) => copyText(sizeCss(set, x), `Value of ${x.name} copied`)} />}
          </>
        }
        left={{ id: 'scale', label: 'Scale', node: <ScalePanel set={set} onSet={update} /> }}
        right={[
          { id: 'text', label: 'Text', node: <TextPanel set={set} opened={opened} onSet={update} onName={nameFont} onFiles={takeFonts} /> },
          { id: 'check', label: 'Check', node: <WatchPanel advice={advice} /> },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      {dragging && <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">Drop a font to see it here</div>}
      <Toaster theme={theme} />
    </div>
  );
}
