'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { ShareButton } from '@/components/share-button';
import { Slider } from '@/components/slider-row';
import { Check, Chips, ColourField, Group, copyText } from '@/components/tool-controls';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { IMAGE_ACCEPT, useImageDrop } from '@/lib/drop';
import { keepTrying, whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { dropPassedText, passedText } from '@/lib/pass-text';
import { saveBlob } from '@/lib/save';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import type { LoadedImage } from '@/lib/upload';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useNewest } from '@/state/newest';
import { printed } from './check';
import { Content } from './content';
import { DRAFT_KEY, isSettings } from './draft';
import { pixelsFor, sideOf } from './drawing';
import { LEVELS, type Level } from './encode';
import { COLOURINGS, LOOKS } from './looks';
import type { Format } from './make-file';
import { readBack } from './read-back';
import { CARDS, CORNERS, DEFAULTS, FRAMES, MARGIN, SHARE, SIZE, VEIL, firstCard, type CornerId, type Settings } from './settings';
import { SIGNS, signOf } from './signs';
import { LookThumb, MarkThumb } from './thumbs';
import { useCode } from './use-code';
import { CALM, thinVeil } from './veil';

/** To a page under this tool, beside what is being made. */
const more = (page: string, words: string) => <a className={`rounded-sm font-medium text-foreground underline underline-offset-2 ${focusRing}`} href={`/tools/qr-code/${page}`} target="_blank">{words}</a>;
/** What writes the files comes with the first one, and so does what reads a picture. */
const files = () => import('./files'), pictures = () => import('@/lib/upload');

const heading = 'text-[0.8125rem] font-semibold tracking-[0.02em]', small = 'text-xs text-muted-foreground';
/** What is behind a code without a background: something light, or dark for light squares. */
const CHECKER = (light: boolean) => `repeating-conic-gradient(rgb(127 127 127 / 0.16) 0 25%, transparent 0 50%) 0 0 / 18px 18px ${light ? '#FFFFFF' : '#262626'}`;
const note = 'flex items-center gap-3 rounded-xl bg-muted py-2 pr-2 pl-3 text-[0.8125rem] leading-snug';
const WIDTHS = [512, 1024, 2048, 4096], REPAIRS: Record<Level, string> = { L: '7%', M: '15%', Q: '25%', H: '30%' };
const PLACES = [{ id: 'hand', label: 'In the hand', metres: 0.25 }, { id: 'counter', label: 'On a counter', metres: 0.6 }, { id: 'wall', label: 'On a wall', metres: 2 }, { id: 'street', label: 'Across a street', metres: 10 }] as const;

/** A slider for a number within a range. `per` is what one step of it is. */
function Range({ label, value, within: [least, most], per = 1, say, onChange }: { label: string; value: number; within: readonly [number, number]; per?: number; say: (v: number) => string; onChange: (v: number) => void }) {
  return <Slider steps={Math.round((most - least) / per)} label={label} value={(value - least) / (most - least)} format={() => say(value)} onChange={(v) => onChange(Math.round((Math.round((v * (most - least)) / per) * per + least) * 100) / 100)} />;
}
const percent = (v: number) => `${Math.round(v * 100)}%`;
/** A ready one: a picture of it with its name under it. */
function Ready({ name, on, tall, children, onPick }: { name: string; on: boolean; tall?: boolean; children: ReactNode; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick} className={`flex w-full min-w-0 flex-col gap-1.5 rounded-lg text-left ${focusRing}`}>
      <span className={`${tall ? 'aspect-square' : 'h-9'} w-full overflow-clip rounded-lg ${on ? 'outline-2 outline-offset-2 outline-foreground' : 'shadow-[0_0_0_1px_var(--border)]'}`}>{children}</span>
      <span className="w-full truncate text-xs">{name}</span>
    </button>
  );
}
const FORMATS: { id: Format; label: string }[] = [{ id: 'png', label: 'PNG' }, { id: 'svg', label: 'SVG' }, { id: 'pdf', label: 'PDF' }];
/** A small choice, with a picture on it or with words. */
const choice = (on: boolean, words = false) => `inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium ${words ? 'px-3' : 'w-9'} ${on ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`;
const has = (now: object, ready: object) => Object.entries(ready).every(([k, v]) => now[k as keyof typeof now] === v);

export function QrCodeTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => readStored(DRAFT_KEY, isSettings) ?? DEFAULTS, isSettings, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  /** Never kept, and never in a link. */
  const [password, setPassword] = useState('');
  const [own, setOwn] = useState<LoadedImage | null>(null);
  const [chosen, setFormat] = useChosen<Format>(toolKey('qr-code', 'format'), oneOf(FORMATS), 'png'), [width, setWidth] = useState(1024), [real, setReal] = useState(false), [busy, setBusy] = useState(false);
  const [place, setPlace] = useState<(typeof PLACES)[number]['id']>('counter');
  const input = useRef<HTMLInputElement>(null);
  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));

  const { card } = set, format = card && chosen === 'pdf' ? 'svg' : chosen, sign = signOf(set.sign), { said, look, photo, drawing, wrong, shown, svg, found: seen } = useCode(set, password, own, sign), found = drawing ? [...seen, ...thinVeil(look)] : seen;

  /** What draws a card. It comes with the first one. */
  const [parts, setParts] = useState<typeof import('./card-parts') | null>(null), [printing, setPrinting] = useState<import('./card-parts').Printing>({}), wants = !!card && !parts;
  useEffect(() => {
    if (!wants) return;
    let live = true;
    void keepTrying(() => import('./card-parts'), () => live).then((m) => { if (m && live) setParts(m); });
    return () => { live = false; };
  }, [wants]);

  /** What the scanner of this device makes of it, and of which code that was. */
  const [tried, setTried] = useState<{ svg: string; reads: boolean | null } | null>(null), reads = drawing && tried?.svg === svg ? tried.reads : null;
  useEffect(() => {
    if (!drawing) return;
    const later = setTimeout(async () => setTried({ svg, reads: await readBack(async () => (await files()).drawCode(drawing, look, 4, photo)).catch(() => null) }), 350);
    return () => clearTimeout(later);
  }, [svg, drawing, look, photo]);

  // Only ever shown on this page: read from its own address in the browser.
  const newest = useNewest();
  const take = useCallback(async (file: File) => {
    try {
      const loaded = await newest(pictures().then((m) => m.loadImageFile(file)));
      if (!loaded) return;
      setOwn((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      setSet((s) => ({ ...s, sign: 'own' }));
    } catch (e) { toast(whyFailed(e, (e as Error).message)); }
  }, [newest, setSet]);
  useImageDrop(take);
  // What came along from a page under this tool, besides the settings in its link.
  const [logoComes] = useState(set.sign === 'own');
  useEffect(() => {
    const passed = passedText();
    if (passed?.startsWith('wifi:')) { dropPassedText(); queueMicrotask(() => setPassword(passed.slice(5))); }
    if (logoComes) void pictures().then((m) => m.takeHandOff()).then((file) => file && take(file), () => undefined);
  }, [logoComes, take]);

  /* ---------- out ---------- */

  const side = sideOf(shown, look), pixels = pixelsFor(side, width) * side, wide = drawing && printed(drawing, look, PLACES.find((p) => p.id === place)!.metres);
  const makeFile = async () => {
    if (!drawing) throw new Error(wrong!);
    const { makeFile, nameOf } = await import('./make-file'), made = { set: look, password, drawing, own: photo, says: said.says };
    return { blob: await makeFile(made, format, width, format === 'pdf' || (real && format === 'svg') ? wide! : undefined), name: nameOf(made, format) };
  };
  const makeBlob = async () => (await makeFile()).blob;
  const orSay = <T,>(what: () => T) => (wrong ? void toast(wrong) : what());
  const download = async () => {
    setBusy(true);
    try {
      const { blob, name } = await makeFile();
      saveBlob(blob, name);
      toast(`Downloaded ${name}`);
    } catch (e) { toast(whyFailed(e, 'The picture could not be made. Try a smaller size.')); } finally { setBusy(false); }
  };
  const copy = async () => { if (format === 'png') await copyPicture(makeBlob(), 'Picture copied'); else await copyText(await (await makeBlob()).text(), 'SVG copied'); };
  const shuffle = () => {
    const other = <T,>(list: T[], now: number) => list[(Math.max(0, now) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length];
    update({ ...other(LOOKS, LOOKS.findIndex((l) => has(set, l.set))).set, ...other(COLOURINGS, COLOURINGS.findIndex((c) => has(set, c.set))).set, marks: undefined, badge: undefined });
  };
  const shuffleButton = <button className={barWords} onClick={shuffle}><Icon name="shuffle" /><span>Shuffle</span></button>;
  const shareButton = <ShareButton label="Share the QR code" disabled={busy} make={async () => { if (wrong) { toast(wrong); return null; } return [await makeFile()]; }} />;
  const copyButton = (format === 'svg' || (canCopyPicture && format === 'png')) && <button className={barIcon} onClick={() => orSay(copy)} aria-label={`Copy ${format.toUpperCase()}`} title={`Copy ${format.toUpperCase()}`}><Icon name="copy" /><span className="max-sm:sr-only">Copy</span></button>;
  const downloadButton = <button className={btnPrimary} onClick={() => orSay(download)} {...off(busy)}><Icon name="download" />{busy ? 'Drawing' : 'Download'}</button>;

  /* ---------- panels ---------- */

  const { ink, second, ground } = set, spaced = ['single', 'rows', 'columns'].includes(set.body), pointed = ['diamond', 'star'].includes(set.body);
  const corner = (part: 'frame' | 'middle', name: string) => (
    <Group title={name}>
      <div className="flex flex-wrap gap-1" role="group" aria-label={name}>
        {FRAMES.map((id: CornerId) => (
          <button key={id} type="button" className={choice(set[part] === id)} aria-pressed={set[part] === id} aria-label={CORNERS[id].label} title={CORNERS[id].label} onClick={() => update({ [part]: id })}>
            <MarkThumb part={part} frame={part === 'frame' ? id : set.frame} middle={part === 'middle' ? id : set.middle} />
          </button>
        ))}
      </div>
    </Group>
  );
  const stylePanel = (
    <div className="flex flex-col gap-5">
      <h2 className={heading}>Style</h2>
      <ul aria-label="Looks" className="grid grid-cols-4 gap-2.5 max-[22rem]:grid-cols-3 sm:max-lg:grid-cols-6 side:grid-cols-4">
        {LOOKS.map((l) => <li key={l.name} className="min-w-0"><Ready name={l.name} on={has(set, l.set)} tall onPick={() => update(l.set)}><LookThumb look={l.set} name={`look-${l.set.body}-${l.set.frame}-${l.set.size * 100}`} ink={ink} second={second} ground={ground} /></Ready></li>)}
      </ul>
      {!pointed && <Range label="Roundness" value={set.round} within={[0, 1]} per={0.05} say={percent} onChange={(round) => update({ round })} />}
      {(spaced || pointed) && <Range label="Size of the squares" value={set.size} within={spaced ? [SIZE[0], 1] : SIZE} per={0.02} say={percent} onChange={(size) => update({ size })} />}
      {corner('frame', 'Corner marks')}
      {corner('middle', 'Middle of the marks')}
      <p className={small}>The three marks are what a scanner looks for first. Square ones were found by all six we tried, soft and round ones by four.</p>
    </div>
  );

  const coloursPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={heading}>Colors</h2>
      <ul aria-label="Ready colors" className="grid grid-cols-4 gap-2.5 max-[22rem]:grid-cols-3 sm:max-lg:grid-cols-6 side:grid-cols-4">
        {COLOURINGS.map(({ name, set: c }) => (
          <li key={name} className="min-w-0">
            <Ready name={name} on={has(set, c)} onPick={() => update(c)}><span className="flex size-full p-1.5" style={{ background: c.ground }}><span className="flex-1 rounded-[5px]" style={{ background: c.second ? `linear-gradient(in oklab 90deg, ${c.ink}, ${c.second})` : c.ink }} /></span></Ready>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <ColourField label={second ? 'From' : 'Squares'} hex={ink} onChange={(hex) => update({ ink: hex })} />
        {second && <ColourField label="To" hex={second} onChange={(hex) => update({ second: hex })} />}
        {set.marks && <ColourField label="Corner marks" hex={set.marks} onChange={(hex) => update({ marks: hex })} />}
        <ColourField label="Background" hex={ground} onChange={(hex) => update({ ground: hex })} disabled={set.clear} />
      </div>
      <Check checked={!!second} onChange={(on) => update({ second: on ? '#7C3AED' : undefined })} title="Gradient">From one color into another, over the whole code.</Check>
      {second && (
        <>
          <Chips label="Direction" value={set.blend} options={[{ id: 'linear', label: 'Straight' }, { id: 'radial', label: 'From the middle' }]} onChange={(blend) => update({ blend })} />
          {set.blend === 'linear' && <Range label="Angle" value={set.angle} within={[0, 360]} per={5} say={(v) => `${v}°`} onChange={(angle) => update({ angle })} />}
        </>
      )}
      <Check checked={!!set.marks} onChange={(on) => update({ marks: on ? second ?? ink : undefined })} title="Another color for the corner marks">For one bright brand color among dark squares.</Check>
      {!card && (
        <Group title="Behind the squares">
          <Chips label="Behind the squares" value={set.clear ? 'none' : set.veil ? 'veil' : 'all'} options={[{ id: 'all', label: 'Background' }, { id: 'veil', label: 'See-through' }, { id: 'none', label: 'Nothing' }]} onChange={(id) => update({ clear: id === 'none', veil: id === 'veil' ? CALM : undefined })} />
          {set.veil && !set.clear && <Range label="How much it covers" value={set.veil} within={VEIL} per={0.05} say={percent} onChange={(veil) => update({ veil })} />}
          {(set.clear || set.veil) && <p className={small}>{set.clear ? 'For a card, a box or a photo that is light where the code goes.' : 'For a photo or a pattern: it still shows, and the squares stand out from it.'}</p>}
        </Group>
      )}
      <Range label="Room around it" value={set.margin} within={MARGIN} say={(v) => (v === 1 ? '1 square' : `${v} squares`)} onChange={(margin) => update({ margin })} />
    </div>
  );

  // In steps of what there is room for: two squares more each time.
  const { size } = shown.code, odd = (v: number) => Math.round((v * size - 1) / 2) * 2 + 1, sizes = { least: Math.max(5, odd(SHARE[0])), most: Math.min(size - 14, odd(SHARE[1])) }, now = Math.min(sizes.most, Math.max(sizes.least, odd(set.share)));
  const middlePanel = (
    <div className="flex flex-col gap-4">
      <h2 className={heading}>Logo in the middle</h2>
      <div className="flex flex-wrap gap-1" role="group" aria-label="In the middle">
        <button type="button" className={choice(set.sign === 'none', true)} aria-pressed={set.sign === 'none'} onClick={() => update({ sign: 'none' })}>Nothing</button>
        <button type="button" className={choice(set.sign === 'own', true)} aria-pressed={set.sign === 'own'} onClick={() => { if (own) update({ sign: 'own' }); else input.current?.click(); }}><Icon name="image" />Your logo</button>
        {SIGNS.map((s) => <button key={s.id} type="button" className={choice(set.sign === s.id)} aria-pressed={set.sign === s.id} aria-label={s.label} title={s.label} onClick={() => update({ sign: s.id })}><svg viewBox="0 0 18 18" aria-hidden="true" className="size-[1.125rem]" fill="currentColor" fillRule="evenodd">{s.d.map((d) => <path key={d} d={d} />)}</svg></button>)}
      </div>
      {set.sign === 'own' && <div className="flex flex-col gap-2"><button type="button" className={`${btn} self-start`} onClick={() => input.current?.click()}><Icon name="image" />{own ? 'Another picture' : 'Choose it again'}</button></div>}
      {set.sign === 'own' && <AboutFile file={own} lead="Pictures are not kept with your work." what="one" />}
      {look.sign !== 'none' && (
        <>
          {sizes.most > sizes.least && <Slider label="Size" steps={(sizes.most - sizes.least) / 2} value={(now - sizes.least) / (sizes.most - sizes.least)} format={() => percent(now / size)} onChange={(v) => update({ share: Math.min(SHARE[1], Math.max(SHARE[0], (sizes.least + Math.round((v * (sizes.most - sizes.least)) / 2) * 2) / size)) })} />}
          <Range label="Round corners" value={set.corners} within={[0, 1]} per={0.05} say={percent} onChange={(corners) => update({ corners })} />
          <Check checked={!!set.badge} onChange={(on) => update({ badge: on ? set.marks ?? ink : undefined })} title="On a plate">A color of its own behind it, for a white logo or to stand out.</Check>
          {set.badge && <ColourField label="Plate" hex={set.badge} onChange={(hex) => update({ badge: hex })} />}
        </>
      )}
      <Group title="Can repair">
        <Chips label="Can repair" value={set.repair ?? 'auto'} options={[{ id: 'auto', label: `Auto (${REPAIRS[shown.code.level]})` }, ...LEVELS.map((id) => ({ id, label: REPAIRS[id] }))]} onChange={(id) => update({ repair: id === 'auto' ? undefined : id as Level })} />
        <p className={small}>How much of the code may be dirty, torn or covered. More of it takes more squares. Auto takes what the middle needs. {more('qr-code-error-correction', 'Try what each level stands')}</p>
      </Group>
    </div>
  );

  const cardPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={heading}>Card</h2>
      <Check checked={!!card} onChange={(on) => update({ card: on ? firstCard(set.kind) : undefined })} title="Put it on a card">With a few words, to print or to post.</Check>
      {card && parts && <parts.CardPanel set={look} card={card} password={password} drawing={shown} own={photo} sign={sign} title={`QR code. ${said.says}`} missing={wrong} printing={printing} onPrinting={setPrinting} onCard={(next) => update({ card: next })} />}
    </div>
  );

  const sharp = Math.floor((pixels / 300) * 25.4) / 10, paper = card && CARDS.find((c) => c.id === card.size);
  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={heading}>Export</h2>
      <Chips label="Format" value={format} options={card ? FORMATS.slice(0, 2) : FORMATS} onChange={setFormat} />
      {paper ? <p className={small}>{format === 'png' ? `${paper.px} pixels wide${paper.id === 'slide' ? '' : `, ${Math.round((paper.px / paper.w) * 2.54) * 10} for each inch of paper`}. ` : 'The words stay words: a program without the font Inter shows them in another one. '}The card as you see it, with the code on it.</p> : format === 'png' ? (
        <Group title="Pixels">
          <Chips label="Pixels" value={String(width)} options={WIDTHS.map((w) => ({ id: String(w), label: `${pixelsFor(side, w) * side}` }))} onChange={(w) => setWidth(Number(w))} />
          <p className={small}>Every square is a whole number of pixels, so its edges stay sharp. In print up to {sharp} cm ({(sharp / 2.54).toFixed(1)} in) wide.</p>
        </Group>
      ) : format === 'pdf' ? <p className={small}>For a print shop: sharp at any size, and as wide as it says below. Squares in black (#000000) take black ink alone.</p> : (
        <Group title="Width in the file">
          <Chips label="Width in the file" value={real ? 'cm' : 'px'} options={[{ id: 'px', label: '1024 px' }, { id: 'cm', label: wide ? `${wide} cm, to print` : 'To print' }]} onChange={(id) => setReal(id === 'cm')} />
          <p className={small}>Sharp at any size, in one path for each color. Opens in Illustrator, Figma, Inkscape and cutting machines.</p>
        </Group>
      )}
      {!card && <Group title="Where people scan it">
        <Chips label="Where people scan it" value={place} options={PLACES} onChange={setPlace} />
        {wide && <p className={small}>Print it at least <strong className="font-semibold text-foreground">{wide} cm ({(wide / 2.54).toFixed(1)} in)</strong> wide, with the room around it. {more('qr-code-size', 'See from how far it is read')}</p>}
      </Group>}
      <p className={small}>Already in your design? {more('qr-code-checker', 'Check it there')}</p>
      <p className={small}>QR Code is a registered trademark of DENSO WAVE INCORPORATED in Japan and in other countries.</p>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="QR codes" history={hist} pictures={set.sign === 'own'} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shuffleButton}{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <div className="hidden min-h-0 flex-1 lg:block" />
            <div className="relative grid min-h-0 flex-1 place-items-center [container-type:size] lg:flex-[1000_1_0%] lg:max-h-[30rem]">
              {card && parts ? <parts.CardStage set={look} card={card} password={password} drawing={shown} own={photo} sign={sign} faint={!!wrong} label={wrong ? 'No QR code yet' : `Card with a QR code. ${said.says}`} /> : <div className="relative w-[min(100cqw,100cqh,30rem)] overflow-clip rounded-xl forced-color-adjust-none shadow-[0_0_0_1px_var(--border)]" style={look.clear || look.veil ? { background: CHECKER(!found.some((f) => f.id === 'inverted')) } : undefined} role="img" aria-label={wrong ? 'No QR code yet' : `QR code. ${said.says}`}>
                <div className={`[&>svg]:block [&>svg]:w-full ${wrong ? 'opacity-10' : ''}`} dangerouslySetInnerHTML={{ __html: svg }} />
              </div>}
              {wrong && <p className="absolute max-w-[min(20rem,90%)] rounded-2xl bg-background px-4 py-2.5 text-center text-sm font-medium shadow-lg ring-1 ring-black/10">{wrong}</p>}
            </div>
            <div className="flex flex-none flex-col items-center gap-1.5 text-center text-sm" aria-live="polite">
              {drawing && (
                <>
                  <p className="max-w-full truncate font-medium">{said.says}</p>
                  {found.length === 0 && reads !== false ? <p className="flex items-center gap-1.5 text-muted-foreground"><Icon name="check" />Easy to scan{look.clear ? ' on something light' : look.veil ? ' on a photo or a color' : reads ? ', says the scanner of this device too' : ''}</p> : (
                    <ul className="flex w-full max-w-[30rem] flex-col gap-1.5 text-left max-lg:[&>li:nth-child(n+2)]:hidden">
                      {reads === false && <li className={note}><span className="min-w-0 flex-1"><span className="font-medium">Hard to scan.</span> The scanner of this device did not read it.</span></li>}
                      {found.map((f) => (
                        <li key={f.id} className={note}>
                          <span className="min-w-0 flex-1"><span className="font-medium">{f.grade === 2 ? 'Hard to scan.' : 'Some may miss it.'}</span> {f.says}</span>
                          {f.fix && <button type="button" className={`${btn} h-8 px-3 text-xs`} onClick={() => update(f.fix!.set)}>{f.fix.label}</button>}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
            <div className="hidden min-h-0 flex-1 lg:block" />
          </>
        }
        left={{ id: 'content', label: 'Content', node: <Content set={set} said={said} drawing={drawing} password={password} onPassword={setPassword} onSet={update} /> }}
        right={[
          { id: 'style', label: 'Style', node: stylePanel },
          { id: 'colours', label: 'Colors', node: coloursPanel },
          { id: 'middle', label: 'Logo', node: middlePanel },
          { id: 'card', label: 'Card', node: cardPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{shuffleButton}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      <input ref={input} type="file" accept={IMAGE_ACCEPT} className="hidden" aria-label="Logo to use" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void take(f); }} />
      <Toaster theme={theme} />
    </div>
  );
}
