import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { colourName } from '@/data/palettes';
import { styleById } from '@/data/styles';
import { Renderer } from '@/engine/renderer';
import { whenLost } from '@/lib/context-loss';
import { across, letGo, movable, wayOf } from '@/lib/movable';
import { whyFailed } from '@/lib/not-loaded';
import { centerOf, type Colour, type Design } from '@/state/design';

export interface StageHandle {
  /** Current animation time, so exports match the frame on screen. */
  time(): number;
  /** Aspect ratio (width / height) of the canvas. */
  aspect(): number;
  element(): HTMLElement | null;
}

/** Canvas shape: width / height, or null to fill the space. */
export type Ratio = number | null;

interface Props {
  design: Design;
  ratio: Ratio;
  onColours: (colours: Colour[]) => void;
  onCenter: (center: { x: number; y: number }) => void;
  /** Rang: band ends, one fewer than the colours. */
  onDivs?: (divs: number[]) => void;
  /** A ring was clicked without dragging: edit that colour. */
  onEditColour: (index: number, anchor: HTMLElement) => void;
  /** Controls floating over the bottom of the canvas. */
  overlay?: ReactNode;
}

interface Ring {
  key: string;
  index?: number;
  x: number;
  y: number;
  hex: string;
  label: string;
  hexLabel?: string;
  move: (x: number, y: number) => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Largest box of the given ratio that fits the room, centred; or the whole room. */
function fit(ratio: Ratio, room: { w: number; h: number }) {
  if (!ratio || !room.w || !room.h) return { inset: 0 };
  const w = Math.min(room.w, room.h * ratio);
  const h = w / ratio;
  return { width: w, height: h, left: (room.w - w) / 2, top: (room.h - h) / 2 };
}

export const Stage = forwardRef<StageHandle, Props>(function Stage({ design, ratio, onColours, onCenter, onDivs, onEditColour, overlay }, ref) {
  const outerRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const moved = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const timeRef = useRef(0);
  const designRef = useRef(design);
  const [error, setError] = useState<string | null>(null);
  /** Goes up when the browser took WebGL away and drawing starts afresh. */
  const [round, setRound] = useState(0);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState<string | null>(null);

  useEffect(() => { designRef.current = design; });
  const style = styleById(design.style);

  useImperativeHandle(ref, () => ({
    time: () => timeRef.current,
    aspect: () => (size.h ? size.w / size.h : 16 / 10),
    element: () => wrapRef.current,
  }), [size]);

  // Create the canvas and renderer on mount. dispose() loses the WebGL context for good,
  // so each mount gets a fresh canvas (React's dev mode mounts twice), as does each loss.
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 block size-full';
    canvasHostRef.current!.appendChild(canvas);
    canvasRef.current = canvas;
    const stop = whenLost(canvas, () => setRound((n) => n + 1));
    try {
      // preserve: the last frame stays readable, so a style change can fade from it.
      rendererRef.current = new Renderer(canvas, { preserve: true });
    } catch (e) {
      // WebGL can only be tried once the canvas exists; this runs once, on mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(whyFailed(e, `Your browser could not start WebGL: ${(e as Error).message}`));
    }
    return () => {
      stop();
      rendererRef.current?.dispose();
      rendererRef.current = null;
      canvas.remove();
    };
  }, [round]);

  useEffect(() => {
    canvasRef.current?.setAttribute('aria-label', `${style.name} gradient preview`);
  }, [style.name, round]);

  // Track the space the canvas can use, to fit a fixed ratio inside it.
  useEffect(() => {
    const el = outerRef.current!;
    const ro = new ResizeObserver(([entry]) => setRoom({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track the canvas size.
  useEffect(() => {
    const el = wrapRef.current!;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Changing style fades the old picture out over 200ms instead of jumping.
  const lastStyle = useRef(design.style);
  const fadeFromCurrent = () => {
    const from = canvasRef.current;
    if (!from || !from.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const snap = document.createElement('canvas');
    snap.width = from.width;
    snap.height = from.height;
    snap.getContext('2d')?.drawImage(from, 0, 0);
    snap.className = 'pointer-events-none absolute inset-0 block size-full transition-opacity duration-200 ease-out';
    canvasHostRef.current?.appendChild(snap);
    requestAnimationFrame(() => requestAnimationFrame(() => { snap.style.opacity = '0'; }));
    setTimeout(() => snap.remove(), 260);
  };

  // Draw: once per change when still, every frame when moving.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !size.w || !size.h) return;
    if (lastStyle.current !== design.style) {
      lastStyle.current = design.style;
      fadeFromCurrent();
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(size.w * dpr), h = Math.round(size.h * dpr);
    if (!design.motion) {
      r.render(design, w, h, timeRef.current);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const d = designRef.current;
      timeRef.current += ((now - last) / 1000) * (0.2 + d.speed * 2.3);
      last = now;
      r.render(d, w, h, timeRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [design, size, round]);

  const ctr = centerOf(design);
  const rings: Ring[] =
    style.placement === 'spots'
      ? design.colours.map((c, i) => ({
          key: `c${i}`, index: i, x: c.x, y: c.y, hex: c.hex, label: colourName(c.hex) ?? 'Custom', hexLabel: c.hex,
          move: (x, y) => onColours(design.colours.map((cc, k) => (k === i ? { ...cc, x, y } : cc))),
        }))
      : style.placement === 'center'
        ? [{ key: 'center', x: ctr.x, y: ctr.y, hex: '#FFFFFF', label: 'Center', move: (x, y) => onCenter({ x, y }) }]
        : [];

  const pointTo = (r: Ring, e: RPointerEvent) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    r.move(clamp01((e.clientX - rect.left) / rect.width), clamp01((e.clientY - rect.top) / rect.height));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      {/* On a phone the overlay stands under the picture and its bar of colours. */}
      <div className="max-lg:contents lg:relative lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
      <div className="relative min-h-0 flex-1" ref={outerRef}>
      <div
        className="stage absolute overflow-hidden rounded-2xl bg-muted shadow-[0_0_0_1px_var(--border)]"
        ref={wrapRef}
        style={fit(ratio, room)}
      >
        <div ref={canvasHostRef} className="absolute inset-0" />
        {error && <div className="absolute inset-0 grid place-items-center p-6 text-center text-balance text-muted-foreground">{error}</div>}
        {rings.map((r) => (
          <button
            key={r.key}
            className={`stage-ring ${drag === r.key ? 'is-drag' : ''} ${r.key === 'center' ? 'is-center' : ''}`}
            style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, ['--c' as string]: r.hex }}
            {...movable(r.index !== undefined ? `${r.label}: drag to move, Enter to edit` : r.label, across(r.x, r.y), r.x * 100, true)}
            onPointerDown={(e) => {
              if (e.button) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              moved.current = false;
              setDrag(r.key);
            }}
            onPointerMove={(e) => {
              if (drag !== r.key) return;
              if (letGo(e)) { setDrag(null); return; }
              moved.current = true;
              pointTo(r, e);
            }}
            onClick={(e) => { if (!moved.current && r.index !== undefined) onEditColour(r.index, e.currentTarget); moved.current = false; }}
            aria-haspopup={r.index !== undefined ? 'dialog' : undefined}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 0.05 : 0.01;
              const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
              if (!d) return;
              e.preventDefault();
              r.move(clamp01(r.x + d[0]), clamp01(r.y + d[1]));
            }}
          >
            <span className="stage-ring-label">
              {r.label} {r.hexLabel && <em translate="no">{r.hexLabel}</em>}
            </span>
          </button>
        ))}
      </div>
      </div>
      {overlay}
      </div>
      {(style.placement === 'ramp' || style.placement === 'center') && <RampBar colours={design.colours} onColours={onColours} />}
      {style.placement === 'bands' && <BandBar colours={design.colours} divs={design.divs} onDivs={(d) => onDivs?.(d)} />}
      {style.placement === 'stack' && (
        <div className="ramp flex overflow-hidden" aria-hidden="true">
          {design.colours.slice(0, 8).map((c, i) => <span key={i} className="flex-1" style={{ background: c.hex }} />)}
        </div>
      )}
      <p className="m-0 hidden text-xs text-muted-foreground lg:block">
        {style.placement === 'spots' && 'Drag a ring, or press it for sliders. Arrow keys nudge a focused ring.'}
        {style.placement === 'ramp' && 'Drag the handles on the bar to set where each color sits.'}
        {style.placement === 'center' && 'Drag the ring to move the center, and the handles to set where each color sits.'}
        {style.placement === 'stack' && 'The first color is the front band, the last is the ground behind the stack. Reorder the colors to restack the bands.'}
        {style.placement === 'bands' && (design.style === 'rang'
          ? 'The first color is the deep end of the light, the last the bright end. Drag the lines on the bar to set how far each color reaches.'
          : 'The first color is painted at the top of the sheet, the last at the bottom. Drag the lines on the bar to set how far each color reaches.')}
      </p>
    </div>
  );
});

function RampBar({ colours, onColours }: { colours: Colour[]; onColours: (c: Colour[]) => void }) {
  const barRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const sorted = [...colours].sort((a, b) => a.stop - b.stop);
  const bg = `linear-gradient(in oklab 90deg, ${sorted.map((c) => `${c.hex} ${c.stop * 100}%`).join(', ')})`;

  const setStop = (i: number, stop: number) => onColours(colours.map((c, k) => (k === i ? { ...c, stop: clamp01(stop) } : c)));

  return (
    <div className="ramp" ref={barRef} style={{ background: bg }}>
      {colours.map((c, i) => (
        <button
          key={i}
          className={`ramp-handle ${drag === i ? 'is-drag' : ''}`}
          style={{ left: `${c.stop * 100}%`, ['--c' as string]: c.hex }}
          {...movable(`Position of ${colourName(c.hex) ?? c.hex}`, `${Math.round(c.stop * 100)}%`, c.stop * 100)}
          onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(i); }}
          onPointerMove={(e) => {
            if (drag !== i) return;
            if (letGo(e)) { setDrag(null); return; }
            const r = barRef.current!.getBoundingClientRect();
            setStop(i, (e.clientX - r.left) / r.width);
          }}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onKeyDown={(e) => {
            const way = wayOf(e.key);
            if (way) { e.preventDefault(); setStop(i, c.stop + way * (e.shiftKey ? 0.05 : 0.01)); }
          }}
        />
      ))}
    </div>
  );
}

/** Even band ends, as the original uses when none are set: (i + 1) / n. */
export const evenDivs = (n: number) => Array.from({ length: Math.max(0, n - 1) }, (_, i) => (i + 1) / n);
/** Where the band of each colour but the last ends. */
export const endsOf = ({ colours, divs }: Pick<Design, 'colours' | 'divs'>) => (divs && divs.length === colours.length - 1 ? divs : evenDivs(colours.length));
/** One line moved, between its neighbours and with a little room, so that no band disappears. */
export const withEnd = (ends: number[], i: number, v: number) => ends.map((e, k) => (k === i ? Math.min((ends[i + 1] ?? 1) - 0.01, Math.max((ends[i - 1] ?? 0) + 0.01, v)) : e));

/** Rang's colour bar: one band per colour in list order; the lines between them set where each ends. */
function BandBar({ colours, divs, onDivs }: { colours: Colour[]; divs?: number[]; onDivs: (d: number[]) => void }) {
  const barRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const ends = endsOf({ colours, divs });
  const edges = [0, ...ends, 1];
  const move = (i: number, v: number) => onDivs(withEnd(ends, i, v));
  return (
    <div className="ramp flex overflow-hidden" ref={barRef}>
      {colours.map((c, i) => (
        <span key={i} aria-hidden="true" style={{ background: c.hex, width: `${(edges[i + 1] - edges[i]) * 100}%` }} />
      ))}
      {ends.map((e, i) => (
        <button
          key={i}
          className={`band-handle ${drag === i ? 'is-drag' : ''}`}
          style={{ left: `${e * 100}%` }}
          {...movable(`Where color ${i + 1} ends and color ${i + 2} begins`, `${Math.round(e * 100)}%`, e * 100)}
          onPointerDown={(ev) => { if (ev.button) return; ev.currentTarget.setPointerCapture(ev.pointerId); setDrag(i); }}
          onPointerMove={(ev) => {
            if (drag !== i) return;
            if (letGo(ev)) { setDrag(null); return; }
            const r = barRef.current!.getBoundingClientRect();
            move(i, (ev.clientX - r.left) / r.width);
          }}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onKeyDown={(ev) => {
            const way = wayOf(ev.key);
            if (way) { ev.preventDefault(); move(i, e + way * (ev.shiftKey ? 0.05 : 0.01)); }
          }}
        />
      ))}
    </div>
  );
}
