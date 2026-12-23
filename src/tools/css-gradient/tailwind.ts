// Gradients in the colors that Tailwind has names for: its classes in version 4 and in version 3, and the CSS they stand for.
import palette from 'tailwindcss/colors';
import { hexToRgb, labToHex, rgbToHex } from '../../engine/color';
import { shown, type Blend, type Gradient, type Shape, type Stop } from './gradient';

/** A color by its name: "violet-600", "white". */
export type Name = string;
const FAMILIES = (Object.entries(palette) as [string, string | Record<string, string>][]).filter((e): e is [string, Record<string, string>] => typeof e[1] === 'object');
export const FAMILY_NAMES = ['white', 'black', ...FAMILIES.map(([name]) => name)];
export const SHADES = Object.keys(FAMILIES[0][1]);
const BY_NAME = new Map<Name, string>([['white', '#fff'], ['black', '#000'], ...FAMILIES.flatMap(([name, shades]) => Object.entries(shades).map(([shade, css]): [string, string] => [`${name}-${shade}`, css]))]);
export const cssOfName = (name: Name) => BY_NAME.get(name)!;
export function hexOfName(name: Name): string {
  if (name === 'white') return '#FFFFFF';
  if (name === 'black') return '#000000';
  const [l, c, h] = cssOfName(name).match(/[\d.]+/g)!.map(Number), a = (h * Math.PI) / 180;
  return shown(l / 100, c * Math.cos(a), c * Math.sin(a));
}

export const SIDES = ['t', 'tr', 'r', 'br', 'b', 'bl', 'l', 'tl'] as const;
export type Side = (typeof SIDES)[number];
const WORD: Record<string, string> = { t: 'top', r: 'right', b: 'bottom', l: 'left' };
const toward = (side: Side) => `to ${[...side].map((s) => WORD[s]).join(' ')}`;

export type Mode = '' | 'oklch' | 'srgb' | 'hsl' | 'longer';
export const MODES: { id: Mode; label: string; css: string }[] = [
  { id: '', label: 'Default', css: 'in oklab' }, { id: 'oklch', label: '/oklch', css: 'in oklch' }, { id: 'srgb', label: '/srgb', css: 'in srgb' }, { id: 'hsl', label: '/hsl', css: 'in hsl' }, { id: 'longer', label: '/longer', css: 'in oklch longer hue' },
];

export interface Named { shape: Shape; side: Side; colours: Name[]; mode: Mode; text: boolean }

const stopsOf = (colours: Name[]) => colours.map((c, i) => `${colours.length > 2 ? ['from', 'via', 'to'][i] : ['from', 'to'][i]}-${c}`);
const CLIP = ['bg-clip-text', 'text-transparent'];

export function classesFour({ shape, side, colours, mode, text }: Named): string {
  const way = shape === 'linear' ? `bg-linear-to-${side}` : `bg-${shape}`;
  return [`${way}${mode && `/${mode}`}`, ...stopsOf(colours), ...(text ? CLIP : [])].join(' ');
}
/**
 * Version 3 has a name only for a linear one, and blends it the classic way. The rest goes in brackets, around
 * the colors its other classes set; with `exact` the blend that version 4 takes by itself does too.
 */
export function classesThree({ shape, side, colours, mode, text }: Named, exact = false): string {
  const plain = mode === 'srgb' || (!mode && !exact), blend = plain ? '' : MODES.find((m) => m.id === mode)!.css;
  const inside = [shape === 'linear' ? toward(side) : '', blend].filter(Boolean).join(' ').replaceAll(' ', '_');
  const way = shape === 'linear' && plain ? `bg-gradient-to-${side}` : `bg-[${shape}-gradient(${inside && `${inside},`}var(--tw-gradient-stops))]`;
  return [way, ...stopsOf(colours), ...(text ? CLIP : [])].join(' ');
}
export function imageOf({ shape, side, colours, mode }: Named): string {
  const blend = MODES.find((m) => m.id === mode)!.css;
  return `${shape}-gradient(${[shape === 'linear' ? toward(side) : '', blend].filter(Boolean).join(' ')}, ${colours.map(cssOfName).join(', ')})`;
}
export const cssOfNamed = (n: Named) => (n.text
  ? `.gradient-text {\n  background: ${imageOf(n)};\n  -webkit-background-clip: text;\n  background-clip: text;\n  color: transparent;\n}\n`
  : `.gradient {\n  background: ${imageOf(n)};\n}\n`);

/* ---------- the same for the tool ---------- */

/** Lightness, strength and hue, or the other way round for HSL. White, black and greys have no hue of their own. */
type Polar = [number, number, number | null];
function hslOf(name: Name): Polar {
  const [r, g, b] = hexToRgb(hexOfName(name)), most = Math.max(r, g, b), d = most - Math.min(r, g, b), l = most - d / 2;
  if (!d) return [l, 0, null];
  return [l, d / (1 - Math.abs(2 * l - 1)), 60 * (most === r ? ((g - b) / d + 6) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4)];
}
function hslToHex([l, s, h]: Polar): string {
  const one = (n: number) => { const k = (n + h! / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return rgbToHex([one(0), one(8), one(4)]);
}
const lchOf = (name: Name): Polar => { const [l, c, h] = (cssOfName(name).match(/[\d.]+/g) ?? []).map(Number); return name === 'white' ? [1, 0, null] : name === 'black' ? [0, 0, null] : [l / 100, c, c ? h : null]; };
const lchToHex = ([l, c, h]: Polar) => labToHex([l, c * Math.cos((h! * Math.PI) / 180), c * Math.sin((h! * Math.PI) / 180)]);

/** The two ways round the wheel that the tool has no word for: it gets as many colors as show them. */
function along(names: Name[], longer: boolean): Stop[] {
  const steps = names.length > 2 ? 3 : 7, all = names.map(longer ? lchOf : hslOf);
  return Array.from({ length: (names.length - 1) * steps + 1 }, (_, i) => {
    const k = Math.min(names.length - 2, Math.floor(i / steps)), t = i / steps - k, [a, b] = [all[k], all[k + 1]];
    let from = a[2] ?? b[2] ?? 0, to = b[2] ?? a[2] ?? 0;
    const turn = to - from;
    // As CSS has it: the longer way is never less than half round, and all round between two of one hue.
    if (longer ? turn > 0 && turn < 180 : turn > 180) from += 360; else if (longer ? turn > -180 && turn <= 0 : turn < -180) to += 360;
    const mixed: Polar = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (from + (to - from) * t) % 360];
    return { hex: longer ? lchToHex(mixed) : hslToHex(mixed), alpha: 100, at: Math.round((i * 1000) / ((names.length - 1) * steps)) / 10 };
  });
}
/** The tool has a hex for every color, and three blends. */
export const toolGradient = ({ shape, side, colours, mode }: Named): Gradient => ({
  shape, angle: shape === 'linear' ? SIDES.indexOf(side) * 45 : 0, x: 50, y: 50, circle: false, soft: false,
  blend: ({ '': 'oklab', srgb: 'srgb' } as Partial<Record<Mode, Blend>>)[mode] ?? 'oklch',
  stops: mode === 'longer' || mode === 'hsl' ? along(colours, mode === 'longer') : colours.map((c, i) => ({ hex: hexOfName(c), alpha: 100, at: (i * 100) / (colours.length - 1) })),
});
