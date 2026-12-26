import type { PointerEvent } from 'react';
import { letGo } from '@/lib/movable';
import { Y_MAX, Y_MIN, pointsOf, type Curve, type Motion } from './easing';

const W = 232, H = 220, PAD = 12;
const sx = (x: number) => PAD + x * (W - PAD * 2);
const sy = (y: number) => PAD + ((Y_MAX - y) / (Y_MAX - Y_MIN)) * (H - PAD * 2);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The motion as a graph, time across and progress up. The two handles of a curve can be dragged; the sliders under it do the same from the keyboard. */
export function CurveEditor({ motion, label, onCurve }: { motion: Motion; label: string; onCurve: (c: Curve) => void }) {
  const d = pointsOf(motion).map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('');
  const c = motion.curve;
  const drag = (i: 0 | 2) => (e: PointerEvent<SVGCircleElement>) => {
    if (e.type === 'pointerdown' && !e.button) { e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault(); }
    if (letGo(e) || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const x = (((e.clientX - box.left) / box.width) * W - PAD) / (W - PAD * 2), y = Y_MAX - ((((e.clientY - box.top) / box.height) * H - PAD) / (H - PAD * 2)) * (Y_MAX - Y_MIN);
    const next = [...c] as Curve;
    next[i] = +clamp(x, 0, 1).toFixed(2);
    next[i + 1] = +clamp(y, Y_MIN, Y_MAX).toFixed(2);
    onCurve(next);
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} curve`} className="w-full max-w-sm rounded-lg bg-muted">
      <path d={`M${sx(0)} ${sy(0)}H${sx(1)}M${sx(0)} ${sy(1)}H${sx(1)}`} className="stroke-foreground/20" strokeDasharray="3 3" />
      <path d={d} fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="stroke-foreground" />
      {motion.kind === 'curve' && ([0, 2] as const).map((i) => (
        <g key={i}>
          <path d={`M${sx(i / 2)} ${sy(i / 2)}L${sx(c[i])} ${sy(c[i + 1])}`} className="stroke-foreground/50" />
          <circle cx={sx(c[i])} cy={sy(c[i + 1])} r={5} strokeWidth={2} className="fill-background stroke-foreground" />
          <circle data-handle={i / 2 + 1} cx={sx(c[i])} cy={sy(c[i + 1])} r={16} fill="transparent" className="cursor-grab touch-none active:cursor-grabbing" onPointerDown={drag(i)} onPointerMove={drag(i)} />
        </g>
      ))}
    </svg>
  );
}
