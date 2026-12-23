// What the colour scales tool keeps, and the scales that follow from it. The design kit reads the same draft.
import { hueWord } from '@/lib/colour-names';
import { readStored, toolKey } from '@/lib/storage';
import { FORMATS as ALL_FORMATS, slug, type Format, type Notation } from '@/lib/tokens';
import { MAX_SCALES, greyFor, makeScale, type Shade } from './scale';

export type ScaleFormat = Exclude<Format, 'png'> | 'guide';
export const FORMATS: { id: ScaleFormat; label: string; file: string; mime: string; note: string }[] = [
  ...ALL_FORMATS.flatMap((f) => (f.id === 'png' ? [] : [{ ...f, id: f.id }])),
  { id: 'guide', label: 'AI guide', file: 'md', mime: 'text/markdown', note: 'The colours by role and when to use each, for Claude, Cursor or any coding assistant.' },
];

export interface Scale { name: string; shades: readonly Shade[] }

export interface Settings {
  /** Each colour, with the person's own name for it if they gave one. */
  colours: { hex: string; name?: string }[];
  grey: boolean;
  keep: boolean;
  /** Export the roles and the status colours too. Missing in drafts from before roles existed. */
  roles?: boolean;
  format: ScaleFormat;
  notation: Notation;
}
export const DRAFT_KEY = toolKey('color-scale', 'draft');
export const DEFAULTS: Settings = { colours: [{ hex: '#3A5BFF' }, { hex: '#F07C7C' }], grey: true, keep: true, format: 'css', notation: 'hex' };

export function isSettings(v: unknown): v is Settings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return Array.isArray(s.colours) && s.colours.length > 0 && s.colours.length <= MAX_SCALES
    && s.colours.every((c) => c && typeof c === 'object' && typeof c.hex === 'string' && /^#[0-9A-F]{6}$/.test(c.hex) && (c.name === undefined || typeof c.name === 'string'))
    && typeof s.grey === 'boolean' && typeof s.keep === 'boolean' && (s.roles === undefined || typeof s.roles === 'boolean')
    && FORMATS.some((f) => f.id === s.format) && (s.notation === 'hex' || s.notation === 'oklch');
}
export const loadSettings = () => readStored(DRAFT_KEY, isSettings) ?? DEFAULTS;

/** The scales, one per colour, then the grey. Names become tokens, so each is a slug and none repeats. */
export function scalesOf(set: Pick<Settings, 'colours' | 'grey' | 'keep'>, taken: string[] = []): Scale[] {
  const seen = new Set<string>(taken);
  const unique = (name: string) => {
    let free = name;
    for (let n = 2; seen.has(free); n++) free = `${name}-${n}`;
    seen.add(free);
    return free;
  };
  const out = set.colours.map((c) => ({
    name: unique(slug(c.name ?? '').replace(/^-|-$/g, '') || hueWord(c.hex)),
    shades: makeScale(c.hex, set.keep),
  }));
  return set.grey ? [...out, { name: unique('neutral'), shades: makeScale(greyFor(set.colours[0].hex), false) }] : out;
}
