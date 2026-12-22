// Every px of a stylesheet in rem, or every rem in px. The rest of the file stays as it is.

/** What goes into rem: text alone; all but borders and shadows, which should not grow with the text; or all of it. */
export type Part = 'text' | 'most' | 'all';

const TEXT = /^(?:font(?:-size)?|line-height|letter-spacing|word-spacing|text-indent)$|^(?:--|\$|@)(?:[\w-]*font-size|text|leading|tracking|line-height)(?:-[\w-]+)?$/;
const LINES = /border|outline|shadow|filter|stroke|rule|ring|decoration|mask|perspective/;
/** Neither the text of a string nor an address, nor a comment. */
const APART = String.raw`/\*[\s\S]*?\*/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|url\([^)]*\)`;
/** Not part of a name, as in .w-12px. */
const lengths = (unit: string) => new RegExp(`${APART}|(?<![\\w.#]|[\\w)]-)(\\d*\\.?\\d+)${unit}(?![\\w-])`, 'gi');
const PX = lengths('px'), REM = lengths('rem');
const NEXT = new RegExp(`${APART}|(?<![:\\w])//[^\\n]*|[(){};]`, 'g');

export interface Changed { text: string; count: number }

/** `root`: what 1rem is, in px. */
export function convertUnits(source: string, to: 'rem' | 'px', root: number, part: Part = 'most'): Changed {
  let count = 0, out = '', start = 0, depth = 0;
  const lengthsIn = (text: string, base: number, keepLines = false) => text.replace(to === 'rem' ? PX : REM, (all, number?: string) => {
    const v = Number(number);
    // Nothing is nothing in every unit, and a line of one pixel stays one.
    if (!number || !v || (keepLines && v <= 1)) return all;
    count++;
    return to === 'rem' ? `${+(v / base).toFixed(4)}rem` : `${+(v * base).toFixed(2)}px`;
  });
  const declaration = (text: string) => {
    const m = /^((?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*)([\w$@-]+)(\s*:)([\s\S]*)$/.exec(text);
    if (!m || (to === 'rem' && (part === 'text' ? !TEXT.test(m[2]) : part === 'most' && LINES.test(m[2])))) return text;
    return m[1] + m[2] + m[3] + lengthsIn(m[4], root, part === 'most' && to === 'rem' && !TEXT.test(m[2]));
  };
  // In a media query rem is the text size of the browser, whatever the page sets. In a container query it is that of the page.
  const prelude = (text: string) => {
    const at = to === 'px' && /^\s*(?:\/\*[\s\S]*?\*\/\s*)*@(media|container)\b/.exec(text);
    return at ? lengthsIn(text, at[1] === 'media' ? 16 : root) : text;
  };
  NEXT.lastIndex = 0;
  for (let m = NEXT.exec(source); m; m = NEXT.exec(source)) {
    const c = m[0];
    if (c === '(') depth++; else if (c === ')') depth = Math.max(0, depth - 1);
    else if (c === '{' || c === '}' || (c === ';' && !depth)) {
      const text = source.slice(start, m.index);
      out += (c === '{' ? prelude(text) : declaration(text)) + c;
      start = m.index + 1; depth = 0;
    }
  }
  return { text: out + declaration(source.slice(start)), count };
}
