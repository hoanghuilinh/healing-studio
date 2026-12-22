// The colours, type, shadows and motion of the other tools, plus corners, as one set of variables, with
// two classes (skeleton, glass), a loader and sounds beside them.
import { contrast } from '@/engine/color';
import { asClass, asUtility } from '@/lib/css-rule';
import { modes, type DarkBy } from '@/lib/dark-mode';
import { readStored, toolKey } from '@/lib/storage';
import { colourText } from '@/lib/tokens';
import { paletteOf, roleCss, roleGuide, roleTailwind } from '@/tools/color-scale/roles';
import { stepOf } from '@/tools/color-scale/scale';
import { DEFAULTS as COLOUR, DRAFT_KEY as COLOUR_KEY, isSettings, type Settings } from '@/tools/color-scale/settings';
import { PRESETS as MOTIONS, REDUCED, easingGuide, easingTheme, easingVars, isMotionSet, type MotionSet } from '@/tools/easing/easing';
import { DEFAULTS as LOADER, DRAFT_KEY as LOADER_KEY, isLook, loaderById, loaderCode, type Look } from '@/tools/loader/loaders';
import { DRAFT_KEY as GLASS_KEY, PRESETS as GLASS, glassRule, glassVars, isGlass, readingOf, type GlassSettings } from '@/tools/glass/glass';
import { DRAFT_KEY as SHIMMER_KEY, KINDS, framesOf, isShimmer, shimmerRule, shimmerVars, type ShimmerSettings } from '@/tools/shimmer/shimmer';
import { CHARACTERS, DEFAULTS as SOUND, DRAFT_KEY as SOUND_KEY, included, isSounds, soundCode, type SoundSettings } from '@/tools/ui-sounds/sounds';
import { PRESETS as SHADOWS, isShadow, shadowGuide, shadowTheme, shadowVars, type ShadowSettings } from '@/tools/shadow/shadow';
import { storyOf, typeCss, typeGuide, typeTheme, typeVars } from '@/tools/type-scale/export';
import { DEFAULTS as TYPE, DRAFT_KEY as TYPE_KEY, FONTS, PRESETS as TYPES, isSettings as isType, type Settings as TypeSettings } from '@/tools/type-scale/settings';

export const COLOURS = [
  { id: 'blue', label: 'Blue', hex: '#3A5BFF' }, { id: 'violet', label: 'Violet', hex: '#7C3AED' }, { id: 'green', label: 'Green', hex: '#0F7B53' },
  { id: 'orange', label: 'Orange', hex: '#C2410C' }, { id: 'ink', label: 'Ink', hex: '#3F3F46' },
] as const;
export const LOADERS = (['ring', 'spokes', 'glow', 'bars'] as const).map((id) => ({ id, label: loaderById(id).name }));
export const SOUNDS = CHARACTERS.map(({ id, name }) => ({ id, label: name }));
export const SIZES = TYPES.map(({ id, label }) => ({ id, label }));
export const RADIUS_MAX = 24;

/**
 * Each part is 'own', the person's work in that tool, or one of the ready-made ones; `colour` may also be a colour, as #RRGGBB.
 * Kits from before loaders and sounds have neither: the loader is then 'own' and sounds are 'none'. The same for glass, and for type.
 */
export interface KitSettings { colour: string; shadow: string; motion: string; radius: number; dark: DarkBy; loader?: string; sound?: string; glass?: string; type?: string }
export const DRAFT_KEY = toolKey('design-kit', 'draft');
export const DEFAULTS: KitSettings = { colour: 'own', type: 'own', shadow: 'own', motion: 'own', radius: 10, dark: 'system' };

const known = (v: unknown, list: readonly { id: string }[]) => v === 'own' || list.some((x) => x.id === v);
export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9A-F]{6}$/.test(v);
export function isKit(v: unknown): v is KitSettings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return (known(s.colour, COLOURS) || isHex(s.colour)) && known(s.shadow, SHADOWS) && known(s.motion, MOTIONS)
    && (s.loader === undefined || known(s.loader, LOADERS)) && (s.sound === undefined || s.sound === 'none' || known(s.sound, SOUNDS))
    && (s.glass === undefined || s.glass === 'none' || known(s.glass, GLASS)) && (s.type === undefined || s.type === 'none' || known(s.type, SIZES))
    && Number.isInteger(s.radius) && (s.radius as number) >= 0 && (s.radius as number) <= RADIUS_MAX && (s.dark === 'system' || s.dark === 'class');
}

/** What the person made in the other tools; null where they have not been yet. */
export interface Own { colour: Settings | null; shadow: ShadowSettings | null; motion: MotionSet | null; loader: Look | null; sound: SoundSettings | null; glass: GlassSettings | null; shimmer: ShimmerSettings | null; type: TypeSettings | null }
export const loadOwn = (): Own => ({
  colour: readStored(COLOUR_KEY, isSettings), shadow: readStored(toolKey('shadow', 'draft'), isShadow), motion: readStored(toolKey('easing', 'draft'), isMotionSet),
  loader: readStored(LOADER_KEY, isLook), sound: readStored(SOUND_KEY, isSounds),
  glass: readStored(GLASS_KEY, isGlass), shimmer: readStored(SHIMMER_KEY, isShimmer), type: readStored(TYPE_KEY, isType),
});

/** For a kit of ready-made parts alone. */
export const NOTHING: Own = { colour: null, shadow: null, motion: null, loader: null, sound: null, glass: null, shimmer: null, type: null };
/** What each tool starts with, which is what somebody sees there who has not changed anything. */
export const STARTS: Own = { colour: COLOUR, shadow: SHADOWS[0].set, motion: MOTIONS[0].set, loader: LOADER, sound: SOUND, glass: GLASS[0].set, shimmer: null, type: TYPE };

/** The kit as it is shown: "yours" stands for something only once it has been made. Until then it is the first of the ready-made ones. */
export function settled(set: KitSettings, own: Own): KitSettings {
  const first = <T extends string | undefined>(value: T, mine: unknown, list: readonly { id: string }[]) => (value === 'own' && !mine ? list[0].id : value);
  return {
    ...set, colour: first(set.colour, own.colour, COLOURS), type: first(set.type, own.type, SIZES), shadow: first(set.shadow, own.shadow, SHADOWS), motion: first(set.motion, own.motion, MOTIONS),
    loader: first(set.loader ?? 'own', own.loader, LOADERS), sound: first(set.sound, own.sound, SOUNDS), glass: first(set.glass, own.glass, GLASS),
  };
}

export interface Kit { colour: Pick<Settings, 'colours' | 'grey' | 'keep' | 'notation'> & { exact?: boolean }; shadow: ShadowSettings; motion: MotionSet; radius: number; dark: DarkBy; loader: Look; /** null: no sounds. */ sound: SoundSettings | null; skeleton: ShimmerSettings; /** null: no glass. */ glass: GlassSettings | null; /** null: no sizes of text. */ type: TypeSettings | null }
const typeById = (id: string): TypeSettings | undefined => { const set = TYPES.find((t) => t.id === id)?.set; return set && { ...TYPE, ...set }; };
/** In a kit, text has to read on the glass over anything. */
const solidEnough = (g: GlassSettings): GlassSettings => ({ ...g, fill: Math.max(g.fill, readingOf(g.light, g.fill).need, readingOf(g.dark, g.fill).need) });

/**
 * A colour typed into the kit. White text reads on a deep one and black on a bright one, so the main buttons take it exactly as it
 * is. On those between, such as a mid blue, neither looks right: they take the shade white reads on. So do those too pale for a button.
 */
function brand(hex: string): Kit['colour'] {
  const c = contrast(hex, '#FFFFFF'), deep = c >= 4.5, bright = c < 3;
  return { colours: [{ hex }], grey: true, keep: deep || bright || stepOf(hex) === 500, exact: deep || (bright && c >= 1.3), notation: 'hex' };
}

export function kitOf(chosen: KitSettings, own: Own): Kit {
  const set = settled(chosen, own), hex = COLOURS.find((c) => c.id === set.colour)?.hex;
  const sound = (set.sound ?? 'none') === 'none' ? null : set.sound === 'own' ? own.sound : { ...SOUND, character: set.sound as SoundSettings['character'] };
  // A ready-made colour may shift a little so that every role reads; the person's own settings stand.
  const colour: Kit['colour'] = hex ? { colours: [{ hex }], grey: true, keep: false, notation: 'hex' } : isHex(set.colour) ? brand(set.colour) : own.colour!;
  const role = (id: string) => paletteOf(colour).roles.find((r) => r.id === id)!;
  const fill = role('fill'), surface = role('surface'), primary = role('primary');
  return {
    colour,
    shadow: SHADOWS.find((p) => p.id === set.shadow)?.set ?? own.shadow!,
    motion: MOTIONS.find((p) => p.id === set.motion)?.set ?? own.motion!,
    radius: set.radius, dark: set.dark,
    // The kit's own colour, whatever the loader was made in. Too bright to be seen on white, it takes the shade links have.
    loader: { ...(LOADERS.some((l) => l.id === set.loader) ? { ...LOADER, id: set.loader as Look['id'] } : own.loader!), colour: contrast(primary.light.hex, surface.light.hex) < 3 ? 'var(--link)' : 'var(--primary)' },
    // With every sound left out there is nothing to export.
    sound: sound && included(sound).length ? sound : null,
    // The pace of the person's own skeleton, if that is what they last made there; the kit's own greys.
    skeleton: { ...(own.shimmer?.kind === 'skeleton' ? own.shimmer : KINDS[0].set), light: fill.light.hex, dark: fill.dark.hex },
    glass: (set.glass ?? 'none') === 'none' ? null : solidEnough({ ...(GLASS.find((g) => g.id === set.glass)?.set ?? own.glass!), light: surface.light.hex, dark: surface.dark.hex }),
    type: (set.type ?? 'none') === 'none' ? null : typeById(set.type!) ?? own.type,
  };
}

const radiusVars = (r: number) => [['sm', 0.4], ['md', 0.7], ['lg', 1], ['xl', 1.6]].map(([n, k]) => `radius-${n}: ${Math.round(r * (k as number))}px`);

/** The sample is a small screen: its sizes follow its own width. The site has Inter by another name. */
function sampleType(t: TypeSettings): string[] {
  const inter = FONTS.find((f) => f.id === 'inter')!, name = (l: string) => l.slice(0, l.indexOf(': '));
  return typeVars({ ...t, by: 'container' }).map((l) => (l.endsWith(inter.css) ? `${name(l)}: ${inter.show}` : l));
}

/** Every variable of the kit for one mode, for the preview. */
export function kitVars(kit: Kit, dark: boolean): Record<string, string> {
  const lines = [...(kit.type ? sampleType(kit.type) : []), ...shadowVars(kit.shadow, 'shadow', dark), ...easingVars(kit.motion), ...radiusVars(kit.radius), ...shimmerVars(kit.skeleton, dark), ...(kit.glass ? glassVars(kit.glass, dark) : [])];
  return Object.fromEntries([
    ...paletteOf(kit.colour).roles.map((r) => [`--${r.id}`, r[dark ? 'dark' : 'light'].hex]),
    ...lines.map((l) => { const i = l.indexOf(': '); return [`--${l.slice(0, i)}`, l.slice(i + 2)]; }),
  ]);
}

export type KitFormat = 'css' | 'tailwind' | 'shadcn' | 'loader' | 'sounds' | 'guide';
export const KIT_FORMATS: { id: KitFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'design-kit.css', mime: 'text/css', note: 'Every variable in one file, for any website.' },
  { id: 'tailwind', label: 'Tailwind', file: 'design-kit.tailwind.css', mime: 'text/css', note: 'A Tailwind 4 theme: bg-primary, text-ink, shadow-lg, rounded-md, ease-enter and more.' },
  { id: 'shadcn', label: 'shadcn/ui', file: 'design-kit.shadcn.css', mime: 'text/css', note: 'Colours and corners under the names shadcn/ui uses. Put it in place of :root and .dark in your globals.css, and every component follows.' },
  { id: 'loader', label: 'Loader', file: 'loader.html', mime: 'text/html', note: 'The loader in your main colour, with its CSS. The ZIP has it as a React component too.' },
  { id: 'sounds', label: 'Sounds', file: 'ui-sounds.js', mime: 'text/javascript', note: 'Makes the sounds in the browser: play(\'success\'). No audio files.' },
  { id: 'guide', label: 'AI guide', file: 'DESIGN.md', mime: 'text/markdown', note: 'What each variable is for, with the rules. Put it in your project and name it in CLAUDE.md or AGENTS.md.' },
];

/** The formats this kit has: no sounds, no sounds file. */
export const formatsOf = (kit: Kit) => KIT_FORMATS.filter((f) => f.id !== 'sounds' || kit.sound);

/** Every file in the ZIP. */
export const kitFiles = (kit: Kit): [name: string, text: string][] => [
  ...formatsOf(kit).map((f): [string, string] => [f.file, kitCode(kit, f.id)]),
  ['loader.tsx', loaderCode(kit.loader, 'react')],
];

/** The skeleton, and the glass if there is any, with their variables. */
const classes = (kit: Kit, write: typeof asClass) => `/* Skeleton */
${modes(shimmerVars(kit.skeleton, false), shimmerVars(kit.skeleton, true), kit.dark)}
${write('skeleton', shimmerRule(kit.skeleton, 'var(--radius-sm)'))}
${framesOf(kit.skeleton)}
${kit.glass ? `
/* Glass */
${modes(glassVars(kit.glass, false), glassVars(kit.glass, true), kit.dark)}
${write('glass', glassRule(kit.glass, 'var(--radius-lg)'))}` : ''}`;

/** The kit's roles behind each name shadcn/ui uses. */
const SHADCN: [name: string, role: string][] = [
  ['background', 'page'], ['foreground', 'ink'], ['card', 'surface'], ['card-foreground', 'ink'], ['popover', 'surface'], ['popover-foreground', 'ink'],
  ['primary', 'primary'], ['primary-foreground', 'on-primary'], ['secondary', 'fill'], ['secondary-foreground', 'ink'], ['muted', 'fill'], ['muted-foreground', 'ink-quiet'],
  // Their accent is the quiet colour under the pointer, not a second brand colour.
  ['accent', 'fill'], ['accent-foreground', 'ink'], ['destructive', 'danger'], ['border', 'line'], ['input', 'line-strong'], ['ring', 'focus'],
  ['sidebar', 'surface'], ['sidebar-foreground', 'ink'], ['sidebar-primary', 'primary'], ['sidebar-primary-foreground', 'on-primary'], ['sidebar-accent', 'fill'], ['sidebar-accent-foreground', 'ink'],
  ['sidebar-border', 'line'], ['sidebar-ring', 'focus'],
];
/** Steps of the main colour for charts: neighbours differ, and none fades into the page. */
const CHART = { light: [600, 400, 800, 300, 500], dark: [400, 600, 200, 500, 300] };

function shadcnCss(kit: Kit): string {
  const p = paletteOf(kit.colour), grey = p.scales[p.scales.length - 1];
  const lines = (mode: 'light' | 'dark') => [
    ...SHADCN.map(([name, id]) => {
      // Their components put muted text on muted too, where the quiet ink of light mode falls just short.
      // The same for their destructive button: red text on a tenth of the same red.
      const role = (of: string) => p.roles.find((r) => r.id === of)![mode].hex;
      const hex = mode === 'dark' ? role(id) : name === 'muted-foreground' ? grey.shades.find((x) => x.step === 700)!.hex : name === 'destructive' ? role('danger-hover') : role(id);
      return `${name}: ${colourText(hex, kit.colour.notation)}`;
    }),
    ...CHART[mode].map((step, i) => `chart-${i + 1}: ${colourText(p.scales[0].shades.find((x) => x.step === step)!.hex, kit.colour.notation)}`),
  ];
  // shadcn/ui turns dark mode on with a class, whatever the kit's other files do.
  return `/* Goes in globals.css in place of :root and .dark. Keep the rest of that file. */\n${modes([...lines('light'), `radius: ${kit.radius}px`], lines('dark'), 'class')}`;
}

export function kitCode(kit: Kit, format: KitFormat): string {
  if (format === 'shadcn') return shadcnCss(kit);
  if (format === 'loader') return loaderCode(kit.loader, 'html');
  if (format === 'sounds') return kit.sound ? soundCode(kit.sound, 'script') : '';
  const p = paletteOf(kit.colour), { notation } = kit.colour;
  if (format === 'css') {
    return `/* Colours */
${roleCss(p, notation, kit.dark)}
${kit.type ? `/* Type: ${storyOf(kit.type)} */
${typeCss(kit.type)}
` : ''}/* Shadows */
${modes(shadowVars(kit.shadow, 'shadow', false), shadowVars(kit.shadow, 'shadow', true), kit.dark)}
/* Corners */
${modes(radiusVars(kit.radius), [])}
/* Motion */
${modes(easingVars(kit.motion), [])}
${REDUCED}
${classes(kit, asClass)}`;
  }
  if (format === 'tailwind') {
    return `@import "tailwindcss";
${kit.dark === 'class' ? '@custom-variant dark (&:where(.dark, .dark *));\n' : ''}
/* Colours */
${roleTailwind(p, notation, kit.dark)}
${kit.type ? `/* Type: ${storyOf(kit.type)} */
${typeTheme(kit.type)}
` : ''}/* Shadows */
${shadowTheme}
${modes(shadowVars(kit.shadow, 'elevation', false), shadowVars(kit.shadow, 'elevation', true), kit.dark)}
/* Corners */
@theme {\n${radiusVars(kit.radius).map((l) => `  --${l};`).join('\n')}\n}

/* Motion */
${easingTheme(kit.motion)}
${REDUCED}
${classes(kit, asUtility)}`;
  }
  return `# Design kit

The look of this project: colours,${kit.type ? ' type,' : ''} shadows, corners and motion. The values live in \`design-kit.css\` (or \`design-kit.tailwind.css\` for Tailwind 4). Use the variables and do not add new values.

With Tailwind, drop \`var(--…)\` and use the class: \`bg-primary text-on-primary\`, \`text-ink-quiet\`, \`border-line\`,${kit.type ? ' \`text-xl\`,' : ''} \`shadow-lg\`, \`rounded-md\`, \`ease-enter duration-enter\`.
With shadcn/ui, \`design-kit.shadcn.css\` has the same colours under its names: \`page\` is \`background\`, \`surface\` is \`card\`, \`ink\` is \`foreground\`, \`fill\` is \`muted\` and \`accent\`, \`line\` is \`border\`, \`danger\` is \`destructive\`.

Dark mode ${kit.dark === 'class' ? 'is on when the `dark` class is on the `html` element.' : 'follows the system.'}

## Colours

${roleGuide(p)}
${kit.type ? `## Type

${typeGuide(kit.type)}
` : ''}## Shadows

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
## Waiting

- Show the loader from \`loader.html\` (or \`loader.tsx\` in React) when a wait is likely to pass half a second. It takes the text colour around it.
- In a button, make it 18px beside the label, keep the width of the button, and say what is happening: “Saving”.
- When you know how far along it is, show a progress bar instead. When you know the shape of what is coming, show a skeleton: the class \`skeleton\` on empty shapes the size of what will take their place, inside an area with \`aria-busy="true"\`.
${kit.glass ? `
## Glass

- The class \`glass\` is for bars, menus and players that float over pictures. Never on cards in a list, and never glass on glass.
- Text on it takes \`var(--glass-text)\`: at this fill (${kit.glass.fill}%) it reads over any picture. No quieter colour does.
- Keep the \`@supports\` and \`prefers-reduced-transparency\` parts, and do not animate the blur.
` : ''}${kit.sound ? `
## Sounds

Import \`play\` from \`ui-sounds.js\`. Only these: ${included(kit.sound).map((x) => `\`${x.id}\``).join(', ')}.

${soundCode(kit.sound, 'guide').split('\n').filter((l) => l.startsWith('- ')).join('\n')}
` : ''}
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
