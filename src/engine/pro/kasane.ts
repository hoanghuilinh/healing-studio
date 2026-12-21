// Typed entry point for Kasane (the original's Bokashi), from the original Gradient Builder code:
// data and dials here (kasane-data-original.js), drawing in paint.ts (kasane-original.js), loaded
// only when needed. Pictures match feralui.dev/gradients pixel for pixel.
import data from '@/data/kasane-pro.json';
import { kasaneNorm as normOriginal, KASANE_DEFAULTS as DEFAULTS } from './kasane-data-original.js';

export type KasaneKey = 'blend' | 'hand' | 'tooth' | 'tilt' | 'curve' | 'melt' | 'shift' | 'glow' | 'vivid' | 'grit';
export type KasaneParams = Record<KasaneKey, number>;
export interface KasanePalette { id: string; name: string; kanji: string; romaji: string; stops: string[]; divs?: number[]; ink: string; bokashi: Partial<KasaneParams> }

export const KASANE_DEFAULTS = DEFAULTS as unknown as KasaneParams;
/** The original's default (January sunrise) and the 31 Pro colour sets, 5 to 8 colours, each with its own dials. */
export const KASANE_PALETTES = data.palettes as KasanePalette[];
export const KASANE_MAX = 8;

/** The Pro panel, in the original's groups, words and ranges. */
export const KASANE_DIALS: { group: string; items: { key: KasaneKey; label: string; hint: string; min: number; max: number; unit: string }[] }[] = [
  { group: 'Paint', items: [
    { key: 'blend', label: 'Blend', hint: 'how far each colour melts into the next one', min: 0, max: 100, unit: '%' },
    { key: 'melt', label: 'Melt', hint: 'where each blend happens: above zero the upper colour reaches further down, below zero the lower one climbs', min: -100, max: 100, unit: '%' },
    { key: 'tilt', label: 'Tilt', hint: 'turn the blend diagonally', min: -90, max: 90, unit: '°' },
    { key: 'curve', label: 'Curve', hint: 'bow the bands into an arch or a bowl', min: -100, max: 100, unit: '%' },
    { key: 'shift', label: 'Shift', hint: 'move the whole sky up or down the sheet', min: -100, max: 100, unit: '%' },
    { key: 'hand', label: 'Brush', hint: 'how uneven the hand-painted stroke is', min: 0, max: 100, unit: '%' },
    { key: 'tooth', label: 'Grain', hint: 'the paper speckle showing through the paint', min: 0, max: 100, unit: '%' },
    { key: 'grit', label: 'Coarse', hint: 'the grain from a fine sheet to a rough one, so it still reads at 4K', min: 0, max: 100, unit: '%' },
  ] },
  { group: 'Light', items: [
    { key: 'glow', label: 'Glow', hint: 'how far the brightest band lights the bands around it', min: 0, max: 100, unit: '%' },
    { key: 'vivid', label: 'Vivid', hint: 'the chroma of the paint, richer above zero and calmer below', min: -100, max: 100, unit: '%' },
  ] },
];

/** Fills in and clamps every dial, like the original. Use it on anything read from storage or links. */
export const kasaneNorm = (p: unknown): KasaneParams => normOriginal(p) as KasaneParams;

