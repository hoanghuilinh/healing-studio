'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Chips, copyText, downloadText } from '@/components/tool-controls';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { readStored } from '@/lib/storage';
import { readText } from '@/lib/text-file';
import { useTheme } from '@/lib/theme';
import { letterOf } from '@/lib/typed';
import { ONLY_LINK, isLink, useImageDrop } from '@/lib/drop';
import { off } from '@/lib/off';
import { btnPrimary } from '@/lib/ui';
import { barIcon } from '@/lib/ui-tool';
import { isTyping, useDraft } from '@/state/draft';
import { addRecent, loadRecent } from '@/state/recent';
import { NOTATIONS, labelOf, toHex, write, type Colour, type Notation } from './convert';
import { AboutPanel, ColourCanvas, ColourPanel, FormatsPanel } from './one-colour';
import { DEFAULTS, DRAFT_KEY, colourOf, isSettings, readAny, withColour, type Settings } from './settings';
import { FILE_NOTATIONS, convertFile, fileName } from './stylesheet';
import { ChangesPanel, FileCanvas, WritePanel } from './whole-file';

type View = 'one' | 'file';
const VIEWS: { id: View; label: string }[] = [{ id: 'one', label: 'One color' }, { id: 'file', label: 'A whole file' }];
const MAX_FILE = 5 * 1024 * 1024;

/** What the address asks for: a colour and the format to copy (#c=3B5BFF&to=hsl), or a whole file (#file=oklch). */
function asked(): { set?: Partial<Settings>; colour?: Colour; view?: View } {
  const link = /^#c=([^&]+)(?:&to=([a-z0-9]+))?$/.exec(location.hash);
  if (link) {
    let colour: Colour | undefined;
    try { colour = readAny(decodeURIComponent(link[1]))?.colour; } catch { /* not a link of ours */ }
    const to = NOTATIONS.find((n) => n.id === link[2])?.id;
    return { colour, set: to && { to } };
  }
  const file = FILE_NOTATIONS.find((n) => location.hash === `#file=${n}`);
  return file ? { set: { file }, view: 'file' } : {};
}

export function ColorConverterTool() {
  const [theme, setTheme] = useTheme();
  const [start] = useState(asked);
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => {
    const kept = { ...(readStored(DRAFT_KEY, isSettings) ?? DEFAULTS), ...start.set };
    return start.colour ? withColour(kept, start.colour) : kept;
  }, isSettings, true, true);
  const [view, setView] = useState<View>(start.view ?? 'one');
  useEffect(() => {
    // A link has done its work once it is read: the address goes back to the tool's own.
    const isLink = () => /^#(c|file)=/.test(location.hash), clean = () => history.replaceState(null, '', location.pathname);
    if (isLink()) clean();
    // Also when one is put into the address of the open page.
    const onHash = () => {
      if (!isLink()) return;
      const next = asked();
      clean();
      setSet((s) => { const all = { ...s, ...next.set }; return next.colour ? withColour(all, next.colour) : all; });
      setView(next.view ?? 'one');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [setSet]);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));
  const move = (part: Partial<Colour>) => setSet((s) => ({ ...s, colour: { ...s.colour, ...part } }));
  const take = (c: Colour) => setSet((s) => withColour(s, c));
  /** Into the recent colours once it is settled on, not at every letter typed. */
  const keep = (c: Colour) => setRecent((r) => addRecent(r, toHex({ ...c, a: 1 })));

  // The text of a file is a file of the person: it is not kept.
  const [source, setSource] = useState<{ text: string; name?: string }>({ text: '' });
  const late = useDeferredValue(source.text), to = set.file;
  const result = useMemo(() => convertFile(late, to), [late, to]);
  const whole = () => (late === source.text ? result : convertFile(source.text, to)).text;
  /** Pasted text that is not one colour, but has some in it. */
  const takeFile = (text: string) => {
    if (!FILE_NOTATIONS.some((f) => convertFile(text, f).changed.length)) return false;
    setSource({ text });
    setView('file');
    return true;
  };
  const openFile = async (file: File) => {
    if (isLink(file)) { toast(ONLY_LINK); return; }
    if (file.size > MAX_FILE) { toast('This file is too large. The limit is 5 MB.'); return; }
    const text = await readText(file).catch(() => '\0');
    if (text.includes('\0')) { toast('This is not a text file. Open a stylesheet, a theme, a script or an SVG.'); return; }
    setSource({ text, name: file.name });
    setView('file');
  };
  useImageDrop(openFile);

  const copyColour = (as: Notation) => {
    const colour = colourOf(set), text = write(colour, as, set.commas);
    copyText(text, `${text} copied`);
    keep(colour);
    update({ to: as });
  };
  const copy = () => {
    if (view === 'one') copyColour(set.to);
    else if (source.text) copyText(whole(), `File in ${labelOf(to)} copied`);
  };
  const paste = (text: string) => {
    const found = readAny(text);
    if (found) { take(found.colour); keep(found.colour); setView('one'); } else if (view === 'file' && source.text) toast('Clear the box first, or paste into it.');
    else if (!takeFile(text)) toast('There is no color in what you pasted.');
  };
  // Copy and paste with the keys work wherever the focus is.
  const keysRef = useRef({ copy, paste });
  useEffect(() => { keysRef.current = { copy, paste }; });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData('text');
      if (!text || isTyping(e.target)) return;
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

  const buttons = view === 'one' ? (
    <button className={btnPrimary} onClick={copy}><Icon name="copy" />Copy {labelOf(set.to)}</button>
  ) : (
    <>
      <button className={barIcon} onClick={copy} {...off(!source.text)} aria-label="Copy the file" title="Copy the file"><Icon name="copy" /><span className="max-sm:sr-only">Copy</span></button>
      <button className={btnPrimary} {...off(!source.text)} onClick={() => { downloadText(whole(), source.name ?? fileName(source.text), 'text/plain'); toast(`Downloaded the file in ${labelOf(to)}`); }}><Icon name="download" />Download</button>
    </>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Color converter" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{buttons}</div>
      </ToolHeader>
      <ToolLayout
        start="formats"
        canvas={
          <>
            <Chips label="Convert" value={view} onChange={setView} options={VIEWS} />
            {view === 'one' ? <ColourCanvas set={set} onColour={take} onDone={keep} onMove={move} onFile={takeFile} />
              : <FileCanvas text={source.text} name={source.name} to={to} result={result} onText={(text) => setSource((s) => (text ? { ...s, text } : { text }))} onOpen={openFile} />}
          </>
        }
        left={view === 'one' ? { id: 'colour', label: 'Color', node: <ColourPanel set={set} recent={recent} onColour={take} onMove={move} onSet={update} /> }
          : { id: 'colour', label: 'Write as', node: <WritePanel to={to} onTo={(file) => update({ file })} /> }}
        right={view === 'one' ? [{ id: 'formats', label: 'Formats', node: <FormatsPanel set={set} onSet={update} onCopy={copyColour} /> }, { id: 'about', label: 'About it', node: <AboutPanel set={set} /> }]
          : [{ id: 'formats', label: 'Changes', node: <ChangesPanel empty={!source.text} to={to} result={result} /> }]}
        actions={<><div className="flex-1" />{buttons}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
