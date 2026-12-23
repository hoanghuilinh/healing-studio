// What is behind a code without a background, as a scanner sees it: how light it is, and how busy.
import { lightness } from './drawing';

export interface Behind {
  /** How light its darkest tenth is, and its lightest: 0 to 1. */
  dark: number;
  light: number;
  /** How much it changes within three squares, in half of its places: a pattern as fine as the squares looks like squares. */
  busy: number;
}
/** Something of one color. */
export const evenly = (hex: string): Behind => ({ dark: lightness(hex), light: lightness(hex), busy: 0 });

/** How many pixels of a picture `seenIn` looks at for one square, and in how many squares it looks for a change. */
export const PER = 2, NEAR = 3;
/** The part of a picture where the code goes, as its pixels: `side` of them on each side. */
export function seenIn(pixels: ArrayLike<number>, side: number): Behind {
  const all = Array.from({ length: side * side }, (_, i) => (0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2]) / 255), step = PER * NEAR, changes: number[] = [];
  for (let y = 0; y + step <= side; y += step) for (let x = 0; x + step <= side; x += step) {
    const near = Array.from({ length: step * step }, (_, i) => all[(y + Math.floor(i / step)) * side + x + (i % step)]);
    changes.push(Math.max(...near) - Math.min(...near));
  }
  const at = (list: number[], part: number) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * part)];
  return { busy: at(changes, 0.5), dark: at(all, 0.1), light: at(all, 0.9) };
}

/** Where a page shows a code on something: how wide that is for its height, and how much of the height the code takes. */
export const STAGE = 1.5, PART = 0.84;
/** Ready grounds to try one on, as CSS (lengths by the height of the place), and what `seenIn` says of the part behind the code: a test looks again. */
export const READY: { id: string; label: string; ground: string; seen: Behind }[] = [
  { id: 'blend', label: 'A gradient', ground: 'linear-gradient(135deg, #FDE68A, #FBCFE8, #BFDBFE)', seen: { dark: 0.86, light: 0.88, busy: 0 } },
  { id: 'photo', label: 'A photo', ground: 'url(/tools/sample-landscape.svg) center / cover', seen: { dark: 0.35, light: 0.74, busy: 0.09 } },
  { id: 'paper', label: 'Brown paper', ground: '#D9B98C', seen: evenly('#D9B98C') },
  { id: 'pattern', label: 'A pattern', ground: 'repeating-linear-gradient(45deg, #111827 0 3.75cqh, #F59E0B 0 7.5cqh, #DC2626 0 11.25cqh)', seen: { dark: 0.09, light: 0.65, busy: 0.56 } },
  { id: 'dark', label: 'Something dark', ground: '#111827', seen: evenly('#111827') },
];

/** What is left of it with a veil above: that much of it covered with this color. */
export const veiled = ({ dark, light, busy }: Behind, hex: string, much: number): Behind => ({ dark: lightness(hex) * much + dark * (1 - much), light: lightness(hex) * much + light * (1 - much), busy: busy * (1 - much) });
/**
 * How well dark squares stand out from it: 0 as well as from white, 1 some scanners miss them, 2 most do. Fitted to what
 * six scanners read on 47 grounds (paper, photos, patterns, with and without a veil): on those with a 0 at least 91 of
 * 100 pictures that they read on white, on those with a 2 at most 50.
 */
export function hardOn({ dark, light, busy }: Behind, ink: number): 0 | 1 | 2 {
  const apart = dark - ink, uneven = light - dark;
  return apart < 0.2 || busy > apart * 0.5 || uneven > apart ? 2 : apart < 0.3 || busy > apart * 0.35 || uneven > apart * 0.7 ? 1 : 0;
}
