import { toolKey } from '@/lib/storage';
import { readColour, toHex, type Colour } from '../color-converter/convert';
import { LEVELS, RULES, type Goal } from './contrast';
import { MAX_COLOURS, type Named } from './link';

export const DRAFT_KEY = toolKey('contrast-checker', 'draft');

/** Text on a picture. The picture itself is a file of the person and is not kept. */
export interface OnPicture {
  words: string;
  text: Colour;
  /** Its top left corner and its width, in parts of the picture. */
  x: number;
  y: number;
  w: number;
  /** Height of the letters, in parts of the width of the picture. */
  size: number;
  align: 'left' | 'center';
  layer: 'none' | 'even' | 'fade';
  strength: number;
}

/** What is being checked. Kept with the rest, so that a shared link opens on what was shared. */
export type View = 'pair' | 'palette' | 'picture';
export const VIEWS: { id: View; label: string }[] = [{ id: 'pair', label: 'Two colours' }, { id: 'palette', label: 'A palette' }, { id: 'picture', label: 'On a picture' }];

export interface Settings {
  view: View;
  text: Colour;
  on: Colour;
  goal: Goal;
  palette: Named[];
  picture: OnPicture;
}

export const DEFAULTS: Settings = {
  view: 'pair',
  text: readColour('#8090F8')!,
  on: readColour('#FFFFFF')!,
  goal: { rule: 'wcag', level: 'text' },
  palette: [
    { hex: '#FFFFFF', name: 'White' }, { hex: '#EEF2FF', name: 'Mist' }, { hex: '#FFC83D', name: 'Sun' }, { hex: '#F07C7C', name: 'Coral' },
    { hex: '#3B5BFF', name: 'Brand' }, { hex: '#0F172A', name: 'Ink' },
  ],
  picture: { words: 'A quiet morning by the lake', text: readColour('#FFFFFF')!, x: 0.06, y: 0.08, w: 0.6, size: 0.07, align: 'left', layer: 'none', strength: 0.4 },
};

const between = (v: unknown, least: number, most: number) => typeof v === 'number' && v >= least && v <= most;
const isColour = (v: unknown): v is Colour => { const c = v as Colour | null; return !!c && typeof c === 'object' && between(c.l, 0, 1) && between(c.c, 0, 1) && between(c.h, 0, 360) && between(c.a, 0, 1); };
const isNamed = (v: unknown): v is Named => { const n = v as Named | null; return !!n && typeof n === 'object' && typeof n.hex === 'string' && /^#[0-9A-F]{6}$/.test(n.hex) && (n.name === undefined || (typeof n.name === 'string' && n.name.length <= 40)); };
export function isSettings(v: unknown): v is Settings {
  const s = v as Settings | null;
  if (!s || typeof s !== 'object' || !isColour(s.text) || !isColour(s.on)) return false;
  const g = s.goal, p = s.picture;
  return VIEWS.some((v) => v.id === s.view) && !!g && typeof g === 'object' && RULES.some((r) => r.id === g.rule) && LEVELS.some((l) => l.id === g.level)
    && Array.isArray(s.palette) && s.palette.length <= MAX_COLOURS && s.palette.every(isNamed)
    && !!p && typeof p === 'object' && typeof p.words === 'string' && p.words.length <= 200 && isColour(p.text) && between(p.x, 0, 1) && between(p.y, 0, 1) && between(p.w, 0.05, 1)
    && between(p.size, 0.01, 0.3) && (p.align === 'left' || p.align === 'center') && ['none', 'even', 'fade'].includes(p.layer) && between(p.strength, 0, 1);
}

/** Without its opacity, as #RRGGBB. */
export const plain = (c: Colour) => toHex({ ...c, a: 1 });
