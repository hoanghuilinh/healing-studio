// A type scale: sizes that belong together, from one size and one ratio on a small screen and one
// of each on a large screen. Between the two screens every size grows evenly with the width.

/** One end: how wide the screen is, the size of running text there, and how much larger each size is than the one before. */
export interface Screen { width: number; base: number; ratio: number }

export interface Scale {
  small: Screen;
  large: Screen;
  /** Off: the sizes of the small screen everywhere. */
  fluid: boolean;
  /** What the sizes grow with: the screen, or the box the text is in. */
  by: 'screen' | 'container';
  /** How many sizes there are above and below that of running text. */
  up: number;
  down: number;
  /** Whole pixels at both ends, as a design file has them. */
  whole: boolean;
  /** Line height of running text, and of the largest size. */
  leading: number;
  tight: number;
  /** Letter spacing of the largest size, in em. */
  tracking: number;
}

export const LIMITS = {
  smallWidth: [280, 600], largeWidth: [700, 1920], base: [12, 28], ratio: [1.05, 1.7], up: [2, 10], down: [0, 3], leading: [1.2, 2], tight: [0.85, 1.5], tracking: [-0.06, 0],
} as const;

/** The names people know them by, from music. */
export const RATIOS = [
  { id: '1.067', ratio: 1.067, label: 'Minor second' }, { id: '1.125', ratio: 1.125, label: 'Major second' }, { id: '1.2', ratio: 1.2, label: 'Minor third' },
  { id: '1.25', ratio: 1.25, label: 'Major third' }, { id: '1.333', ratio: 1.333, label: 'Perfect fourth' }, { id: '1.414', ratio: 1.414, label: 'Augmented fourth' },
  { id: '1.5', ratio: 1.5, label: 'Perfect fifth' }, { id: '1.618', ratio: 1.618, label: 'Golden ratio' },
] as const;
export const ratioName = (ratio: number) => RATIOS.find((r) => Math.abs(r.ratio - ratio) < 0.0005)?.label ?? null;

/** Tailwind's names, which most people who write CSS know. */
const UP = ['lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl'], DOWN = ['sm', 'xs', '2xs'];
export const nameOf = (step: number) => (step === 0 ? 'base' : step > 0 ? UP[step - 1] : DOWN[-step - 1]);

export interface Step {
  /** 0 is running text, 1 the size above it, -1 the size below. */
  step: number;
  name: string;
  /** In px, on the small and on the large screen. */
  small: number;
  large: number;
  leading: number;
  /** In em. */
  tracking: number;
}

const round = (v: number, places: number) => Math.round(v * 10 ** places) / 10 ** places + 0; // + 0: never -0
const at = ({ base, ratio }: Screen, step: number, whole: boolean) => (whole ? Math.max(1, Math.round(base * ratio ** step)) : round(base * ratio ** step, 3));

/** Every size, the largest first. */
export function stepsOf(s: Scale): Step[] {
  const out: Step[] = [];
  for (let step = s.up; step >= -s.down; step--) {
    const small = at(s.small, step, s.whole), way = Math.max(0, step) / s.up;
    out.push({
      step, name: nameOf(step), small, large: s.fluid ? at(s.large, step, s.whole) : small,
      // Large text wants its lines and letters closer together, small text its letters a little apart.
      leading: round(s.leading + (s.tight - s.leading) * way, 2),
      tracking: round(step >= 0 ? s.tracking * way : (s.tracking * step) / 5, 4),
    });
  }
  return out;
}

/** The size of a step on a screen (or in a box) this wide. */
export function sizeAt(s: Pick<Scale, 'small' | 'large'>, step: Pick<Step, 'small' | 'large'>, width: number): number {
  const way = Math.min(1, Math.max(0, (width - s.small.width) / (s.large.width - s.small.width)));
  return step.small + (step.large - step.small) * way;
}

const ROOT = 16;
/** `root`: what 1rem is on the page. */
export const rem = (px: number, root = ROOT) => `${round(px / root, 4)}rem`;

/** One size that grows evenly from `small` px on a screen `from` wide to `large` px on one `to` wide, and stays put outside. */
export function clampOf(small: number, large: number, from: number, to: number, unit: 'vw' | 'cqi' = 'vw', root = ROOT): string {
  if (small === large || from === to) return rem(small, root);
  const slope = (large - small) / (to - from), start = small - slope * from;
  const grows = `${round(slope * 100, 4)}${unit}`;
  const middle = Math.abs(start) < 0.0005 ? grows : slope < 0 ? `${rem(start, root)} - ${grows.slice(1)}` : `${rem(start, root)} + ${grows}`;
  return `clamp(${rem(Math.min(small, large), root)}, ${middle}, ${rem(Math.max(small, large), root)})`;
}

export const sizeCss = (s: Scale, step: Step, root = ROOT) => clampOf(step.small, step.large, s.small.width, s.large.width, s.by === 'container' ? 'cqi' : 'vw', root);
export const pxText = (px: number) => `${round(px, 1)}`;

/* ---------- what each size is for ---------- */

export type Role = 'display' | 'h1' | 'h2' | 'h3' | 'h4' | 'lead' | 'body' | 'small' | 'caption';
/** Which size each kind of text takes: headings a good step apart where there are sizes enough. */
export function rolesOf(s: Pick<Scale, 'up' | 'down'>): Record<Role, number> {
  const { up } = s, h1 = Math.min(up, Math.max(up - 1, Math.min(up, 3)), 5);
  const h2 = Math.max(Math.min(up, 2), h1 - 2), h3 = Math.max(1, h2 - 1), h4 = Math.max(1, h3 - 1);
  return { display: up, h1, h2, h3, h4, lead: 1, body: 0, small: -Math.min(1, s.down), caption: -Math.min(2, s.down) };
}

/* ---------- things to watch ---------- */

export interface Advice { id: string; ok: boolean; title: string; text: string }

/** What a phone screen loses at its two sides. */
const MARGINS = 40;
/** As long as words get in the headings of most sites. */
export const LONG_WORD = 'Infrastructure';

/** `wordEm`: how wide the long word is in the font of the headings, in em. */
export function adviceOf(s: Scale, wordEm: number): Advice[] {
  const steps = stepsOf(s), name = (x: Step) => `text-${x.name}`, out: Advice[] = [];
  const wordIn = (x: Step) => Math.round(x.small * (wordEm + x.tracking * LONG_WORD.length));
  // Zoomed to 500%, the most a browser goes, a screen counts as so narrow that the text is at its small size.
  const stuck = steps.filter((x) => Math.max(x.small, x.large) > 2.5 * Math.min(x.small, x.large));
  if (s.fluid) out.push(stuck.length
    ? { id: 'zoom', ok: false, title: 'Zooming in does not help enough', text: `${list(stuck.map(name))} ${stuck.length > 1 ? 'grow' : 'grows'} to more than two and a half times ${stuck.length > 1 ? 'their' : 'its'} size on a small screen. Zoomed in as far as a browser goes, that text does not get twice as large, which WCAG 1.4.4 asks for. Bring the two ratios closer together.` }
    : { id: 'zoom', ok: true, title: 'People can zoom in', text: 'Every size gets at least twice as large when somebody zooms in, as WCAG 1.4.4 asks. Not every fluid scale does.' });
  const field = steps.find((x) => x.step === 0)!.small;
  out.push(field < 16
    ? { id: 'field', ok: false, title: 'An iPhone will zoom in on your fields', text: `Text is ${pxText(field)}px on a phone. Safari zooms in on a field with text under 16px and leaves the page that way: give your fields 16px or more there.` }
    : { id: 'field', ok: true, title: 'Fields stay put on an iPhone', text: 'Safari zooms in on a field with text under 16px. Yours has 16 or more.' });
  const last = steps[steps.length - 1], least = Math.min(last.small, last.large);
  out.push(least < 11.5
    ? { id: 'tiny', ok: false, title: 'The smallest text is too small', text: `${name(last)} is ${pxText(least)}px on ${last.small <= last.large ? 'a phone' : 'a large screen'}. Under 12px many people cannot read it: take a size away, or a smaller ratio.` }
    : { id: 'tiny', ok: true, title: 'The smallest text can be read', text: `${name(last)} never gets smaller than ${pxText(least)}px.` });
  const top = steps[0], room = s.small.width - MARGINS, wide = steps.filter((x) => x.step > 0 && wordIn(x) > room);
  out.push(wide.length
    ? { id: 'word', ok: false, title: 'A long word does not fit on a phone', text: `“${LONG_WORD}” in ${name(wide[0])} is ${wordIn(wide[0])}px wide, and a screen of ${s.small.width}px has room for ${room}. Keep ${list(wide.map(name))} for short words, or take a smaller ratio for small screens.` }
    : { id: 'word', ok: true, title: 'Long words fit on a phone', text: `Even in ${name(top)}, “${LONG_WORD}” is ${wordIn(top)}px wide, and there is room for ${room}.` });
  const near = steps.filter((x, i) => i < steps.length - 1 && x.small - steps[i + 1].small < 1.5);
  if (near.length) out.push({ id: 'near', ok: false, title: 'Some sizes look the same', text: `${list(near.map((x) => `${name(x)} and text-${nameOf(x.step - 1)}`))} are little more than a pixel apart on a phone. Nobody sees that: take a larger ratio.` });
  return out;
}
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
