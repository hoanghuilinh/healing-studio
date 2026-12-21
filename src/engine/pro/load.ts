// Loads the original drawing code (paint.ts) on demand, so the Studio's first load stays light.
import type { StyleId } from '@/data/styles';

export type ProPaint = typeof import('./paint');

/** Styles drawn by the original Gradient Builder code rather than our shaders. */
export const isProStyle = (s: StyleId) => s === 'rang' || s === 'melt' || s === 'kasane';

let mod: ProPaint | null = null;
let pending: Promise<ProPaint> | null = null;
const waiting = new Set<() => void>();

/** The drawing code if it has loaded, else null. */
export const proPaint = () => mod;

/** Loads the drawing code once; every caller gets the same promise. */
export function loadProPaint(): Promise<ProPaint> {
  if (mod) return Promise.resolve(mod);
  pending ??= import('./paint').then((m) => {
    mod = m;
    waiting.forEach((f) => f());
    waiting.clear();
    return m;
  }, (e) => { pending = null; throw e; });
  return pending;
}

/** Calls `f` once when the drawing code arrives (right away if it already has). */
export function whenProPaint(f: () => void) {
  if (mod) f();
  else waiting.add(f);
}
