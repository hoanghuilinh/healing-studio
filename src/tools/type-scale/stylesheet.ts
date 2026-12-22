// The sizes of text in a stylesheet or a component, the scale nearest to them, and the same file with every size on a scale.
import { LIMITS, RATIOS, sizeCss, stepsOf, type Scale, type Screen, type Step } from './scale';

export interface Found {
  /** On a large screen, where the file has a size that grows. */
  px: number;
  uses: number;
}
export interface Reading {
  /** The largest first. */
  sizes: Found[];
  /** How many go by the text around them or by the screen: em, %, vw, larger, calc(). They stay as they are. */
  left: number;
  /** What 1rem is: 16px, unless the file sets another size on html. */
  root: number;
  /** The size of running text, if the file says it: that of body. */
  body: number | null;
}

/** Tailwind's own sizes, for files that use its classes. */
const TAILWIND: Record<string, number> = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60, '7xl': 72, '8xl': 96, '9xl': 128 };
/** What the words of CSS come to in every browser. */
const WORDS: Record<string, number> = { 'xx-small': 9, 'x-small': 10, small: 13, medium: 16, large: 18, 'x-large': 24, 'xx-large': 32, 'xxx-large': 48 };
/** Not text that is there to be hidden, nor a slip of the hand. */
const isText = (px: number) => px >= 6 && px <= 600;

/* ---------- finding them ---------- */

const COMMENT = String.raw`/\*[\s\S]*?\*/|<!--[\s\S]*?-->`;
/** A value up to the end of its declaration, with whatever stands in brackets. */
const VALUE = String.raw`(?:[^;{},\n"'()]|\((?:[^(){};]|\((?:[^(){};]|\([^(){};]*\))*\))*\))+`;
/** A variable for a size of text, by its name: --text-lg, --font-size-2, --fs-sm, --step-0 (Utopia), $font-size-base. */
const NAMED = /^(?:--|\$|@)(?:[\w-]*font-size|text|fs|step)s?(?:-[\w-]+)?$/, OTHER = /height|leading|letter|tracking|spacing|indent|shadow|decoration|underline|offset|width|gap|margin|padding|radius|colou?r|weight|family/;
/** Or by its use: font-size: var(--size-3), and what --size-3 stands for in turn. */
function usedForText(source: string): Set<string> {
  const names = new Set<string>(), stands = new Map<string, string[]>();
  for (const [, name] of source.matchAll(/(?<![\w-])font-size\s*:\s*(?:var\(\s*)?([$@][\w-]+|--[\w-]+)/g)) names.add(name);
  for (const [, name, value] of source.matchAll(/(--[\w-]+|[$@][\w-]+)\s*:\s*(?:var\(\s*)?(--[\w-]+|[$@][\w-]+)/g)) stands.set(name, [...stands.get(name) ?? [], value]);
  // A set grows while it is walked through.
  for (const name of names) for (const value of stands.get(name) ?? []) names.add(value);
  return names;
}
const PLACE = new RegExp([
  COMMENT,
  // A list of sizes, in a theme or in a file of tokens: fontSize: { sm: '14px' }, "fontSizes": [12, 14, 16]
  String.raw`(?<![\w$@-])["']?(?:fontSizes?|font-sizes?)["']?\s*:\s*(?<list>[{[])`,
  String.raw`(?<![\w$@-])(?<prop>font-size|["']?fontSize["']?|(?:--|\$|@)[\w-]+|font)(?<colon>\s*:\s*["']?)(?=[^\s"'])(?<value>${VALUE})`,
  // class="text-[13px] md:text-lg", and the same after @apply
  String.raw`(?<=["'\`\s:!])text-(?:\[(?:length:)?(?<own>[\d.]+(?:px|rem))\]|(?<name>xs|sm|base|lg|xl|[2-9]xl))(?=["'\`\s/;!]|$)`,
].join('|'), 'g');
/** In such a list: what stands beside a size and is not one, a size with its unit, a size in px without. */
const IN_LIST = /(?:line-?height|letter-?spacing|(?:font-?)?weight)["']?\s*:\s*[^,}\]]+|(?<=:\s*\[\s*["']?[\w.]+["']?\s*,\s*)["']?[\w.]+["']?|(?<=["':(\s])(\d*\.?\d+(?:px|rem))(?=["',)\s])|(?<=[[:,]\s*["']?)(\d+(?:\.\d+)?)(?=["']?\s*[,}\]])/gi;
const ruleOf = (selector: string, property: string) => new RegExp(String.raw`(?:^|[},;]|\*/)\s*(?:${selector})(?![\w-])[^{}]*\{[^{}]*?(?<![\w-])${property}\s*:\s*([^;}]+)`);
const ROOT_RULE = ruleOf('html|:root', 'font-size'), BODY_RULE = ruleOf('body', 'font(?:-size)?');

/** A length that is the same everywhere, in px. */
function lengthOf(text: string, root: number): number | null {
  const m = /^(\d*\.?\d+)(px|rem|pt)$/.exec(text.trim());
  return m ? +(Number(m[1]) * (m[2] === 'rem' ? root : m[2] === 'pt' ? 96 / 72 : 1)).toFixed(3) : null;
}
function sizeOf(value: string, root: number): number | null {
  const text = value.trim(), clamp = /^clamp\(([\s\S]+)\)$/.exec(text);
  if (Object.hasOwn(WORDS, text)) return WORDS[text];
  if (!clamp) return lengthOf(text, root);
  // The last of the three parts is what it grows to.
  let depth = 0, cut = -1;
  for (let i = 0; i < clamp[1].length; i++) { const c = clamp[1][i]; if (c === '(') depth++; else if (c === ')') depth--; else if (c === ',' && !depth) cut = i; }
  return lengthOf(clamp[1].slice(cut + 1), root);
}
const inRem = (text: string) => /^[\d.]+rem$/.test(text);
/** Where the bracket that opens at `at` closes. */
function closing(source: string, at: number): number {
  for (let i = at, depth = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '{' || c === '[') depth++; else if ((c === '}' || c === ']') && !--depth) return i + 1;
  }
  return at;
}

interface Place {
  /** variable: a size with a name of its own; number: in px, without its unit; class: one of Tailwind's. */
  kind: 'value' | 'variable' | 'number' | 'class';
  /** Of a variable, or what a class ends in. */
  name?: string;
  px: number;
  at: number;
  /** It is in rem already. */
  rem?: boolean;
}

/** Goes through every size of the file. `put` says what takes its place; `onLeft` hears of those that cannot be told. */
function walk(source: string, root: number, put: (place: Place) => string | null, onLeft?: () => void): string {
  const own = ROOT_RULE.exec(source), rootAt = own ? own.index + own[0].length - own[1].length : -1;
  const used = usedForText(source);
  // In a file with a theme of its own the classes stand for its sizes.
  const classes = new Map(Object.entries(TAILWIND));
  if (source.includes('@theme')) for (const [, name, value] of source.matchAll(/--text-(\w+)\s*:\s*([^;}]+)/g)) { const px = sizeOf(value, root); if (px) classes.set(name, px); }
  const take = (px: number | null, place: Omit<Place, 'px'>) => (px !== null && isText(px) ? put({ ...place, px }) : null);
  const inList = (list: string, at: number) => list.replace(IN_LIST, (all: string, length?: string, number?: string) => (
    length ? take(lengthOf(length, root), { kind: 'variable', at, rem: inRem(length) }) : number ? take(Number(number), { kind: 'number', at }) : null) ?? all);

  /** What a declaration becomes; null: it stays. */
  const declared = (prop: string, value: string, quoted: boolean, at: number): string | null => {
    const isVariable = /^[-$@]/.test(prop), [, text, end] = /^([\s\S]*?)(\s*!important\s*|\s*!default\s*|\s*)$/.exec(value)!;
    if (isVariable && !used.has(prop) && (!NAMED.test(prop) || OTHER.test(prop))) return null;
    if (isVariable && text[0] === '(') return inList(text, at) + end; // $font-sizes: (sm: 14px, md: 16px)
    if (prop === 'font') {
      const part = /(?<=^|\s)([\d.]+)(px|rem|pt|em|%)(?=\s*\/|\s)/.exec(text), px = part && lengthOf(part[0], root);
      if (part && px === null) onLeft?.();
      const next = part && take(px, { kind: 'value', at, rem: inRem(part[0]) });
      return next && text.slice(0, part.index) + next + text.slice(part.index + part[0].length) + end;
    }
    const isNumber = prop.includes('S') && !quoted && /^\d+(\.\d+)?$/.test(text), px = isNumber ? Number(text) : sizeOf(text, root);
    if (px === null && !isVariable && !/^(?:var\([^()]*\)|[$@][\w-]+|0|inherit|initial|unset|revert(?:-layer)?|[a-z.]+)$/i.test(text)) onLeft?.();
    const next = take(px, isVariable ? { kind: 'variable', name: prop, at, rem: inRem(text) } : { kind: isNumber ? 'number' : 'value', at, rem: inRem(text) });
    return next && next + end;
  };

  let out = '', done = 0;
  PLACE.lastIndex = 0;
  for (let m = PLACE.exec(source); m; m = PLACE.exec(source)) {
    const { list, prop, colon, value, own: length, name } = m.groups!, end = m.index + m[0].length;
    let from = m.index, to = end, next: string | null = null;
    if (list) { from = end - 1; to = closing(source, from); next = inList(source.slice(from, to), from); PLACE.lastIndex = Math.max(to, end); }
    else if (length || name) next = take(name ? classes.get(name)! : lengthOf(length, root), { kind: 'class', name, at: from });
    // Not a comment, and not the size of the page itself: whatever is in rem goes by it.
    else if (prop && end - value.length !== rootAt) { from = end - value.length; next = declared(prop, value, /["']$/.test(colon), m.index); }
    if (next !== null) { out += source.slice(done, from) + next; done = to; }
  }
  return out + source.slice(done);
}

const rootOf = (source: string) => {
  const m = /^([\d.]+)(%|px|rem|em)$/.exec(ROOT_RULE.exec(source)?.[1].replace('!important', '').trim() ?? ''), px = m ? Number(m[1]) * { '%': 0.16, px: 1, rem: 16, em: 16 }[m[2] as '%'] : 16;
  return px >= 4 && px <= 40 ? px : 16;
};

export function readSizes(source: string): Reading {
  const root = rootOf(source), found = new Map<number, number>();
  let left = 0;
  walk(source, root, ({ kind, px, name }) => {
    // A variable counts as often as it is used.
    const uses = kind === 'variable' && name ? Math.max(1, source.split(new RegExp(`${name.replace('$', '\\$')}(?![\\w-])(?!\\s*:)`)).length - 1) : 1, key = Math.round(px * 100) / 100;
    found.set(key, (found.get(key) ?? 0) + uses);
    return null;
  }, () => { left++; });
  // In body, em and % go by html, as rem does.
  const said = BODY_RULE.exec(source)?.[1].trim().split(/[\s/]+/).map((w) => lengthOf(w.replace(/^([\d.]+)em$/, '$1rem').replace(/^([\d.]+)%$/, (_, v: string) => `${Number(v) / 100}rem`), root)).find((v) => v !== null);
  return { sizes: Array.from(found, ([px, uses]) => ({ px, uses })).sort((a, b) => b.px - a.px), left, root, body: said && isText(said) ? said : null };
}

/* ---------- a scale for them ---------- */

/** The step nearest to a size: the one it differs from by the smallest share. */
export const nearestStep = (steps: readonly Step[], px: number): Step => steps.reduce((best, x) => (Math.abs(Math.log(x.large / px)) < Math.abs(Math.log(best.large / px)) ? x : best));

export type Fit = Pick<Screen, 'base' | 'ratio'> & Pick<Scale, 'up' | 'down'>;

/** What is larger than this is a picture made of letters: a number on a poster, an icon. */
const LARGEST = 128;
/** The scale that moves the sizes the least and still has few of them; null for less than three. */
export function nearestScale({ sizes: all, body }: Reading): Fit | null {
  const sizes = all.filter((x) => x.px <= LARGEST);
  if (sizes.length < 3) return null;
  const within = (v: number, [from, to]: readonly [number, number]) => Math.min(to, Math.max(from, v));
  // Running text: what body has, or 16px where it is used at all, or the size used most of those it could be.
  const could = sizes.filter((x) => x.px >= 14 && x.px <= 20).sort((a, b) => Number(b.px === 16) - Number(a.px === 16) || b.uses - a.uses || Math.abs(a.px - 16) - Math.abs(b.px - 16));
  const base = within(Math.round((body ?? could[0]?.px ?? 16) * 2) / 2, LIMITS.base);
  const named: number[] = RATIOS.map((r) => r.ratio), ratios = [...named];
  for (let i = 108; i <= 160; i++) if (!named.includes(i / 100)) ratios.push(i / 100);
  let best: Fit | null = null, least = Infinity;
  for (const ratio of ratios) {
    const stepOf = (px: number) => Math.round(Math.log(px / base) / Math.log(ratio));
    const up = within(stepOf(sizes[0].px), LIMITS.up), down = within(-stepOf(sizes[sizes.length - 1].px), LIMITS.down);
    let off = 0, weight = 0;
    for (const { px, uses } of sizes) {
      const at = Math.round(base * ratio ** within(stepOf(px), [-down, up])), counts = 1 + Math.log2(uses);
      off += counts * Math.abs(Math.log(px / at)); weight += counts;
    }
    // Every size more has to earn its place; a ratio with a name is easier to agree on.
    const cost = off / weight + 0.005 * (up + down) - (named.includes(ratio) ? 0.003 : 0);
    if (cost < least) { least = cost; best = { base, ratio, up, down }; }
  }
  return best;
}

/* ---------- the same file on a scale ---------- */

export const isJson = (source: string) => /^\s*[{[]/.test(source);
/** Whether variables can be defined in it. */
export const isStylesheet = (source: string) => !isJson(source) && !/^\s*<|(?:^|\n)\s*(?:import|export|const|let|var|function|return|module\.exports)\s|=>|className=/.test(source);
/** How much of a stylesheet has to stay first: @import and its like. */
function firstPart(source: string): number {
  // One piece at a time: a comment, or a statement.
  const next = /\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n|(@(?:charset|import|use|forward|tailwind|config|plugin|source|reference|namespace|layer|custom-variant)\b(?:"[^"]*"|'[^']*'|\([^)]*\)|[^;{}"'(])*;))/y;
  let end = 0;
  for (let m = next.exec(source); m; m = next.exec(source)) if (m[1]) end = next.lastIndex;
  return end;
}
/** Whether a variable defined here is there for the whole page. */
function isGlobal(source: string, at: number) {
  const open = source.lastIndexOf('{', at);
  return open > source.lastIndexOf('}', at) && /(?::root|:host|@theme|(?:^|[\s,}(])html)(?![\w-])[^;{}]*$/.test(source.slice(Math.max(0, open - 200), open));
}

/**
 * The file with every size on the scale. With `names`, as a variable: the file's own, where it has one for
 * that size, and otherwise one of the scale's, which a stylesheet then also gets the definitions of.
 */
export function onScale(source: string, s: Scale, names: boolean): string {
  const steps = stepsOf(s), root = rootOf(source), own = new Map<number, string>(), defined = new Set(Array.from(source.matchAll(/(--[\w-]+)\s*:/g), (m) => m[1]));
  const value = (x: Step) => sizeCss(s, x, root), free = (x: { name: string }) => !defined.has(`--text-${x.name}`);
  const byName = names && !isJson(source);
  walk(source, root, ({ kind, name, px, at }) => {
    const { step } = nearestStep(steps, px);
    if (kind === 'variable' && name?.startsWith('--') && !own.has(step) && isGlobal(source, at)) own.set(step, name);
    return null;
  });
  let borrowed = false;
  const text = walk(source, root, ({ kind, name, px, rem }) => {
    const x = nearestStep(steps, px), mine = own.get(x.step);
    // A class of the file's own theme: its size changes where it is defined.
    if (kind === 'class') return name && !free({ name }) ? null : mine?.startsWith('--text-') ? `text-${mine.slice(7)}` : free(x) ? `text-${x.name}` : `text-[${value(x).replaceAll(' ', '_')}]`;
    if (kind === 'number') return `${+x.large.toFixed(2)}`;
    if (kind === 'variable' || !byName) return rem && x.small === x.large && Math.abs(x.large - px) < 0.01 ? null : value(x);
    if (mine) return `var(${mine})`;
    if (!free(x)) return value(x);
    borrowed = true;
    return `var(--text-${x.name})`;
  });
  if (!borrowed || !isStylesheet(source)) return text;
  const first = firstPart(text), theme = /@import\s+["']tailwindcss|@theme\b/.test(source);
  const block = `${theme ? '@theme' : ':root'} {\n${[...steps].reverse().filter((x) => free(x) && !own.has(x.step)).map((x) => `  --text-${x.name}: ${value(x)};\n`).join('')}}\n`;
  return first ? `${text.slice(0, first)}\n\n${block}${text.slice(first)}` : `${block}\n${text}`;
}

/** The kind of file this is for: grown over time, one size at a time. */
export const EXAMPLE = `body { font: 16px/1.5 Inter, sans-serif; }

h1 { font-size: 40px; }
h2 { font-size: 30px; }
h3 { font-size: 24px; }
.hero h1 { font-size: 50px; }
.hero p { font-size: 19px; }

.card h3 { font-size: 21px; }
.card p { font-size: 15px; }
.card small { font-size: 13px; }

.button { font-size: 15px; }
.button.large { font-size: 18px; }

.nav a { font-size: 14px; }
.badge { font-size: 11px; }
.footer { font-size: 13px; }
.quote { font-size: 1.75rem; }
.quote cite { font-size: 0.8em; }
`;

/** What to call a file that was pasted. */
export const fileName = (text: string) => (isJson(text) ? 'tokens.json' : /^\s*</.test(text) ? 'page.html' : isStylesheet(text) ? 'styles.css' : 'component.jsx');
