// Patterns as backgrounds, for the tools that place a still picture on one (screenshots, mockups, icons, wallpapers).
import { toast } from 'sonner';
import { whenProPaint } from '@/engine/pro/load';
import { renderToCanvas } from '@/engine/renderer';
import { draftBackground, type Background } from '@/lib/backgrounds';
import { isFinished } from '@/lib/draw-picture';
import { notLoaded, whyFailed } from '@/lib/not-loaded';
import { readStored, toolKey } from '@/lib/storage';
import { fillCanvas, isPattern, patternById, type PatternSettings } from '@/tools/pattern/pattern';

export interface PatternBackground {
  id: string;
  name: string;
  pattern: PatternSettings;
}
export type StillBackground = Background | PatternBackground;

export const isPatternBackground = (b: StillBackground): b is PatternBackground => 'pattern' in b;

/** Pattern id, its colour and the background: close in tone, so the work in front stands out. */
const LOOKS: [string, string, string][] = [
  ['dots', '#B9C2D6', '#F3F5FA'], ['grid', '#CFE0D6', '#F4FAF6'], ['waves', '#C9D3FF', '#EEF1FF'], ['checks', '#F4E3D0', '#FBF3E9'],
  ['plus', '#E3B8C6', '#FCF0F4'], ['honeycomb', '#F0CE8A', '#FFF6E0'], ['cubes', '#B79CE8', '#EFE8FC'], ['scales', '#9FD3CF', '#E6F6F4'],
  ['lines', '#262B3D', '#1B1F2E'], ['zigzag', '#24503F', '#173A2D'], ['confetti', '#FFC86B', '#2A1B4A'], ['polka', '#F08A5D', '#E4572E'],
  ['paper', '#CDBFA6', '#F6F0E4'], ['linen', '#C4C9D1', '#EEF0F3'], ['grain', '#5C6FB1', '#24305E'], ['speckle', '#7A6A58', '#F3EBDD'],
];

export const PATTERN_BACKGROUNDS: PatternBackground[] = LOOKS.map(([id, ink, ground]) => {
  const p = patternById(id);
  return { id: `pattern-${id}`, name: p.name, pattern: { id, ink, ground, clear: false, size: p.size, weight: p.weight, seed: 1 } };
});

const DRAFT_PATTERN = 'pattern-draft';
/** "Use as a background" in the Patterns tool opens another tool with ?bg=pattern. */
export const askedBackground = () => (new URLSearchParams(location.search).get('bg') === 'pattern' && draftPattern() ? { bg: DRAFT_PATTERN } : null);

/** The pattern last made in the Patterns tool, if there is one on this device. */
export function draftPattern(): PatternBackground | null {
  const p = readStored(toolKey('pattern', 'draft'), isPattern);
  // It sits behind something here, so it always has its background colour.
  return p ? { id: DRAFT_PATTERN, name: 'Your pattern', pattern: { ...p, clear: false } } : null;
}

/** Everything on offer: the person's own first in each group. */
export function stillBackgrounds(all: Background[]) {
  const gradient = draftBackground(), pattern = draftPattern();
  return {
    gradients: gradient ? [gradient, ...all] : all,
    patterns: pattern ? [pattern, ...PATTERN_BACKGROUNDS] : PATTERN_BACKGROUNDS,
    hasDraft: !!gradient,
    hasPattern: !!pattern,
  };
}

/** What the picker needs, from what is on offer. */
export const pickerProps = (o: ReturnType<typeof stillBackgrounds>) => ({ backgrounds: o.gradients, patterns: o.patterns, hasDraft: o.hasDraft, hasPattern: o.hasPattern });

export const findBackground = (o: ReturnType<typeof stillBackgrounds>, id: string): StillBackground | undefined =>
  o.gradients.find((b) => b.id === id) ?? o.patterns.find((b) => b.id === id);

// A pattern keeps the same number of repeats at any size, so the preview matches the export.
const REPEATS_AT = 1200;

/**
 * Draws a background w by h. Gradients are soft, so `soft` draws them smaller to save time;
 * `zoom` enlarges a pattern, for pictures that are seen small (icons).
 */
export async function drawStill(bg: StillBackground, w: number, h: number, { soft = 1, zoom = 1 } = {}): Promise<HTMLCanvasElement> {
  return isFinished(isPatternBackground(bg)
    ? await fillCanvas(bg.pattern, w, h, (zoom * Math.max(w, h)) / REPEATS_AT)
    : await renderToCanvas(bg.design(), Math.round(w * soft), Math.round(h * soft)));
}

/**
 * Draws a preview's background and hands it to `show`. When its drawing code could not be fetched,
 * it says so and shows null, and draws once that has arrived. Returns how to stop, for an effect.
 */
export function drawPreview<T>(draw: () => Promise<T>, show: (drawn: T | null) => void): () => void {
  let live = true, stop = () => {};
  const go = () => draw().then((drawn) => { if (live) show(drawn); });
  go().catch((e) => {
    if (!live) return;
    show(null);
    toast(whyFailed(e, 'The background could not be drawn', 'You are offline. This background shows once you are connected.'), { id: 'background' });
    if (notLoaded(e)) stop = whenProPaint(() => { go().catch(() => undefined); });
  });
  return () => { live = false; stop(); };
}
