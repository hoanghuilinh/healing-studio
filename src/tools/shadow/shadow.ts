// Five shadows from one light. Every shadow is a stack of layers: the first sits tight under the
// surface and is the darkest, the last is wide and faint, which is how a soft light falls off.
import { hexToRgb } from '@/engine/color';
import { modes } from '@/lib/dark-mode';

export const LEVELS = [
  { id: 'xs', use: 'Buttons and inputs' },
  { id: 'sm', use: 'Cards at rest' },
  { id: 'md', use: 'Hovered cards, sticky bars' },
  { id: 'lg', use: 'Menus and popovers' },
  { id: 'xl', use: 'Dialogs' },
] as const;
export type LevelId = (typeof LEVELS)[number]['id'];

export interface ShadowSettings {
  /** Where the light is: degrees from straight above, negative to the left. */
  light: number;
  /** How far the lowest shadow falls, in pixels. */
  lift: number;
  /** Each level falls this many times further than the one below. */
  growth: number;
  /** Blur as a multiple of the distance. */
  softness: number;
  /** Opacity of the whole stack, 0..1. */
  strength: number;
  layers: number;
  tint: string;
  /** A hairline around the surface. */
  edge: boolean;
}

/** The range of each slider. */
export const RANGES = {
  light: [-60, 60], lift: [0.5, 4], growth: [1.4, 2.6], softness: [0.5, 4], strength: [0.04, 0.5],
} as const;
export type Dial = keyof typeof RANGES;

export const PRESETS: { id: string; label: string; set: ShadowSettings }[] = [
  { id: 'soft', label: 'Soft', set: { light: 0, lift: 1, growth: 2, softness: 2.5, strength: 0.16, layers: 3, tint: '#101828', edge: true } },
  { id: 'crisp', label: 'Crisp', set: { light: 0, lift: 1, growth: 1.7, softness: 1.2, strength: 0.18, layers: 2, tint: '#000000', edge: true } },
  { id: 'airy', label: 'Airy', set: { light: 0, lift: 2, growth: 2.1, softness: 3.5, strength: 0.1, layers: 4, tint: '#344054', edge: false } },
  { id: 'deep', label: 'Deep', set: { light: 0, lift: 2, growth: 2, softness: 2, strength: 0.34, layers: 4, tint: '#0B0B14', edge: false } },
  { id: 'side', label: 'Side light', set: { light: -35, lift: 1.5, growth: 2, softness: 2, strength: 0.2, layers: 3, tint: '#1D1B3A', edge: true } },
  { id: 'colour', label: 'Tinted', set: { light: 0, lift: 1.5, growth: 2, softness: 2.5, strength: 0.3, layers: 3, tint: '#3A5BFF', edge: false } },
];

export function isShadow(v: unknown): v is ShadowSettings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return (Object.keys(RANGES) as Dial[]).every((k) => typeof s[k] === 'number' && s[k] >= RANGES[k][0] && s[k] <= RANGES[k][1])
    && Number.isInteger(s.layers) && (s.layers as number) >= 1 && (s.layers as number) <= 4
    && typeof s.tint === 'string' && /^#[0-9A-F]{6}$/.test(s.tint) && typeof s.edge === 'boolean';
}

export interface Layer { x: number; y: number; blur: number; spread: number; hex: string; alpha: number }

const round = (n: number, to = 100) => Math.round(n * to) / to || 0;

/** The layers of one level, tightest first. On dark the same light needs a much stronger shadow to show. */
export function layersOf(s: ShadowSettings, level: number, dark: boolean): Layer[] {
  const fall = s.lift * s.growth ** level;
  const angle = (s.light * Math.PI) / 180;
  const total = dark ? Math.min(0.85, s.strength * 3) : s.strength;
  const share = Array.from({ length: s.layers }, (_, i) => 1 / (i + 1));
  const sum = share.reduce((a, b) => a + b, 0);
  const out: Layer[] = s.edge ? [{ x: 0, y: 0, blur: 0, spread: 1, hex: dark ? '#FFFFFF' : s.tint, alpha: dark ? 0.1 : 0.08 }] : [];
  share.forEach((w, i) => {
    const d = fall * ((i + 1) / s.layers) ** 1.6;
    out.push({
      x: round(-Math.sin(angle) * d), y: round(Math.cos(angle) * d), blur: round(d * s.softness),
      // Pulled in a little, so a big shadow stays under the surface and does not leak at the sides.
      spread: round(-d * 0.12), hex: dark ? '#000000' : s.tint, alpha: round((total * w) / sum, 1000),
    });
  });
  return out;
}

const px = (n: number) => (n ? `${n}px` : '0');
const layerCss = (l: Layer) => `${px(l.x)} ${px(l.y)} ${px(l.blur)} ${px(l.spread)} rgb(${hexToRgb(l.hex).map((v) => Math.round(v * 255)).join(' ')} / ${l.alpha})`;
export const shadowCss = (s: ShadowSettings, level: number, dark: boolean) => layersOf(s, level, dark).map(layerCss).join(', ');

export type ShadowFormat = 'css' | 'tailwind' | 'tokens' | 'guide';
export const SHADOW_FORMATS: { id: ShadowFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'css', mime: 'text/css', note: 'Custom properties that switch by themselves in dark mode.' },
  { id: 'tailwind', label: 'Tailwind', file: 'css', mime: 'text/css', note: 'A Tailwind 4 theme: shadow-xs to shadow-xl use these, dark mode included.' },
  { id: 'tokens', label: 'Tokens', file: 'tokens.json', mime: 'application/json', note: 'JSON in the Design Tokens Community Group format.' },
  { id: 'guide', label: 'AI guide', file: 'md', mime: 'text/markdown', note: 'The values and when to use each, for Claude, Cursor or any coding assistant.' },
];

/** The shadows as "name: value" lines, for one mode. */
export const shadowVars = (s: ShadowSettings, prefix: string, dark: boolean) => LEVELS.map((l, i) => `${prefix}-${l.id}: ${shadowCss(s, i, dark)}`);
// Tailwind bakes a shadow's value into its class, so the theme points at variables that can change.
export const shadowTheme = `@theme inline {\n${LEVELS.map((l) => `  --shadow-${l.id}: var(--elevation-${l.id});`).join('\n')}\n}\n`;

export const shadowGuide = (s: ShadowSettings) => `One light, five heights. Use these variables; do not write a new box-shadow.

| Variable | Use it for |
| --- | --- |
${LEVELS.map((l) => `| \`var(--shadow-${l.id})\` | ${l.use} |`).join('\n')}

- Higher on the screen means a bigger shadow: a menu over a card takes \`lg\`, the card keeps \`sm\`.
- A surface has one shadow. Do not nest two raised cards.
${s.edge ? '- The first layer already draws a hairline edge: do not add a border to the same surface.' : '- These shadows have no edge of their own: on a page of the same colour, add a 1px border.'}
- In dark mode, also make a raised surface lighter than the page. A shadow alone barely shows there.
- To animate a hover, fade between \`sm\` and \`md\` in 150 to 200 ms.
`;

export function shadowCode(s: ShadowSettings, format: ShadowFormat): string {
  const both = (prefix: string) => modes(shadowVars(s, prefix, false), shadowVars(s, prefix, true));
  if (format === 'css') return both('shadow');
  if (format === 'tailwind') return `@import "tailwindcss";\n\n${shadowTheme}\n${both('elevation')}`;
  if (format === 'tokens') {
    const dim = (value: number) => ({ value, unit: 'px' });
    const group = (dark: boolean) => ({
      $type: 'shadow',
      ...Object.fromEntries(LEVELS.map((l, i) => [l.id, {
        $value: layersOf(s, i, dark).map((x) => ({
          color: { colorSpace: 'srgb', components: hexToRgb(x.hex).map((v) => +v.toFixed(4)), alpha: x.alpha, hex: x.hex.toLowerCase() },
          offsetX: dim(x.x), offsetY: dim(x.y), blur: dim(x.blur), spread: dim(x.spread),
        })),
        $description: l.use,
      }])),
    });
    return `${JSON.stringify({ shadow: { light: group(false), dark: group(true) } }, null, 2)}\n`;
  }
  return `# Shadows\n\n${shadowGuide(s)}\n## CSS\n\n\`\`\`css\n${both('shadow').trimEnd()}\n\`\`\`\n`;
}
