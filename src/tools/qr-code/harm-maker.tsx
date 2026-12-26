'use client';

// The maker on the page about repair: a code to spill ink on and to scratch, and what is left of it at each of the four levels.
import { useDeferredValue, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Chips } from '@/components/choices';
import { Row, card, ring } from '@/components/maker';
import { letGo } from '@/lib/movable';
import { off } from '@/lib/off';
import { focusRing } from '@/lib/ui';
import { AsSeen } from './as-seen';
import { Covers } from './covers';
import { LEVELS, encode, type Level } from './encode';
import { harmOf, harmed, laid, type Cover, type Spot } from './harm';
import { HARMS, INK_SPOT, WORN, type HarmId } from './harms';
import { LinkField, Shown } from './look-parts';
import { Take, useMaking } from './maker-parts';
import { useCode } from './use-code';

const TITLES = ['Easy to read', 'Some scanners miss it', 'Most scanners give up', 'Too much is lost'], SHORT = ['Reads', 'Some miss it', 'Most miss it', 'Lost'];
/** Of 100 words, how many it can put right. */
const REPAIRS: Record<Level, number> = { L: 7, M: 15, Q: 25, H: 30 };
/** How wide a line is that somebody draws, and a blot. */
const LINE = 0.03, BLOT = 0.1;
const BRUSHES = [{ id: INK_SPOT, label: 'Ink' }, { id: WORN, label: 'White' }];

export function HarmMaker() {
  const { set, update } = useMaking(), code = useCode(set, '', null, undefined), { said, look, wrong } = code, level = set.repair ?? 'M';
  const [ready, setReady] = useState<HarmId | null>('ink'), [covers, setCovers] = useState<readonly Cover[]>(HARMS[1].covers), [color, setColor] = useState(INK_SPOT), [now, setNow] = useState<Cover | null>(null), strokeRef = useRef<{ id: number; points: Spot[] } | null>(null);
  const over = useMemo(() => ({ covers, now }), [covers, now]), late = useDeferredValue(over);
  // Each level by itself: elsewhere a code gets a higher one where that costs nothing.
  const codes = useMemo(() => LEVELS.map((id) => ({ id, code: said.text ? encode(said.text, id, { raise: false }) : null })), [said.text]);
  // What is there already stays as it is while the next line is drawn.
  const under = useMemo(() => codes.map(({ code }) => laid(code?.size ?? 0, late.covers, look.margin)), [codes, late.covers, look.margin]);
  const all = useMemo(() => codes.map(({ id, code }, i) => { const harm = code && harmOf(code, late.now ? laid(code.size, [late.now], look.margin, under[i]) : under[i]); return { id, code, harm, drawing: harm && harmed(code.size, harm) }; }), [codes, under, late.now, look.margin]), mine = all.find((l) => l.id === level)!;

  const spotOf = (e: PointerEvent): Spot => { const { left, top, width, height } = e.currentTarget.getBoundingClientRect(); return [(e.clientX - left) / width, (e.clientY - top) / height]; };
  const paint = {
    onPointerDown: (e: PointerEvent) => { if (strokeRef.current || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); strokeRef.current = { id: e.pointerId, points: [spotOf(e)] }; },
    onPointerMove: (e: PointerEvent) => {
      const stroke = strokeRef.current;
      if (stroke?.id !== e.pointerId) return;
      if (letGo(e)) { paint.onPointerCancel(); return; }
      const [x, y] = spotOf(e), [ax, ay] = stroke.points[stroke.points.length - 1];
      if (Math.hypot(x - ax, y - ay) < 0.015) return;
      stroke.points.push([x, y]);
      setNow({ points: [...stroke.points], wide: LINE, color });
    },
    onPointerUp: (e: PointerEvent) => {
      const stroke = strokeRef.current;
      if (stroke?.id !== e.pointerId) return;
      strokeRef.current = null;
      setNow(null);
      setReady(null);
      setCovers([...covers, { points: stroke.points, wide: stroke.points.length > 1 ? LINE : BLOT, color }]);
    },
    // A finger that goes up or down scrolls the page: the browser takes it, and nothing is painted.
    onPointerCancel: () => { strokeRef.current = null; setNow(null); },
  };
  const { grade, why, worst } = mine.harm ?? { grade: 0, why: [], worst: 0 }, repairs = mine.code?.repairs ?? 0;
  return (
    <div className={`@container ${card}`}>
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-[minmax(0,17fr)_minmax(0,11fr)]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="relative mx-auto aspect-square w-full max-w-[70svh] cursor-crosshair touch-pan-y overflow-clip rounded-lg shadow-[0_0_0_1px_var(--border)] select-none" data-stage {...paint}>
            <Shown code={code} label={covers.length || now ? 'QR code with something on it' : 'QR code'} className="size-full" />
            <Covers of={now ? [...covers, now] : covers} className="pointer-events-none absolute inset-0 size-full forced-color-adjust-none" />
          </div>
          <p className="text-center text-xs text-muted-foreground">Press on it for a blot, or draw across it.</p>
        </div>
        <span id="levels-name" hidden>The same at each level</span>
        <ul aria-labelledby="levels-name" className="grid grid-cols-4 content-start gap-2 @md:grid-cols-2 @md:gap-3">
          {all.map(({ id, code, harm, drawing }) => (
            <li key={id} className="min-w-0">
              <button type="button" aria-pressed={id === level} {...off(!code)} onClick={() => update({ repair: id })} className={`flex w-full flex-col gap-1.5 rounded-lg text-left ${focusRing}`}>
                <span className={`relative block aspect-square w-full overflow-clip rounded-lg bg-white ${id === level ? 'outline-2 outline-offset-2 outline-foreground' : ''}`}>{drawing && <AsSeen drawing={drawing} className="block size-full" />}{id !== level && <span className={`absolute inset-0 rounded-lg ${ring}`} />}</span>
                <span className="flex w-full flex-col text-xs leading-tight"><span className="font-semibold"><span className="@max-md:sr-only">Level </span>{id}, {REPAIRS[id]}%</span><span className="text-muted-foreground">{harm ? SHORT[harm.grade] : 'Too long'}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <div role="status" className="flex flex-col gap-1">
          <p className="text-xl leading-tight font-semibold tracking-tight text-balance">{wrong ?? (mine.code ? TITLES[grade] : 'Too long for this level')}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{wrong ? '' : why.length ? why.slice(0, 2).map((w) => w.says).join(' ') : mine.code ? 'All of it is there. Spill something on it.' : 'A lower one has more room for the text.'}</p>
        </div>
        {!wrong && mine.code && (
          <div aria-hidden="true" className="flex max-w-64 gap-0.5 forced-color-adjust-none">{Array.from({ length: repairs }, (_, i) => <span key={i} className={`h-2 flex-1 first:rounded-l-full last:rounded-r-full ${worst > repairs ? 'bg-destructive' : i < worst ? 'bg-foreground' : 'bg-foreground/15'}`} />)}</div>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <Row label="What happens to it"><Chips label="What happens to it" value={ready} options={HARMS} onChange={(id) => { setReady(id); setCovers(HARMS.find((h) => h.id === id)!.covers); }} /></Row>
        <Row label="Paint with"><Chips label="Paint with" value={color} options={BRUSHES} onChange={setColor} /></Row>
        <LinkField />
      </div>
      <Take code={code} password="" />
      <p className="text-xs text-muted-foreground">The files are clean, with the level that is chosen. Red squares are those that a scanner takes for the wrong color.</p>
    </div>
  );
}
