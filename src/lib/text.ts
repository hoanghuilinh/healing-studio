'use client';

import { useEffect, useState } from 'react';

// The font for words that are drawn on a canvas. How they break into lines: src/lib/lines.ts.

/** The page's font. Letters it lacks (Japanese, Arabic...) come from the system's plain font, not its serif one. */
export const canvasFamily = () => `${getComputedStyle(document.body).fontFamily || 'sans-serif'}, sans-serif`;

/**
 * The page's own font alone. Its stand-in, made from the system's Arial, fails to load where there
 * is no Arial (Linux, Android), and would end the wait before the real font has come.
 */
const mainFont = (weight: string) => `${weight} 40px ${canvasFamily().split(',')[0]}`;

/**
 * Loads the font for these words. The page's font comes in one file per script, and a canvas,
 * unlike the page, does not wait: letters whose file is missing are drawn in another font.
 */
export function loadCanvasFont(weights: string, words: string) {
  return Promise.all(weights.split(' ').map((w) => document.fonts.load(mainFont(w), words || ' '))).catch(() => undefined);
}

/** The font for these words, null until it can draw. A new object each time more of it arrives: draw again then. */
export function useCanvasFont(weights: string, words: string) {
  const [font, setFont] = useState<{ family: string } | null>(null);
  useEffect(() => {
    let live = true;
    // Safari calls a font ready that is still on its way. The field the words are typed in has asked for it a moment ago.
    const ready = document.fonts.status === 'loaded' && weights.split(' ').every((w) => document.fonts.check(mainFont(w), words || ' '));
    loadCanvasFont(weights, words).then(() => { if (live) setFont((old) => (old && ready ? old : { family: canvasFamily() })); });
    return () => { live = false; };
  }, [weights, words]);
  return font;
}
