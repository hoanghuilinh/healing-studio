import { contrast, hexToRgb, ratioText, rgbToHex } from '@/engine/color';
import { asClass, asUtility, type Rule } from '@/lib/css-rule';
import { modes, type DarkBy } from '@/lib/dark-mode';
import { toolKey } from '@/lib/storage';

export const DRAFT_KEY = toolKey('glass', 'draft');

export interface GlassSettings {
  /** The glass itself in light and in dark mode. */
  light: string;
  dark: string;
  /** How much of that colour covers what is behind, 0 to 100. */
  fill: number;
  blur: number;
  /** Colour behind the glass, 100 is as it is. */
  colour: number;
  /** The thin line around it, 0 to 100. */
  edge: number;
  radius: number;
  darkBy: DarkBy;
}

export type Dial = 'fill' | 'blur' | 'colour' | 'edge' | 'radius';
export const RANGES: Record<Dial, [number, number]> = { fill: [0, 100], blur: [0, 48], colour: [100, 220], edge: [0, 100], radius: [0, 40] };

const base = { light: '#FFFFFF', dark: '#18181B', edge: 30, radius: 20, darkBy: 'system' as const };
export const PRESETS: { id: string; label: string; set: GlassSettings }[] = [
  { id: 'frosted', label: 'Frosted', set: { ...base, fill: 64, blur: 20, colour: 160 } },
  { id: 'clear', label: 'Clear', set: { ...base, fill: 16, blur: 8, colour: 130, edge: 45 } },
  { id: 'milky', label: 'Milky', set: { ...base, fill: 82, blur: 32, colour: 180, edge: 20 } },
  { id: 'vivid', label: 'Vivid', set: { ...base, fill: 58, blur: 28, colour: 220, edge: 40 } },
  { id: 'smoked', label: 'Smoked', set: { ...base, light: '#23232B', dark: '#0B0B0E', fill: 68, blur: 18, colour: 140, edge: 18 } },
];

export function isGlass(v: unknown): v is GlassSettings {
  const s = v as Partial<GlassSettings> | null;
  if (typeof s !== 'object' || !s) return false;
  const hex = (x: unknown) => typeof x === 'string' && /^#[0-9A-F]{6}$/i.test(x);
  return hex(s.light) && hex(s.dark) && (s.darkBy === 'system' || s.darkBy === 'class')
    && (Object.keys(RANGES) as Dial[]).every((k) => typeof s[k] === 'number' && s[k] >= RANGES[k][0] && s[k] <= RANGES[k][1]);
}

const INK = '#17141F', PAPER = '#FFFFFF', BLACK = '#000000';
/** Glass over one flat colour. */
const over = (glass: string, fill: number, behind: number) => rgbToHex(hexToRgb(glass).map((v) => v * (fill / 100) + behind * (1 - fill / 100)) as [number, number, number]);
/**
 * The lowest contrast this text can have on the glass, whatever is behind: each channel of the
 * result lies between glass over black and glass over white, so one of the two is the worst case.
 */
const worst = (glass: string, fill: number, text: string) => Math.min(contrast(over(glass, fill, 0), text), contrast(over(glass, fill, 1), text));

export interface Reading { text: string; ratio: number; /** The least fill at which the text reads on anything. */ need: number }
export function readingOf(glass: string, fill: number): Reading {
  // The text belongs to the glass colour, so it does not flip as the fill goes down.
  // On mid tones only pure black or white reaches 4.5, and one of the two always does.
  const soft = contrast(glass, INK) >= contrast(glass, PAPER) ? INK : PAPER;
  const text = contrast(glass, soft) >= 4.5 ? soft : contrast(glass, BLACK) > contrast(glass, PAPER) ? BLACK : PAPER;
  let need = 0;
  while (need < 100 && worst(glass, need, text) < 4.5) need++;
  return { text, ratio: worst(glass, fill, text), need };
}

const alpha = (hex: string, percent: number) => `rgb(${hexToRgb(hex).map((v) => Math.round(v * 255)).join(' ')} / ${Math.round(percent)}%)`;

export interface Surface { fill: string; solid: string; edge: string; shine: string; text: string }
export function surfaceOf(s: GlassSettings, dark: boolean): Surface {
  const glass = dark ? s.dark : s.light, { text } = readingOf(glass, s.fill);
  return {
    fill: alpha(glass, s.fill), solid: glass.toLowerCase(), text: text.toLowerCase(),
    // Light catches the rim of dark glass less, or it would look like a drawn border.
    edge: alpha(PAPER, text !== PAPER ? s.edge : s.edge * 0.5),
    shine: alpha(PAPER, text !== PAPER ? Math.min(100, s.edge * 1.6) : s.edge * 0.6),
  };
}
export const filterOf = (s: GlassSettings) => `blur(${s.blur}px) saturate(${s.colour}%)`;

export type GlassFormat = 'css' | 'tailwind' | 'guide';
export const GLASS_FORMATS: { id: GlassFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'css', mime: 'text/css', note: 'One class, glass, with dark mode and a solid version for browsers and people that need one.' },
  { id: 'tailwind', label: 'Tailwind', file: 'css', mime: 'text/css', note: 'A Tailwind 4 utility: write glass on any element, with variants such as md:glass.' },
  { id: 'guide', label: 'AI guide', file: 'md', mime: 'text/markdown', note: 'The code and where glass belongs, for Claude, Cursor or any coding assistant.' },
];

export const glassVars = (s: GlassSettings, dark: boolean) => Object.entries(surfaceOf(s, dark)).map(([k, v]) => `glass-${k}: ${v}`);

export function glassRule(s: GlassSettings, radius = `${s.radius}px`): Rule {
  // The filter is written out: older Safari does not read custom properties in the prefixed one.
  const f = filterOf(s);
  return {
    set: ['color: var(--glass-text)', 'background: var(--glass-solid)', 'border: 1px solid var(--glass-edge)', `border-radius: ${radius}`, 'box-shadow: inset 0 1px 0 var(--glass-shine), 0 8px 32px rgb(0 0 0 / 12%)'],
    when: [
      { at: '@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))', set: ['background: var(--glass-fill)', `-webkit-backdrop-filter: ${f}`, `backdrop-filter: ${f}`] },
      { at: '@media (prefers-reduced-transparency: reduce)', note: 'People who asked their device for less transparency get a solid surface.', set: ['background: var(--glass-solid)', '-webkit-backdrop-filter: none', 'backdrop-filter: none'] },
    ],
  };
}

export function glassCode(s: GlassSettings, format: GlassFormat): string {
  const root = modes(glassVars(s, false), glassVars(s, true), s.darkBy);
  if (format === 'css') return `${root}\n${asClass('glass', glassRule(s))}`;
  if (format === 'tailwind') return `@import "tailwindcss";\n\n${root}\n${asUtility('glass', glassRule(s))}`;
  const l = readingOf(s.light, s.fill), d = readingOf(s.dark, s.fill), safe = Math.min(l.ratio, d.ratio) >= 4.5;
  return `# Frosted glass

Use the class \`glass\` for glass surfaces. Do not write new \`backdrop-filter\` values.

\`\`\`css
${glassCode(s, 'css')}\`\`\`

## Where it belongs

- On things that float over content: a navigation bar, a menu, a player, a panel over a picture.
- Not on cards in a plain list. With nothing behind it, glass is only a grey box that costs more to draw.
- Never glass on glass. A button on a glass panel gets a plain fill.
- Keep it to a few surfaces at a time, and do not animate the blur: both slow down phones.

## Text on it

- Text takes \`var(--glass-text)\`. ${safe
    ? `Its contrast is at least ${ratioText(Math.min(l.ratio, d.ratio))} whatever is behind, so any picture is fine.`
    : `At this fill (${s.fill}%) its contrast can fall to ${ratioText(Math.min(l.ratio, d.ratio))} on some pictures. Use it for icons and large shapes, or raise the fill to ${Math.max(l.need, d.need)}% before you put small text on it.`}
- No grey text on glass: there is no room left in the contrast.

## Do not remove

- The solid background outside \`@supports\`, for browsers without the filter.
- The \`prefers-reduced-transparency\` block.
`;
}
