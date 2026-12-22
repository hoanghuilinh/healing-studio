'use client';

import { useEffect, useState } from 'react';

// Words drawn on a canvas: the font they need, and how they break into lines.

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
    const ready = weights.split(' ').every((w) => document.fonts.check(mainFont(w), words || ' '));
    loadCanvasFont(weights, words).then(() => { if (live) setFont((old) => (old && ready ? old : { family: canvasFamily() })); });
    return () => { live = false; };
  }, [weights, words]);
  return font;
}

const segmenter = (granularity: 'word' | 'grapheme') => (typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity }) : null);
/** A text in words, or in letters as people count them: an accent or a joined emoji stays in one piece. */
export const split = (text: string, by: 'word' | 'grapheme') => {
  const s = segmenter(by);
  return s ? Array.from(s.segment(text), (x) => x.segment) : Array.from(text);
};

/** Scripts written without spaces between words. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const OPENING = /[\p{Ps}\p{Pi}]$/u;
const CLOSING = /^[\p{Pe}\p{Pf}\p{Po}\p{M}ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u;

/** Where a line may break: at spaces, and between words in scripts without them. */
export function pieces(words: string) {
  const out: { text: string; spaced: boolean }[] = [];
  for (const word of words.split(/\s+/).filter(Boolean)) {
    if (!UNSPACED.test(word)) { out.push({ text: word, spaced: true }); continue; }
    let first = true;
    for (const part of split(word, 'word')) {
      const last = out[out.length - 1];
      // A line never starts with a full stop or ends with an opening bracket.
      if (!first && (CLOSING.test(part) || OPENING.test(last.text))) last.text += part;
      else out.push({ text: part, spaced: first });
      first = false;
    }
  }
  return out;
}

type Measure = Pick<CanvasRenderingContext2D, 'measureText'>;

/** Breaks words into lines at most `max` wide. `anywhere`: also inside a word that is wider than a line. */
export function wrap(ctx: Measure, words: string, max: number, anywhere = false): string[] {
  const lines: string[] = [];
  const wide = (s: string) => ctx.measureText(s).width > max;
  let line = '';
  for (const { text, spaced } of pieces(words)) {
    const next = line ? `${line}${spaced ? ' ' : ''}${text}` : text;
    if (!wide(next)) { line = next; continue; }
    if (line) lines.push(line);
    line = text;
    if (!anywhere || !wide(text)) continue;
    line = '';
    for (const letter of split(text, 'grapheme')) {
      if (line && wide(line + letter)) { lines.push(line); line = letter; } else line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * The biggest size, from `start` down to `min`, at which the words fit in `maxLines` lines.
 * A word too long even at `min` (a link) is broken; what still does not fit ends in an ellipsis.
 */
export function fitText(ctx: CanvasRenderingContext2D, words: string, font: (px: number) => string, start: number, min: number, maxW: number, maxLines: number) {
  for (const anywhere of [false, true]) {
    for (let px = start; px > min; px *= 0.94) {
      ctx.font = font(px);
      const lines = wrap(ctx, words, maxW, anywhere);
      if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { px, lines };
    }
  }
  ctx.font = font(min);
  const all = wrap(ctx, words, maxW, true), lines = all.slice(0, maxLines);
  if (all.length > maxLines) {
    const letters = split(lines[maxLines - 1], 'grapheme');
    while (letters.length && ctx.measureText(`${letters.join('').trimEnd()}…`).width > maxW) letters.pop();
    lines[maxLines - 1] = `${letters.join('').trimEnd()}…`;
  }
  return { px: min, lines };
}

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
/** Draws one line in its own reading direction, so punctuation lands on the right side. */
export function fillLine(ctx: CanvasRenderingContext2D, line: string, x: number, y: number) {
  ctx.direction = RTL.test(line.match(/\p{L}/u)?.[0] ?? '') ? 'rtl' : 'ltr';
  ctx.fillText(line, x, y);
}
