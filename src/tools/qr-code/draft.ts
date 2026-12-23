// Settings as they are kept and shared, and a look at those that come from there.
import { toolKey } from '../../lib/storage';
import { LEVELS } from './encode';
import { CARDS, FRAMES, MARGIN, SHARE, SIZE, VEIL, type Card, type Settings } from './settings';
import { SIGNS } from './signs';
import { FIELDS, KINDS, LOCKS } from './words';

export const DRAFT_KEY = toolKey('qr-code', 'draft');

const HEX = /^#[\dA-F]{6}$/i, FIELD_IDS = Object.values(FIELDS).flat().map((f) => f.id);
const within = (v: unknown, [least, most]: readonly [number, number]) => typeof v === 'number' && v >= least && v <= most;
const oneOf = (list: readonly { id: string }[], v: unknown) => list.some((o) => o.id === v);
const isCard = (v: unknown) => {
  const c = v as Card, line = (t: unknown) => t === undefined || (typeof t === 'string' && t.length <= 400);
  return typeof c === 'object' && c !== null && oneOf(CARDS, c.size) && ['paper', 'ink', 'blend'].includes(c.paint) && line(c.title) && line(c.text) && typeof c.plain === 'boolean';
};
const hexOrNone = (v: unknown) => v === undefined || (typeof v === 'string' && HEX.test(v));
export function isSettings(v: unknown): v is Settings {
  const s = v as Settings;
  return typeof s === 'object' && s !== null && oneOf(KINDS, s.kind) && oneOf(LOCKS, s.lock) && typeof s.hidden === 'boolean' && (s.moment === undefined || typeof s.moment === 'boolean')
    && typeof s.words === 'object' && s.words !== null && Object.entries(s.words).every(([k, t]) => FIELD_IDS.includes(k) && typeof t === 'string' && t.length <= 4000)
    && ['joined', 'liquid', 'single', 'rows', 'columns', 'diamond', 'star'].includes(s.body) && within(s.round, [0, 1]) && within(s.size, SIZE) && FRAMES.includes(s.frame) && FRAMES.includes(s.middle)
    && typeof s.ink === 'string' && HEX.test(s.ink) && typeof s.ground === 'string' && HEX.test(s.ground) && hexOrNone(s.second) && hexOrNone(s.marks) && hexOrNone(s.badge)
    && (s.blend === 'linear' || s.blend === 'radial') && within(s.angle, [0, 360]) && typeof s.clear === 'boolean' && (s.veil === undefined || within(s.veil, VEIL)) && within(s.margin, MARGIN) && (s.repair === undefined || LEVELS.includes(s.repair))
    && (s.sign === 'none' || s.sign === 'own' || oneOf(SIGNS, s.sign)) && within(s.share, SHARE) && within(s.corners, [0, 1]) && (s.card === undefined || isCard(s.card));
}
