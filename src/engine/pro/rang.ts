// Typed entry point for Rang, the original Gradient Builder drawing code (rang-original.js).
// Pictures match feralui.dev/gradients pixel for pixel; data comes from the same bundle.
import data from '@/data/rang-pro.json';
import { paintRang as paintOriginal, rangNorm as normOriginal, RANG_DEFAULTS as DEFAULTS } from './rang-original.js';

export type RangForm = 'lens' | 'drop' | 'drip' | 'wave' | 'ribbon' | 'eye' | 'aura' | 'pull';

/** All dials, as the original stores them: 0..100, except light and ground in degrees. */
export interface RangParams {
  form: RangForm;
  size: number; tip: number; edge: number;
  light: number; dark: number; bend: number; glow: number;
  ground: number; split: number; night: number; calm: number; grain: number;
  optics: number; turn: number; flow: number; swirl: number;
}

export const RANG_DEFAULTS = DEFAULTS as unknown as RangParams;

export const RANG_FORMS: { id: RangForm; label: string }[] = [
  { id: 'lens', label: 'Lens' }, { id: 'drop', label: 'Drop' }, { id: 'drip', label: 'Drip' }, { id: 'wave', label: 'Wave' },
  { id: 'ribbon', label: 'Ribbon' }, { id: 'eye', label: 'Eye' }, { id: 'aura', label: 'Aura' }, { id: 'pull', label: 'Pull' },
];

export interface RangLook { id: string; label: string; rang: Partial<RangParams> }
export interface RangPalette { id: string; name: string; stops: string[]; divs?: number[]; ink: string; rang: Partial<RangParams> }

/** Presets per form ("every dial set"). */
export const RANG_LOOKS = data.looks as unknown as Record<RangForm, RangLook[]>;
/** Colour sets ("the colours alone, for any form"), 8 to 10 colours each. */
export const RANG_PALETTES = data.palettes as RangPalette[];

/** The slider panel, in the original's groups and words. */
export const RANG_DIALS: { group: string; items: { key: keyof RangParams; label: string; hint: string; min?: number; max?: number; unit?: string }[] }[] = [
  { group: 'Form', items: [
    { key: 'size', label: 'Size', hint: 'how wide the form is' },
    { key: 'tip', label: 'Tip', hint: 'how low the visible end of the form sits' },
    { key: 'edge', label: 'Blur', hint: "how soft the form's outline is" },
  ] },
  { group: 'Light', items: [
    { key: 'light', label: 'Angle', hint: 'where the light comes from', min: -180, max: 180, unit: '°' },
    { key: 'dark', label: 'Dark', hint: 'how much of the frame the deep end of the light holds' },
    { key: 'bend', label: 'Bend', hint: 'how much the bands of light curve' },
    { key: 'glow', label: 'Glow', hint: 'how far the light spills past the form into the dark' },
  ] },
  { group: 'Ground', items: [
    { key: 'ground', label: 'Hue', hint: "how far the ground's colour turns from the form's as the light rises", min: -180, max: 180, unit: '°' },
    { key: 'split', label: 'Split', hint: 'how early the ground parts from the form' },
    { key: 'night', label: 'Night', hint: 'how far the ground sinks to black so the form glows on it' },
    { key: 'calm', label: 'Calm', hint: 'how far the ground pales to a soft tint where the light is brightest' },
    { key: 'grain', label: 'Grain', hint: 'a fine film tooth over the light' },
  ] },
];

/** Fills in and clamps every dial, like the original. Use it on anything read from storage or links. */
export const rangNorm = (p: unknown): RangParams => normOriginal(p) as RangParams;

/**
 * Draws Rang onto a 2D context. `stops` run from the first colour to the last; `divs` (optional,
 * one fewer than the colours) set where each colour ends, 0..1. `still` drops the grain.
 */
export function paintRang(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, width: number, height: number, stops: string[], divs: number[] | undefined, params: Partial<RangParams>, still = false) {
  paintOriginal(ctx, width, height, stops, divs, params, still);
}
