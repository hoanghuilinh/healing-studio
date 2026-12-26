'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { ShareButton } from '@/components/share-button';
import { Slider } from '@/components/slider-row';
import { Check, Chips, CodeBlock, ColourField, Group, copyText } from '@/components/tool-controls';
import { AboutFile, ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { along, mixed } from '@/lib/blend';
import { canCopyPicture, copyPicture } from '@/lib/copy';
import { useImageDrop } from '@/lib/drop';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { saveBlob } from '@/lib/save';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, focusRing, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { IMAGE_ACCEPT, loadImageFile, type LoadedImage } from '@/lib/upload';
import { useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useLessMotion } from '@/state/less-motion';
import { useNewest } from '@/state/newest';
import { BlobShape, blobBox } from './blob-shape';
import { formatOf, formatsOf, outputOf } from './code';
import type { Photo } from './drawn';
import { canMove } from './layers';
import { LABELS, type Format } from './markup';
import { BLOBS, COLOURINGS, COLOURS, DEFAULTS, DIVIDERS, DRAFT_KEY, FILLS, HEIGHT, KINDS, LAYERS, LINE, PICTURES, PICTURE_LAYERS, POINTS, SECONDS, SHARE, SIZES, TALL, edgeById, isSettings, sizeOf, type BlobLook, type Divider, type Kind, type Picture, type Settings } from './settings';
import { Stage } from './stage';
import { DividerThumb, PictureThumb } from './thumbs';
import type { Edge } from './wave';

const SAMPLE: Photo = { url: '/tools/sample-landscape.svg', w: 1600, h: 1000 }, title = 'text-[0.8125rem] font-semibold tracking-[0.02em]';
const newSeed = () => Math.floor(Math.random() * 1e6);

/** A slider for a number within a range. `per` is what one step of it is. */
function Range({ label, value, within: [least, most], start, per = 1, unit = '', onChange }: { label: string; value: number; within: readonly [number, number]; start?: number; per?: number; unit?: string; onChange: (v: number) => void }) {
  const part = (v: number) => (v - least) / (most - least);
  return <Slider steps={Math.round((most - least) / per)} label={label} value={part(value)} format={() => `${value}${unit}`} defaultValue={start === undefined ? undefined : part(start)} onChange={(v) => onChange(Math.round((least + v * (most - least)) / per) * per)} />;
}
const Share = ({ label, value, within: [least, most] = [0, 1], onChange }: { label: string; value: number; within?: readonly [number, number]; onChange: (v: number) => void }) => (
  <Slider steps={Math.round((most - least) * 100)} label={label} value={(value - least) / (most - least)} format={() => `${Math.round(value * 100)}%`} onChange={(v) => onChange(Math.round((least + v * (most - least)) * 100) / 100)} />
);

/** The ready shapes of a use, in the colors chosen. */
function Ready({ names, chosen, shape, draw, onPick }: { names: string[]; chosen: number; shape: string; draw: (i: number) => ReactNode; onPick: (i: number) => void }) {
  return (
    <ul className={`grid gap-2.5 ${shape === 'aspect-square' ? 'grid-cols-3 sm:max-lg:grid-cols-6' : 'grid-cols-2 sm:max-lg:grid-cols-4 side:grid-cols-3'}`}>
      {names.map((name, i) => (
        <li key={name} className="min-w-0">
          <button type="button" className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={chosen === i} onClick={() => onPick(i)}>
            <span className={`${shape} w-full overflow-clip rounded-lg ${chosen === i ? 'outline-2 outline-offset-2 outline-foreground' : 'shadow-[0_0_0_1px_var(--border)]'}`}>{draw(i)}</span>
            <span className="truncate text-xs">{name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** For each kind of shape its own. */
const areFormats = (v: unknown): v is Partial<Record<Kind, Format>> => !!v && typeof v === 'object' && Object.values(v).every((f) => typeof f === 'string' && Object.hasOwn(LABELS, f));

export function ShapeTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => readStored(DRAFT_KEY, isSettings) ?? DEFAULTS, isSettings, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [chosen, choose] = useChosen(toolKey('shape', 'format'), areFormats, {});
  const [twice, setTwice] = useState(false), [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<boolean | null>(null), less = useLessMotion(), plays = asked ?? !less;
  const [picture, setPicture] = useState<LoadedImage | null>(null), photo = picture ? { url: picture.url, w: picture.width, h: picture.height } : SAMPLE;
  const input = useRef<HTMLInputElement>(null);

  const { kind, divider: d, picture: p, blob: b } = set, wave = kind === 'picture' ? p : d, info = edgeById(wave.edge);
  const update = <K extends Kind>(part: K, patch: Partial<Settings[K]>) => setSet((s) => ({ ...s, [part]: { ...s[part], ...patch } }));
  /** What a divider and a picture have in common. */
  const bend = (patch: Partial<Edge>) => update(kind === 'picture' ? 'picture' : 'divider', patch);

  const format = formatOf(set, chosen[kind]), out = useMemo(() => outputOf(set, format), [set, format]), label = LABELS[format];
  const size = sizeOf(p), times = twice ? 2 : 1;
  const moves = kind === 'divider' ? d.moves && canMove(d) : kind === 'blob' && b.moves;

  // Only ever shown on this page: the photo is read from its own address in the browser.
  const newest = useNewest();
  const take = useCallback(async (file: File) => {
    try {
      const loaded = await newest(loadImageFile(file));
      if (!loaded) return;
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return loaded; });
      setSet((s) => (s.kind === 'divider' ? { ...s, divider: { ...s.divider, clear: true } } : { ...s, kind: 'blob', blob: { ...s.blob, fill: 'photo' } }));
    } catch (e) { toast((e as Error).message); }
  }, [newest, setSet]);
  useImageDrop(take);
  const choosePhoto = <div className="flex flex-col gap-2"><button type="button" className={`${btn} self-start`} onClick={() => input.current?.click()}><Icon name="image" />{picture ? 'Another photo' : 'Try your photo'}</button><AboutFile file={picture} what="one" /></div>;

  /* ---------- out ---------- */

  const makePng = async () => (await import('./draw')).pngOf(set, times, photo.url);
  const makeFile = async () => ({ blob: out.code === undefined ? await makePng() : new Blob([out.code], { type: out.mime }), name: kind === 'picture' && out.code === undefined ? out.file.replace('.', `-${size.w * times}x${size.h * times}.`) : out.file });
  const download = async () => {
    setBusy(true);
    try {
      const { blob, name } = await makeFile();
      saveBlob(blob, name);
      toast(`Downloaded ${name}`);
    } catch (e) { toast(whyFailed(e, 'The picture could not be made. Try a smaller size.')); } finally { setBusy(false); }
  };
  const copy = () => (out.code === undefined ? copyPicture(makePng(), 'Picture copied') : copyText(out.code, `${label} copied`));
  const shuffle = () => {
    const other = <T,>(list: T[], now: number) => list[(Math.max(0, now) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length], seed = newSeed();
    if (kind === 'divider') update('divider', { ...other(DIVIDERS, readyAt).set, seed });
    else if (kind === 'picture') update('picture', { ...other(PICTURES, readyAt).set, seed, colours: other(COLOURINGS, COLOURINGS.findIndex((c) => String(c.colours) === String(p.colours))).colours });
    else update('blob', { ...other(BLOBS, readyAt).set, seed });
  };
  const shuffleButton = <button className={barWords} onClick={shuffle}><Icon name="shuffle" /><span>Shuffle</span></button>;
  const shareButton = <ShareButton label={`Share ${label}`} disabled={busy} make={async () => [await makeFile()]} />;
  const copyButton = (out.code !== undefined || canCopyPicture) && <button className={barIcon} onClick={copy} aria-label={`Copy ${label}`} title={`Copy ${label}`}><Icon name="copy" /><span className="max-sm:sr-only">Copy</span></button>;
  const downloadButton = <button className={btnPrimary} onClick={download} {...off(busy)}><Icon name="download" />{busy ? 'Drawing' : 'Download'}</button>;

  /* ---------- panels ---------- */

  const has = (now: object, ready: object) => Object.entries(ready).every(([k, v]) => now[k as keyof typeof now] === v);
  const readyAt = kind === 'divider' ? DIVIDERS.findIndex((r) => has(d, r.set)) : kind === 'picture' ? PICTURES.findIndex((r) => has(p, r.set)) : BLOBS.findIndex((r) => has(b, r.set));
  // They follow the colors, not the sliders: those would draw all of them again at every step.
  const { above, below, clear, behind } = d, colours = p.colours, { fill, colour, second, angle, line } = b;
  const thumbs = useMemo(() => {
    if (kind === 'divider') return DIVIDERS.map((r) => ({ ...DEFAULTS.divider, ...r.set, above, below, behind, clear: false }) satisfies Divider).map((x, i) => <DividerThumb key={i} d={x} />);
    if (kind === 'picture') return PICTURES.map((r) => ({ ...r.set, size: 'screen', colours }) satisfies Picture).map((x, i) => <PictureThumb key={i} p={x} />);
    return BLOBS.map((r) => ({ ...DEFAULTS.blob, ...r.set, fill, colour, second, angle, line: Math.max(line, 24) }) satisfies BlobLook)
      .map((x, i) => <svg key={i} viewBox={blobBox(x)} aria-hidden="true" className="block size-full p-2"><BlobShape b={x} name={`ready-${i}`} /></svg>);
  }, [kind, above, below, behind, colours, fill, colour, second, angle, line]);
  const readyPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={title}>Shapes</h2>
      <Ready key={kind} names={(kind === 'divider' ? DIVIDERS : kind === 'picture' ? PICTURES : BLOBS).map((r) => r.name)} chosen={readyAt} shape={kind === 'blob' ? 'aspect-square' : 'aspect-video'} draw={(i) => thumbs[i]}
        onPick={(i) => { if (kind === 'divider') update('divider', DIVIDERS[i].set); else if (kind === 'picture') update('picture', PICTURES[i].set); else update('blob', BLOBS[i].set); }} />
    </div>
  );

  const again = (on: boolean, change: (seed: number) => void) => on && <button type="button" className={btn} onClick={() => change(newSeed())}><Icon name="shuffle" />New arrangement</button>;
  const seconds = (words: string, value: number, change: (seconds: number) => void) => <Range label={words} value={value} within={SECONDS} unit=" s" onChange={change} />;
  const adjustPanel = (
    <div className="flex flex-col gap-5">
      <h2 className={title}>Adjust</h2>
      {kind === 'blob' ? (
        <>
          <Range label="Points" value={b.points} within={POINTS} onChange={(points) => update('blob', { points })} />
          <Share label="Unevenness" value={b.uneven} onChange={(uneven) => update('blob', { uneven })} />
          <div className="flex flex-wrap gap-2">{again(b.uneven > 0, (seed) => update('blob', { seed }))}</div>
          <Check checked={b.moves} onChange={(on) => { update('blob', { moves: on }); setAsked(on || null); }} title="It moves">It flows from one shape into the next, and back to the first.</Check>
          {b.moves && seconds('One round', b.seconds, (s) => update('blob', { seconds: s }))}
        </>
      ) : (
        <>
          {info.most > 1 && <Range label={info.parts} value={wave.count} within={[1, info.most]} onChange={(count) => bend({ count })} />}
          <Share label="Unevenness" value={wave.uneven} onChange={(uneven) => bend({ uneven })} />
          <Range label="Layers" value={wave.layers} within={kind === 'picture' ? PICTURE_LAYERS : LAYERS} onChange={(layers) => bend({ layers })} />
          {kind === 'divider' ? <Range label="Height" value={d.height} within={HEIGHT} per={2} unit=" px" onChange={(height) => update('divider', { height })} /> : (
            <>
              <Share label="How far they reach" value={p.share} within={SHARE} onChange={(share) => update('picture', { share })} />
              <Share label="Up and down" value={p.tall} within={TALL} onChange={(tall) => update('picture', { tall })} />
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {again(wave.uneven > 0 || wave.edge === 'torn', (seed) => bend({ seed }))}
            <button type="button" className={btn} onClick={() => bend({ mirror: !wave.mirror })}>Mirror</button>
          </div>
          <Check checked={wave.hangs} onChange={(hangs) => update(kind, { hangs })} title="It hangs down">{kind === 'picture' ? 'The layers come from the top of the picture.' : 'The section above reaches into the one below.'}</Check>
          {kind === 'divider' && canMove(d) && (
            <>
              <Check checked={d.moves} onChange={(on) => { update('divider', { moves: on }); setAsked(on || null); }} title="It moves">The layers drift sideways, the front one fastest.</Check>
              {d.moves && seconds('One page width', d.seconds, (s) => update('divider', { seconds: s }))}
            </>
          )}
        </>
      )}
    </div>
  );

  const paint = (at: number, hex: string) => update('picture', { colours: colours.map((c, i) => (i === at ? hex : c)) });
  const place = (i: number) => (i === 0 ? 'Behind' : i === colours.length - 1 ? 'Front' : colours.length === 3 ? 'Middle' : `Middle ${i}`);
  const coloursPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={title}>Colors</h2>
      {kind === 'divider' && (
        <>
          <div className="flex flex-col gap-2">
            <ColourField label="Above" hex={above} onChange={(hex) => update('divider', { above: hex })} disabled={clear && !d.hangs} />
            <ColourField label="Below" hex={below} onChange={(hex) => update('divider', { below: hex })} disabled={clear && d.hangs} />
          </div>
          <button type="button" className={`${btn} self-start`} onClick={() => update('divider', { above: below, below: above })}>Swap colors</button>
          {d.layers > 1 && (
            <>
              <Check checked={!!behind} onChange={(on) => update('divider', { behind: on ? mixed(d.hangs ? above : below, '#FFFFFF', 0.7) : undefined })} title="Another color behind">For the layer furthest back: the white inside of torn paper, or a line that stands out.</Check>
              {behind && <ColourField label="Behind" hex={behind} onChange={(hex) => update('divider', { behind: hex })} />}
            </>
          )}
          <Check checked={clear} onChange={(on) => update('divider', { clear: on })} title={d.hangs ? 'Nothing below' : 'Nothing above'}>For a photo or a gradient {d.hangs ? 'down' : 'up'} there. The layers behind turn see-through.</Check>
          {clear && choosePhoto}
        </>
      )}
      {kind === 'picture' && (
        <>
          <ul className="flex flex-col gap-2">
            {colours.map((c, i) => (
              <li key={i} className="flex items-center gap-1 *:first:flex-1">
                <ColourField label={place(i)} hex={c} onChange={(hex) => paint(i, hex)} />
                {colours.length > COLOURS[0] && <button type="button" className={iconBtn} aria-label={`Remove ${place(i).toLowerCase()} color`} onClick={() => update('picture', { colours: colours.filter((_, k) => k !== i) })}><Icon name="xmark" /></button>}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {colours.length < COLOURS[1] && <button type="button" className={btn} onClick={() => update('picture', { colours: [...colours.slice(0, -1), along(colours, 1 - 0.5 / (colours.length - 1)), colours[colours.length - 1]] })}><Icon name="plus" />Add color</button>}
            <button type="button" className={btn} onClick={() => update('picture', { colours: [...colours].reverse() })}>Front to back</button>
          </div>
          <Group title="Ready colors">
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Ready colors">
              {COLOURINGS.map((c) => {
                const on = String(c.colours) === String(colours);
                return (
                  <button key={c.name} type="button" aria-pressed={on} onClick={() => update('picture', { colours: c.colours })} className={`flex min-w-0 flex-col gap-1 rounded-lg text-left ${focusRing}`}>
                    <span className={`flex h-8 w-full flex-col overflow-clip rounded-md ${on ? 'outline-2 outline-offset-2 outline-foreground' : 'shadow-[0_0_0_1px_var(--border)]'}`}>{[0, 0.33, 0.67, 1].map((t) => <span key={t} className="flex-1" style={{ background: along(c.colours, t) }} />)}</span>
                    <span className="mt-0.5 w-full text-xs leading-tight wrap-break-word">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </Group>
        </>
      )}
      {kind === 'blob' && (
        <>
          <Chips label="Fill" value={fill} options={FILLS} onChange={(f) => update('blob', { fill: f })} />
          {fill === 'photo' ? choosePhoto : (
            <div className="flex flex-col gap-2">
              <ColourField label={fill === 'gradient' ? 'From' : fill === 'outline' ? 'Line' : 'Blob'} hex={colour} onChange={(hex) => update('blob', { colour: hex })} />
              {fill === 'gradient' && <ColourField label="To" hex={second} onChange={(hex) => update('blob', { second: hex })} />}
            </div>
          )}
          {fill === 'gradient' && <Range label="Angle" value={angle} within={[0, 360]} start={135} unit="°" onChange={(v) => update('blob', { angle: v })} />}
          {fill === 'outline' && <Range label="Line width" value={line} within={LINE} unit=" px" onChange={(v) => update('blob', { line: v })} />}
        </>
      )}
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className={title}>Export</h2>
      <Chips label="Format" value={format} options={formatsOf(set).map((id) => ({ id, label: LABELS[id] }))} onChange={(f) => choose({ ...chosen, [kind]: f })} />
      <p className="-mt-1 text-xs text-muted-foreground">{out.note}</p>
      {kind === 'picture' && <Group title="Size"><Chips label="Size" value={p.size} options={SIZES} onChange={(next) => update('picture', { size: next })} /></Group>}
      {kind === 'picture' && format === 'png' && <Group title="Pixels"><Chips label="Pixels" value={twice ? '2' : '1'} options={[1, 2].map((k) => ({ id: String(k), label: `${size.w * k}×${size.h * k}` }))} onChange={(k) => setTwice(k === '2')} /></Group>}
      {out.code !== undefined && <CodeBlock label={label} code={out.code} />}
    </div>
  );

  const name = readyAt < 0 ? 'Your shape' : (kind === 'divider' ? DIVIDERS : kind === 'picture' ? PICTURES : BLOBS)[readyAt].name;
  const about = kind === 'divider' ? `${name} between two sections of a page, on a computer and on a phone` : kind === 'picture' ? `${name}, a picture of ${p.layers} layers` : `${name}, a blob`;
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Waves and blobs" history={hist} pictures={kind === 'blob' ? fill === 'photo' : clear} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shuffleButton}{shareButton}{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <div className="flex items-center justify-between gap-2">
              <Chips label="Make a" value={kind} options={KINDS} onChange={(k) => setSet((s) => ({ ...s, kind: k }))} />
              {moves && <button type="button" className={`${iconBtn} -my-1`} onClick={() => setAsked(!plays)} aria-label={plays ? 'Pause' : 'Play'} title={plays ? 'Pause' : 'Play'}><Icon name={plays ? 'media-pause' : 'media-play'} /></button>}
            </div>
            <Stage set={set} photo={photo} plays={plays} label={about} />
          </>
        }
        left={{ id: 'shapes', label: 'Shapes', node: readyPanel }}
        right={[
          { id: 'adjust', label: 'Adjust', node: adjustPanel },
          { id: 'colours', label: 'Colors', node: coloursPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{shuffleButton}<div className="flex-1" />{shareButton}{copyButton}{downloadButton}</>}
      />
      <input ref={input} type="file" accept={IMAGE_ACCEPT} className="hidden" aria-label="Photo to use" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void take(file); }} />
      <Toaster theme={theme} />
    </div>
  );
}
