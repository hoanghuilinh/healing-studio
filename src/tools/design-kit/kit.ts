// The colours, shadows and motion of the other tools, plus corners, as one set of variables.
import { modes, type DarkBy } from '@/lib/dark-mode';
import { readStored, toolKey } from '@/lib/storage';
import { paletteOf, roleCss, roleGuide, roleTailwind } from '@/tools/color-scale/roles';
import { DRAFT_KEY as COLOUR_KEY, isSettings, loadSettings, type Settings } from '@/tools/color-scale/settings';
import { PRESETS as MOTIONS, REDUCED, easingGuide, easingTheme, easingVars, isMotionSet, type MotionSet } from '@/tools/easing/easing';
import { PRESETS as SHADOWS, isShadow, shadowGuide, shadowTheme, shadowVars, type ShadowSettings } from '@/tools/shadow/shadow';

export const COLOURS = [
  { id: 'blue', label: 'Blue', hex: '#3A5BFF' }, { id: 'violet', label: 'Violet', hex: '#7C3AED' }, { id: 'green', label: 'Green', hex: '#0F7B53' },
  { id: 'orange', label: 'Orange', hex: '#C2410C' }, { id: 'ink', label: 'Ink', hex: '#3F3F46' },
] as const;
export const RADIUS_MAX = 24;

/** Each part is 'own', the person's work in that tool, or one of the ready-made ones. */
export interface KitSettings { colour: string; shadow: string; motion: string; radius: number; dark: DarkBy }
export const DRAFT_KEY = toolKey('design-kit', 'draft');
export const DEFAULTS: KitSettings = { colour: 'own', shadow: 'own', motion: 'own', radius: 10, dark: 'system' };

const known = (v: unknown, list: readonly { id: string }[]) => v === 'own' || list.some((x) => x.id === v);
export function isKit(v: unknown): v is KitSettings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return known(s.colour, COLOURS) && known(s.shadow, SHADOWS) && known(s.motion, MOTIONS)
    && Number.isInteger(s.radius) && (s.radius as number) >= 0 && (s.radius as number) <= RADIUS_MAX && (s.dark === 'system' || s.dark === 'class');
}

/** What the person made in the three tools; null where they have not been yet. */
export interface Own { colour: Settings | null; shadow: ShadowSettings | null; motion: MotionSet | null }
export const loadOwn = (): Own => ({
  colour: readStored(COLOUR_KEY, isSettings), shadow: readStored(toolKey('shadow', 'draft'), isShadow), motion: readStored(toolKey('easing', 'draft'), isMotionSet),
});

export interface Kit { colour: Pick<Settings, 'colours' | 'grey' | 'keep' | 'notation'>; shadow: ShadowSettings; motion: MotionSet; radius: number; dark: DarkBy }
export function kitOf(set: KitSettings, own: Own): Kit {
  const hex = COLOURS.find((c) => c.id === set.colour)?.hex;
  return {
    // A ready-made colour may shift a little so that every role reads; the person's own settings stand.
    colour: hex ? { colours: [{ hex }], grey: true, keep: false, notation: 'hex' } : own.colour ?? loadSettings(),
    shadow: SHADOWS.find((p) => p.id === set.shadow)?.set ?? own.shadow ?? SHADOWS[0].set,
    motion: MOTIONS.find((p) => p.id === set.motion)?.set ?? own.motion ?? MOTIONS[0].set,
    radius: set.radius, dark: set.dark,
  };
}

const radiusVars = (r: number) => [['sm', 0.4], ['md', 0.7], ['lg', 1], ['xl', 1.6]].map(([n, k]) => `radius-${n}: ${Math.round(r * (k as number))}px`);

/** Every variable of the kit for one mode, for the preview. */
export function kitVars(kit: Kit, dark: boolean): Record<string, string> {
  const lines = [...shadowVars(kit.shadow, 'shadow', dark), ...easingVars(kit.motion), ...radiusVars(kit.radius)];
  return Object.fromEntries([
    ...paletteOf(kit.colour).roles.map((r) => [`--${r.id}`, r[dark ? 'dark' : 'light'].hex]),
    ...lines.map((l) => { const i = l.indexOf(': '); return [`--${l.slice(0, i)}`, l.slice(i + 2)]; }),
  ]);
}

export type KitFormat = 'css' | 'tailwind' | 'guide';
export const KIT_FORMATS: { id: KitFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'design-kit.css', mime: 'text/css', note: 'Every variable in one file, for any website.' },
  { id: 'tailwind', label: 'Tailwind', file: 'design-kit.tailwind.css', mime: 'text/css', note: 'A Tailwind 4 theme: bg-primary, text-ink, shadow-lg, rounded-md, ease-enter and more.' },
  { id: 'guide', label: 'AI guide', file: 'DESIGN.md', mime: 'text/markdown', note: 'What each variable is for, with the rules. Put it in your project and name it in CLAUDE.md or AGENTS.md.' },
];

export function kitCode(kit: Kit, format: KitFormat): string {
  const p = paletteOf(kit.colour), { notation } = kit.colour;
  if (format === 'css') {
    return `/* Colours */
${roleCss(p, notation, kit.dark)}
/* Shadows */
${modes(shadowVars(kit.shadow, 'shadow', false), shadowVars(kit.shadow, 'shadow', true), kit.dark)}
/* Corners */
${modes(radiusVars(kit.radius), [])}
/* Motion */
${modes(easingVars(kit.motion), [])}
${REDUCED}`;
  }
  if (format === 'tailwind') {
    return `@import "tailwindcss";
${kit.dark === 'class' ? '@custom-variant dark (&:where(.dark, .dark *));\n' : ''}
/* Colours */
${roleTailwind(p, notation, kit.dark)}
/* Shadows */
${shadowTheme}
${modes(shadowVars(kit.shadow, 'elevation', false), shadowVars(kit.shadow, 'elevation', true), kit.dark)}
/* Corners */
@theme {\n${radiusVars(kit.radius).map((l) => `  --${l};`).join('\n')}\n}

/* Motion */
${easingTheme(kit.motion)}
${REDUCED}`;
  }
  return `# Design kit

The look of this project: colours, shadows, corners and motion. The values live in \`design-kit.css\` (or \`design-kit.tailwind.css\` for Tailwind 4). Use the variables and do not add new values.

With Tailwind, drop \`var(--…)\` and use the class: \`bg-primary text-on-primary\`, \`text-ink-quiet\`, \`border-line\`, \`shadow-lg\`, \`rounded-md\`, \`ease-enter duration-enter\`.
Dark mode ${kit.dark === 'class' ? 'is on when the `dark` class is on the `html` element.' : 'follows the system.'}

## Colours

${roleGuide(p)}
## Shadows

${shadowGuide(kit.shadow)}
## Corners

| Variable | Use it for |
| --- | --- |
| \`var(--radius-sm)\` | Badges, checkboxes, menu rows |
| \`var(--radius-md)\` | Buttons and inputs |
| \`var(--radius-lg)\` | Cards and menus |
| \`var(--radius-xl)\` | Dialogs and sheets |

- Something inside a rounded box takes a smaller radius: the outer radius minus the space between the two.

## Motion

${easingGuide(kit.motion)}
## Building blocks

- **Card:** \`surface\`, \`shadow-sm\`, \`radius-lg\`, text in \`ink\`.
- **Primary button:** \`primary\` and \`on-primary\`, \`radius-md\`; \`primary-hover\` under the pointer.
- **Quiet button:** \`fill\` and \`ink\`, \`radius-md\`.
- **Input:** \`surface\` with a 1px \`line-strong\` border, \`radius-md\`.
- **Menu:** \`surface\`, \`shadow-lg\`, \`radius-lg\`; opens with \`enter\`, closes with \`exit\`.
- **Dialog:** \`surface\`, \`shadow-xl\`, \`radius-xl\`; opens with \`enter\`, closes with \`exit\`.
- **Focus:** a 2px \`focus\` outline, 2px away, on every control.
`;
}
