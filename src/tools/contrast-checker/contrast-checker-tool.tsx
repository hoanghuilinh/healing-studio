'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { ShareButton } from '@/components/share-button';
import { Chips, copyText, downloadText } from '@/components/tool-controls';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { drawPicture } from '@/lib/draw-picture';
import { isSvg, useImageDrop } from '@/lib/drop';
import { notOurs, whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { say } from '@/lib/say';
import { useSample } from '@/lib/sample';
import { canvasBlob, fileSlug, saveBlob } from '@/lib/save';
import { readStored } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { letterOf } from '@/lib/typed';
import { btn, btnPrimary } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, loadImageFile, type LoadedImage } from '@/lib/upload';
import { isTyping, useDraft } from '@/state/draft';
import { useNewest } from '@/state/newest';
import { addRecent, loadRecent } from '@/state/recent';
import { readColour, toHex, type Colour } from '../color-converter/convert';
import { readAny } from '../color-converter/settings';
import { coloursIn } from '../color-converter/stylesheet';
import { LEVELS, RULES, hexOf, shownOf, type Goal, type Part } from './contrast';
import { MAX_COLOURS, readPalette } from './link';
import { ColoursPanel, FixPanel, PairCanvas, ResultPanel, SightPanel, reportOf } from './pair-view';
import { asCsv, asMarkdown, pairsOf, tonesOf, type Cell } from './palette';
import { BackToPalette, PaletteCanvas, PaletteGoalPanel, PalettePanel, PartnersPanel } from './palette-view';
import { drawLayer } from './picture';
import { LayerPanel, PictureCanvas, PlacePanel, WordsPanel, useOnPicture, type Source } from './picture-view';
import { DEFAULTS, DRAFT_KEY, VIEWS, isSettings, plain, type OnPicture, type Settings, type View } from './settings';

const SAMPLE = '/tools/sample-landscape.svg';

/** What the address asks for: #text=3B5BFF&on=FFFFFF, #palette=Brand:3B5BFF,FFFFFF, #picture, each with &goal=apca-strict. */
function asked(): Partial<Settings> {
  const q = new URLSearchParams(location.hash.slice(1)), set: Partial<Settings> = { view: q.has('palette') ? 'palette' : q.has('picture') ? 'picture' : 'pair' }, listed = q.get('palette') ?? '', palette = (readPalette(listed) ?? coloursIn(listed)).slice(0, MAX_COLOURS);
  for (const part of ['text', 'on'] as const) { const colour = readAny(q.get(part) ?? '')?.colour; if (colour) set[part] = colour; }
  if (palette.length) set.palette = palette;
  const [rule, level] = (q.get('goal') ?? '').split('-');
  if (RULES.some((r) => r.id === rule) && LEVELS.some((l) => l.id === level)) set.goal = { rule, level } as Goal;
  return set;
}
const isLink = () => /^#(text|on|palette|picture|goal)\b/.test(location.hash);

export function ContrastCheckerTool() {
  const [theme, setTheme] = useTheme();
  const [start] = useState(() => (isLink() ? asked() : null));
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => ({ ...(readStored(DRAFT_KEY, isSettings) ?? DEFAULTS), ...start }), isSettings, true, true);
  const { view } = set;
  const [part, setPart] = useState<Part>('text');
  const [recent, setRecent] = useState<string[]>(loadRecent);
  /** The two colours of the palette that the pair was opened from. */
  const [from, setFrom] = useState<{ text: number; on: number } | null>(null);
  if (from && view !== 'pair') setFrom(null); // left by a chip, a link or an undo
  const [picture, setPicture] = useState<LoadedImage | null>(null);
  const [marks, setMarks] = useState(true);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sample = useSample(SAMPLE);

  useEffect(() => {
    // A link has done its work once it is read: the address goes back to the tool's own.
    const clean = () => history.replaceState(null, '', location.pathname);
    if (isLink()) clean();
    const onHash = () => {
      if (!isLink()) return;
      const next = asked();
      clean();
      setSet((s) => ({ ...s, ...next }));
      setFrom(null); // its two colours are others now
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [setSet]);

  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));
  const onPicture = (patch: Partial<OnPicture>) => setSet((s) => ({ ...s, picture: { ...s.picture, ...patch } }));
  const onPart = (which: Part, colour: Colour) => { setPart(which); update({ [which]: colour }); };
  const onGoal = (goal: Goal) => update({ goal });
  const keep = (c: Colour) => setRecent((r) => addRecent(r, plain(c)));
  const show = (view: View) => update({ view });

  const tones = tonesOf(set.palette), rows = pairsOf(tones, set.goal);
  const openPair = (c: Cell) => { update({ view: 'pair', text: readColour(tones[c.text].hex)!, on: readColour(tones[c.on].hex)! }); setFrom({ text: c.text, on: c.on }); };
  /** Colours out of any text: one is added, several take the place of the palette. */
  const takePalette = (text: string, pasted: boolean): boolean => {
    const found = coloursIn(text), room = MAX_COLOURS - set.palette.length;
    if (!found.length) { toast('There is no color in what you gave.'); return false; }
    if (pasted && found.length > 1) {
      update({ palette: found.slice(0, MAX_COLOURS) });
      if (found.length > MAX_COLOURS) toast(`The first ${MAX_COLOURS} of ${found.length} colors are here`); else say(`${found.length} colors read`);
    } else if (room < found.length) toast(`A palette holds ${MAX_COLOURS} colors`);
    else update({ palette: [...set.palette, ...found] });
    return true;
  };

  const source = useMemo<Source | null>(() => (picture ? { image: picture.image, w: picture.width, h: picture.height, name: picture.name, own: true }
    : sample ? { image: sample, w: sample.naturalWidth, h: sample.naturalHeight, name: 'Sample', own: false } : null), [picture, sample]);
  const look = useOnPicture(set, view === 'picture' ? source : null);
  const newest = useNewest();
  const takeFile = useCallback(async (file: File) => {
    try {
      const loaded = await newest(loadImageFile(file));
      if (!loaded) return;
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      setSet((s) => ({ ...s, view: 'picture' }));
      say('Picture added');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be opened');
    }
  }, [newest, setSet]);
  useImageDrop(takeFile, setDragging);
  const pictureCss = `.on-picture {\n  color: ${look.hex};\n  background: ${look.css ? `${look.css},\n    ` : ''}url("your-picture.jpg") center / cover;\n}`;
  /** The picture with the layer on it, without the words. Where it is too large for this browser (a drawing can be meters wide), it is made smaller. */
  const makePicture = async (most = Infinity): Promise<{ blob: Blob; name: string }> => {
    const { image, name, ...full } = source!, k = Math.min(1, most / Math.max(full.w, full.h)), w = Math.max(1, Math.round(full.w * k)), h = Math.max(1, Math.round(full.h * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    try {
      const g = c.getContext('2d')!;
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, w, h);
      drawPicture(g, image, 0, 0, w, h);
      if (look.box) drawLayer(g, w, h, look.layer, look.box);
      return { blob: await canvasBlob(c, 'image/jpeg'), name: `${fileSlug(name, 'picture')}-for-text.jpg` };
    } catch (e) {
      // An older iPhone has no canvas of more than 4096 by 4096.
      if (most === 4096 || notOurs(e)) throw e;
      return makePicture(most > 6000 ? 6000 : 4096);
    }
  };
  const downloadPicture = async () => {
    try {
      const made = await makePicture();
      saveBlob(made.blob, made.name);
      toast('Downloaded the picture with its layer');
    } catch (e) { toast(whyFailed(e, 'This picture is too large to export here.')); }
  };

  const copyResult = () => { keep(set.text); keep(set.on); void copyText(reportOf(set), 'Result copied'); };
  const copyCss = () => { const s = shownOf(set); void copyText(`color: ${set.text.a < 1 ? toHex(set.text) : hexOf(s.text)};\nbackground-color: ${hexOf(s.on)};`, 'CSS copied'); };
  const copyTable = () => void copyText(asMarkdown(tones, rows, set.goal), 'Table copied, as Markdown');
  const copy = () => { if (view === 'pair') copyResult(); else if (view === 'palette') copyTable(); else void copyText(pictureCss, 'CSS copied'); };
  /** What is pasted anywhere is for what is on the screen: the colour being changed, the palette, or the words. */
  const paste = (text: string) => {
    if (view === 'palette') { takePalette(text, true); return; }
    const colour = readAny(text)?.colour;
    if (colour && view === 'pair') { onPart(part, colour); keep(colour); } else if (colour) onPicture({ text: { ...colour, a: 1 } });
    else if (view === 'pair' && coloursIn(text).length > 1) { takePalette(text, true); show('palette'); } else toast('There is no color in what you pasted.');
  };
  const keysRef = useRef({ copy, paste, view });
  useEffect(() => { keysRef.current = { copy, paste, view }; });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData('text');
      // A drawing goes under the words: useImageDrop takes it.
      if (!text || isTyping(e.target) || (keysRef.current.view === 'picture' && isSvg(text))) return;
      e.preventDefault();
      keysRef.current.paste(text);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || letterOf(e) !== 'c' || isTyping(e.target) || window.getSelection()?.toString()) return;
      e.preventDefault();
      keysRef.current.copy();
    };
    document.addEventListener('paste', onPaste);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('paste', onPaste); document.removeEventListener('keydown', onKey); };
  }, []);

  const empty = tones.length < 2, choose = () => fileRef.current?.click();
  const actions = (bar: boolean) => {
    const words = bar ? barWords : btn;
    if (view === 'pair') return (
      <>
        <button className={words} onClick={copyCss}><Icon name="code" /><span>Copy CSS</span></button>
        <button className={btnPrimary} onClick={copyResult}><Icon name="copy" />Copy result</button>
      </>
    );
    if (view === 'palette') return (
      <>
        <button className={words} {...off(empty)} onClick={() => { downloadText(asCsv(tones, set.goal), 'contrast.csv', 'text/csv'); toast('Downloaded every pair as CSV'); }}><Icon name="download" /><span>CSV</span></button>
        <button className={btnPrimary} {...off(empty)} onClick={copyTable}><Icon name="copy" />Copy table</button>
      </>
    );
    return (
      <>
        <ShareButton label="Share the picture with its layer" disabled={!source} make={async () => [await makePicture()]} />
        <button className={barIcon} onClick={() => copyText(pictureCss, 'CSS copied')} aria-label="Copy CSS" title="Copy CSS"><Icon name={bar ? 'copy' : 'code'} /><span className="max-sm:sr-only">Copy CSS</span></button>
        <button className={btnPrimary} {...off(!source)} onClick={downloadPicture}><Icon name="download" />Download</button>
      </>
    );
  };

  const now = shownOf(set), changed = !!from && !!tones[from.text] && !!tones[from.on] && (hexOf(now.text) !== tones[from.text].hex || hexOf(now.on) !== tones[from.on].hex);
  const putBack = () => {
    const at = from!;
    update({ view: 'palette', palette: set.palette.map((c, i) => (i === at.text ? { ...c, hex: hexOf(now.text) } : i === at.on ? { ...c, hex: hexOf(now.on) } : c)) });
  };

  const canvas = view === 'pair' ? <PairCanvas set={set} onPart={onPart} onDone={keep} onSwap={() => update({ text: { ...set.on, a: 1 }, on: { ...set.text, a: 1 } })} />
    : view === 'palette' ? <PaletteCanvas tones={tones} rows={rows} goal={set.goal} onOpen={openPair} />
      : <PictureCanvas set={set} look={look} marks={marks} onSet={onPicture} />;
  const left = view === 'pair' ? { id: 'change', label: 'Change', node: <ColoursPanel set={set} part={part} onChoose={setPart} recent={recent} onPart={onPart} /> }
    : view === 'palette' ? { id: 'palette', label: 'Palette', node: <PalettePanel palette={set.palette} tones={tones} onPalette={(palette) => update({ palette })} onText={takePalette} /> }
      : { id: 'words', label: 'Words', node: <WordsPanel set={set} look={look} recent={recent} onSet={onPicture} onDone={keep} onChoose={choose} onRemove={() => setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return null; })} /> };
  const right = view === 'pair' ? [
    { id: 'result', label: 'Result', node: <ResultPanel set={set} /> },
    { id: 'fix', label: 'Fix', node: <><FixPanel set={set} onGoal={onGoal} onPart={onPart} />{from && <div className="mt-4"><BackToPalette changed={changed} onBack={() => show('palette')} onPut={putBack} /></div>}</> },
    { id: 'sight', label: 'Sight', node: <SightPanel set={set} /> },
  ] : view === 'palette' ? [
    { id: 'goal', label: 'Goal', node: <PaletteGoalPanel tones={tones} rows={rows} goal={set.goal} onGoal={onGoal} onOpen={openPair} /> },
    { id: 'partners', label: 'Partners', node: <PartnersPanel tones={tones} rows={rows} goal={set.goal} onOpen={openPair} /> },
  ] : [
    { id: 'place', label: 'Place', node: <PlacePanel set={set} look={look} marks={marks} onMarks={setMarks} onGoal={onGoal} onSet={onPicture} /> },
    { id: 'layer', label: 'Layer', node: <LayerPanel set={set} look={look} onSet={onPicture} code={pictureCss} /> },
  ];

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Contrast checker" history={hist} pictures theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{actions(false)}</div>
      </ToolHeader>
      <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void takeFile(f); e.target.value = ''; }} />
      <ToolLayout key={view} start={right[0].id} left={left} right={right} actions={<>{view === 'picture' && <button className={barWords} onClick={choose} aria-label={picture ? undefined : 'Add a picture'}><Icon name="image" /><span>{picture ? 'Replace' : 'Add'}</span></button>}<span className="flex-1" />{actions(true)}</>}
        canvas={<><Chips label="Check" value={view} options={VIEWS} onChange={show} />{canvas}</>} />
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">
          Drop to put words on it
        </div>
      )}
      <Toaster theme={theme} />
    </div>
  );
}
