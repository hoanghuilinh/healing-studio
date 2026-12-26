'use client';

// The maker on the page about many codes at once: a list goes in, a ZIP or pages of labels come out.
import { useDeferredValue, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { Row, card as box } from '@/components/maker';
import { breathe } from '@/lib/breathe';
import { ONLY_LINK, isLink, useImageDrop } from '@/lib/drop';
import { useEarlyText } from '@/lib/fields';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { readText } from '@/lib/text-file';
import { btn, focusRing } from '@/lib/ui';
import { CardLooks } from './card-looks';
import { pageCard } from './card';
import { drawingOf } from './drawing';
import { filesOf, listOf, tableOf, type Entry } from './list';
import { useMaking } from './maker-parts';
import type { Card, Settings } from './settings';
import { PAPERS, sheetOf, usualPaper, type PaperId } from './sheet';
import { svgOf } from './svg';

/** What a list may look like. The first is the one on the page. */
export const LISTS = [
  { id: 'tables', label: 'Tables', text: 'Table {1-12}, https://example.com/menu?table={1-12}' },
  { id: 'names', label: 'Names and links', text: 'Mai Tran, https://example.com/team/mai\nBen Okafor, https://example.com/team/ben\nInes Duarte, https://example.com/team/ines' },
  { id: 'links', label: 'Links', text: 'https://example.com/spring\nhttps://example.com/summer\nhttps://example.com/autumn' },
  { id: 'numbers', label: 'Serial numbers', text: 'INV-{0001-0050}' },
];
const SHOWN = 6, PIXELS = [512, 1024, 2048], never = () => () => {};
const sayCodes = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'code' : 'codes'}`;

export function ListMaker() {
  const { set, update } = useMaking(), [text, setText] = useState(LISTS[0].text), late = useDeferredValue(text), { entries, notes } = useMemo(() => listOf(late), [late]);
  const [format, setFormat] = useState<'png' | 'svg'>('png'), [px, setPx] = useState(1024), [state, setState] = useState<{ done?: number; says?: string }>({}), [asked, setAsked] = useState<PaperId>(), [over, setOver] = useState(false);
  const usual = useSyncExternalStore<PaperId>(never, usualPaper, () => 'a4'), paper = asked ?? usual, areaRef = useRef<HTMLTextAreaElement>(null), fileRef = useRef<HTMLInputElement>(null);
  const labels = !!set.card, busy = state.done !== undefined, label: Card = { size: 'label', paint: 'paper', plain: false, ...set.card }, perPage = (({ cols, rows }) => cols * rows)(sheetOf({ w: 40, h: 50 }, paper, { label: true }));
  /** The settings for one of them. */
  const one = (e: Entry): Settings => ({ ...set, kind: e.link ? 'link' : 'text', words: { [e.link ? 'link' : 'text']: e.text }, card: labels ? { ...label, title: e.name } : undefined });
  const take = (next: string) => {
    setText(next);
    setState({});
    const first = listOf(next.split('\n').slice(0, 3).join('\n')).entries[0];
    if (first) update(one(first));
  };
  useEarlyText(areaRef, take);
  const open = async (file: File | undefined) => {
    if (!file) return;
    if (isLink(file)) { setState({ says: ONLY_LINK }); return; }
    const read = file.type.startsWith('image/') ? '' : await readText(file).catch(() => '');
    if (/\0/.test(read) || !read.trim()) setState({ says: 'This is not a text file. Save the sheet as CSV first.' }); else take(read.replace(/\r\n?/g, '\n'));
  };
  useImageDrop((file) => void open(file), setOver);

  const made = () => entries.map((e) => { const s = one(e); return { e, set: s, drawing: drawingOf(e.text, s) }; });
  const run = async (what: () => Promise<string>, otherwise: string) => {
    if (!entries.length) { setState({ says: 'Type or paste a list first.' }); return; }
    setState({ done: 0 });
    try { setState({ says: await what() }); } catch (e) { setState({ says: whyFailed(e, otherwise) }); }
  };
  const save = () => run(async () => {
    const [{ zip }, { fileSlug, saveBlob }, { makeFile }] = await Promise.all([import('@/lib/files'), import('@/lib/save'), import('./make-file')]), files = filesOf(entries, (name) => fileSlug(name, 'code')), out: { path: string; data: Uint8Array }[] = [], bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer()), long: string[] = [];
    for (let i = 0, pause = performance.now(); i < entries.length; i++) {
      const s = one(entries[i]), drawing = drawingOf(entries[i].text, s);
      if (drawing) out.push({ path: `${files[i]}.${format}`, data: await bytes(await makeFile({ set: s, password: '', drawing, own: null, says: entries[i].name }, format, px)) }); else long.push(entries[i].name);
      // The page stays awake, and says how far it is.
      if (performance.now() - pause > 60) { setState({ done: i + 1 }); await breathe(); pause = performance.now(); }
    }
    out.push({ path: 'list.csv', data: new TextEncoder().encode(tableOf(entries, files, format)) });
    saveBlob(zip(out), 'qr-codes.zip');
    return `${sayCodes(out.length - 1)} in qr-codes.zip.${long.length ? ` Too long for a code: ${long.slice(0, 3).join(', ')}${long.length > 3 ? ' and more' : ''}.` : ''}`;
  }, 'The files could not be made. Try again, or make them in two parts.');
  const print = () => run(async () => {
    const { printLabels } = await import('./card-files'), subjects = made().flatMap(({ e, set: s, drawing }) => (drawing ? [{ set: s, card: s.card!, password: '', drawing, title: e.name }] : []));
    await printLabels(subjects, paper);
    return '';
  }, 'The labels could not be printed. Download them instead.');

  return (
    <div className={`@container ${box} ${over ? 'outline-2 outline-foreground outline-dashed' : ''}`}>
      <label className="flex flex-col gap-1.5 text-[0.8125rem]">
        <span className="text-muted-foreground">One on each line: a link, or a name and a link</span>
        <textarea ref={areaRef} value={text} spellCheck={false} autoCapitalize="none" autoCorrect="off" onChange={(e) => take(e.target.value)} className={`h-36 w-full resize-y rounded-xl bg-muted p-3 font-mono text-[0.8125rem] leading-relaxed ${focusRing}`} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {(!text.trim() || LISTS.some((l) => l.text === text)) && <Chips label="Examples" value={LISTS.find((l) => l.text === text)?.id ?? null} options={LISTS} onChange={(id) => take(LISTS.find((l) => l.id === id)!.text)} />}
        <button type="button" className={btn} onClick={() => fileRef.current?.click()}>Open a CSV file</button>
        <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" className="hidden" aria-label="Your list" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void open(f); }} />
      </div>
      {notes.map((n) => <p key={n} className="text-xs text-muted-foreground">{n}</p>)}
      <ul aria-label="The first codes" className="grid grid-cols-3 gap-3 @lg:grid-cols-6">
        {entries.slice(0, SHOWN).map((e, i) => <Preview key={i} name={e.name} set={one(e)} text={e.text} />)}
      </ul>
      <p className="text-xs text-muted-foreground">{entries.length > SHOWN ? `And ${(entries.length - SHOWN).toLocaleString('en-US')} more: ` : ''}{sayCodes(entries.length)}{labels ? `, on ${Math.max(1, Math.ceil(entries.length / perPage))} ${entries.length > perPage ? 'pages' : 'page'} of labels.` : '.'}</p>
      <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
        <Row label="What you get"><Chips label="What you get" value={labels ? 'labels' : 'codes'} options={[{ id: 'labels', label: 'Labels with the names' }, { id: 'codes', label: 'Only the codes' }]} onChange={(v) => update({ card: v === 'labels' ? label : undefined })} /></Row>
        <Row label="Files"><Chips label="Files" value={format} options={[{ id: 'png', label: 'PNG' }, { id: 'svg', label: 'SVG' }]} onChange={setFormat} /></Row>
        {labels ? <Row label="Paper in the printer"><Chips label="Paper in the printer" value={paper} options={PAPERS} onChange={setAsked} /></Row>
          : format === 'png' && <Row label="Pixels, at most"><Chips label="Pixels, at most" value={String(px)} options={PIXELS.map((p) => ({ id: String(p), label: String(p) }))} onChange={(p) => setPx(Number(p))} /></Row>}
      </div>
      <CardLooks card={labels} now={{ ink: set.ink, second: set.second, ground: set.ground, paint: label.paint }} onPick={({ paint, ...paints }) => update({ ...paints, card: labels ? { ...label, paint } : undefined })} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} {...off(busy)} onClick={() => void save()}><Icon name="download" />Download {sayCodes(entries.length)}</button>
        {labels && <button type="button" className={btn} {...off(busy)} onClick={() => void print()}><Icon name="print" />Print the labels</button>}
        <span role="status" className="text-xs text-muted-foreground empty:hidden">{busy ? `${state.done!.toLocaleString('en-US')} of ${entries.length.toLocaleString('en-US')}` : state.says}</span>
      </div>
    </div>
  );
}

/** One of them. They have nothing in the middle: their squares are to be as large as they can. */
function Preview({ name, set, text }: { name: string; set: Settings; text: string }) {
  const drawing = drawingOf(text, set), id = `list-${name.replace(/[^\w-]/g, '')}`, svg = drawing && (set.card ? pageCard(set, set.card, '', drawing, undefined, id) : svgOf(drawing, set, { sign: undefined, name: id }));
  return (
    <li className="flex min-w-0 flex-col gap-1.5">
      {svg ? <span aria-hidden="true" className={`block w-full overflow-clip shadow-[0_0_0_1px_var(--border)] [&>svg]:block [&>svg]:w-full ${set.card ? 'rounded-[9.6%/7.68%]' : 'rounded-md'}`} dangerouslySetInnerHTML={{ __html: svg }} />
        : <span className="grid aspect-square place-items-center rounded-md bg-muted p-2 text-center text-xs">Too long for a code</span>}
      <span className={set.card ? 'sr-only' : 'truncate text-xs'}>{name}</span>
    </li>
  );
}
