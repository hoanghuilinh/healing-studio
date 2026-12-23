import { contrast, hexToLab, labToHex, wantsLightText, type Lab } from '@/engine/color';
import { asClass, asUtility, type Rule } from '@/lib/css-rule';
import { modes, type DarkBy } from '@/lib/dark-mode';
import { toolKey } from '@/lib/storage';

export const DRAFT_KEY = toolKey('shimmer', 'draft');

export type Kind = 'skeleton' | 'text' | 'button';
export interface ShimmerSettings {
  kind: Kind;
  light: string;
  dark: string;
  /** How far the light goes from the colour, 0 to 100. */
  strength: number;
  /** Lean of the light, in degrees. */
  lean: number;
  /** Width of the light, in percent of the element. */
  width: number;
  /** One pass, in ms. */
  ms: number;
  /** Wait between two passes, in ms. */
  rest: number;
  darkBy: DarkBy;
}
export type Dial = 'strength' | 'lean' | 'width' | 'ms' | 'rest';
/** From, to, one step. */
export const RANGES: Record<Dial, [number, number, number]> = { strength: [5, 100, 1], lean: [-30, 30, 1], width: [20, 100, 1], ms: [600, 4000, 50], rest: [0, 4000, 50] };

const common = { lean: 20, darkBy: 'system' as const };
export const KINDS: { id: Kind; label: string; use: string; name: string; set: ShimmerSettings }[] = [
  { id: 'skeleton', label: 'Skeleton', name: 'skeleton', use: 'Gray shapes that hold the place of what is loading.', set: { ...common, kind: 'skeleton', light: '#E4E4E8', dark: '#2E2E33', strength: 60, width: 70, ms: 1400, rest: 200 } },
  { id: 'text', label: 'Text', name: 'shimmer-text', use: 'A line such as Thinking, while an answer is on its way.', set: { ...common, kind: 'text', light: '#6B6B76', dark: '#9B9BA6', strength: 85, width: 60, ms: 1600, rest: 400 } },
  { id: 'button', label: 'Button', name: 'shimmer-button', use: 'One light across the one button that matters most.', set: { ...common, kind: 'button', light: '#2438B8', dark: '#2A3FC4', strength: 22, width: 45, ms: 1200, rest: 3000 } },
];
export const kindById = (id: Kind) => KINDS.find((k) => k.id === id)!;

export function isShimmer(v: unknown): v is ShimmerSettings {
  const s = v as Partial<ShimmerSettings> | null;
  if (typeof s !== 'object' || !s) return false;
  const hex = (x: unknown) => typeof x === 'string' && /^#[0-9A-F]{6}$/i.test(x);
  return KINDS.some((k) => k.id === s.kind) && hex(s.light) && hex(s.dark) && (s.darkBy === 'system' || s.darkBy === 'class')
    && (Object.keys(RANGES) as Dial[]).every((k) => typeof s[k] === 'number' && s[k] >= RANGES[k][0] && s[k] <= RANGES[k][1]);
}

/** The page each mode is drawn on. */
export const PAGE = { light: '#FFFFFF', dark: '#18181B' };

export function coloursOf(s: ShimmerSettings, dark: boolean) {
  const base = dark ? s.dark : s.light;
  // Text moves away from the page, so it reads better in the light, never worse. The rest gets brighter.
  const goal: Lab = s.kind === 'text' && !dark ? [0.15, 0, 0] : [1, 0, 0];
  const reach = s.kind === 'skeleton' && dark ? 0.35 : 1; // full white would flash on a dark page
  const from = hexToLab(base), t = (s.strength / 100) * reach;
  const light = labToHex(from.map((v, i) => v + (goal[i] - v) * t) as Lab);
  return { base, light, label: wantsLightText(base) ? '#FFFFFF' : '#17141F' };
}

/** The lowest contrast of the words in this mode, or null when there are none. */
export function readingOf(s: ShimmerSettings, dark: boolean): number | null {
  const c = coloursOf(s, dark);
  if (s.kind === 'skeleton') return null;
  return s.kind === 'text' ? Math.min(contrast(c.base, PAGE[dark ? 'dark' : 'light']), contrast(c.light, PAGE[dark ? 'dark' : 'light'])) : Math.min(contrast(c.base, c.label), contrast(c.light, c.label));
}

/**
 * The background is four times as wide as the element, with the light in the middle: at both ends of
 * its way it is out of sight. Only a leaning light on a shape much taller than wide still shows.
 */
export const imageOf = (s: ShimmerSettings, base = `var(--${kindById(s.kind).name}-base)`, light = `var(--${kindById(s.kind).name}-light)`) => {
  const half = s.width / 8;
  return `linear-gradient(${90 + s.lean}deg, ${base} ${+(50 - half).toFixed(2)}%, ${light} 50%, ${base} ${+(50 + half).toFixed(2)}%)`;
};
export const loopOf = (s: ShimmerSettings) => s.ms + s.rest;
export const framesOf = (s: ShimmerSettings, name = kindById(s.kind).name) => {
  const end = +((s.ms / loopOf(s)) * 100).toFixed(2);
  return `@keyframes ${name} {\n  from { background-position: 100% 0; }\n  ${end === 100 ? 'to' : `${end}%, to`} { background-position: 0% 0; }\n}`;
};

export type ShimmerFormat = 'css' | 'tailwind' | 'guide';
export const SHIMMER_FORMATS: { id: ShimmerFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'css', mime: 'text/css', note: 'One class and its keyframes, with dark mode. It stands still for people who asked for less motion.' },
  { id: 'tailwind', label: 'Tailwind', file: 'css', mime: 'text/css', note: 'A Tailwind 4 utility: write it on any element, next to size and corner classes.' },
  { id: 'guide', label: 'AI guide', file: 'md', mime: 'text/markdown', note: 'The code and when to use it, for Claude, Cursor or any coding assistant.' },
];

/** Named after the kind, so that a skeleton and a button can live in one project. */
export function shimmerVars(s: ShimmerSettings, dark: boolean) {
  const c = coloursOf(s, dark);
  const { name } = kindById(s.kind);
  return [`${name}-base: ${c.base.toLowerCase()}`, `${name}-light: ${c.light.toLowerCase()}`, ...(s.kind === 'button' ? [`${name}-label: ${c.label.toLowerCase()}`] : [])];
}

export function shimmerRule(s: ShimmerSettings, radius = '6px'): Rule {
  const text = s.kind === 'text', { name } = kindById(s.kind);
  return {
    set: [
      `background: ${imageOf(s)} 100% 0 / 400% 100% no-repeat`,
      ...(text ? ['-webkit-background-clip: text', 'background-clip: text', 'color: transparent'] : s.kind === 'button' ? [`color: var(--${name}-label)`] : [`border-radius: ${radius}`]),
      `animation: ${name} ${loopOf(s)}ms linear infinite`,
    ],
    when: [
      { at: '@media (prefers-reduced-motion: reduce)', set: ['animation: none', ...(text ? ['background: none', `color: var(--${name}-base)`] : [`background: var(--${name}-base)`])] },
      ...(text ? [{ at: '@media (forced-colors: active)', note: 'High contrast takes backgrounds away, and see-through text with them.', set: ['color: CanvasText'] }] : []),
    ],
  };
}

const USE: Record<Kind, { html: string; rules: string[] }> = {
  skeleton: {
    html: '<div role="status" aria-busy="true" aria-label="Loading">\n  <div class="skeleton" style="height: 16px; width: 60%"></div>\n</div>',
    rules: [
      'Give each shape the size of what will take its place, so nothing jumps when it arrives.',
      'Start all of them at the same moment, so the light passes as one.',
      'On a shape more than three times as tall as it is wide, use a light that does not lean, or part of it stays lit between passes.',
      'Show them only when loading takes longer than about 300 ms. Anything faster just flickers.',
      'Put `role="status"`, `aria-busy="true"` and the label "Loading" on the area. The shapes themselves say nothing.',
    ],
  },
  text: {
    html: '<p role="status"><span class="shimmer-text">Thinking</span></p>',
    rules: [
      'For one short line while work is going on, such as "Thinking" or "Searching 12 files".',
      'Take the class off when the work is done. Text that keeps moving is hard to read past.',
      'Say what is happening, and change the words as it changes.',
      'Never on headings or running text.',
    ],
  },
  button: {
    html: '<button class="shimmer-button">Start free trial</button>',
    rules: [
      'On one button in the whole page. Two of them cancel each other out.',
      'Keep the wait between passes long, 3 seconds or more.',
      'Not on a button that is loading or turned off: there the light means "wait".',
      'Hover, focus and pressed states stay as in the rest of the interface.',
    ],
  },
};

export function shimmerCode(s: ShimmerSettings, format: ShimmerFormat): string {
  const { name } = kindById(s.kind);
  const root = modes(shimmerVars(s, false), shimmerVars(s, true), s.darkBy);
  if (format === 'css') return `${root}\n${asClass(name, shimmerRule(s))}\n${framesOf(s)}\n`;
  if (format === 'tailwind') return `@import "tailwindcss";\n\n${root}\n${asUtility(name, shimmerRule(s))}\n${framesOf(s)}\n`;
  const use = USE[s.kind];
  return `# Shimmer: ${kindById(s.kind).label.toLowerCase()}

${kindById(s.kind).use} Use the class \`${name}\`. Do not write a new shimmer.

\`\`\`css
${shimmerCode(s, 'css')}\`\`\`

\`\`\`html
${use.html}
\`\`\`

${use.rules.map((r) => `- ${r}`).join('\n')}
- Do not remove the \`prefers-reduced-motion\` block.
`;
}
