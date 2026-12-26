// How words break into lines, and how large they can be. Nothing here needs a browser, so that finished pages can do it too.

const segmenter = (granularity: 'word' | 'grapheme') => (typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity }) : null);
/** A text in words, or in letters as people count them: an accent or a joined emoji stays in one piece. */
export const split = (text: string, by: 'word' | 'grapheme') => {
  const s = segmenter(by);
  return s ? Array.from(s.segment(text), (x) => x.segment) : Array.from(text);
};

/** Scripts written without spaces between words. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const OPENING = /[\p{Ps}\p{Pi}\u00a0\u202f]$/u;
const CLOSING = /^[\p{Pe}\p{Pf}\p{Po}\p{M}\u00a0\u202fー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/u;

/** Spaces that hold two words together: a number and its unit, or a French question mark and the word before it. */
const HELD = /[\u00a0\u2007\u202f\ufeff]/;
const FREE = /[^\S\u00a0\u2007\u202f\ufeff]+/;
/** What is no letter and comes along when a text is copied out of a PDF, for a word that went on in the next line. A picture would show a box. */
const NO_LETTER = /(?!\s)\p{Cc}|\p{Cs}|[\ufffe\uffff]/gu;

/** Where a line may break: at spaces, and between words in scripts without them. */
export function pieces(words: string) {
  const out: { text: string; spaced: boolean }[] = [];
  // A long text with nothing but such spaces came that way from another page: nobody meant them.
  const meant = FREE.test(words.trim()) || words.trim().split(HELD).length < 4;
  for (const word of words.replace(NO_LETTER, '').split(meant ? FREE : /\s+/).filter((w) => w.trim())) {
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

/** What measures words: a canvas, or something that knows how wide letters are. */
export interface Pen { font: string; measureText: (text: string) => { width: number } }

/** Breaks words into lines at most `max` wide. `anywhere`: also inside a word that is wider than a line. */
export function wrap(ctx: Pick<Pen, 'measureText'>, words: string, max: number, anywhere = false): string[] {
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
export function fitText(ctx: Pen, words: string, font: (px: number) => string, start: number, min: number, maxW: number, maxLines: number) {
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
