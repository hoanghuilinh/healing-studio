'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Slider as UiSlider } from '@/components/ui/slider';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Check, Chips, CodeBlock, Group, copyText, downloadText } from '@/components/tool-controls';
import { InKit } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { ShareButton } from '@/components/share-button';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { dropPassedText, passedText } from '@/lib/pass-text';
import { say } from '@/lib/say';
import { canvasBlob, saveBlob } from '@/lib/save';
import { readStored, toolKey } from '@/lib/storage';
import { canvasFamily, useCanvasFont } from '@/lib/text';
import { readText } from '@/lib/text-file';
import { useTheme } from '@/lib/theme';
import { btnPrimary, chip } from '@/lib/ui';
import { barIcon } from '@/lib/ui-tool';
import { ONLY_LINK, isLink, useImageDrop } from '@/lib/drop';
import { oneOf, useChosen } from '@/state/chosen';
import { isTyping, useDraft } from '@/state/draft';
import { TYPE_FORMATS, typeCode, type TypeFormat } from './export';
import { FileView } from './file-view';
import { isFontFile, onDevice, openFont, type OpenedFont } from './font-file';
import { HEADING, ScalePanel, TextPanel, WatchPanel } from './panels';
import type { Tone } from './picture';
import { NOT_DRAWN, PicturePanel, makePicture } from './picture-panel';
import { LONG_WORD, adviceOf, rolesOf, sizeAt, sizeCss, stepsOf, type Step } from './scale';
import { DEFAULTS, DRAFT_KEY, FONTS, VIEWS, askedFor, cleanName, familyOf, fontOf, isSettings, type Kind, type Settings } from './settings';
import { fileName, isJson, nearestScale, onScale, readSizes } from './stylesheet';
import { AppPage, ArticlePage, Frame, LandingPage, SizesView, type Look } from './views';

const NARROWEST = 320, WIDEST = 1600;
const PAGES = { article: ArticlePage, landing: LandingPage, app: AppPage };
/** The last view is for sizes of one's own. It is not part of the settings, as the file is not kept. */
const OWN = { id: 'css', label: 'Your CSS' } as const, MAX_FILE = 5 * 1024 * 1024;
const YOURS = { id: 'file', label: 'Your file' } as const;
const PICTURE = { id: 'picture', label: 'Picture', file: 'type-scale.png', mime: 'image/png', note: 'Every size with its name and your words, for a document, a review or a post.' } as const;
type Format = TypeFormat | 'file' | 'picture';
const isChoice = oneOf<Format>([...TYPE_FORMATS, PICTURE]);
/** As much of a long file as is worth showing. */
const SHOWN = 40_000;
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
  /** The screen on show: one of the two ends, wherever they are set, or a width between. */
  const [at, setAt] = useState<'small' | 'large' | number>(() => (matchMedia('(min-width: 1024px)').matches ? 'large' : 'small'));
  /** The files opened on this page, by the names they go by. None is closed: undo may bring it back. */
  const [opened, setOpened] = useState<ReadonlyMap<string, OpenedFont>>(new Map());
  const [dragging, setDragging] = useState(false), [busy, setBusy] = useState(false);
  // The text of a file is a file of the person: it is not kept. A page about type may have passed one on.
  const [source, setSource] = useState<{ text: string; name?: string }>(() => ({ text: passedText() ?? '' }));
  const [ownView, setOwnView] = useState(() => source.text !== '' || location.hash === '#css'), [names, setNames] = useState(true);
  const [chosen, choose] = useChosen<Format>(toolKey('type-scale', 'format'), isChoice, 'css'), [yours, setYours] = useState(source.text !== ''), [tone, setTone] = useState<Tone>('light');
  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));

  useEffect(() => {
    // A link has done its work once it is read: the address goes back to the tool's own.
    const clean = () => history.replaceState(null, '', location.pathname);
    dropPassedText();
    if (askedFor(location.hash) || location.hash === '#css') clean();
    const onHash = () => {
      const next = askedFor(location.hash);
      if (next) { clean(); setSet((s) => ({ ...s, ...next })); } else if (location.hash === '#css') { clean(); setOwnView(true); }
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
      say(`${name} is open`);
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
  const takeText = (text: string, name?: string) => {
    setSource(text ? { text, name } : { text });
    setYours(text !== '' && (yours || !source.text));
    if (text) setOwnView(true);
  };
  const openFile = async (file: File) => {
    if (isLink(file)) { toast(ONLY_LINK); return; }
    if (file.size > MAX_FILE) { toast('This file is too large. The limit is 5 MB.'); return; }
    const text = await readText(file).catch(() => '\0');
    if (text.includes('\0')) toast('This is not a text file. Open a stylesheet, a component or design tokens.');
    else takeText(text, file.name);
  };
  useImageDrop((file, files) => {
    const fonts = files.filter(isFontFile);
    if (fonts.length) takeFonts(set.heading === 'own' && set.text !== 'own' ? 'heading' : 'text', fonts); else openFile(file);
  }, setDragging);
  // CSS pasted anywhere but in a field.
  const pasteRef = useRef(takeText);
  useEffect(() => { pasteRef.current = takeText; });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData('text');
      if (text && !isTyping(e.target) && readSizes(text).sizes.length) { e.preventDefault(); pasteRef.current(text); }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);

  const steps = useMemo(() => stepsOf(set), [set]), roles = rolesOf(set);
  const late = useDeferredValue(source.text), lateSet = useDeferredValue(set);
  const { reading, fit, json, called } = useMemo(() => { const found = readSizes(late); return { reading: found, fit: nearestScale(found), json: isJson(late), called: fileName(late) }; }, [late]);
  const isFit = !!fit && !set.fluid && set.whole && set.small.base === fit.base && set.small.ratio === fit.ratio && set.up === fit.up && set.down === fit.down;
  const hasFile = reading.sizes.length > 0, as = yours && hasFile ? 'file' : chosen;
  const f = as === 'file' ? { ...YOURS, file: source.name ?? called, mime: 'text/plain', note: 'Your file with every size from the scale. Line heights stay as they are, and so do em and %.' } : as === 'picture' ? PICTURE : TYPE_FORMATS.find((x) => x.id === as)!;
  const code = useMemo(() => (as === 'picture' ? '' : as === 'file' ? onScale(late, lateSet, names) : typeCode(lateSet, as)), [as, late, lateSet, names]);
  /** Not a moment behind what is on the page, as the one on show may be. */
  const whole = () => (as === 'picture' ? '' : as === 'file' ? onScale(source.text, set, names) : typeCode(set, as));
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

  const what = as === 'picture' ? 'picture' : f.label, png = async () => canvasBlob((await makePicture(set, families, tone)).canvas);
  /** What draws the picture may still be on its way. */
  const drawing = async (what: () => Promise<void>) => {
    setBusy(true);
    try { await what(); } catch (e) { toast(whyFailed(e, NOT_DRAWN)); } finally { setBusy(false); }
  };
  const copy = () => (as === 'picture' ? drawing(() => copyPicture(png(), 'Picture copied')) : copyText(whole(), `${f.label} copied`));
  const download = () => {
    const saved = () => toast(`Downloaded ${f.file}`);
    if (as === 'picture') void drawing(async () => { saveBlob(await png(), f.file); saved(); }); else { downloadText(whole(), f.file, f.mime); saved(); }
  };
  const copyButton = (as !== 'picture' || canCopyPicture) && (
    <button className={barIcon} onClick={copy} {...off(busy)} aria-label={`Copy ${what}`} title={`Copy ${what}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const shareButton = as === 'picture' && <ShareButton label="Share picture" disabled={busy} make={async () => [{ blob: await png(), name: f.file }]} />;
  const downloadButton = <button className={btnPrimary} onClick={download} {...off(busy)}><Icon name="download" />{busy ? 'Drawing' : 'Download'}</button>;

  const { view } = set, Page = view === 'sizes' || ownView ? null : PAGES[view];
  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={HEADING}>Export</h2>
      <Group title="Format">
        <Chips<Format> label="Format" value={as} options={[...(hasFile ? [YOURS] : []), ...TYPE_FORMATS, PICTURE]} onChange={(f) => { setYours(f === 'file'); if (f !== 'file') choose(f); }} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      {as === 'file' && !json && <Check checked={names} onChange={setNames} title="Names, not numbers">Write var(--text-lg) for a size, or the variable you have for it already.</Check>}
      {as === 'picture' ? <PicturePanel set={set} families={families} tone={tone} onTone={setTone} />
        : <CodeBlock label={f.label} code={code.length > SHOWN ? `${code.slice(0, code.lastIndexOf('\n', SHOWN) + 1 || SHOWN)}…` : code} />}
      {code.length > SHOWN && <p className="text-xs text-muted-foreground">This is the beginning. Copy or download it to get all of it.</p>}
      <InKit part="type" what="this scale" rest="colors, shadows and motion" />
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Type scale" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <Chips<Settings['view'] | 'css'> label="Show" value={ownView ? 'css' : view} options={[...VIEWS, OWN]} onChange={(id) => { setOwnView(id === 'css'); if (id !== 'css') update({ view: id }); }} />
            {!ownView && (set.fluid || Page) && (
              <div className="flex items-center gap-2 text-xs sm:gap-3">
                <button className={chip(at === 'small')} aria-pressed={at === 'small'} onClick={() => setAt('small')}>Phone</button>
                <UiSlider className="min-w-0 flex-1" min={NARROWEST} max={widest} step={5} largeStep={100} value={[width]} thumbLabel="Width of the screen" valueText={`${width} pixels`} onValueChange={(v) => setAt(Array.isArray(v) ? v[0] : (v as number))} />
                <button className={chip(at === 'large')} aria-pressed={at === 'large'} onClick={() => setAt('large')}>Large</button>
                <span className="w-14 flex-none text-right text-muted-foreground tabular-nums">{width} px</span>
              </div>
            )}
            {ownView ? (
              <FileView text={source.text} name={source.name} steps={steps} fluid={set.fluid} reading={reading} fit={fit} isFit={isFit} onText={(text) => takeText(text, source.name)} onOpen={openFile}
                onFit={() => fit && update({ fluid: false, whole: true, small: { ...set.small, base: fit.base, ratio: fit.ratio }, up: fit.up, down: fit.down })} />
            ) : Page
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
        actions={<><div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      {dragging && <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">Drop a font or a stylesheet</div>}
      <Toaster theme={theme} />
    </div>
  );
}
