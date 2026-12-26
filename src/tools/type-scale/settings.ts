// What the type scale tool keeps: the scale, the fonts, and what the preview shows.
import { toolKey } from '@/lib/storage';
import { LIMITS, type Scale, type Screen } from './scale';

export const FONTS = [
  // Shown in the site's own copy of Inter.
  { id: 'inter', label: 'Inter', css: 'Inter, system-ui, sans-serif', show: 'var(--font-sans), system-ui, sans-serif' },
  { id: 'system', label: 'System', css: 'system-ui, sans-serif' },
  { id: 'rounded', label: 'Rounded', css: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", Quicksand, system-ui, sans-serif' },
  { id: 'serif', label: 'Serif', css: 'ui-serif, Georgia, Cambria, "Times New Roman", serif' },
  { id: 'mono', label: 'Mono', css: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
  { id: 'own', label: 'My font', css: '' },
] as const;
export type FontId = (typeof FONTS)[number]['id'];
/** Running text and headings may each have a font. */
export type Kind = 'text' | 'heading';

export const VIEWS = [{ id: 'sizes', label: 'Sizes' }, { id: 'article', label: 'Article' }, { id: 'landing', label: 'Landing' }, { id: 'app', label: 'App' }] as const;
export type View = (typeof VIEWS)[number]['id'];

export interface Settings extends Scale {
  view: View;
  text: FontId;
  /** 'same': headings take the font of the text. */
  heading: FontId | 'same';
  /** The names of the person's own fonts. */
  textName: string;
  headingName: string;
  /** Weight of headings. */
  weight: number;
  /** What the list of sizes says. */
  words: string;
}

export const DRAFT_KEY = toolKey('type-scale', 'draft');
export const WORDS_MAX = 80, NAME_MAX = 60;

const scale = (small: Screen, large: Screen, rest: Partial<Scale> = {}): Scale => ({
  small, large, fluid: true, by: 'screen', up: 7, down: 2, whole: true, leading: 1.5, tight: 1.1, tracking: -0.025, ...rest,
});
const on = (width: number, base: number, ratio: number): Screen => ({ width, base, ratio });

export const PRESETS: { id: string; label: string; set: Scale }[] = [
  { id: 'website', label: 'Website', set: scale(on(360, 16, 1.15), on(1280, 18, 1.25)) },
  { id: 'app', label: 'App', set: scale(on(360, 16, 1.15), on(1280, 16, 1.15), { fluid: false, up: 5, leading: 1.45, tight: 1.2, tracking: -0.02 }) },
  { id: 'article', label: 'Article', set: scale(on(360, 17, 1.2), on(1280, 21, 1.25), { up: 5, leading: 1.65, tight: 1.15, tracking: -0.015 }) },
  { id: 'landing', label: 'Landing page', set: scale(on(360, 16, 1.17), on(1440, 18, 1.3), { up: 6, down: 1, tight: 1, tracking: -0.035 }) },
];
/** What a page about type opens the tool with: #start=landing, or #base=16&ratio=1.25, with &toBase=18&toRatio=1.333 for a large screen. */
export const linkFor = (screen: Pick<Screen, 'base' | 'ratio'>, more: { up?: number; down?: number; to?: Pick<Screen, 'base' | 'ratio'> } = {}) =>
  `#base=${screen.base}&ratio=${screen.ratio}${more.to ? `&toBase=${more.to.base}&toRatio=${more.to.ratio}` : ''}${more.up ? `&up=${more.up}` : ''}${more.down === undefined ? '' : `&down=${more.down}`}`;
export function askedFor(hash: string): Scale | null {
  const q = new URLSearchParams(hash.slice(1)), preset = PRESETS.find((p) => p.id === q.get('start'));
  if (preset) return preset.set;
  const number = (key: string, [from, to]: readonly [number, number], otherwise: number) => { const v = Number.parseFloat(q.get(key) ?? ''); return v >= from && v <= to ? v : otherwise; };
  if (!q.has('ratio')) return null;
  const { small, large, up, down, ...rest } = PRESETS[0].set, fluid = q.has('toRatio');
  const first = { ...small, base: number('base', LIMITS.base, small.base), ratio: number('ratio', LIMITS.ratio, small.ratio) };
  const last = { ...large, base: number('toBase', LIMITS.base, first.base), ratio: number('toRatio', LIMITS.ratio, first.ratio) };
  return { ...rest, small: first, large: last, fluid, up: Math.round(number('up', LIMITS.up, up)), down: Math.round(number('down', LIMITS.down, down)) };
}

export const DEFAULTS: Settings = { ...PRESETS[0].set, view: 'sizes', text: 'inter', heading: 'same', textName: '', headingName: '', weight: 600, words: 'Good type goes unnoticed' };

/** The part of the settings a preset, or a page about one, stands for. */
export const scaleOf = ({ small, large, fluid, by, up, down, whole, leading, tight, tracking }: Scale): Scale => ({ small, large, fluid, by, up, down, whole, leading, tight, tracking });

/** What may stand between quotes in a stylesheet. */
export const cleanName = (name: string) => name.replace(/["'\\<>{};]|(?!\s)\p{Cc}/gu, '').replace(/\s+/g, ' ').trim();
export const fontOf = (s: Settings, kind: Kind): { id: FontId; name: string } => {
  const id = kind === 'heading' && s.heading !== 'same' ? s.heading : s.text;
  return { id, name: cleanName(kind === 'heading' && s.heading !== 'same' ? s.headingName : s.textName) };
};
/** The value for font-family. */
export function familyOf(s: Settings, kind: Kind): string {
  const { id, name } = fontOf(s, kind);
  return id !== 'own' ? FONTS.find((f) => f.id === id)!.css : `${name ? `"${name}", ` : ''}system-ui, sans-serif`;
}

const within = (v: unknown, [from, to]: readonly [number, number]) => typeof v === 'number' && v >= from && v <= to;
const whole = (v: unknown, limits: readonly [number, number]) => Number.isInteger(v) && within(v, limits);
const isScreen = (v: unknown, width: readonly [number, number]) => {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return whole(s.width, width) && within(s.base, LIMITS.base) && within(s.ratio, LIMITS.ratio);
};
const isFont = (v: unknown) => FONTS.some((f) => f.id === v);
const short = (v: unknown, most: number) => typeof v === 'string' && v.length <= most;

export function isSettings(v: unknown): v is Settings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return isScreen(s.small, LIMITS.smallWidth) && isScreen(s.large, LIMITS.largeWidth) && typeof s.fluid === 'boolean' && (s.by === 'screen' || s.by === 'container')
    && whole(s.up, LIMITS.up) && whole(s.down, LIMITS.down) && typeof s.whole === 'boolean' && within(s.leading, LIMITS.leading) && within(s.tight, LIMITS.tight) && within(s.tracking, LIMITS.tracking)
    && VIEWS.some((x) => x.id === s.view) && isFont(s.text) && (s.heading === 'same' || isFont(s.heading)) && short(s.textName, NAME_MAX) && short(s.headingName, NAME_MAX)
    && whole(s.weight, [100, 900]) && short(s.words, WORDS_MAX);
}
