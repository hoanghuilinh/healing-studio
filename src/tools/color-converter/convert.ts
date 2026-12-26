// Colours between the ways CSS and app code write them. OKLCH is the middle: it holds every one of them.
import { fromLinear, labToLinear, linearToLab, toLinear } from '@/engine/color';
import { inLatin } from '@/lib/typed';
import { NAMES } from './names';

/** Lightness 0 to 1, chroma from 0 (grey) up, hue in degrees, and how solid it is, 0 to 1. */
export interface Colour { l: number; c: number; h: number; a: number }
/** Every screen shows sRGB; newer ones show the stronger colours of Display P3 too. */
export type Gamut = 'srgb' | 'p3';
export type Notation = 'oklch' | 'hex' | 'rgb' | 'hsl' | 'p3' | 'oklab' | 'lch' | 'lab' | 'hwb' | 'hsb' | 'swift' | 'compose';

export const NOTATIONS: { id: Notation; label: string }[] = [
  { id: 'hex', label: 'HEX' }, { id: 'rgb', label: 'RGB' }, { id: 'hsl', label: 'HSL' }, { id: 'oklch', label: 'OKLCH' },
  { id: 'p3', label: 'Display P3' }, { id: 'oklab', label: 'OKLab' }, { id: 'lch', label: 'LCH' }, { id: 'lab', label: 'Lab' }, { id: 'hwb', label: 'HWB' },
  { id: 'hsb', label: 'HSB' }, { id: 'swift', label: 'SwiftUI' }, { id: 'compose', label: 'Compose' },
];
export const labelOf = (id: Notation) => NOTATIONS.find((n) => n.id === id)!.label;

type Three = [number, number, number];
const times = (m: Three[], [a, b, c]: Three) => m.map((r) => r[0] * a + r[1] * b + r[2] * c) as Three;
const clamp = (v: number, most = 1) => Math.min(most, Math.max(0, v));
const turn = (h: number) => ((h % 360) + 360) % 360;
const RAD = Math.PI / 180;

/* ---------- between spaces: linear light with the primaries of sRGB is where they meet ---------- */

const TO_P3: Three[] = [[0.822461969, 0.177538031, 0], [0.033194199, 0.966805801, 0], [0.017082631, 0.072397441, 0.910519929]];
const FROM_P3: Three[] = [[1.224940176, -0.224940176, 0], [-0.042056955, 1.042056955, 0], [-0.019637555, -0.078636046, 1.0982736]];
// To XYZ with the white of paper (D50), which Lab and LCH are measured against.
const TO_XYZ: Three[] = [[0.436065747, 0.38515151, 0.14307842], [0.222493177, 0.716887013, 0.06061981], [0.013923921, 0.097081324, 0.714099357]];
const FROM_XYZ: Three[] = [[3.134135853, -1.617385998, -0.490662218], [-0.978795477, 1.916254377, 0.033442873], [0.071955393, -0.22897676, 1.405386035]];
const PAPER: Three = [0.964295676, 1, 0.825104603];

type Lch = Pick<Colour, 'l' | 'c' | 'h'>;
const linearOf = ({ l, c, h }: Lch): Three => labToLinear([l, c * Math.cos(h * RAD), c * Math.sin(h * RAD)]);
const ofLab = ([l, a, b]: Three, alpha: number): Colour => {
  const c = Math.hypot(a, b);
  return c < 1e-5 ? { l: clamp(l), c: 0, h: 0, a: alpha } : { l: clamp(l), c, h: turn(Math.atan2(b, a) / RAD), a: alpha };
};
const ofLinear = (rgb: Three, alpha: number) => ofLab(linearToLab(rgb), alpha);
const ofRgb = (rgb: Three, alpha: number) => ofLinear(rgb.map(toLinear) as Three, alpha);

/** Its red, green and blue on a kind of screen, 0 to 1; outside that where the screen cannot follow. */
export const channels = (c: Lch, on: Gamut = 'srgb'): Three => {
  const linear = linearOf(c);
  return (on === 'p3' ? times(TO_P3, linear) : linear).map(fromLinear) as Three;
};
/** What a screen makes of it: browsers cut each channel off at its end. */
const shown = (c: Lch, on: Gamut = 'srgb') => channels(c, on).map((v) => clamp(v)) as Three;

/** The least and the most light a channel can have, give or take `slack` of what a screen counts in. */
const room = (slack: number) => [toLinear(-slack), toLinear(1 + slack)] as const;
const ROUNDED = room(0.5 / 255), EXACT = room(1e-6); // half a step is lost in the rounding anyway
/** Whether a kind of screen has this light. The curve that turns light into steps is left out: this is asked thousands of times for one drawing. */
function has(linear: Three, on: Gamut, [least, most]: readonly [number, number]): boolean {
  const [r, g, b] = on === 'p3' ? times(TO_P3, linear) : linear;
  return r > least && r < most && g > least && g < most && b > least && b < most;
}
/** Whether this kind of screen can show it. */
export const fits = (c: Lch, on: Gamut = 'srgb') => has(linearOf(c), on, ROUNDED);

/** The strongest chroma a kind of screen has at this lightness and hue. */
export function mostChroma(l: number, h: number, on: Gamut = 'srgb'): number {
  if (l <= 0 || l >= 1) return 0;
  const a = Math.cos(h * RAD), b = Math.sin(h * RAD);
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (has(labToLinear([l, mid * a, mid * b]), on, EXACT)) lo = mid; else hi = mid;
  }
  return lo;
}

/** The colour, or the strongest of its lightness and hue that this kind of screen can show. */
export const within = (c: Colour, on: Gamut): Colour => (fits(c, on) ? c : { ...c, c: Math.min(c.c, mostChroma(c.l, c.h, on)) });

/* ---------- reading ---------- */

const UNIT: Record<string, number> = { deg: 1, grad: 0.9, rad: 1 / RAD, turn: 360 };
/** One value of a CSS colour; `full` is what 100% stands for. NaN when it is none. */
function value(text: string | undefined, full = 1): number {
  if (text === 'none') return 0;
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/.exec(text ?? '');
  if (!m) return NaN;
  return m[2] === '%' ? (Number(m[1]) / 100) * full : Number(m[1]) * (m[2] ? UNIT[m[2]] : 1);
}

const hslToRgb = (h: number, s: number, l: number): Three => {
  const k = (n: number) => (n + turn(h) / 30) % 12, a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))) as Three;
};
const hwbToRgb = (h: number, w: number, b: number): Three => (w + b >= 1 ? [w / (w + b), w / (w + b), w / (w + b)] : hslToRgb(h, 1, 0.5).map((v) => v * (1 - w - b) + w) as Three);

function fromLabD50(l: number, a: number, b: number, alpha: number): Colour {
  const y = (l + 16) / 116, back = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const xyz: Three = [back(a / 500 + y) * PAPER[0], (l > 8 ? y ** 3 : l / (24389 / 27)) * PAPER[1], back(y - b / 200) * PAPER[2]];
  return ofLinear(times(FROM_XYZ, xyz), alpha);
}

/** What stands between the brackets of rgb(), hsl(), oklch(), color() and the like. */
export function readFunction(name: string, body: string): Colour | null {
  const [main, slash] = body.split('/').map((s) => s.trim());
  const parts = main.includes(',') ? main.split(',').map((s) => s.trim()) : main.split(/\s+/);
  const space = name === 'color' ? parts.shift() : name.replace(/a$/, '');
  const [x, y, z, last] = parts;
  if (parts.length < 3 || parts.length > 4 || (last && slash)) return null;
  const alpha = clamp(slash || last ? value(slash || last) : 1);
  // Percentages, or plain numbers up to 100 as newer CSS allows.
  const part = (t: string) => clamp(t.endsWith('%') ? value(t) : value(t) / 100);
  const c = (() => {
    switch (space) {
      case 'rgb': return ofRgb([x, y, z].map((v) => clamp(value(v, 255) / 255)) as Three, alpha);
      case 'hsl': return ofRgb(hslToRgb(value(x), part(y), part(z)), alpha);
      case 'hwb': return ofRgb(hwbToRgb(value(x), part(y), part(z)), alpha);
      case 'hsb': case 'hsv': { const v = part(z), w = v * (1 - part(y)); return ofRgb(hwbToRgb(value(x), w, 1 - v), alpha); }
      case 'oklch': return { l: clamp(value(x)), c: Math.max(0, value(y, 0.4)), h: turn(value(z)), a: alpha };
      case 'oklab': return ofLab([clamp(value(x)), value(y, 0.4), value(z, 0.4)], alpha);
      case 'lab': return fromLabD50(clamp(value(x, 100), 100), value(y, 125), value(z, 125), alpha);
      case 'lch': {
        const c = Math.max(0, value(y, 150)), h = value(z) * RAD;
        return fromLabD50(clamp(value(x, 100), 100), c * Math.cos(h), c * Math.sin(h), alpha);
      }
      case 'srgb': return ofRgb([value(x), value(y), value(z)], alpha);
      case 'srgb-linear': return ofLinear([value(x), value(y), value(z)], alpha);
      case 'display-p3': return ofLinear(times(FROM_P3, [value(x), value(y), value(z)].map(toLinear) as Three), alpha);
      default: return null;
    }
  })();
  return c && Object.values(c).every(Number.isFinite) ? c : null;
}

/** A hex code of 3, 4, 6 or 8 digits, without its #. */
function readHex(digits: string): Colour | null {
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(digits)) return null;
  const all = digits.length < 6 ? [...digits].map((d) => d + d).join('') : digits;
  const [r, g, b, a = 255] = all.match(/../g)!.map((d) => parseInt(d, 16));
  return ofRgb([r / 255, g / 255, b / 255], a / 255);
}

/** Color(red: 0.2, green: 0.36, blue: 1) of SwiftUI, and 0xFF3B5BFF of Compose and Flutter, which starts with how solid it is. */
function readAppCode(text: string): Colour | null {
  const argb = /^(?:color\()?0x([0-9a-f]{2})?([0-9a-f]{6})\)?$/.exec(text);
  if (argb) return readHex(argb[2] + (argb[1] ?? 'ff'));
  const m = /\bred[:=]([\d./]+)f?,green[:=]([\d./]+)f?,blue[:=]([\d./]+)f?(?:,(?:opacity|alpha)[:=]([\d.]+)f?)?(?:,colorspace=\S+)?\)$/.exec(text.replace(/\s+/g, ''));
  if (!m) return null;
  const share = (t: string) => { const [n, of = 1] = t.split('/').map(Number); return n / of; };
  return readFunction('color', `${text.includes('displayp3') ? 'display-p3' : 'srgb'} ${m.slice(1, 4).map(share).join(' ')} / ${m[4] ?? 1}`);
}

const FUNCTION = /^(rgba?|hsla?|hwb|hsb|hsv|oklab|oklch|lab|lch|color)\(\s*([^()]+?)\s*\)$/;
const BARE = /^\S+?(?:\s*,\s*|\s+)\S+?(?:\s*,\s*|\s+)\S+?(?:\s*\/\s*\S+)?$/;

/**
 * A colour out of what someone typed or pasted, and how it was written: any CSS notation or name,
 * a line such as `--brand: #3b5bff;`, app code, or bare values. 59, 91, 255 is RGB, 230 100% 62%
 * is HSL, 0.57 0.23 268 is OKLCH.
 */
export function read(typed: string): { colour: Colour; as: Notation | 'name' } | null {
  const text = inLatin(typed).trim().toLowerCase().replace(/^[-\w]+\s*:\s*/, '').replace(/\s*(!important)?\s*;?\s*$/, '').replace(/^(['"`])(.*)\1$/, '$2').trim();
  const as = (colour: Colour | null, how: Notation | 'name') => colour && { colour, as: how };
  const call = FUNCTION.exec(text), called = call && readFunction(call[1], call[2]);
  if (called) {
    const name = call[1].replace(/a$/, '');
    return as(called, name === 'color' ? (call[2].startsWith('display-p3') ? 'p3' : 'rgb') : name === 'hsv' ? 'hsb' : (name as Notation));
  }
  if (text === 'transparent') return as({ l: 0, c: 0, h: 0, a: 0 }, 'name');
  if (Object.hasOwn(NAMES, text)) return as(readHex(NAMES[text]), 'name');
  const hex = readHex(text.replace(/^#/, ''));
  if (hex) return as(hex, 'hex');
  const code = readAppCode(text);
  if (code) return as(code, text.includes('0x') ? 'compose' : 'swift');
  if (!BARE.test(text)) return null;
  const [first, second, third] = text.split(/[\s,/]+/);
  const how = second.endsWith('%') && third.endsWith('%') ? 'hsl' : first.endsWith('%') || /^0?\.\d|^[01]\.\d/.test(first) ? 'oklch' : 'rgb';
  return as(readFunction(how, text), how);
}
export const readColour = (typed: string) => read(typed)?.colour ?? null;

/* ---------- writing ---------- */

const n = (v: number, digits: number) => String(+v.toFixed(digits) + 0);
const byte = (v: number) => Math.round(clamp(v) * 255);
const pct = (v: number, digits: number) => `${n(v * 100, digits)}%`;
const digitsOf = (bytes: number[]) => bytes.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

export const toHex = (c: Colour) => `#${digitsOf([...shown(c).map(byte), ...(c.a < 1 ? [byte(c.a)] : [])])}`;

/** The fewest digits that still come back as the same hex code: 230 for a hue, not 229.8980, when both are the same blue. */
function shortest(c: Colour, write: (digits: number) => string): string {
  const hex = toHex(c);
  for (let d = 0; d < 4; d++) {
    const text = write(d), back = readColour(text);
    if (back && toHex(back) === hex) return text;
  }
  return write(4);
}

/** Hue, and the largest and smallest channel, which HSL, HWB and HSB are made of. */
function hueOf([r, g, b]: Three) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const h = d < 1e-6 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: turn(h * 60), max, min, d: d < 1e-6 ? 0 : d };
}

/**
 * The colour as text. HEX, RGB, HSL, HWB and HSB hold only what every screen shows: a stronger
 * colour becomes what such a screen makes of it. `commas` is how CSS wrote RGB and HSL before 2020.
 */
export function write(c: Colour, to: Notation, commas = false): string {
  const solid = c.a >= 1, slash = solid ? '' : ` / ${pct(c.a, 1)}`;
  const classic = (name: string, parts: string[]) => (commas ? `${name}${solid ? '' : 'a'}(${[...parts, ...(solid ? [] : [n(c.a, 3)])].join(', ')})` : `${name}(${parts.join(' ')}${slash})`);
  switch (to) {
    case 'hex': return toHex(c);
    case 'rgb': return classic('rgb', shown(c).map((v) => String(byte(v))));
    case 'hsl': {
      const { h, max, min, d } = hueOf(shown(c)), l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
      return shortest(c, (k) => classic('hsl', [n(h, k), pct(s, k), pct(l, k)]));
    }
    case 'hwb': {
      const { h, max, min } = hueOf(shown(c));
      return shortest(c, (k) => `hwb(${n(h, k)} ${pct(min, k)} ${pct(1 - max, k)}${slash})`);
    }
    case 'hsb': {
      const { h, max, d } = hueOf(shown(c));
      return shortest(c, (k) => `hsb(${n(h, k)} ${pct(max ? d / max : 0, k)} ${pct(max, k)}${slash})`);
    }
    case 'oklch': return shortest(c, (k) => `oklch(${pct(c.l, 2 + k)} ${n(c.c, 4 + k)} ${n(c.c < 1e-4 ? 0 : c.h, 2 + k)}${slash})`);
    case 'oklab': return shortest(c, (k) => `oklab(${pct(c.l, 2 + k)} ${n(c.c * Math.cos(c.h * RAD), 4 + k)} ${n(c.c * Math.sin(c.h * RAD), 4 + k)}${slash})`);
    case 'lab': case 'lch': {
      const f = times(TO_XYZ, linearOf(c)).map((v, i) => { const t = v / PAPER[i]; return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116; });
      const l = 116 * f[1] - 16, a = 500 * (f[0] - f[1]), b = 200 * (f[1] - f[2]), chroma = Math.hypot(a, b);
      if (to === 'lab') return `lab(${n(l, 2)}% ${n(a, 2)} ${n(b, 2)}${slash})`;
      return `lch(${n(l, 2)}% ${n(chroma, 2)} ${n(chroma < 0.02 ? 0 : turn(Math.atan2(b, a) / RAD), 2)}${slash})`;
    }
    case 'p3': return `color(display-p3 ${shown(c, 'p3').map((v) => n(v, 4)).join(' ')}${slash})`;
    case 'swift': {
      const wide = !fits(c), [r, g, b] = shown(c, wide ? 'p3' : 'srgb').map((v) => n(v, 3));
      return `Color(${wide ? '.displayP3, ' : ''}red: ${r}, green: ${g}, blue: ${b}${solid ? '' : `, opacity: ${n(c.a, 3)}`})`;
    }
    case 'compose': {
      if (fits(c)) return `Color(0x${digitsOf([byte(c.a), ...shown(c).map(byte)])})`;
      const [r, g, b] = shown(c, 'p3').map((v) => `${n(v, 3)}f`);
      return `Color(red = ${r}, green = ${g}, blue = ${b}${solid ? '' : `, alpha = ${n(c.a, 3)}f`}, colorSpace = ColorSpaces.DisplayP3)`;
    }
  }
}
