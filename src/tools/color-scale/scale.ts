// A colour in eleven steps, 50 to 950. Every step is solved for a contrast ratio against white,
// so the same step of any hue reads equally well.
import { contrast, hexToLab, labToHex, labToLinear, type Lab } from '@/engine/color';

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Step = (typeof STEPS)[number];
export const MAX_SCALES = 6;

/** Contrast with white. 500 passes 3:1 (large text, icons), 600 passes 4.5:1 also on step 50, 700 passes 7:1. */
export const TARGET: Record<Step, number> = { 50: 1.06, 100: 1.14, 200: 1.32, 300: 1.65, 400: 2.3, 500: 3.2, 600: 4.9, 700: 7.1, 800: 9.5, 900: 12, 950: 15.5 };

/** How colourful each step is, next to the strongest: pale tints and near blacks hold less colour. */
const CHROMA: Record<Step, number> = { 50: 0.07, 100: 0.14, 200: 0.27, 300: 0.46, 400: 0.72, 500: 0.92, 600: 1, 700: 0.95, 800: 0.8, 900: 0.62, 950: 0.4 };

export interface Shade {
  step: Step;
  hex: string;
  /** The colour the scale was made from, kept as it is. */
  own?: boolean;
}

const inGamut = (lab: Lab) => labToLinear(lab).every((v) => v > -0.0005 && v < 1.0005);

/** The hex at a lightness and hue, with as much of the chroma as a screen can show. */
function shade(l: number, c: number, h: number): string {
  const at = (k: number): Lab => [l, k * Math.cos(h), k * Math.sin(h)];
  if (inGamut(at(c))) return labToHex(at(c));
  let lo = 0, hi = c;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(at(mid))) lo = mid; else hi = mid;
  }
  return labToHex(at(lo));
}

/** The lightest colour of this hue and chroma whose contrast with white is at least `ratio`. */
function solve(ratio: number, c: number, h: number): string {
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (contrast(shade(mid, c, h), '#FFFFFF') >= ratio) lo = mid; else hi = mid;
  }
  return shade(lo, c, h);
}

/** The step whose contrast is nearest to the colour's own (as a ratio: 2 to 3 is as far as 4 to 6). */
export function stepOf(hex: string): Step {
  const own = Math.log(contrast(hex, '#FFFFFF'));
  return STEPS.reduce((best, s) => (Math.abs(Math.log(TARGET[s]) - own) < Math.abs(Math.log(TARGET[best]) - own) ? s : best));
}

/** The last ones made. Every step is a search, four of the six scales of a palette never change, and a design kit asks for all of them several times over. */
const made = new Map<string, readonly Shade[]>();

/** Eleven steps of a colour. With `keep`, the colour itself takes the step nearest to it. */
export function makeScale(hex: string, keep: boolean): readonly Shade[] {
  const key = `${hex} ${keep}`, known = made.get(key);
  if (known) return known;
  const [, a, b] = hexToLab(hex);
  const h = Math.atan2(b, a);
  const home = stepOf(hex);
  // A pale or very dark colour says little about how strong the middle should be: do not blow it up too far.
  const peak = Math.hypot(a, b) / Math.max(0.4, CHROMA[home]);
  const shades = STEPS.map((step): Shade => (keep && step === home ? { step, hex, own: true } : { step, hex: solve(TARGET[step], peak * CHROMA[step], h) }));
  if (made.size === 50) made.clear();
  made.set(key, shades);
  return shades;
}

/** A grey with a hint of the colour's hue. */
export function greyFor(hex: string): string {
  const [, a, b] = hexToLab(hex);
  const c = Math.hypot(a, b), k = c > 0.02 ? 0.018 / c : 0;
  return labToHex([0.55, a * k, b * k]);
}

/** What WCAG allows at a contrast ratio. */
export function grade(ratio: number): { label: string; pass: boolean } {
  if (ratio >= 7) return { label: 'AAA', pass: true };
  if (ratio >= 4.5) return { label: 'AA', pass: true };
  if (ratio >= 3) return { label: 'Large text', pass: true };
  return { label: 'Not for text', pass: false };
}

/** Rounded down, so 4.496 never shows as a passing 4.5. */
export { ratioText } from '@/engine/color';
