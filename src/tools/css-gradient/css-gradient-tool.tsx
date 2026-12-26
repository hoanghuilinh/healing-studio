'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Check, Chips, CodeBlock, Group, copyText, downloadText } from '@/components/tool-controls';
import { Reads } from '@/components/tool-notes';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { useImageDrop } from '@/lib/drop';
import { selectsAll } from '@/lib/fields';
import { dropPassedText, passedText } from '@/lib/pass-text';
import { say } from '@/lib/say';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, loadImageFile, type LoadedImage } from '@/lib/upload';
import { oneOf, useChosen } from '@/state/chosen';
import { isTyping, useDraft } from '@/state/draft';
import { useNewest } from '@/state/newest';
import { LINE, PAGE, RADIUS, USES, imagesOf } from './code';
import { CHECKER, ColourBar, ColourList, EditColour, placed, type Editing } from './colours';
import { BLENDS, SHAPES, closed, deepen, fit, isClosed, standing, type Gradient, type Stop } from './gradient';
import { WORDS, bestWords, onPages } from './look';
import { READY, SHADES, surprise } from './ready';
import { DEFAULTS, DRAFT_KEY, FORMATS, MAX_WORDS, isSettings, outputOf, partOf, pictureLink, type Settings } from './settings';
import { Stage } from './stage';

const SAMPLE = '/tools/sample-landscape.svg';
const WAYS = [0, 45, 90, 135, 180, 225, 270, 315], WAY_NAMES = ['Up', 'Up right', 'Right', 'Down right', 'Down', 'Down left', 'Left', 'Up left'];
const title = 'text-[0.8125rem] font-semibold tracking-[0.02em]';
const same = (a: Gradient, b: Gradient) => JSON.stringify([a, a.stops]) === JSON.stringify([b, b.stops]);

/** CSS or Tailwind classes that somebody already has, read as soon as they make sense. */
function PasteField({ onRead }: { onRead: (text: string, sure: boolean) => Promise<string[] | null> }) {
  const [text, setText] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const latest = useRef(0);
  const read = async (value: string, sure: boolean) => {
    const turn = ++latest.current, said = value.trim() ? await onRead(value, sure) : [];
    if (said && turn === latest.current) setNotes(said);
  };
  return (
    <label className="flex flex-col gap-1.5 text-[0.8125rem]">
      <span>Have one already?</span>
      <input
        type="text" className={`h-10 w-full min-w-0 rounded-full bg-muted px-4 font-mono text-xs placeholder:font-sans ${focusRing}`} placeholder="Paste CSS or Tailwind classes" autoComplete="off" spellCheck={false}
        value={text} {...selectsAll} aria-describedby="paste-notes"
        onChange={(e) => { setText(e.target.value); void read(e.target.value, false); }}
        onBlur={() => { if (text.trim()) void read(text, true); }}
        onKeyDown={(e) => { if (e.key === 'Enter') void read(text, true); }}
      />
      <span id="paste-notes" role="status" className="flex flex-col gap-1 text-xs text-muted-foreground empty:hidden">{notes.map((n) => <span key={n}>{n}</span>)}</span>
    </label>
  );
}

export function CssGradientTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => readStored(DRAFT_KEY, isSettings) ?? DEFAULTS, isSettings, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [chosen, setFormat] = useChosen(toolKey('css-gradient', 'format'), oneOf(FORMATS), 'css');
  const [picture, setPicture] = useState<LoadedImage | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const edit = useCallback((e: Editing | null) => setEditing(placed(e)), []);

  const { use } = set, g = set[partOf(use)];
  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));
  const change = (patch: Partial<Gradient>) => setSet((s) => { const part = partOf(s.use); return { ...s, [part]: { ...s[part], ...patch } }; });
  const onStops = (stops: Stop[]) => change({ stops });
  const open = (next: Gradient) => { setEditing(null); change(next); };

  // SVG has no conic gradients.
  const formats = FORMATS.filter((f) => f.id !== 'svg' || g.shape !== 'conic'), format = formats.some((f) => f.id === chosen) ? chosen : 'css';
  const out = useMemo(() => outputOf(set, format), [set, format]);
  const link = useMemo(() => pictureLink(g), [g]);

  /** What could not be kept, in words; null when there is nothing to say yet. `solid`: it would hide a photo. */
  const read = useCallback(async (text: string, sure: boolean, solid = false): Promise<string[] | null> => {
    try {
      const { lostOf, readGradient } = await import('./read-css'), found = readGradient(text);
      if ('problem' in found) return sure ? [found.problem] : null;
      setEditing(null);
      setSet((s) => {
        const next = solid && s.use === 'overlay' ? { ...s, use: 'background' as const } : s, part = partOf(next.use);
        return same(next[part], found.gradient) ? next : { ...next, [part]: found.gradient };
      });
      say('Gradient opened');
      return lostOf(found);
    } catch {
      return ['This could not be loaded. Check your connection and try again.'];
    }
  }, [setSet]);
  const readAloud = async (text: string, solid = false) => { const notes = await read(text, true, solid); if (notes?.length) toast(notes.join(' ')); };
  const pasted = useEffectEvent((e: ClipboardEvent) => {
    const text = e.clipboardData?.getData('text') ?? '';
    if (!isTyping(e.target) && /gradient\(|\bbg-(?:gradient|linear|radial|conic)\b/i.test(text)) void readAloud(text);
  });
  const sent = useEffectEvent((text: string) => { void readAloud(text, true); });
  useEffect(() => {
    // The gradient tool may have sent one along.
    const text = passedText();
    dropPassedText();
    if (text) queueMicrotask(() => sent(text));
    window.addEventListener('paste', pasted);
    return () => window.removeEventListener('paste', pasted);
  }, []);

  // Only ever shown on this page: the picture is read from its own address in the browser.
  const newest = useNewest();
  const take = useCallback(async (file: File) => {
    try {
      const loaded = await newest(loadImageFile(file));
      if (!loaded) return;
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      setSet((s) => (s.use === 'overlay' ? s : { ...s, use: 'overlay' }));
    } catch (e) { toast((e as Error).message); }
  }, [newest, setSet]);
  useImageDrop(take);

  const shuffle = () => {
    if (use !== 'overlay') { open(surprise(g)); return; }
    const others = SHADES.flatMap((s) => s.list).filter((r) => !same(r.set, g));
    open(others[Math.floor(Math.random() * others.length)].set);
  };
  const copy = () => copyText(out.code, `${out.label} copied`);
  const shuffleButton = <button className={barWords} onClick={shuffle}><Icon name="shuffle" /><span>Shuffle</span></button>;
  const downloadButton = <button className={barIcon} onClick={() => { downloadText(out.code, out.file, out.mime); toast(`Downloaded ${out.file}`); }} aria-label={`Download ${out.label}`} title={`Download ${out.label}`}><Icon name="download" /><span className="max-sm:sr-only">Download</span></button>;
  const copyButton = <button className={btnPrimary} onClick={copy}><Icon name="copy" />Copy {/^[A-Z]+$|^Tail/.test(out.label) ? out.label : out.label.toLowerCase()}</button>;

  const readyPanel = (
    <div className="flex flex-col gap-5">
      <h2 className={title}>Gradients</h2>
      <PasteField onRead={read} />
      {(use === 'overlay' ? SHADES : READY).map((group) => (
        <Group key={group.title} title={group.title}>
          <ul className="grid grid-cols-2 gap-2.5 sm:max-lg:grid-cols-4 side:grid-cols-3">
            {group.list.map((r) => {
              const on = same(r.set, g);
              return (
                <li key={r.name}>
                  <button type="button" className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={on} onClick={() => open(r.set)}>
                    <span className={`aspect-video w-full rounded-lg ${on ? 'outline-2 outline-offset-2 outline-foreground' : 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]'}`} style={{ background: `${imagesOf(r.set).now}${use === 'overlay' ? ', #E4E4E7' : ''}` }} />
                    <span className="truncate text-xs">{r.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Group>
      ))}
    </div>
  );

  const flat: Gradient = { ...g, shape: 'linear', angle: 90 };
  const coloursPanel = (
    <div className="flex flex-col gap-5">
      <h2 className={title}>Colors</h2>
      <ColourList g={g} onStops={onStops} onEdit={edit} />
      <Group title="Between them">
        <span id="between-name" hidden>Between them</span>
        <div className="flex flex-col gap-2" role="group" aria-labelledby="between-name">
          {BLENDS.map((b) => (
            <button key={b.id} type="button" aria-pressed={g.blend === b.id} onClick={() => change({ blend: b.id })}
              className={`flex flex-col gap-1.5 rounded-xl p-2.5 text-left ${g.blend === b.id ? 'shadow-[inset_0_0_0_2px_var(--foreground)]' : 'shadow-[inset_0_0_0_1px_var(--border)] hover:bg-muted'} ${focusRing}`}>
              <span className="h-5 w-full rounded-md" style={{ background: `${imagesOf({ ...flat, blend: b.id }).now}, ${CHECKER}` }} />
              <span className="flex items-baseline justify-between text-sm"><span className="font-medium">{b.label}</span><span translate="no" className="font-mono text-xs text-muted-foreground">{b.space}</span></span>
              {g.blend === b.id && <span className="text-xs text-muted-foreground">{b.note}</span>}
            </button>
          ))}
        </div>
      </Group>
      <Check checked={g.soft} onChange={(soft) => change({ soft })} title="Soft ends">Colors come and go slowly, so that no edge shows where a blend begins.</Check>
    </div>
  );

  const centre = (
    <>
      <Slider label="Center, across" value={g.x / 100} defaultValue={0.5} onChange={(v) => change({ x: Math.round(v * 100) })} />
      <Slider label="Center, down" value={g.y / 100} defaultValue={0.5} onChange={(v) => change({ y: Math.round(v * 100) })} />
    </>
  );
  const shapePanel = (
    <div className="flex flex-col gap-5">
      <h2 className={title}>Shape</h2>
      <Chips label="Shape" value={g.shape} options={SHAPES} onChange={(shape) => change({ shape })} />
      {g.shape === 'linear' && (
        <Group title="Direction">
          <div className="grid grid-cols-8 gap-1" role="group" aria-label="Direction">
            {WAYS.map((a, i) => (
              <button key={a} type="button" aria-label={WAY_NAMES[i]} title={`${WAY_NAMES[i]}, ${a}°`} aria-pressed={g.angle === a} onClick={() => change({ angle: a })}
                className={`grid aspect-square max-h-11 place-items-center rounded-full max-lg:w-full ${g.angle === a ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`}>
                <span style={{ rotate: `${a}deg` }}><Icon name="arrow-up" /></span>
              </button>
            ))}
          </div>
        </Group>
      )}
      {g.shape !== 'radial' && <Slider steps={360} label={g.shape === 'linear' ? 'Angle' : 'Starts at'} value={g.angle / 360} format={() => `${Math.round(g.angle)}°`} defaultValue={g.shape === 'linear' ? 0.375 : 0} onChange={(v) => change({ angle: Math.round(v * 360) % 360 })} />}
      {g.shape !== 'linear' && centre}
      {g.shape === 'radial' && <Check checked={g.circle} onChange={(circle) => change({ circle })} title="A true circle">Otherwise it takes the shape of its box: wide in a wide one.</Check>}
      {g.shape === 'conic' && !isClosed(g) && (
        <div className="flex flex-col items-start gap-2">
          <p className="text-xs text-muted-foreground">It ends in another color than it starts with, so a hard line runs from the center to the edge.</p>
          <button type="button" className={btn} onClick={() => onStops(closed(g))}>Close the circle</button>
        </div>
      )}
    </div>
  );

  const wordsField = (
    <label className="flex flex-col gap-1.5 text-[0.8125rem]">
      <span>Words</span>
      <input type="text" className={`h-10 w-full rounded-full bg-muted px-4 text-sm ${focusRing}`} value={set.words} maxLength={MAX_WORDS} autoComplete="off" {...selectsAll} onChange={(e) => update({ words: e.target.value })} />
      {use !== 'text' && <span className="text-xs text-muted-foreground">Empty, to see the gradient alone.</span>}
    </label>
  );
  const reads = use === 'background' ? bestWords(g) : null, pages = use === 'text' ? onPages(g) : null, shade = use === 'overlay' ? standing(g) : null;
  const wordsPanel = (
    <div className="flex flex-col gap-5">
      <h2 className={title}>{use === 'text' ? 'Words' : 'Words on it'}</h2>
      {wordsField}
      {reads && (
        <div className="flex flex-col gap-4">
          <Reads label="White text" ratio={reads.white}><button className={btn} onClick={() => open(fit(g, WORDS.white, 4.5))}>Darken it for white text</button></Reads>
          <Reads label="Dark text" ratio={reads.dark}><button className={btn} onClick={() => open(fit(g, WORDS.dark, 4.5))}>Lighten it for dark text</button></Reads>
          <p className="text-xs text-muted-foreground">Measured where it is hardest to read. Small text needs 4.5:1, large text 3:1.</p>
        </div>
      )}
      {pages && (
        <div className="flex flex-col gap-4">
          <Reads label="On a light page" ratio={pages.light} need={3}><button className={btn} onClick={() => open(fit(g, PAGE.light, 3, PAGE.light))}>Darken it for light pages</button></Reads>
          <Reads label="On a dark page" ratio={pages.dark} need={3}><button className={btn} onClick={() => open(fit(g, PAGE.dark, 3, PAGE.dark))}>Lighten it for dark pages</button></Reads>
          <p className="text-xs text-muted-foreground">Large text needs 3:1: from 24px, or from 19px in bold. Gradients are not for smaller text.</p>
        </div>
      )}
      {shade && (
        <>
          <div className="flex flex-col gap-3">
            <Reads label="White text" ratio={shade.ratio}><button className={btn} onClick={() => open(deepen(g))}>Make it as dark as it needs</button></Reads>
            <p className="text-xs text-muted-foreground">{shade.share ? `It reads on ${shade.share}% of the photo, even where that is white. ` : ''}The words stand where the shade is strongest.</p>
          </div>
          <Group title="Your photo">
            <button className={`${btn} self-start`} onClick={() => input.current?.click()}><Icon name="image" />{picture ? 'Another photo' : 'Try your photo'}</button>
            <AboutFile file={picture} what="one" />
          </Group>
        </>
      )}
    </div>
  );
  const range = (label: string, key: 'line' | 'radius', [least, most]: readonly [number, number]) => (
    <Slider steps={most - least} label={label} value={(set[key] - least) / (most - least)} format={() => `${set[key]} px`} defaultValue={(DEFAULTS[key] - least) / (most - least)} onChange={(v) => update({ [key]: Math.round(least + v * (most - least)) })} />
  );
  const borderPanel = (
    <div className="flex flex-col gap-5">
      <h2 className={title}>Border</h2>
      {range('Width', 'line', LINE)}
      {range('Corners', 'radius', RADIUS)}
      <Check checked={set.hollow} onChange={(hollow) => update({ hollow })} title="See-through inside">What is behind shows through. Otherwise the inside has a color of its own.</Check>
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={title}>Export</h2>
      <Chips label="Format" value={format} options={formats} onChange={setFormat} />
      <p className="-mt-1 text-xs text-muted-foreground">{out.note}</p>
      {use === 'border' && !set.hollow && format !== 'svg' && <Group title="Dark mode follows"><Chips label="Dark mode follows" value={set.darkBy} options={[{ id: 'system', label: 'The device' }, { id: 'class', label: 'A dark class' }]} onChange={(darkBy) => update({ darkBy })} /></Group>}
      <CodeBlock label={out.label} code={out.code} />
      {/* A plain link: the tool there reads the colours from the address. */}
      {link && <p className="text-xs text-muted-foreground"><a href={link} className={`rounded text-foreground underline underline-offset-2 ${focusRing}`}>Gradient generator</a> makes a picture or a video of it, with grain if you like.</p>}
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="CSS gradient" history={hist} pictures={use === 'overlay'} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shuffleButton}{downloadButton}{copyButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <Chips label="Use it for" value={use} options={USES} onChange={(next) => { setEditing(null); update({ use: next }); }} />
            <Stage set={set} g={g} photo={picture?.url ?? SAMPLE} onChange={change} />
            <ColourBar g={g} onStops={onStops} onEdit={edit} />
          </>
        }
        left={{ id: 'ready', label: 'Gradients', node: readyPanel }}
        right={[
          { id: 'colours', label: 'Colors', node: coloursPanel },
          { id: 'shape', label: 'Shape', node: shapePanel },
          use === 'border' ? { id: 'words', label: 'Border', node: borderPanel } : { id: 'words', label: 'Words', node: wordsPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{shuffleButton}<div className="flex-1" />{downloadButton}{copyButton}</>}
      />
      <input ref={input} type="file" accept={IMAGE_ACCEPT} className="hidden" aria-label="Photo to put behind the shade" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void take(file); }} />
      <EditColour editing={editing} g={g} onStops={onStops} onEdit={edit} />
      <Toaster theme={theme} />
    </div>
  );
}
