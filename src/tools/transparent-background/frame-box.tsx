'use client';

// The part of a picture that is used: a frame over it, to draw, to move and to pull at its edges and corners.
// For who cannot drag (WCAG 2.5.7) two presses are its corners, and one more brings the nearest corner there.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { letGo, movable } from '@/lib/movable';
import type { Frame } from './shape';

const WHOLE: Frame = { x: 0, y: 0, width: 1, height: 1 };
const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n));
const share = (n: number) => `${Math.round(n * 100)}%`;
const words = (f: Frame) => `${share(f.x)} from the left, ${share(f.y)} from the top, ${share(f.width)} wide, ${share(f.height)} high`;
const EDGES = [['nw', 'top-0 left-0 cursor-nwse-resize'], ['n', 'top-0 left-1/2 cursor-ns-resize'], ['ne', 'top-0 left-full cursor-nesw-resize'], ['e', 'top-1/2 left-full cursor-ew-resize'], ['se', 'top-full left-full cursor-nwse-resize'], ['s', 'top-full left-1/2 cursor-ns-resize'], ['sw', 'top-full left-0 cursor-nesw-resize'], ['w', 'top-1/2 left-0 cursor-ew-resize']] as const;

/** `at`: where the picture is on the screen, in pixels from the corner of what this lies in. */
export function FrameBox({ at, value, onChange }: { at: { left: number; top: number; width: number; height: number }; value: Frame | null; onChange: (f: Frame) => void }) {
  const [live, setLive] = useState<Frame | null>(null);
  const holdRef = useRef<{ x: number; y: number; at: [number, number]; edge: string; from: Frame; last?: Frame } | null>(null);
  /** The first corner that was pressed, until there is another. */
  const cornerRef = useRef<{ x: number; y: number } | null>(null);
  const f = live ?? value ?? WHOLE;
  const place = (e: PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(); return { x: clamp((e.clientX - b.left) / b.width, 0, 1), y: clamp((e.clientY - b.top) / b.height, 0, 1) }; };
  const [left, top, width, height] = [f.x, f.y, f.width, f.height].map((n) => `${(n * 100).toFixed(4)}%`), place4 = { left, top, width, height };
  const least = { x: Math.min(1, 12 / at.width), y: Math.min(1, 12 / at.height) };

  /** Noted down beside the state: letting go can come right after the last move, before that one is drawn. */
  const show = (next: Frame) => { holdRef.current!.last = next; setLive(next); };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    const p = place(e), edge = (e.target as HTMLElement).closest('[data-edge]')?.getAttribute('data-edge');
    const inside = p.x > f.x && p.x < f.x + f.width && p.y > f.y && p.y < f.y + f.height && (f.width < 0.98 || f.height < 0.98);
    holdRef.current = { ...p, at: [e.clientX, e.clientY], edge: edge ?? (inside ? 'move' : 'new'), from: f };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const hold = holdRef.current; if (!hold) return;
    if (letGo(e)) { up(e); return; }
    // A hand is not quite still while it presses.
    if (!hold.last && Math.hypot(e.clientX - hold.at[0], e.clientY - hold.at[1]) < 4) return;
    pull(place(e), hold.edge);
  };
  const pull = ({ x, y }: { x: number; y: number }, edge: string) => {
    const hold = holdRef.current!, { from } = hold;
    if (edge === 'move') { show({ ...from, x: clamp(from.x + x - hold.x, 0, 1 - from.width), y: clamp(from.y + y - hold.y, 0, 1 - from.height) }); return; }
    // From the corner across, or the edges that stay.
    let [x0, y0, x1, y1] = edge === 'new' ? [hold.x, hold.y, x, y] : [from.x, from.y, from.x + from.width, from.y + from.height];
    if (edge !== 'new') {
      if (edge.includes('w')) x0 = Math.min(x, x1 - least.x); else if (edge.includes('e')) x1 = Math.max(x, x0 + least.x);
      if (edge.includes('n')) y0 = Math.min(y, y1 - least.y); else if (edge.includes('s')) y1 = Math.max(y, y0 + least.y);
    }
    const next = { x: Math.max(0, Math.min(x0, x1)), y: Math.max(0, Math.min(y0, y1)), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) };
    if (next.width >= least.x && next.height >= least.y) show({ ...next, width: Math.min(next.width, 1 - next.x), height: Math.min(next.height, 1 - next.y) });
  };
  const up = (e: PointerEvent) => {
    const hold = holdRef.current; if (!hold) return;
    const { x, y, edge } = hold, first = value && cornerRef.current;
    cornerRef.current = null;
    if (e.type === 'pointerup' && !hold.last && (edge === 'move' || edge === 'new')) {
      if (first) { Object.assign(hold, first); pull({ x, y }, 'new'); } else pull({ x, y }, `${y < f.y + f.height / 2 ? 'n' : 's'}${x < f.x + f.width / 2 ? 'w' : 'e'}`);
      if (!value) cornerRef.current = { x, y };
    }
    const { last } = hold;
    holdRef.current = null;
    if (last) { onChange(last); setLive(null); }
  };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key]; if (!by) return;
    e.preventDefault();
    const [x, y] = by, next = e.shiftKey ? { ...f, width: clamp(f.width + x, least.x, 1 - f.x), height: clamp(f.height + y, least.y, 1 - f.y) } : { ...f, x: clamp(f.x + x, 0, 1 - f.width), y: clamp(f.y + y, 0, 1 - f.height) };
    onChange(next);
  };

  return (
    <div className="absolute cursor-crosshair touch-none select-none" style={at} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="absolute inset-0 overflow-hidden"><div className="absolute shadow-[0_0_0_100vmax_rgb(0_0_0/0.55)]" style={place4} /></div>
      <div tabIndex={0} {...movable('The part to use. Arrow keys move it, with Shift they change its size', words(f), f.x * 100, true)} onKeyDown={key}
        className="absolute cursor-move shadow-[inset_0_0_0_1px_rgb(0_0_0/0.6)] outline-2 outline-white focus-visible:outline-4" style={place4}>
        {EDGES.map(([edge, where]) => (
          <span key={edge} data-edge={edge} className={`absolute grid size-6 -translate-1/2 place-items-center pointer-coarse:size-9 ${where}`}><span className="size-2.5 rounded-[2px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.6)]" /></span>
        ))}
      </div>
    </div>
  );
}
