// What may keep a scanner from reading a code. The limits are measured: six free readers (ZXing, jsQR, ZBar, WeChat's
// and the two of OpenCV) on thousands of pictures made to look like photos: turned, blurred, noisy, badly lit.
import { mixed } from '../../lib/blend';
import { SAFE, inksOf, lightness, sideOf, type Drawing, type Drawn } from './drawing';
import { SHARE, type Settings, type Shape } from './settings';

export interface Finding {
  id: 'colours' | 'ground' | 'veil' | 'inverted' | 'marks' | 'small' | 'middle' | 'margin' | 'long';
  /** 1: some scanners miss it. 2: most do. */
  grade: 1 | 2;
  says: string;
  /** What to press, and what it changes. */
  fix?: { label: string; set: Partial<Settings> };
}

/** How far apart ground and squares have to be, and how light the ground, from 0 to 1. Nothing is lost up to the first number, most of it at the second. */
export const APART = [0.4, 0.26] as const, GROUND = [0.6, 0.45] as const;
/** The color, only as dark as it has to be (or as light). */
export function until(hex: string, to: '#000000' | '#FFFFFF', enough: (hex: string) => boolean): string {
  for (let t = 0; t < 1; t += 0.02) { const c = mixed(hex, to, t); if (enough(c)) return c; }
  return to;
}
/** Squares by themselves that fill less of their place are too small. */
export const FULL = 0.44;
/** How much of its place a square by itself fills when it is as large as that: less when it is round, or a diamond or a star. */
const filled = ({ body, round }: Shape) => (body === 'diamond' ? 0.5 : body === 'star' ? 0.444 : 1 - (1 - Math.PI / 4) * round * round);
export const worse = (v: number, [some, most]: readonly [number, number]) => (v < most ? 2 : v < some ? 1 : 0);

export function findingsOf(d: Drawn & Pick<Drawing, 'cost'>, set: Settings): Finding[] {
  const found: Finding[] = [], { size } = d.code, inks = [...inksOf(set), ...(set.marks ? [set.marks] : [])].map(lightness);
  const lightest = Math.max(...inks), darkest = Math.min(...inks);
  // Without a ground of its own it is taken for one on white, unless it is light itself.
  const ground = set.clear ? (darkest > 0.6 ? 0 : 1) : lightness(set.ground);

  if (ground < (lightest + darkest) / 2) {
    found.push({ id: 'inverted', grade: 2, says: 'It is light on dark. Half of the scanners we tried only read dark on light.', fix: { label: set.clear ? 'Make it dark' : 'Swap the colors', set: set.clear ? darker(set, 0.3) : { ink: set.ground, second: undefined, marks: undefined, ground: set.ink } } });
  } else {
    const low = worse(ground, GROUND), near = worse(ground - lightest, APART);
    if (low) found.push({ id: 'ground', grade: low, says: 'The background is dark for a scanner.', fix: { label: 'Lighten it', set: { ground: until(set.ground, '#FFFFFF', (c) => lightness(c) >= 0.72) } } });
    if (near) found.push({ id: 'colours', grade: near, says: `The ${set.marks && lightness(set.marks) === lightest ? 'corner marks are' : set.second ? 'lighter end of the gradient is' : 'squares are'} too pale for the background.`, fix: { label: 'Darken', set: darker(set, Math.max(0.72, ground) - APART[0] - 0.03) } });
  }
  if (d.space && d.cost > SAFE) {
    found.push({ id: 'middle', grade: d.cost > 0.9 ? 2 : 1, says: d.cost > 1 ? 'The middle hides more than the code can repair.' : 'The middle hides much of what the code can repair.', fix: set.repair && set.repair !== 'H' ? { label: 'Repair more', set: { repair: undefined } } : { label: 'Make it smaller', set: { share: Math.max(SHARE[0], set.share - 0.06) } } });
  }
  if (['circle', 'leaf', 'drop', 'tip'].includes(set.frame)) found.push({ id: 'marks', grade: 1, says: 'Three of the six scanners we tried often miss corner marks of this shape.', fix: { label: 'Rounded squares', set: { frame: 'soft', middle: 'soft' } } });
  if (set.margin < 2) found.push({ id: 'margin', grade: 1, says: 'There is almost no room around it. On something dark, most scanners do not find it.', fix: { label: 'Leave room', set: { margin: 4 } } });
  // Rows and columns touch in one direction, and only some of their squares are by themselves.
  if (['rows', 'columns'].includes(set.body) ? set.size < 0.7 : !['joined', 'liquid'].includes(set.body) && filled(set) * set.size ** 2 < FULL) {
    found.push({ id: 'small', grade: 1, says: 'There is a lot of space between the squares. From far away they fade.', fix: { label: 'Fill more', set: { size: Math.max(0.8, Math.ceil(Math.sqrt(0.5 / filled(set)) * 50) / 50) } } });
  }
  if (size > 73) found.push({ id: 'long', grade: 1, says: `That is a lot of text: ${size} squares across. Shorten it, or print it large.` });
  return found.sort((a, b) => b.grade - a.grade);
}
/** Every color of the squares at most so light. */
function darker({ ink, second, marks }: Settings, most: number): Partial<Settings> {
  const dark = (hex: string) => until(hex, '#000000', (c) => lightness(c) <= most);
  return { ink: dark(ink), ...(second && { second: dark(second) }), ...(marks && { marks: dark(marks) }) };
}

/**
 * How wide to print it, margin and all, in centimetres, rounded up: a tenth of the way it is read from, more when its
 * squares are smaller than those of a short link, and never so small that ink runs them together.
 */
export function printed({ code: { size } }: { code: { size: number } }, set: { margin: number }, metres: number): number {
  const wide = Math.max(2, size * 0.05, (metres * 10 * size) / 25), whole = (wide * (size + set.margin * 2)) / size;
  const step = whole < 10 ? 0.5 : whole < 100 ? 1 : 10;
  return Math.ceil(whole / step - 1e-6) * step;
}
/** The other way round: how far away it is read, in metres, when it is so many centimetres wide with the room around it. */
export const readsFrom = (d: Drawn, set: Settings, cm: number) => Math.round((cm / sideOf(d, set)) * 25) / 10;
