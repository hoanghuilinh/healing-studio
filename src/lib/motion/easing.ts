// Easing curves: t from 0 to 1 in, eased 0 to 1 out.
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const linear = (t: number) => clamp01(t);
export const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;
export const easeInOutCubic = (t: number) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
/** A soft spring that overshoots a little, then settles. */
export const spring = (t: number) => { const x = clamp01(t); return 1 - Math.cos(x * Math.PI * 2.5) * Math.exp(-6 * x); };
/** t mapped into a part of the timeline: 0 before `from`, 1 after `to`. */
export const between = (t: number, from: number, to: number) => clamp01((t - from) / (to - from));
