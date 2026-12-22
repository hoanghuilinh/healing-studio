import { toolKey } from '@/lib/storage';
import { NOTATIONS, fits, read, readColour, within, type Colour, type Gamut, type Notation } from './convert';
import { readTailwind } from './nearest';
import { FILE_NOTATIONS, type FileNotation } from './stylesheet';

export const DRAFT_KEY = toolKey('color-converter', 'draft');

export interface Settings {
  /** The colour as it was chosen. What is shown and copied is this one within `limit`. */
  colour: Colour;
  /** The screens it is kept to. */
  limit: Gamut;
  /** What the Copy button copies. */
  to: Notation;
  /** RGB and HSL with commas, as CSS wrote them before 2020. */
  commas?: boolean;
  /** What a whole file is written in. */
  file: FileNotation;
}

export const DEFAULTS: Settings = { colour: readColour('#3B5BFF')!, limit: 'srgb', to: 'oklch', file: 'oklch' };

const between = (v: unknown, most: number) => typeof v === 'number' && v >= 0 && v <= most;
export function isSettings(v: unknown): v is Settings {
  const s = v as Settings | null, c = s && typeof s === 'object' ? s.colour : null;
  return !!s && !!c && typeof c === 'object' && between(c.l, 1) && between(c.c, 1) && between(c.h, 360) && between(c.a, 1)
    && (s.limit === 'srgb' || s.limit === 'p3') && NOTATIONS.some((n) => n.id === s.to) && FILE_NOTATIONS.includes(s.file)
    && (s.commas === undefined || typeof s.commas === 'boolean');
}

export const colourOf = (s: Settings) => within(s.colour, s.limit);

/** Any colour CSS can write, app code or a colour of Tailwind. */
export function readAny(typed: string): { colour: Colour; as: Notation | null } | null {
  const found = read(typed);
  if (found) return { colour: found.colour, as: found.as === 'name' ? null : found.as };
  const colour = readTailwind(typed);
  return colour && { colour, as: null };
}

/** The settings with another colour in them. One that ordinary screens cannot show opens up the wider ones. */
export const withColour = (s: Settings, colour: Colour): Settings => ({ ...s, colour, limit: fits(colour) ? s.limit : 'p3' });
