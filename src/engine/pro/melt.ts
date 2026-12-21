// Typed entry point for Melt, the original Gradient Builder drawing code (melt-original.js).
// Pictures match feralui.dev/gradients pixel for pixel; palettes and dials come from the same bundle.
import {
  paintMelt as paintOriginal, meltNorm as normOriginal, MELT_DIALS as DIALS, MELT_DEFAULTS as DEFAULTS,
  MELT_PALETTES as PALETTES, MELT_SPEED_DEFAULT, MELT_STILL_T, MELT_MAX_COLOURS as MAX,
} from './melt-original.js';

export type MeltKey = 'scale' | 'distortion' | 'swirl' | 'peaks' | 'tilt' | 'shift' | 'blend' | 'focus' | 'glow' | 'hue' | 'vivid' | 'ground' | 'drift';

/** All dials as the original stores them, plus `dir`: which way the stack faces, in quarter turns. */
export type MeltParams = Record<MeltKey, number> & { dir: number };

export interface MeltDial { key: MeltKey; label: string; group: string; min: number; max: number; rest: number; unit: string; hint: string }
export interface MeltPalette { id: string; name: string; stops: string[]; ink: string }

export const MELT_DIALS = DIALS as MeltDial[];
export const MELT_GROUPS = ['Bands', 'Seams', 'Colour', 'Motion'] as const;
export const MELT_DEFAULTS = DEFAULTS as unknown as MeltParams;
/** Colour sets ("the colours alone"), 5 to 8 colours each; the first is the front band, the last the ground behind. */
export const MELT_PALETTES = PALETTES as MeltPalette[];
export const MELT_MAX = MAX;
export const MELT_DIRECTIONS = ['Up', 'Right', 'Down', 'Left'] as const;

/** Fills in and clamps every dial, like the original. Use it on anything read from storage or links. */
export const meltNorm = (p: unknown): MeltParams => normOriginal(p) as MeltParams;

/** The original's value text: signed for the -100..100 dials, else with the unit. */
export const meltValueText = (d: MeltDial, v: number) => (d.unit === '' ? (v > 0 ? `+${v}` : String(v)) : `${v}${d.unit}`);

/**
 * Studio time to Melt time. Paused (time 0) shows the original's still frame; at the default
 * speed (0.35, about 1 unit a second here) the bands move as fast as the original's default
 * (speed 22%: 0.22 × 1.2 units a second).
 */
export const meltTime = (time: number) => MELT_STILL_T + time * ((MELT_SPEED_DEFAULT / 100) * 1.2) / (0.2 + 0.35 * 2.3);

/** Draws Melt onto a 2D context; colours run from the front band to the ground. */
export function paintMelt(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, width: number, height: number, stops: string[], params: Partial<MeltParams>, time = 0) {
  paintOriginal(ctx, width, height, stops, params, meltTime(time));
}
