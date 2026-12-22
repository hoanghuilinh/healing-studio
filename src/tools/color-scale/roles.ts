// Which step does which job. A scale says what colours there are; the roles say where each one goes,
// in light and in dark, so nobody has to choose between blue-600 and blue-700 again.
import { contrast } from '@/engine/color';
import { modes, type DarkBy } from '@/lib/dark-mode';
import { colourText, toCode, tokenOf, type Notation } from '@/lib/tokens';
import { STEPS, makeScale, type Step } from './scale';
import { scalesOf, type Scale, type ScaleFormat, type Settings } from './settings';

const STATUS = [
  { id: 'success', hex: '#16A34A', use: 'Something worked' },
  { id: 'warning', hex: '#D97706', use: 'Something needs a look' },
  { id: 'danger', hex: '#DC2626', use: 'Errors, and actions that delete' },
  { id: 'info', hex: '#0284C7', use: 'Neutral news' },
] as const;
type Source = 'grey' | 'main' | 'accent' | (typeof STATUS)[number]['id'];
type Ref = 'white' | 'black' | [Source, Step];

interface RoleSpec { id: string; group: string; use: string; light: Ref; dark: Ref; on?: { ids: string[]; min: number } }

/** A filled colour, its hover, a soft tint, and the text for both. */
const family = (id: string, source: Source, group: string, use: string): RoleSpec[] => [
  { id, group, use, light: [source, 600], dark: [source, 400] },
  { id: `${id}-hover`, group, use: `${id} under the pointer`, light: [source, 700], dark: [source, 300] },
  { id: `on-${id}`, group, use: `Text and icons on ${id}`, light: 'white', dark: 'black', on: { ids: [id, `${id}-hover`], min: 4.5 } },
  { id: `${id}-soft`, group, use: `A tint of ${id}: badges, banners, selected rows`, light: [source, 100], dark: [source, 900] },
  { id: `on-${id}-soft`, group, use: `Text on ${id}-soft`, light: [source, 700], dark: [source, 100], on: { ids: [`${id}-soft`], min: 4.5 } },
];

const BASE: RoleSpec[] = [
  { id: 'page', group: 'Surfaces', use: 'The page behind everything', light: ['grey', 50], dark: ['grey', 950] },
  { id: 'surface', group: 'Surfaces', use: 'Cards, menus, dialogs', light: 'white', dark: ['grey', 900] },
  { id: 'fill', group: 'Surfaces', use: 'Quiet buttons, hovered rows', light: ['grey', 100], dark: ['grey', 800] },
  { id: 'line', group: 'Surfaces', use: 'Dividers and card edges', light: ['grey', 200], dark: ['grey', 700] },
  { id: 'line-strong', group: 'Surfaces', use: 'Edges of inputs and checkboxes', light: ['grey', 500], dark: ['grey', 500], on: { ids: ['page', 'surface'], min: 3 } },
  { id: 'ink', group: 'Text', use: 'Headings and body text', light: ['grey', 900], dark: ['grey', 50], on: { ids: ['page', 'surface', 'fill'], min: 4.5 } },
  { id: 'ink-quiet', group: 'Text', use: 'Help text, dates, captions', light: ['grey', 600], dark: ['grey', 300], on: { ids: ['page', 'surface'], min: 4.5 } },
  { id: 'link', group: 'Text', use: 'Links in text', light: ['main', 700], dark: ['main', 300], on: { ids: ['page', 'surface'], min: 4.5 } },
  { id: 'focus', group: 'Text', use: 'The ring around the focused control', light: ['main', 600], dark: ['main', 400], on: { ids: ['page', 'surface'], min: 3 } },
];

export interface Mode {
  hex: string;
  /** The step it takes, or null for plain white and black. */
  from: { scale: string; step: Step } | null;
  /** The worst contrast with what it sits on. */
  ratio?: number;
}
export interface Role { id: string; group: string; use: string; light: Mode; dark: Mode; min?: number }
export interface Palette { scales: Scale[]; status: Scale[]; roles: Role[] }

/**
 * The main button in the person's own colour, exactly as it is, whatever step of the scale that takes. On a deep
 * colour the text is white, on a bright one black: one of the two always reads. A bright colour stays the same in dark mode.
 */
function leading(main: Scale): Record<string, Pick<RoleSpec, 'light' | 'dark'>> {
  const { shades } = main, i = shades.findIndex((s) => s.own), step = shades[i].step, white = contrast(shades[i].hex, '#FFFFFF') >= 4.5;
  // Under the pointer it moves away from the colour of its text. The darkest has nowhere to go but back.
  const hover = shades[white && i < shades.length - 1 ? i + 1 : i - 1].step;
  return {
    primary: { light: ['main', step], dark: ['main', white ? 400 : step] },
    'primary-hover': { light: ['main', hover], dark: ['main', white ? 300 : hover] },
    'on-primary': { light: white ? 'white' : 'black', dark: 'black' },
  };
}

/** Colours by role: `main` leads, `accent` is the second colour, if there is one. `exact`: buttons take the main colour itself, which its scale has kept. */
export function rolesOf(main: Scale, grey: Scale, status: Scale[] = [], accent?: Scale, exact = false): Role[] {
  const from = (r: Source) => (r === 'grey' ? grey : r === 'main' ? main : r === 'accent' ? accent! : status.find((s) => s.name === r)!);
  const resolve = (r: Ref): Mode => {
    if (typeof r === 'string') return { hex: r === 'white' ? '#FFFFFF' : '#000000', from: null };
    const scale = from(r[0]);
    return { hex: scale.shades.find((s) => s.step === r[1])!.hex, from: { scale: scale.name, step: r[1] } };
  };
  const leads = exact ? leading(main) : {};
  const specs = [
    ...BASE, ...family('primary', 'main', 'Primary', 'The main action, one per screen').map((s) => ({ ...s, ...(exact && leads[s.id]) })),
    ...(accent ? family('accent', 'accent', 'Accent', 'Highlights beside the primary') : []),
    ...status.flatMap((s) => family(s.name, s.name as Source, 'Status', STATUS.find((x) => x.id === s.name)!.use)),
  ];
  const roles = specs.map((s): Role => ({ id: s.id, group: s.group, use: s.use, light: resolve(s.light), dark: resolve(s.dark), min: s.on?.min }));
  specs.forEach((s, i) => {
    for (const mode of ['light', 'dark'] as const) {
      if (s.on) roles[i][mode].ratio = Math.min(...s.on.ids.map((id) => contrast(roles[i][mode].hex, roles.find((r) => r.id === id)![mode].hex)));
    }
  });
  return roles;
}

/** Everything the roles need: the person's scales, always with a grey, and four status scales. */
export function paletteOf(set: Pick<Settings, 'colours' | 'grey' | 'keep'> & { exact?: boolean }): Palette {
  const status = STATUS.map((s): Scale => ({ name: s.id, shades: makeScale(s.hex, false) }));
  const scales = scalesOf({ ...set, grey: true }, [...STATUS.map((s) => s.id), 'role']); // 'role' is a group of its own in the tokens
  return { scales, status, roles: rolesOf(scales[0], scales[scales.length - 1], status, set.colours.length > 1 ? scales[1] : undefined, set.exact) };
}

const swatches = (scales: Scale[]) => scales.flatMap((s) => s.shades.map((x) => ({ name: `${s.name}-${x.step}`, hex: x.hex })));
const group = (scales: Scale[]) => Object.fromEntries(scales.map((s) => [s.name, { $type: 'color', ...Object.fromEntries(s.shades.map((x) => [x.step, tokenOf(x.hex)])) }]));

export function roleCss(p: Palette, notation: Notation, by: DarkBy = 'system'): string {
  const ref = (m: Mode) => (m.from ? `var(--${m.from.scale}-${m.from.step})` : colourText(m.hex, notation));
  const all = [...p.scales, ...p.status];
  return modes([...swatches(all).map((s) => `${s.name}: ${colourText(s.hex, notation)}`), ...p.roles.map((r) => `${r.id}: ${ref(r.light)}`)], p.roles.map((r) => `${r.id}: ${ref(r.dark)}`), by);
}

/** The body of a Tailwind 4 theme, without its import line. */
export function roleTailwind(p: Palette, notation: Notation, by: DarkBy = 'system'): string {
  const ref = (m: Mode) => (m.from ? `var(--color-${m.from.scale}-${m.from.step})` : colourText(m.hex, notation));
  return `@theme {\n${swatches([...p.scales, ...p.status]).map((s) => `  --color-${s.name}: ${colourText(s.hex, notation)};`).join('\n')}\n}\n
@theme inline {\n${p.roles.map((r) => `  --color-${r.id}: var(--${r.id});`).join('\n')}\n}\n
${modes(p.roles.map((r) => `${r.id}: ${ref(r.light)}`), p.roles.map((r) => `${r.id}: ${ref(r.dark)}`), by)}`;
}

export function roleGuide(p: Palette): string {
  const has = (id: string) => p.roles.some((r) => r.id === id);
  return `Pick a colour by what it does. Use these variables; do not use a step such as \`${p.scales[0].name}-600\` or a hex code directly.

| Variable | Use it for |
| --- | --- |
${p.roles.map((r) => `| \`var(--${r.id})\` | ${r.use} |`).join('\n')}

- Text on a filled colour is always its \`on-\` partner: \`on-primary\` on \`primary\`, \`on-danger-soft\` on \`danger-soft\`.
- One \`primary\` button per screen. The others use \`fill\` with \`ink\`.
${has('accent') ? '- `accent` highlights; it never replaces `primary` on a button that does the main action.\n' : ''}- Status colours say what happened. Do not use them as decoration, and add a word or an icon: colour alone is not enough.
- Dark mode is already in the variables. Do not write separate dark colours.
`;
}

export function colourCode(set: Settings, format: ScaleFormat): string {
  if (format === 'guide') {
    const p = paletteOf(set);
    return `# Colours\n\n${roleGuide(p)}\n## CSS\n\n\`\`\`css\n${roleCss(p, set.notation).trimEnd()}\n\`\`\`\n`;
  }
  if (set.roles && format !== 'svg') {
    const p = paletteOf(set);
    if (format === 'css') return roleCss(p, set.notation);
    if (format === 'tailwind') return `@import "tailwindcss";\n\n${roleTailwind(p, set.notation)}`;
    const role = (mode: 'light' | 'dark') => ({ $type: 'color', ...Object.fromEntries(p.roles.map((r) => { const m = r[mode]; return [r.id, { ...(m.from ? { $value: `{${m.from.scale}.${m.from.step}}` } : tokenOf(m.hex)), $description: r.use }]; })) });
    return `${JSON.stringify({ ...group([...p.scales, ...p.status]), role: { light: role('light'), dark: role('dark') } }, null, 2)}\n`;
  }
  const scales = scalesOf(set);
  if (format === 'tokens') return `${JSON.stringify(group(scales), null, 2)}\n`;
  return toCode(swatches(scales), format, set.notation, STEPS.length);
}
