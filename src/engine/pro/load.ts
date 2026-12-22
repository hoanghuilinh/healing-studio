// Loads the original drawing code (paint.ts) on demand, so the Studio's first load stays light.
import type { StyleId } from '@/data/styles';
import { keepTrying } from '@/lib/not-loaded';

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

let asking = false;
/**
 * Calls `f` once when the drawing code arrives (right away if it already has). It is asked for
 * again while someone waits, so a picture is not left on its stand-in once the network is back.
 * Returns how to stop waiting.
 */
export function whenProPaint(f: () => void): () => void {
  if (mod) { f(); return () => {}; }
  waiting.add(f);
  if (!asking) {
    asking = true;
    keepTrying(loadProPaint, () => waiting.size > 0).finally(() => { asking = false; });
  }
  return () => { waiting.delete(f); };
}
