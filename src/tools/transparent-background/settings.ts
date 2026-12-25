// What is set in the tool: how the logo is to come out, which stays from one picture to the next, and what goes with one picture alone.
import type { Color, Spot, Wish } from './cut';
import type { Ask } from './desk';
import type { Kind } from './kind';
import type { Frame, Shape } from './shape';

export const COLORS = [{ id: 'own', label: 'As it is' }, { id: 'black', label: 'Black' }, { id: 'white', label: 'White' }, { id: 'one', label: 'Another' }] as const;
export const GROUNDS = [{ id: 'checks', label: 'Checks' }, { id: 'white', label: 'White' }, { id: 'black', label: 'Black' }, { id: 'one', label: 'Another' }] as const;
export const INSIDE = [{ id: 'auto', label: 'Automatic' }, { id: 'away', label: 'Take out' }, { id: 'stays', label: 'Keep' }] as const;
export const ROOMS = [0, 5, 10, 20], LONGS = [0, 2048, 1024, 512];

export interface Look extends Shape {
  color: (typeof COLORS)[number]['id'];
  /** Another color than black or white. */
  hex: string;
  /** What it stands on here. It is not in the file. */
  behind: (typeof GROUNDS)[number]['id'];
  behindHex: string;
}
export interface Mark extends Omit<Wish, 'ground'>, Pick<Ask, 'one' | 'lines' | 'shades'> {
  /** Which picture this is about. For any other it counts for nothing. */
  of: string;
  kind: Kind | null;
  ground: string | null;
  frame: Frame | null;
}
export interface Settings { look: Look; mark: Mark }

export const defaultLook = (): Look => ({ color: 'own', hex: '#2350A5', behind: 'checks', behindHex: '#F2939B', trim: true, room: 0, square: false, long: 0 });
export const markOf = (of: string): Mark => ({ of, kind: null, ground: null, reach: 50, inside: 'auto', shadow: true, one: null, lines: false, shades: null, spots: [], frame: null });
export const defaultSettings = (): Settings => ({ look: defaultLook(), mark: markOf('') });

const isHex = (v: unknown) => typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v), isShare = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 1, isBool = (v: unknown) => typeof v === 'boolean';
const isFrame = (f: Frame | null) => f === null || (!!f && [f.x, f.y, f.width, f.height].every(isShare) && f.width > 0 && f.height > 0);
export function isSettings(v: unknown): v is Settings {
  const { look: l, mark: m } = (v ?? {}) as Partial<Settings>;
  return !!l && !!m && COLORS.some((c) => c.id === l.color) && isHex(l.hex) && GROUNDS.some((g) => g.id === l.behind) && isHex(l.behindHex) && isBool(l.trim) && isBool(l.square) && ROOMS.includes(l.room) && LONGS.includes(l.long)
    && typeof m.of === 'string' && (m.kind === null || m.kind === 'logo' || m.kind === 'ink') && (m.ground === null || isHex(m.ground)) && typeof m.reach === 'number' && m.reach >= 0 && m.reach <= 100 && INSIDE.some((i) => i.id === m.inside)
    && isBool(m.shadow) && (m.one === null || isBool(m.one)) && isBool(m.lines) && (m.shades === null || isBool(m.shades)) && isFrame(m.frame as Frame | null)
    && Array.isArray(m.spots) && m.spots.length <= 500 && m.spots.every((s: Partial<Spot> | null) => !!s && isShare(s.x) && isShare(s.y) && isBool(s.away) && (s.near === undefined || isShare(s.near)));
}

export const rgb = (hex: string): Color => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Color;
export const hexOf = (c: Color) => `#${c.map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** What to ask for. In one color a white letter on a badge could not be told from the badge: unless something else is chosen, parts inside go then. */
export function askOf(m: Mark, as: Look['color'], hex: string): Ask {
  const color: Color | null = as === 'own' ? null : as === 'black' ? [0, 0, 0] : as === 'white' ? [255, 255, 255] : rgb(hex);
  const { x, y, width, height } = m.frame ?? { x: 0, y: 0, width: 1, height: 1 };
  return {
    kind: m.kind, ground: m.ground ? rgb(m.ground) : null, reach: m.reach, inside: m.inside === 'auto' && color ? 'away' : m.inside, shadow: m.shadow, one: m.one, lines: m.lines, shades: m.shades, frame: m.frame, color,
    // Places are kept for the whole picture. Those outside the frame do not count.
    spots: m.spots.map((s) => ({ ...s, x: (s.x - x) / width, y: (s.y - y) / height })).filter((s) => s.x >= 0 && s.x < 1 && s.y >= 0 && s.y < 1),
  };
}
