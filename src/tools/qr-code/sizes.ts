// How wide a code is printed for the place it is read from, and how much of it a camera gets from there. Widths are in centimetres and
// count the white room around it. They are said in inches as well: a page does not know which of the two somebody measures with.
import { sideOf, type Drawing } from './drawing';
import type { Settings } from './settings';

/** Across an upright phone: what its camera hands to a scanner, over a strip about as wide as it is far away. */
export const ACROSS = 1080;
/** So many of them for each square, and every reader we tried does well; or most of them do, for one held still in good light. Measured, see `PIXELS_READ`. */
export const WELL = 4.3, SOME = 2.5;
/** No closer than this does the camera of a phone see sharply. */
const SHARP = 0.15;

/** How many pixels a camera has for each square of a code so wide from so many metres away. */
export const pixelsEach = (d: Drawing, set: Settings, cm: number, metres: number) => ((cm / 100 / metres) * ACROSS) / sideOf(d, set);
/** In metres: from how far every reader does well, from how far some still do, and how near one may come until the picture ends before the code does. */
export function reachOf(d: Drawing, set: Settings, cm: number) {
  const one = pixelsEach(d, set, cm, 1);
  return { well: one / WELL, some: one / SOME, near: Math.max(SHARP, (cm / 100) * 1.3) };
}
/** As many pixels as a printer with 300 dots to the inch has for it, whole for each square. A larger one is stretched there, which keeps its edges. */
export const dotsFor = (side: number, cm: number) => side * Math.max(1, Math.min(Math.ceil(((cm / 2.54) * 300) / side), Math.floor(4096 / side)));

/** A link without what stands behind its ? for statistics only, put there by a campaign or an app. */
export const untagged = (link: string) => link.replace(/(?<=[?&])(?:utm_\w+|fbclid|gclid|gbraid|wbraid|msclkid|ttclid|igshid|igsh|mc_[ce]id)=[^&#]*(?:&|(?=#|$))/gi, '').replace(/[?&](?=#|$)/, '');

/** With the quarters that every font has. */
function quarters(v: number): string {
  const all = Math.round(v * 4), whole = Math.floor(all / 4);
  return `${whole || ''}${['', '\u00bc', '\u00bd', '\u00be'][all % 4]}` || '0';
}
const both = (one: string, other: string) => `${one} (${other})`;
/** "7.5 cm (3 in)": rounded up in both, as a little more never hurts. A number and its unit stay in one line. */
export function sayWide(cm: number): string {
  const inches = cm / 2.54, feet = inches / 12;
  return both(cm < 99.5 ? `${+cm.toFixed(1)}\u00a0cm` : `${+(cm / 100).toFixed(1)}\u00a0m`, inches < 11.9 ? `${quarters(Math.ceil(inches * 4 - 0.2) / 4)}\u00a0in` : inches < 46 ? `${Math.ceil(inches - 0.2)}\u00a0in` : `${feet < 9.9 ? quarters(Math.ceil(feet * 2 - 0.2) / 2) : Math.ceil(feet - 0.2)}\u00a0ft`);
}
/** "50 cm (20 in)". */
export function sayFar(metres: number): string {
  const feet = metres / 0.3048;
  return both(metres < 0.995 ? `${Math.round(metres * 100)}\u00a0cm` : `${+metres.toFixed(metres < 9.95 ? 1 : 0)}\u00a0m`, feet < 1.9 ? `${Math.round(feet * 12)}\u00a0in` : `${feet < 9.75 ? quarters(feet < 4.9 ? feet : Math.round(feet * 2) / 2) : Math.round(feet)}\u00a0ft`);
}

/** Pixels of the camera for a square: beyond ten a part of one says nothing. */
export const sayPixels = (each: number) => (each < 9.95 ? each.toFixed(1) : String(Math.round(each)));

/** The steps of the two sliders, in metres and in centimetres. */
export const FAR = [0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
export const WIDE = [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 600];
/** The step nearest to a value. */
export const stepOf = (steps: number[], v: number) => steps.reduce((best, s, i) => (Math.abs(Math.log(s / v)) < Math.abs(Math.log(steps[best] / v)) ? i : best), 0);
