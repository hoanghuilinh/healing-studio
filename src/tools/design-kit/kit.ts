// The colours, type, shadows and motion of the other tools, plus corners, as one set of variables, with
// two classes (skeleton, glass), a loader and sounds beside them. What writes the files is in files.ts.
import { contrast } from '@/engine/color';
import type { DarkBy } from '@/lib/dark-mode';
import { readStored, toolKey } from '@/lib/storage';
import { paletteOf } from '@/tools/color-scale/roles';
import { stepOf } from '@/tools/color-scale/scale';
import { DEFAULTS as COLOUR, DRAFT_KEY as COLOUR_KEY, isSettings, type Settings } from '@/tools/color-scale/settings';
import { PRESETS as MOTIONS, easingVars, isMotionSet, type MotionSet } from '@/tools/easing/easing';
import { DEFAULTS as LOADER, DRAFT_KEY as LOADER_KEY, isLook, loaderById, type Look } from '@/tools/loader/loaders';
import { DRAFT_KEY as GLASS_KEY, PRESETS as GLASS, glassVars, isGlass, readingOf, type GlassSettings } from '@/tools/glass/glass';
import { DRAFT_KEY as SHIMMER_KEY, KINDS, isShimmer, shimmerVars, type ShimmerSettings } from '@/tools/shimmer/shimmer';
import { CHARACTERS, DEFAULTS as SOUND, DRAFT_KEY as SOUND_KEY, included, isSounds, type SoundSettings } from '@/tools/ui-sounds/sounds';
import { PRESETS as SHADOWS, isShadow, shadowVars, type ShadowSettings } from '@/tools/shadow/shadow';
import { typeVars } from '@/tools/type-scale/export';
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

const CORNERS = { sm: 0.4, md: 0.7, lg: 1, xl: 1.6 };
/** A corner of the kit, in pixels. */
export const corner = (radius: number, size: keyof typeof CORNERS) => Math.round(radius * CORNERS[size]);
export const radiusVars = (r: number) => (['sm', 'md', 'lg', 'xl'] as const).map((n) => `radius-${n}: ${corner(r, n)}px`);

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

export type KitFormat = 'css' | 'tailwind' | 'shadcn' | 'daisyui' | 'bootstrap' | 'mui' | 'mantine' | 'loader' | 'sounds' | 'guide';
/** `dark`: what turns dark mode on there, where it is not the class .dark. */
export const KIT_FORMATS: { id: KitFormat; label: string; file: string; mime: string; note: string; dark?: string }[] = [
  { id: 'css', label: 'CSS', file: 'design-kit.css', mime: 'text/css', note: 'Every variable in one file, for any website.' },
  { id: 'tailwind', label: 'Tailwind', file: 'design-kit.tailwind.css', mime: 'text/css', note: 'A Tailwind 4 theme: bg-primary, text-ink, shadow-lg, rounded-md, ease-enter and more.' },
  { id: 'shadcn', label: 'shadcn/ui', file: 'design-kit.shadcn.css', mime: 'text/css', note: 'Colours and corners under the names shadcn/ui uses. Put it in place of :root and .dark in your globals.css, and every component follows.' },
  { id: 'daisyui', label: 'daisyUI', file: 'design-kit.daisyui.css', mime: 'text/css', note: 'A light and a dark theme for daisyUI 5. Put it in place of the lines that load Tailwind and daisyUI in your CSS.', dark: 'data-theme' },
  { id: 'bootstrap', label: 'Bootstrap', file: 'design-kit.bootstrap.css', mime: 'text/css', note: 'Bootstrap 5.3 in your colours, type, shadows and corners. Link it after bootstrap.min.css: there is nothing to build.', dark: 'data-bs-theme' },
  { id: 'mui', label: 'Material UI', file: 'design-kit.mui.ts', mime: 'text/plain', note: 'A theme for Material UI 9 with both modes in it, for ThemeProvider. The top of the file says how, and which two lines to take out for version 7 or 6.' },
  { id: 'mantine', label: 'Mantine', file: 'design-kit.mantine.ts', mime: 'text/plain', note: 'A theme and a resolver for Mantine 9, 8 or 7, for MantineProvider. The words on a button are white or black in both modes there, so its colour hardly changes: the sample shows it.', dark: 'setColorScheme' },
  { id: 'loader', label: 'Loader', file: 'loader.html', mime: 'text/html', note: 'The loader in your main colour, with its CSS. The ZIP has it as a React component too.' },
  { id: 'sounds', label: 'Sounds', file: 'ui-sounds.js', mime: 'text/javascript', note: 'Makes the sounds in the browser: play(\'success\'). No audio files.' },
  { id: 'guide', label: 'AI guide', file: 'DESIGN.md', mime: 'text/markdown', note: 'What each variable is for, with the rules. Put it in your project and name it in CLAUDE.md or AGENTS.md.' },
];

/** The formats this kit has: no sounds, no sounds file. */
export const formatsOf = (kit: Kit) => KIT_FORMATS.filter((f) => f.id !== 'sounds' || kit.sound);
