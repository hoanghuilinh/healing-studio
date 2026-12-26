// The canvas and the panels for words on a picture.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { Icon } from '@/components/icon';
import { RecentColours } from '@/components/colour-parts';
import { Slider } from '@/components/slider-row';
import { Check, Chips, CodeBlock, Group } from '@/components/tool-controls';
import { drawPicture } from '@/lib/draw-picture';
import { across, letGo, movable } from '@/lib/movable';
import { off } from '@/lib/off';
import { HIDDEN } from '@/lib/reads';
import { btn, focusRing, iconBtn } from '@/lib/ui';
import { useHidden } from '@/state/hidden';
import { ColourInput } from '../color-converter/colour-input';
import { readColour, type Colour } from '../color-converter/convert';
import { hexOf, scoreText, seen, type Goal } from './contrast';
import { around, bestPlace, failing, isEnough, judge, justEnough, layerCss, wantsDark, type Box, type Layer, type Pixels } from './picture';
import { GoalPicker, HEADING, needText } from './pair-view';
import type { OnPicture, Settings } from './settings';

export interface Source { image: HTMLImageElement; w: number; h: number; name: string; own: boolean }
/** Large enough for what the eye sees between the letters, small enough to look at all of it while the words move. */
const LOOK_AT = 360;

function shrink({ image, w, h }: Source): Pixels {
  const k = Math.min(1, LOOK_AT / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  // A page shows through a see-through picture, and most are white.
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, c.width, c.height);
  drawPicture(g, image, 0, 0, c.width, c.height);
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}

/** Everything the canvas and the panels need to know about the words where they are. */
export function useOnPicture(set: Settings, source: Source | null) {
  /** The place of each line of the words, from their top left corner. */
  const [offsets, setOffsets] = useState<Box[]>([]);
  const hidden = useHidden(), pixels = useMemo(() => (source && !hidden ? shrink(source) : null), [source, hidden]);
  const { picture: p, goal } = set, text = seen({ ...p.text, a: 1 });
  const lines = offsets.map((o) => ({ ...o, x: p.x + o.x, y: p.y + o.y }));
  const layer: Layer = { kind: p.layer, dark: wantsDark(text), strength: p.strength }, at = lines.length && pixels ? { pixels, lines, box: around(lines) } : null;
  const enough = (kind: Layer['kind']) => (at && kind !== 'none' ? justEnough(at.pixels, at.lines, text, goal, { ...layer, kind }) : null);
  return {
    source, pixels, text, hex: hexOf(text), layer, setOffsets, enough,
    box: at?.box ?? null,
    result: at && judge(at.pixels, at.lines, text, goal, layer),
    css: at && layerCss(layer, at.box),
    /** Where the top left corner has to be for the words to be read best. */
    best: (): Pick<OnPicture, 'x' | 'y'> | null => { if (!at) return null; const b = bestPlace(at.pixels, at.box, text, goal); return { x: Math.max(0, p.x + b.x - at.box.x), y: Math.max(0, p.y + b.y - at.box.y) }; },
  };
}
export type Look = ReturnType<typeof useOnPicture>;

/** Hatches the parts where the words could not be read, light beside dark so that it shows on anything. */
function hatch(canvas: HTMLCanvasElement, p: Pixels, fails: Uint8Array) {
  const k = Math.min(2, window.devicePixelRatio || 1), w = canvas.width = Math.round(canvas.clientWidth * k), h = canvas.height = Math.round(canvas.clientHeight * k), g = canvas.getContext('2d')!;
  const small = document.createElement('canvas'), s = small.getContext('2d')!;
  small.width = p.w;
  small.height = p.h;
  const where = s.createImageData(p.w, p.h);
  fails.forEach((v, i) => { where.data[i * 4 + 3] = v * 255; });
  s.putImageData(where, 0, 0);
  g.drawImage(small, 0, 0, w, h);
  const tile = document.createElement('canvas'), n = tile.width = tile.height = Math.round(9 * k), t = tile.getContext('2d')!;
  t.lineWidth = k;
  for (const [colour, off] of [['rgb(0 0 0 / 0.55)', 0], ['rgb(255 255 255 / 0.7)', k * 1.4]] as const) {
    t.strokeStyle = colour;
    t.beginPath();
    for (const x of [-n, 0, n]) { t.moveTo(x + off - 1, n + 1); t.lineTo(x + off + n + 1, -1); }
    t.stroke();
  }
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = g.createPattern(tile, 'repeat')!;
  g.fillRect(0, 0, w, h);
}

/** Measures the lines of the words again whenever they may have moved against each other. */
function useLines(wordsRef: RefObject<HTMLElement | null>, stageRef: RefObject<HTMLElement | null>, key: string, onLines: Look['setOffsets']): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const words = wordsRef.current, stage = stageRef.current;
    if (!words || !stage) return;
    const measure = () => {
      const range = document.createRange(), all = stage.getBoundingClientRect(), from = words.getBoundingClientRect();
      if (!all.width) return;
      range.selectNodeContents(words);
      const next = Array.from(range.getClientRects(), (r) => ({ x: (r.left - from.left) / all.width, y: (r.top - from.top) / all.height, w: r.width / all.width, h: r.height / all.height })).filter((b) => b.w > 0.001);
      onLines((old) => (old.length === next.length && next.every((b, i) => (['x', 'y', 'w', 'h'] as const).every((s) => Math.abs(b[s] - old[i][s]) < 0.0005)) ? old : next));
      setWidth(Math.round(all.width));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(stage);
    document.fonts.addEventListener('loadingdone', measure);
    return () => { watch.disconnect(); document.fonts.removeEventListener('loadingdone', measure); };
  }, [wordsRef, stageRef, key, onLines]);
  return width;
}

export function PictureCanvas({ set, look, marks, onSet }: { set: Settings; look: Look; marks: boolean; onSet: (patch: Partial<OnPicture>) => void }) {
  const { picture: p, goal } = set, { source, pixels, text, layer, box, result } = look;
  const stageRef = useRef<HTMLDivElement>(null), wordsRef = useRef<HTMLButtonElement>(null), marksRef = useRef<HTMLCanvasElement>(null), grabRef = useRef<{ x: number; y: number } | null>(null);
  /** The words go where the picture is pressed next: for who cannot drag them there (WCAG 2.5.7). */
  const [held, setHeld] = useState(false), movedRef = useRef(false);
  const width = useLines(wordsRef, stageRef, `${p.words} ${p.size} ${p.w} ${p.align} ${source?.w}/${source?.h}`, look.setOffsets);
  // Only a fade depends on where the words are.
  const place = layer.kind === 'fade' && box ? `${box.x} ${box.y} ${box.w} ${box.h}` : '';
  const drawRef = useRef<() => void>(() => {});
  useEffect(() => { drawRef.current = () => { if (marksRef.current && pixels) hatch(marksRef.current, pixels, failing(pixels, box ?? { x: 0, y: 0, w: 1, h: 1 }, text, goal, layer)); }; });
  useEffect(() => { if (marks) drawRef.current(); }, [marks, pixels, width, place, look.hex, goal.rule, goal.level, layer.kind, layer.strength]);

  const move = (x: number, y: number) => {
    const el = wordsRef.current!.getBoundingClientRect(), all = stageRef.current!.getBoundingClientRect(), own = box ?? { x: p.x, y: p.y, w: el.width / all.width, h: el.height / all.height };
    // The words stay on the picture, the empty rest of their last line need not.
    const left = own.x - p.x, top = own.y - p.y, within = (v: number, from: number, size: number) => Math.min(1 - size - from, Math.max(-from, v));
    onSet({ x: Math.max(0, within(x, left, own.w)), y: Math.max(0, within(y, top, own.h)) });
  };
  const press = (e: MouseEvent) => {
    const words = wordsRef.current!, own = words.getBoundingClientRect(), all = stageRef.current!.getBoundingClientRect(), on = e.target === words;
    if (held && !on) move((e.clientX - all.left - own.width / 2) / all.width, (e.clientY - all.top - own.height / 2) / all.height);
    setHeld(on && !held && !movedRef.current);
  };
  const ok = !!result && isEnough(result.share);
  return (
    <>
      <p role="status" className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        {result && <strong className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{scoreText(result.worst, goal.rule)}</strong>}
        <span className="text-sm">{source && !pixels ? HIDDEN : !result ? 'Write some words to check them.' : ok ? 'at its weakest: it can be read everywhere' : `at its weakest: ${Math.max(1, Math.round((1 - result.share) * 100))}% of the place is below ${needText(goal)}`}</span>
      </p>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0 grid place-items-center [container-type:size]">
          {source && (
            <div ref={stageRef} onClick={press} className={`relative overflow-hidden rounded-lg forced-color-adjust-none shadow-[0_0_0_1px_var(--border)] [container-type:inline-size] ${held ? 'cursor-crosshair' : ''}`} style={{ width: `min(100cqw, calc(100cqh * ${source.w / source.h}))`, aspectRatio: `${source.w} / ${source.h}` }}>
              <img src={source.image.src} alt={source.own ? 'Your picture' : 'A lake between hills, as a sample'} draggable={false} className="block size-full" />
              {look.css && <div aria-hidden="true" className="absolute inset-0" style={{ background: look.css }} />}
              {marks && <canvas ref={marksRef} role="img" aria-label="Hatched where the words could not be read" className="pointer-events-none absolute inset-0 size-full" />}
              <button ref={wordsRef} dir="auto" className={`absolute block cursor-move touch-none leading-[1.15] font-semibold tracking-tight [overflow-wrap:anywhere] whitespace-pre-wrap select-none ${p.align === 'center' ? 'text-center' : 'text-left'} ${held ? 'outline-2 outline-offset-4 outline-current outline-dashed' : focusRing}`}
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.w * 100}%`, fontSize: `${p.size * 100}cqw`, color: look.hex }}
                {...movable(`${p.words || 'No words'}. Drag or use the arrow keys to move them`, across(p.x, p.y), p.x * 100, true)}
                onPointerDown={(e) => { if (e.button) return; const at = e.currentTarget.getBoundingClientRect(); e.currentTarget.setPointerCapture(e.pointerId); movedRef.current = false; grabRef.current = { x: e.clientX - at.left, y: e.clientY - at.top }; }}
                onPointerMove={(e) => { if (letGo(e)) grabRef.current = null; const grab = grabRef.current, all = stageRef.current!.getBoundingClientRect(); if (grab) { movedRef.current = true; move((e.clientX - grab.x - all.left) / all.width, (e.clientY - grab.y - all.top) / all.height); } }}
                onPointerUp={() => { grabRef.current = null; }} onPointerCancel={() => { grabRef.current = null; }}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 0.05 : 0.01, by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
                  if (by) { e.preventDefault(); move(p.x + by[0], p.y + by[1]); }
                }}>{p.words}</button>
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground max-lg:hidden">Drag the words to another place, or press them and then the place. Arrow keys move them too.</p>
    </>
  );
}

const WHITE = readColour('#FFFFFF')!, BLACK = readColour('#000000')!;
export function WordsPanel({ set, look, recent, onSet, onDone, onChoose, onRemove }: { set: Settings; look: Look; recent: string[]; onSet: (patch: Partial<OnPicture>) => void; onDone: (c: Colour) => void; onChoose: () => void; onRemove: () => void }) {
  const { picture: p } = set, { source, hex } = look;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h2 className={HEADING}>Picture</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button className={btn} onClick={onChoose}><Icon name="image" />{source?.own ? 'Replace' : 'Choose picture'}</button>
          {source?.own && <button className={iconBtn} onClick={onRemove} aria-label={`Remove ${source.name}`} title="Remove"><Icon name="xmark" /></button>}
        </div>
        <p className="text-xs text-muted-foreground">{source?.own ? `${source.name}, ${source.w}×${source.h}. ` : <>Showing a sample. <span className="pointer-coarse:hidden">Drop a picture anywhere, or paste one. </span></>}It never leaves your device.</p>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className={HEADING}><label htmlFor="on-picture">Words</label></h2>
        <textarea id="on-picture" rows={2} maxLength={200} value={p.words} onChange={(e) => onSet({ words: e.target.value })} className={`min-h-16 resize-y rounded-xl bg-muted px-3 py-2.5 text-sm leading-relaxed ${focusRing}`} />
        <ColourInput label="Color of the words, in any format" value={p.text} swatch onColour={(text) => onSet({ text: { ...text, a: 1 } })} onDone={onDone} />
        <Chips label="Color of the words" value={hex === '#FFFFFF' ? 'white' : hex === '#000000' ? 'black' : null} options={[{ id: 'white', label: 'White' }, { id: 'black', label: 'Black' }]} onChange={(v) => onSet({ text: v === 'white' ? WHITE : BLACK })} />
        <RecentColours recent={recent} onPick={(h) => onSet({ text: readColour(h)! })} />
      </div>
      <Slider label="Size" steps={180} value={(p.size - 0.02) / 0.18} format={() => `${(p.size * 100).toFixed(1)}%`} onChange={(v) => onSet({ size: 0.02 + v * 0.18 })} />
      <Slider label="Width" steps={90} value={(p.w - 0.1) / 0.9} format={() => `${Math.round(p.w * 100)}%`} onChange={(v) => { const w = 0.1 + v * 0.9; onSet({ w, x: Math.min(p.x, 1 - w) }); }} />
      <Group title="Lines"><Chips label="Lines" value={p.align} options={[{ id: 'left', label: 'From the left' }, { id: 'center', label: 'Centered' }]} onChange={(align) => onSet({ align })} /></Group>
    </div>
  );
}

export function PlacePanel({ set, look, marks, onMarks, onGoal, onSet }: { set: Settings; look: Look; marks: boolean; onMarks: (on: boolean) => void; onGoal: (goal: Goal) => void; onSet: (patch: Partial<OnPicture>) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Place</h2>
      <GoalPicker goal={set.goal} onGoal={onGoal} />
      <div className="flex flex-col items-start gap-2">
        <button className={btn} {...off(!look.box)} onClick={() => { const best = look.best(); if (best) onSet(best); }}><Icon name="magic-wand" />Find the best place</button>
        <p className="text-xs text-muted-foreground">Moves the words to where the picture alone carries them best.</p>
      </div>
      <Check checked={marks} onChange={onMarks} title="Mark where it fails">Hatched: this color cannot be read there.</Check>
    </div>
  );
}

const KINDS = [{ id: 'none', label: 'None' }, { id: 'even', label: 'Even' }, { id: 'fade', label: 'Fade' }] as const;
export function LayerPanel({ set, look, onSet, code }: { set: Settings; look: Look; onSet: (patch: Partial<OnPicture>) => void; code: string }) {
  const { picture: p, goal } = set, { layer, result } = look, enough = look.enough(p.layer), colour = layer.dark ? 'black' : 'white';
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Layer</h2>
      <Group title="Between the picture and the words">
        <Chips label="Layer" value={p.layer} options={KINDS} onChange={(kind) => onSet({ layer: kind, strength: look.enough(kind) ?? p.strength })} />
        <p className="text-xs text-muted-foreground">{p.layer === 'even' ? `The same ${colour} all over the picture.` : p.layer === 'fade' ? `Full ${colour} behind the words, fading out beyond them.` : result && !isEnough(result.share) ? 'Try one: it starts at the least strength that is enough.' : 'The words can be read without one.'}</p>
      </Group>
      {p.layer !== 'none' && (
        <>
          <Slider label="Strength" value={p.strength} onChange={(strength) => onSet({ strength })} />
          {enough === null ? <p className="text-sm">No strength of {colour} is enough for {needText(goal)} with this text. Make the words white or black.</p>
            : Math.round(p.strength * 100) !== Math.round(enough * 100) && <button className={`${btn} self-start`} onClick={() => onSet({ strength: enough })}><Icon name="check" />Just enough: {Math.round(enough * 100)}%</button>}
          <CodeBlock label="CSS" code={code} />
        </>
      )}
    </div>
  );
}
