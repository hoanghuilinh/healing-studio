'use client';

// The picture as it comes out: on checks or a color, as near as somebody wants to see it. A press takes a part out, or brings it back.
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { drawPicture, newCanvas } from '@/lib/draw-picture';
import { letGo, movable } from '@/lib/movable';
import { off } from '@/lib/off';
import { chip, focusRing, iconBtn } from '@/lib/ui';
import type { Shown } from './bench';
import type { Spot } from './cut';
import { FrameBox } from './frame-box';
import { pixelsOf, type Frame, type Size, type placed } from './shape';

/** How near: pixels on the screen for one of the picture, and which place of the picture is in the middle. */
interface View { k: number; x: number; y: number }
interface Props {
  shown: Shown | null;
  /** What is shown is not what was asked for yet. */
  busy: boolean;
  /** Why nothing can be shown. */
  stuck?: string;
  /** The picture as it was, and how large it is worked on. */
  image: CanvasImageSource | null;
  size: Size;
  frame: Frame | null;
  out: ReturnType<typeof placed>;
  /** What it stands on: a color, or checks, dark ones for a light logo. */
  ground: string | null;
  label: string;
  /** Beside the buttons for how near it is: its name, or what to do now. */
  title: ReactNode;
  onPress: (spot: Spot) => void;
  /** While the part to use is being chosen. */
  onFrame?: (f: Frame) => void;
}

/** For whoever cannot drag: a button on each side on which the picture goes on beyond what can be seen. */
const SIDES = [
  ['on the left', -1, 0, 'left-2 top-1/2 -translate-y-1/2', 'rotate-90'], ['on the right', 1, 0, 'right-2 top-1/2 -translate-y-1/2', '-rotate-90'],
  ['above', 0, -1, 'top-2 left-1/2 -translate-x-1/2', 'rotate-180'], ['below', 0, 1, 'bottom-2 left-1/2 -translate-x-1/2', ''],
] as const;

const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n));
let probe: ReturnType<typeof newCanvas> | undefined;
/** Whether anything can be seen of the picture within `r` pixels of a place. */
function seen(pixels: ImageBitmap, x: number, y: number, r: number) {
  const n = 2 * r + 1; probe ??= newCanvas(1, 1); probe.width = n; probe.height = n;
  const g = probe.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  g.drawImage(pixels, Math.floor(x * pixels.width) - r, Math.floor(y * pixels.height) - r, n, n, 0, 0, n, n);
  const { data } = g.getImageData(0, 0, n, n); for (let i = 3; i < data.length; i += 4) if (data[i] > 60) return true;
  return false;
}

export function Stage({ shown, busy, stuck, image, size, frame, out, ground, label, title, onPress, onFrame }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View | null>(null);
  /** Where it stood when it was pressed: what is left stays there, for the next press. */
  const [still, setStill] = useState<View | null>(null);
  // Places are counted from the corner of the part that is used: with another part they are others.
  const [part, setPart] = useState(frame);
  if (part !== frame) { setPart(frame); setView(null); setStill(null); }
  const [original, setOriginal] = useState(false);
  /** For the keyboard: the place that Enter presses, in pixels of the picture, and whether something is `there`. */
  const [cross, setCross] = useState<{ x: number; y: number; there?: boolean } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number; view: View; far: boolean; wide: number } | null>(null);
  const fingersRef = useRef(new Map<number, { x: number; y: number }>());

  const used = pixelsOf(size, frame), whole = !!onFrame;
  // The file, as it lies over the picture.
  const file = whole ? { x: -used.left, y: -used.top, w: size.width, h: size.height } : { x: out.part.left - out.left, y: out.part.top - out.top, w: out.width / out.k, h: out.height / out.k };
  const fit: View = { k: Math.max(0.001, Math.min((box.w - 16) / file.w, (box.h - 16) / file.h, whole ? 1 : 4)), x: file.x + file.w / 2, y: file.y + file.h / 2 };
  const holds = ({ k, x, y }: View) => Math.abs(fit.x - x) * k + (file.w * k) / 2 <= box.w / 2 && Math.abs(fit.y - y) * k + (file.h * k) / 2 <= box.h / 2;
  const v = whole ? fit : view ?? (still && holds(still) ? still : fit), original2 = original || whole;
  const X = (x: number) => (x - v.x) * v.k + box.w / 2, Y = (y: number) => (y - v.y) * v.k + box.h / 2;

  const least = Math.min(fit.k, box.w / used.width, box.h / used.height) * 0.8;
  /** Nearer or further, with the place under `at` staying where it is. */
  const zoom = (by: number, at = { x: box.w / 2, y: box.h / 2 }) => setView((was) => {
    const a = was ?? v, k = clamp(a.k * by, least, Math.max(16, fit.k)), x = a.x + (at.x - box.w / 2) / a.k, y = a.y + (at.y - box.h / 2) / a.k;
    return { k, x: x - (at.x - box.w / 2) / k, y: y - (at.y - box.h / 2) / k };
  });
  /** How far it goes on beyond what can be seen on that side, in pixels of the screen. */
  const beyond = (dx: number, dy: number) => (dx ? (dx < 0 ? -X(file.x) : X(file.x + file.w) - box.w) : dy < 0 ? -Y(file.y) : Y(file.y + file.h) - box.h);
  /** By half of what can be seen, and no further than its edge. */
  const onward = (dx: number, dy: number) => { const far = Math.min(beyond(dx, dy) + 16, (dx ? box.w : box.h) / 2) / v.k; setView({ ...v, x: v.x + dx * far, y: v.y + dy * far }); };
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {});
  useLayoutEffect(() => {
    wheelRef.current = (e) => {
      if (whole || (!view && !e.ctrlKey && !e.metaKey)) return;
      e.preventDefault();
      const b = canvasRef.current!.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoom(2 ** (-e.deltaY / (e.deltaMode ? 6 : 200)), { x: e.clientX - b.left, y: e.clientY - b.top });
      else setView({ ...v, x: v.x + e.deltaX / v.k, y: v.y + e.deltaY / v.k });
    };
  });
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(([{ contentRect: { width, height } }]) => setBox({ w: width, h: height })), wheel = (e: WheelEvent) => wheelRef.current(e);
    watch.observe(el);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { watch.disconnect(); el.removeEventListener('wheel', wheel); };
  }, []);

  useLayoutEffect(() => {
    const c = canvasRef.current; if (!c || !box.w) return;
    const dpr = window.devicePixelRatio || 1, g = c.getContext('2d')!;
    c.width = Math.round(box.w * dpr); c.height = Math.round(box.h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [x, y, w, h] = [X(file.x), Y(file.y), file.w * v.k, file.h * v.k];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const dark = shown?.found.light;
    g.fillStyle = ground ?? (dark ? '#2B2B2B' : '#FFFFFF'); g.fillRect(0, 0, box.w, box.h);
    if (!ground) {
      g.fillStyle = dark ? '#3D3D3D' : '#E4E4E4'; g.beginPath();
      const left = Math.max(x, 0), top = Math.max(y, 0), s = 8; for (let q = 0; top + q * s < Math.min(y + h, box.h); q++) for (let p = q % 2; left + p * s < Math.min(x + w, box.w); p += 2) g.rect(left + p * s, top + q * s, s, s);
      g.fill();
    }
    g.restore();
    g.imageSmoothingEnabled = v.k < 3; g.imageSmoothingQuality = 'high';
    if (original2 && image) {
      drawPicture(g, image, X(-used.left), Y(-used.top), size.width * v.k, size.height * v.k);
      if (!whole && (used.width < size.width || used.height < size.height)) { g.fillStyle = 'rgb(0 0 0 / 0.55)'; g.beginPath(); g.rect(0, 0, box.w, box.h); g.rect(X(0), Y(0), used.width * v.k, used.height * v.k); g.fill('evenodd'); }
    } else if (shown) drawPicture(g, shown.pixels, X(0), Y(0), used.width * v.k, used.height * v.k);
    if (!whole) { g.strokeStyle = 'rgb(127 127 127 / 0.5)'; g.lineWidth = 1; g.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1); }
    // White on black, so that both can be seen on anything.
    const twice = (draw: () => void) => { for (const [color, wide] of [['#000', 4], ['#fff', 2]] as const) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); draw(); g.stroke(); } };
    if (cross && !whole) twice(() => { const a = X(cross.x), b = Y(cross.y); for (const [dx, dy] of [[0, 1], [1, 0]]) { g.moveTo(a - dx * 14, b - dy * 14); g.lineTo(a - dx * 4, b - dy * 4); g.moveTo(a + dx * 4, b + dy * 4); g.lineTo(a + dx * 14, b + dy * 14); } });
  });

  /** A press of `r` pixels of the screen, as a share of the picture. */
  const nearBy = (r: number) => r / v.k / Math.max(used.width, used.height);
  /** Whether it is on something. Lines of ink are thin: beside one is meant for it. In a logo, beside a line may be a hole. */
  const on = ({ pixels, found }: Shown, x: number, y: number, r: number) => seen(pixels, x / used.width, y / used.height, found.kind === 'ink' ? Math.min(24, Math.round(nearBy(r) * Math.max(pixels.width, pixels.height))) : 0);
  const press = (x: number, y: number, r: number) => {
    const sx = x / used.width, sy = y / used.height; if (!shown || sx < 0 || sy < 0 || sx >= 1 || sy >= 1) return;
    if (!view) setStill(v);
    onPress({ x: sx, y: sy, near: Math.min(0.2, nearBy(r)), away: on(shown, x, y, r) });
  };
  const fitted = () => { setView(null); setStill(null); };
  const place = (e: PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const middle = () => { const all = [...fingersRef.current.values()], [a, b = a] = all; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.hypot(a.x - b.x, a.y - b.y) }; };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || whole) return;
    fingersRef.current.set(e.pointerId, place(e));
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { ...middle(), view: v, far: fingersRef.current.size > 1 };
    setCross(null);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current; if (!drag || !fingersRef.current.has(e.pointerId)) return;
    if (letGo(e)) { up(e); return; }
    fingersRef.current.set(e.pointerId, place(e));
    const now = middle(), two = fingersRef.current.size > 1;
    if (Math.hypot(now.x - drag.x, now.y - drag.y) > (e.pointerType === 'mouse' ? 4 : 10)) drag.far = true;
    if (!drag.far || (!two && !view)) return;
    const { view: a } = drag, k = two && drag.wide ? clamp((a.k * now.wide) / drag.wide, least, 16) : a.k;
    setView({ k, x: a.x + (drag.x - box.w / 2) / a.k - (now.x - box.w / 2) / k, y: a.y + (drag.y - box.h / 2) / a.k - (now.y - box.h / 2) / k });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current, p = place(e), last = fingersRef.current.delete(e.pointerId) && !fingersRef.current.size;
    if (!last) { if (drag && fingersRef.current.size) dragRef.current = { ...middle(), view: v, far: true }; return; }
    dragRef.current = null;
    if (drag && !drag.far && e.type === 'pointerup') press((p.x - box.w / 2) / v.k + v.x, (p.y - box.h / 2) / v.k + v.y, e.pointerType === 'mouse' ? 3 : 12);
  };
  /** A place for the crosshair: in the picture, and where it can be seen, unless it takes the picture along. */
  const within = (x: number, y: number) => {
    const w = view ? Infinity : box.w / 2 / v.k - 1, h = view ? Infinity : box.h / 2 / v.k - 1;
    return { x: clamp(x, Math.max(0, v.x - w), Math.min(used.width - 1, v.x + w)), y: clamp(y, Math.max(0, v.y - h), Math.min(used.height - 1, v.y + h)) };
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (whole || e.metaKey || e.ctrlKey || e.altKey) return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], at = cross ?? within(v.x, v.y), far = (e.shiftKey ? 48 : 8) / v.k;
    if (by) {
      const next = within(at.x + by[0] * far, at.y + by[1] * far);
      setCross({ ...next, there: shown ? on(shown, next.x, next.y, 6) : undefined });
      // It takes the picture along at the edge of what can be seen.
      if (view && (Math.abs(next.x - v.x) * v.k > box.w / 2 - 20 || Math.abs(next.y - v.y) * v.k > box.h / 2 - 20)) setView({ ...v, x: v.x + by[0] * far, y: v.y + by[1] * far });
    } else if (e.key === 'Enter' || e.key === ' ') { if (cross) { press(cross.x, cross.y, 6); setCross({ x: cross.x, y: cross.y }); } else setCross(at); } else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5); else if (e.key === '0') fitted(); else return;
    e.preventDefault();
  };

  const at = cross ?? within(v.x, v.y), left = (at.x / used.width) * 100;
  return (
    <>
      <div className="relative min-h-0 flex-1">
        <div ref={measure} className="absolute inset-0">
          <div data-stage aria-busy={busy} tabIndex={whole ? -1 : 0}
            {...movable(`${label}. Arrow keys move a crosshair, Enter takes out what is under it or brings it back`, `${cross?.there === undefined ? '' : cross.there ? 'A part of the picture, ' : 'Nothing there, '}${Math.round(left)}% from the left, ${Math.round((at.y / used.height) * 100)}% from the top`, left, true)}
            className={`absolute inset-0 overflow-hidden rounded-lg select-none ${view ? 'touch-none cursor-grab active:cursor-grabbing' : 'touch-pan-y cursor-crosshair'} ${focusRing}`}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onBlur={() => setCross(null)}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setCross(within(v.x, v.y)); }}>
            <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 size-full" />
          </div>
          {!whole && view && SIDES.map(([side, dx, dy, where, turn]) => beyond(dx, dy) > 1 && (dx ? box.w : box.h) > 96 && (
            // The arrow keys move the picture: a stop for each of these would only be in their way.
            <button key={side} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => onward(dx, dy)} aria-label={`See more ${side}`} title={`See more ${side}`} className={`${iconBtn} absolute ${where} border border-border bg-background text-foreground shadow-sm`}>
              <span className={turn}><Icon name="chevron-down" size={16} /></span>
            </button>
          ))}
          {onFrame && box.w > 0 && <FrameBox at={{ left: X(-used.left), top: Y(-used.top), width: size.width * v.k, height: size.height * v.k }} value={frame} onChange={onFrame} />}
          {!shown && !whole && <p className="pointer-events-none absolute inset-0 grid place-items-center px-3 text-center text-sm text-balance text-muted-foreground animate-in fade-in fill-mode-both delay-300">{stuck ? <span className="rounded-lg bg-background px-4 py-3">{stuck}</span> : 'Working…'}</p>}
        </div>
      </div>
      <div className="flex min-h-9 items-center gap-2 max-lg:order-last lg:order-first">
        {title}
        {!whole && (
          <div role="group" aria-label="View" className="ml-auto flex flex-none items-center gap-1">
            <button className={`${chip(original)} mr-1`} aria-pressed={original} onClick={() => setOriginal(!original)}>Before</button>
            <button className={iconBtn} onClick={() => zoom(1 / 1.5)} aria-label="Zoom out" title="Zoom out"><Icon name="minus" /></button>
            <button className={iconBtn} onClick={() => zoom(1.5)} aria-label="Zoom in" title="Zoom in"><Icon name="plus" /></button>
            <button className={iconBtn} onClick={fitted} {...off(!view && Math.abs(v.k / fit.k - 1) < 0.01)} aria-label="Fit" title="Fit"><Icon name="expand" /></button>
          </div>
        )}
      </div>
    </>
  );
}
