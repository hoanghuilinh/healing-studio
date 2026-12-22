// What a colour is close to: the colours of Tailwind CSS (MIT licence), read from the version this
// site is built with, and the names of CSS.
import palette from 'tailwindcss/colors';
import { readColour, type Colour } from './convert';
import { NAMES } from './names';

export interface Named { name: string; css: string; colour: Colour }

const named = (list: [string, string][]): Named[] => list.flatMap(([name, css]) => {
  const colour = readColour(css);
  return colour?.a === 1 ? [{ name, css, colour }] : [];
});
export const TAILWIND = named(Object.entries(palette).flatMap(([family, shades]): [string, string][] =>
  (typeof shades === 'string' ? [[family, shades]] : Object.entries(shades as Record<string, string>).map(([step, css]) => [`${family}-${step}`, css]))));
const CSS_NAMES = named(Object.entries(NAMES).map(([name, hex]) => [name, `#${hex}`]));

const labOf = ({ l, c, h }: Colour) => [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
/** How far apart two colours look. Side by side, few people tell 0.02 apart. */
function distance(a: Colour, b: Colour) {
  const p = labOf(a), q = labOf(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
const nearest = (list: Named[], colour: Colour) => {
  const { off, ...best } = list.map((t) => ({ ...t, off: distance(t.colour, colour) })).reduce((x, t) => (t.off < x.off ? t : x));
  return { ...best, how: off < 0.002 ? 'The same' : off < 0.02 ? 'Hard to tell apart' : off < 0.06 ? 'Close' : 'The nearest there is' };
};
export const nearestTailwind = (colour: Colour) => nearest(TAILWIND, colour);
export const nearestName = (colour: Colour) => nearest(CSS_NAMES, colour);

/** blue-600, a class such as hover:bg-blue-600/50 or var(--color-blue-600), as the colour it stands for. */
export function readTailwind(typed: string): Colour | null {
  const text = typed.trim().toLowerCase().replace(/^var\((.+)\)$/, '$1').replace(/^\S+:/, '');
  const m = /^(?:[a-z-]+-)??([a-z]+(?:-\d{2,3})?)(?:\/(\d{1,3}))?$/.exec(text);
  const found = m && TAILWIND.find((t) => t.name === m[1]);
  return found ? { ...found.colour, a: m[2] ? Math.min(100, Number(m[2])) / 100 : 1 } : null;
}
