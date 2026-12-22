// How well one colour can be read on another, by two rules: the ratio of WCAG 2, which laws and
// audits ask for, and the Lc of APCA, which follows the eye more closely, above all on dark colours.
import { fromLinear, toLinear } from '../../engine/color';
import { channels, within, type Colour } from '../color-converter/convert';

/** What a screen shows, each part one of 256 steps from 0 to 1: every checker counts with that. */
export type Rgb = [number, number, number];
const step = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255) / 255;

/** A colour as it is seen on another one, which shows through where the first is see-through. */
export function seen(c: Colour, on: Rgb = [1, 1, 1]): Rgb {
  const own = channels(within(c, 'srgb')).map(step);
  return on.map((v, i) => step(own[i] * c.a + v * (1 - c.a))) as Rgb;
}
export const hexOf = (rgb: Rgb) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export type Rule = 'wcag' | 'apca';

/** What red, green and blue add to the light of a colour, as each rule counts it. */
const PARTS: Record<Rule, { shares: Rgb; curve: (v: number) => number }> = {
  wcag: { shares: [0.2126, 0.7152, 0.0722], curve: toLinear },
  apca: { shares: [0.2126729, 0.7151522, 0.072175], curve: (v) => v ** 2.4 },
};
/** APCA lifts the darkest colours a little: no screen is quite black. */
const lifted = (y: number, rule: Rule) => (rule === 'apca' && y < 0.022 ? y + (0.022 - y) ** 1.414 : y);
export function lightOf(rgb: Rgb, rule: Rule): number {
  const { shares, curve } = PARTS[rule];
  return lifted(rgb.reduce((sum, v, i) => sum + shares[i] * curve(v), 0), rule);
}
/** The same for many colours in a row, each part from 0 to 255. */
export function lightsOf(rule: Rule): (r: number, g: number, b: number) => number {
  const { shares, curve } = PARTS[rule], [r, g, b] = shares.map((k) => Float64Array.from({ length: 256 }, (_, v) => k * curve(v / 255)));
  return (x, y, z) => lifted(r[x] + g[y] + b[z], rule);
}

/** APCA 0.1.9, from the light of the text and of what is behind it. */
function lcFrom(t: number, b: number): number {
  if (Math.abs(b - t) < 0.0005) return 0;
  const s = (b > t ? b ** 0.56 - t ** 0.57 : b ** 0.65 - t ** 0.62) * 1.14;
  return Math.abs(s) < 0.1 ? 0 : (s - Math.sign(s) * 0.027) * 100;
}
export const scoreFrom = (t: number, b: number, rule: Rule) => (rule === 'wcag' ? (Math.max(t, b) + 0.05) / (Math.min(t, b) + 0.05) : Math.abs(lcFrom(t, b)));

/** WCAG 2: from 1, the same colour, to 21, black on white. */
export const ratioOf = (text: Rgb, on: Rgb) => scoreFrom(lightOf(text, 'wcag'), lightOf(on, 'wcag'), 'wcag');
/** APCA: up to 106 for dark text on a light colour, down to -108 for light text on a dark one. */
export const lcOf = (text: Rgb, on: Rgb) => lcFrom(lightOf(text, 'apca'), lightOf(on, 'apca'));

export type Level = 'large' | 'text' | 'strict';
export interface Goal { rule: Rule; level: Level }
export const RULES: { id: Rule; label: string }[] = [{ id: 'wcag', label: 'WCAG 2' }, { id: 'apca', label: 'APCA' }];
export const LEVELS: { id: Level; label: string; wcag: number; apca: number }[] = [
  { id: 'large', label: 'Large text', wcag: 3, apca: 60 },
  { id: 'text', label: 'Text', wcag: 4.5, apca: 75 },
  { id: 'strict', label: 'Strictest', wcag: 7, apca: 90 },
];

export const needOf = ({ rule, level }: Goal) => LEVELS.find((l) => l.id === level)![rule];
export const scoreOf = (text: Rgb, on: Rgb, rule: Rule) => scoreFrom(lightOf(text, rule), lightOf(on, rule), rule);
export const meets = (text: Rgb, on: Rgb, goal: Goal) => scoreOf(text, on, goal.rule) >= needOf(goal);
/** Rounded down, so that 4.496 never looks like a passing 4.5. */
export const digits = (score: number, rule: Rule) => (rule === 'wcag' ? (Math.floor(score * 100 + 1e-9) / 100).toFixed(2) : String(Math.floor(score + 1e-9)));
export const scoreText = (score: number, rule: Rule) => (rule === 'wcag' ? `${digits(score, rule)}:1` : `Lc ${digits(score, rule)}`);

/** What WCAG 2.2 asks for, and where it says so. */
export const USES: { label: string; note: string; need: number; grade: 'AA' | 'AAA' }[] = [
  { label: 'Text', note: 'AA, 1.4.3', need: 4.5, grade: 'AA' },
  { label: 'Large text', note: 'AA. From 24px, or 19px bold', need: 3, grade: 'AA' },
  { label: 'Icons and borders', note: 'AA, 1.4.11', need: 3, grade: 'AA' },
  { label: 'Text, strictest', note: 'AAA, 1.4.6', need: 7, grade: 'AAA' },
  { label: 'Large text, strictest', note: 'AAA, 1.4.6', need: 4.5, grade: 'AAA' },
];

/** What an Lc is good for, from the guide of APCA. */
export const LC_USES: { from: number; text: string }[] = [
  { from: 90, text: 'Any text, also long columns of it, from 14px.' },
  { from: 75, text: 'Body text from 18px, or from 14px in bold.' },
  { from: 60, text: 'Short text from 24px, or from 16px in bold.' },
  { from: 45, text: 'Headlines from 36px, or from 24px in bold.' },
  { from: 30, text: 'Only placeholders, disabled controls and large icons.' },
  { from: 15, text: 'Only dividers and outlines that may be missed.' },
  { from: 0, text: 'Nothing. Many people will not see it at all.' },
];
export const goodFor = (lc: number) => LC_USES.find((u) => Math.abs(lc) >= u.from)!.text;

export interface Pair { text: Colour; on: Colour }
export type Part = keyof Pair;
/** The two colours as a screen shows them: a background that is see-through lies on white. */
export function shownOf({ text, on }: Pair): { text: Rgb; on: Rgb } {
  const below = seen(on);
  return { text: seen(text, below), on: below };
}
export const passes = (pair: Pair, goal: Goal) => { const s = shownOf(pair); return meets(s.text, s.on, goal); };

/** The same hue at another lightness, as strong as that lightness can be. */
const at = (c: Colour, l: number) => within({ ...c, l }, 'srgb');
const lab = (c: Colour) => [c.l, c.c * Math.cos((c.h * Math.PI) / 180), c.c * Math.sin((c.h * Math.PI) / 180)];
const between = (a: Colour, b: Colour) => { const x = lab(a), y = lab(b); return Math.hypot(...x.map((v, i) => v - y[i])) + Math.abs(a.a - b.a); };

/** Where something that is true at `yes` and false at `no` starts to be true. */
function edge(yes: number, no: number, holds: (v: number) => boolean): number {
  for (let i = 0; i < 40; i++) { const mid = (yes + no) / 2; if (holds(mid)) yes = mid; else no = mid; }
  return yes;
}

export interface Change { part: Part; way: 'lighter' | 'darker' | 'solid'; colour: Colour; far: number }

/** The smallest changes of one of the two colours that reach the goal, the smallest first. */
export function changesFor(pair: Pair, goal: Goal): Change[] {
  const found: Change[] = [];
  const add = (part: Part, way: Change['way'], colour: Colour) => found.push({ part, way, colour, far: between(pair[part], colour) });
  for (const part of ['text', 'on'] as const) for (const way of ['lighter', 'darker'] as const) {
    const end = way === 'lighter' ? 1 : 0, holds = (l: number) => passes({ ...pair, [part]: at(pair[part], l) }, goal);
    if (holds(end)) add(part, way, at(pair[part], edge(end, pair[part].l, holds)));
  }
  if (pair.text.a < 1) {
    const holds = (a: number) => passes({ ...pair, text: { ...pair.text, a } }, goal);
    if (holds(1)) add('text', 'solid', { ...pair.text, a: Math.min(1, Math.ceil(edge(1, pair.text.a, holds) * 100) / 100) });
  }
  return found.sort((a, b) => a.far - b.far);
}

/** How dark the background has to be at most, or how light at least, for a text to reach the goal: -1 and 2 where nothing is enough. */
export function limitsOf(text: Rgb, goal: Goal): [number, number] {
  const t = lightOf(text, goal.rule), holds = (y: number) => scoreFrom(t, y, goal.rule) >= needOf(goal), black = lightOf([0, 0, 0], goal.rule);
  return [holds(black) ? edge(black, t, holds) : -1, holds(1) ? edge(1, t, holds) : 2];
}

/** For a pair that passes: how near one colour may come to the other and still pass. */
export function roomFor(pair: Pair, part: Part, goal: Goal): Colour {
  const other = pair[part === 'text' ? 'on' : 'text'], holds = (l: number) => passes({ ...pair, [part]: at(pair[part], l) }, goal);
  return at(pair[part], edge(pair[part].l, other.l, holds));
}

/* ---------- colour blindness ---------- */

type Row = [number, number, number];
const lit = (light: number[]) => light.map((v) => step(fromLinear(v))) as Rgb;
const mix = (rows: [Row, Row, Row]) => (rgb: Rgb): Rgb => {
  const light = rgb.map(toLinear);
  return lit(rows.map((row) => row.reduce((sum, k, i) => sum + k * light[i], 0)));
};

/** The matrices of Machado, Oliveira and Fernandes (2009), for people without one kind of cone. */
export const SIGHTS: { label: string; note: string; as: (rgb: Rgb) => Rgb }[] = [
  { label: 'Protanopia', note: 'Without red. 1 in 100 men', as: mix([[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]) },
  { label: 'Deuteranopia', note: 'Without green. 1 in 100 men', as: mix([[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]) },
  { label: 'Tritanopia', note: 'Without blue. Rare', as: mix([[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]) },
  { label: 'Achromatopsia', note: 'Without any colour. Very rare', as: (rgb) => { const y = lightOf(rgb, 'wcag'); return lit([y, y, y]); } },
];
