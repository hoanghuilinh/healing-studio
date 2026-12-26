'use client';

// The colours of a gradient: the bar they lie on, the list beside it and what a press on one opens.
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/icon';
import { NumberField } from '@/components/number-field';
import { Slider } from '@/components/slider-row';
import { letGo, movable, wayOf } from '@/lib/movable';
import { off } from '@/lib/off';
import { btn, focusRing, iconBtn } from '@/lib/ui';
import { addRecent, loadRecent } from '@/state/recent';
import { colourCss, imagesOf } from './code';
import { MAX_STOPS, MIN_STOPS, inOrder, turned, widestGap, withStop, type Gradient, type Stop } from './gradient';

/** Under colours that let something through. */
export const CHECKER = 'conic-gradient(rgb(127 127 127 / 0.35) 25%, rgb(255 255 255 / 0.9) 0 50%, rgb(127 127 127 / 0.35) 0 75%, rgb(255 255 255 / 0.9) 0) 0 0 / 12px 12px';
const paint = (s: Stop) => `linear-gradient(${colourCss(s)}, ${colourCss(s)}), ${CHECKER}`;
const said = (s: Stop) => `${s.hex}${s.alpha < 100 ? `, ${s.alpha}% solid,` : ''}`;

/** The colour that is open, beside what was pressed. */
export interface Editing { index: number; anchor: HTMLElement; side: 'top' | 'left' | 'bottom' }
interface Props { g: Gradient; onStops: (stops: Stop[]) => void; onEdit: (e: Editing | null) => void }

/**
 * Where the gradient stands above the panels (a phone held upright, a narrow window), a popover beside
 * the colour would hide the gradient, which is what one looks at then: there it opens under the bar.
 */
export function placed(e: Editing | null): Editing | null {
  const stacked = !matchMedia('(min-width: 64rem)').matches && !matchMedia('(min-width: 35rem) and (max-height: 31.25rem)').matches;
  const bar = stacked && document.querySelector<HTMLElement>('[data-bar]');
  return e && bar ? { ...e, anchor: bar, side: 'bottom' } : e;
}

/** A press on a colour opens it, a pull moves it. Between them, a press puts one more there. */
export function ColourBar({ g, onStops, onEdit }: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const movedRef = useRef(false);
  const full = g.stops.length >= MAX_STOPS;
  const placeOf = (e: PointerEvent) => { const r = barRef.current!.getBoundingClientRect(); return Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 100); };
  const move = (i: number, at: number) => { if (g.stops[i].at !== at) onStops(g.stops.map((s, k) => (k === i ? { ...s, at } : s))); };
  const follow = (e: PointerEvent) => { if (drag === null || !g.stops[drag]) return; if (letGo(e)) { setDrag(null); return; } const at = placeOf(e); if (at !== g.stops[drag].at) { movedRef.current = true; move(drag, at); } };

  return (
    <div
      ref={barRef} data-bar data-low role="group" aria-label="Colors along the gradient" className={`ramp touch-none ${full ? '' : 'cursor-copy'}`}
      style={{ background: `${imagesOf({ ...g, shape: 'linear', angle: 90 }).now}, ${CHECKER}` }}
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget || full || e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        movedRef.current = false;
        setDrag(g.stops.length);
        onStops(withStop(g, placeOf(e)));
      }}
      onPointerMove={(e) => { if (e.target === e.currentTarget) follow(e); }}
      onPointerUp={(e) => {
        if (e.target !== e.currentTarget || drag === null) return;
        const anchor = barRef.current!.querySelector<HTMLElement>(`[data-stop="${drag}"]`);
        if (!movedRef.current && anchor) onEdit({ index: drag, anchor, side: 'top' });
        setDrag(null);
      }}
      onPointerCancel={() => setDrag(null)}
    >
      {g.stops.map((s, i) => (
        <button
          key={i} type="button" data-stop={i} aria-haspopup="dialog" {...movable(said(s), `${s.at}%`, s.at)}
          className={`ramp-handle ${drag === i ? 'is-drag' : ''}`} style={{ left: `${s.at}%`, background: paint(s) }}
          onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); movedRef.current = false; setDrag(i); }}
          onPointerMove={(e) => { if (drag === i) follow(e); }}
          onPointerUp={() => setDrag(null)}
          onClick={(e) => { if (!movedRef.current) onEdit({ index: i, anchor: e.currentTarget, side: 'top' }); movedRef.current = false; }}
          onKeyDown={(e) => {
            const way = wayOf(e.key);
            if (way) { e.preventDefault(); move(i, Math.min(100, Math.max(0, Math.round(s.at) + way * (e.shiftKey ? 10 : 1)))); }
            if ((e.key === 'Delete' || e.key === 'Backspace') && g.stops.length > MIN_STOPS) { e.preventDefault(); onStops(g.stops.filter((_, k) => k !== i)); }
          }}
        />
      ))}
    </div>
  );
}

/** The same colours as a list, from first to last, each with its place. */
export function ColourList({ g, onStops, onEdit }: Props) {
  const rows = inOrder(g.stops).map((s) => ({ s, i: g.stops.indexOf(s) }));
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {rows.map(({ s, i }) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)_5.25rem_2.25rem] items-center gap-1.5">
            <button type="button" aria-haspopup="dialog" aria-label={`Change ${said(s)} at ${s.at}%`} onClick={(e) => onEdit({ index: i, anchor: e.currentTarget, side: 'left' })}
              className={`flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-muted pr-3 pl-1.5 font-mono text-xs hover:bg-accent ${focusRing}`}>
              <span className="size-8 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.4)]" style={{ background: paint(s) }} />
              <span translate="no" className="truncate">{s.hex}{s.alpha < 100 && <span className="text-muted-foreground"> {Math.round(s.alpha)}%</span>}</span>
            </button>
            <NumberField bare label={`Place of ${s.hex}`} unit="%" value={s.at} min={0} max={100} places={1} onChange={(at) => onStops(g.stops.map((x, k) => (k === i ? { ...x, at } : x)))} />
            <button type="button" className={iconBtn} aria-label={`Remove ${s.hex}`} title="Remove" {...off(g.stops.length <= MIN_STOPS)} onClick={() => { onEdit(null); onStops(g.stops.filter((_, k) => k !== i)); }}><Icon name="xmark" /></button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} {...off(g.stops.length >= MAX_STOPS)} onClick={() => onStops(withStop(g, widestGap(g)))}><Icon name="plus" />Add a color</button>
        <button type="button" className={btn} onClick={() => onStops(turned(g))}><Icon name="swap" />Reverse</button>
      </div>
    </div>
  );
}

const bring = () => Promise.all([import('@/components/ui/popover'), import('@/components/color-picker')]);
type Parts = Awaited<ReturnType<typeof bring>>;

/** What a press on a colour opens: one for the bar and the list. Its code comes with the first press, or a few seconds after the tool has opened. */
export function EditColour({ editing, g, onStops, onEdit }: Props & { editing: Editing | null }) {
  const [parts, setParts] = useState<Parts | null>(null);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  // What it shows, while it closes too.
  const [shown, setShown] = useState<{ at: Editing; stop: Stop } | null>(null), now = editing ? g.stops[editing.index] : undefined;
  if (editing && now && (shown?.at !== editing || shown.stop !== now)) setShown({ at: editing, stop: now });
  const wanted = !!editing && !parts;
  useEffect(() => { const t = setTimeout(() => { bring().then(setParts, () => {}); }, 4000); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    bring().then((p) => { if (live) setParts(p); }, () => { if (live) { onEdit(null); toast('This could not be loaded. Check your connection and try again.'); } });
    return () => { live = false; };
  }, [wanted, onEdit]);
  if (!parts) return null;

  const [{ Popover, PopoverContent }, { ColorPicker }] = parts, { at, stop } = shown ?? {}, i = at?.index ?? -1;
  const change = (patch: Partial<Stop>) => onStops(g.stops.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const close = () => { if (stop) setRecent((r) => addRecent(r, stop.hex)); onEdit(null); };
  return (
    <Popover open={!!now} onOpenChange={(open) => { if (!open) close(); }}>
      <PopoverContent anchor={at?.anchor} side={at?.side} align={at?.side === 'left' ? 'start' : 'center'} sideOffset={12} collisionAvoidance={at?.side === 'bottom' ? { side: 'none' } : undefined} className="max-h-(--available-height) w-auto overflow-y-auto rounded-2xl p-3.5" aria-label="Edit color">
        {stop && (
          <>
            <ColorPicker key={i} name={`the color at ${stop.at}%`} hex={stop.hex} recent={recent} onChange={(hex) => change({ hex })}>
              <Slider label="Opacity" value={stop.alpha / 100} defaultValue={1} onChange={(v) => change({ alpha: Math.round(v * 100) })} />
            </ColorPicker>
            <button type="button" className={`${btn} self-start`} {...off(g.stops.length <= MIN_STOPS)} onClick={() => { onEdit(null); onStops(g.stops.filter((_, k) => k !== i)); }}><Icon name="trash" />Remove this color</button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
