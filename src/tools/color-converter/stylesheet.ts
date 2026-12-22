// Every colour of a file in another notation; the rest of the file stays as it is.
import { fits, read, readColour, readFunction, toHex, write, type Colour, type Notation } from './convert';
import { readTailwind } from './nearest';

/** The notations a stylesheet can hold. */
export const FILE_NOTATIONS = ['oklch', 'hex', 'rgb', 'hsl', 'p3'] as const satisfies readonly Notation[];
export type FileNotation = (typeof FILE_NOTATIONS)[number];

export interface Converted {
  text: string;
  /** Every colour that changed, once, in the order of the file. */
  changed: { from: string; to: string }[];
  /** How many cannot be worked out, because they are made of variables. */
  left: number;
  /** How many are stronger than this notation can say. */
  cut: number;
  /** A variable that held bare values and is a whole colour now: hsl(var(--it)) in another file must become var(--it). */
  whole?: string;
}

const FUNCTIONS = 'rgba?|hsla?|hwb|oklab|oklch|lab|lch|color';
const COMMENT = '/\\*[\\s\\S]*?\\*/|<!--[\\s\\S]*?-->|(?<=[\\s;{},]|^)//[^\\n]*';
/** Comments come first in each search, so that nothing inside one is found. */
const search = (what: string, flags = 'g') => new RegExp(`${COMMENT}|${what}`, flags);
const COLOUR = search(`(?<![a-z0-9-])(?:${FUNCTIONS})\\([^()]*\\)|(?<![a-z0-9&/-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\\w-])`, 'gi');
// Themes for Tailwind 3, older shadcn/ui and Bootstrap keep bare values, "222.2 47.4% 11.2%" or "13, 110, 253",
// in a variable and write hsl(var(--primary)) or rgba(var(--primary), 0.5) where it is used.
const APART = '(?:[ \\t]+|[ \\t]*,[ \\t]*)';
const VARIABLE = search(`(--[\\w-]+)(\\s*:\\s*)([-\\d.]+(?:deg)?)${APART}([\\d.]+)(%?)${APART}([\\d.]+)(%?)(?=\\s*[;}\\n])`);
const AROUND = search('(?<![\\w-])(rgb|hsl)a?\\([\\s_]*var\\([\\s_]*(--[\\w-]+)[\\s_]*\\)[\\s_]*(?:[/,][\\s_]*([^()]+?|var\\([^()]*\\))[\\s_]*)?\\)');
const UNKNOWN = search(`(?<![\\w-])(?:${FUNCTIONS})\\((?=[^()]*(?:var|calc|env)\\()`, 'gi');
// What stands before a # that is a place on a page, not a colour: href="#add", url(#fade), $('#add').
const PLACE = /(?:href|target|for|url|\$|querySelector(?:All)?|closest|matches)\s*[=(]\s*['"`]?$/i;
// Inside a class of Tailwind, bg-[#3b5bff] or [--brand:#3b5bff], a space would end the class: there it is an underscore.
const IN_CLASS = /(?:-\[|\[[\w-]+:)[^\s'"`\]]*$/;
/** Whether what stands at a # is a place on a page, or the name of an element in front of its rules: #add { ... } */
const isPlace = (file: string, at: number) => {
  const before = file.slice(Math.max(0, at - 24), at);
  return PLACE.test(before) || (!/['"`]$/.test(before) && /^[^;}'"`]*\{/.test(file.slice(at, at + 2000)));
};
const isComment = (all: string) => /^[/<]/.test(all);

export function convertFile(source: string, to: FileNotation): Converted {
  const changed = new Map<string, string>(), whole = new Set<string>();
  let cut = 0;
  const say = (from: string, colour: Colour) => {
    const text = write(colour, to), out = to === 'hex' ? text.toLowerCase() : text;
    if (to !== 'oklch' && !changed.has(from) && !fits(colour, to === 'p3' ? 'p3' : 'srgb')) cut++;
    if (out !== from) changed.set(from, out);
    return out;
  };
  const inClass = (at: number, file: string) => IN_CLASS.test(file.slice(Math.max(0, at - 200), at));
  const put = (text: string, at: number, file: string) => (inClass(at, file) ? text.replaceAll(' ', '_') : text);
  const asChannels = new Set(Array.from(source.matchAll(AROUND), (m) => (m[1] === 'rgb' ? m[2] : '')));
  const already = to === 'hex' ? /^#/ : new RegExp(`^${to === 'p3' ? 'color\\([\\s_]*display-p3' : `${to}a?\\(`}`, 'i');
  const text = source.replace(VARIABLE, (all, name?: string, colon?: string, x?: string, y?: string, p1?: string, z?: string, p2?: string) => {
    if (!name || !!p1 !== !!p2 || (!p1 && !asChannels.has(name))) return all;
    const colour = readFunction(p1 ? 'hsl' : 'rgb', `${x} ${y}${p1} ${z}${p2}`);
    if (!colour) return all;
    whole.add(name);
    return `${name}${colon}${say(all.slice(name.length + colon!.length), colour)}`;
  }).replace(AROUND, (all, _kind: string | undefined, name: string | undefined, alpha: string | undefined, at: number, file: string) => {
    if (!name || !whole.has(name)) return all;
    if (!alpha) return `var(${name})`;
    const share = alpha.endsWith('%') ? alpha : Number.isFinite(Number(alpha)) ? `${+(Number(alpha) * 100).toFixed(1)}%` : `calc(${alpha} * 100%)`;
    return put(`color-mix(in oklab, var(${name}) ${share}, transparent)`, at, file);
  }).replace(COLOUR, (all, at: number, file: string) => {
    // to_rgb(1, 2, 3) is a function of the file; shadow-[0_0_4px_rgb(1,2,3)] is a class.
    if (isComment(all) || already.test(all) || (file[at - 1] === '_' && !inClass(at, file))) return all;
    if (all[0] === '#' && isPlace(file, at)) return all;
    const from = all.replaceAll('_', ' '), colour = readColour(from);
    return colour ? put(say(from, colour), at, file) : all;
  });
  const left = Array.from(text.matchAll(UNKNOWN)).filter((m) => !isComment(m[0])).length;
  return { text, changed: [...changed].map(([from, out]) => ({ from, to: out })), left, cut, whole: [...whole][0] };
}

/**
 * Every colour of a text once, as a hex code, with the name it goes by: --primary: …, "blue": ….
 * Without any in it, a list of words is read one by one: names, bare hex codes, a link of Coolors.
 */
export function coloursIn(source: string): { hex: string; name?: string }[] {
  const { text } = convertFile(source, 'hex'), found = new Map<string, string | undefined>();
  const add = (colour: Colour | null | undefined, name?: string) => { if (colour) { const hex = toHex({ ...colour, a: 1 }); if (!found.get(hex)) found.set(hex, name); } };
  for (const m of text.matchAll(COLOUR)) {
    if (m[0][0] !== '#' || isPlace(text, m.index)) continue;
    // A name of the file itself, not of what the colour is for: color: #fff, "value": "#fff".
    const said = /(?:--(?:color-)?([\w-]+)|(?!["']?(?:\$?value|hex|color|background|fill|stroke)\b)["']?\b([a-z][\w-]*)["']?)\s*:\s*["']?$/i.exec(text.slice(Math.max(0, m.index - 60), m.index));
    add(readColour(m[0]), said?.[1] ?? (said && !/^(?:border|outline|text|caret|accent|stop|flood|lighting|column|box)-/.test(said[2]) ? said[2] : undefined));
  }
  if (!found.size) for (const apart of [/[\s,;|]+/, /[\s,;|/-]+/]) {
    for (const word of source.split(apart).slice(0, 200)) { const it = /^\d+$/.test(word) && word.length !== 6 ? null : read(word) ?? null; if (it) add(it.colour, it.as === 'name' ? word.toLowerCase() : undefined); else { const shade = readTailwind(word); if (shade) add(shade, word.toLowerCase()); } }
    if (found.size) break;
  }
  return Array.from(found, ([hex, name]) => ({ hex, name }));
}

/** What to call a file that was pasted. */
export const fileName = (text: string) => `colours.${/^\s*[{[]/.test(text) ? 'json' : /^\s*(<\?xml[^>]*>\s*)?<svg/i.test(text) ? 'svg' : /^\s*</.test(text) ? 'html' : 'css'}`;
