// How wide words are in the font of the page, where nothing can measure them: on a finished page, before it is in a browser.
import type { Pen } from '../../lib/lines';

/** Inter from the space to the tilde, two digits for each letter, in hundredths of its size (99 for the two that are wider). Measured in a browser; e2e/qr-pages.spec.ts measures it again. */
export const WIDTHS = {
  400: '2829476364986430363650662946293663416162655962576262293066666651976965737260597574275767579075766476646465746999686863363636474632566157615837615924245524885960616138533359568255565543334366',
  600: '2532526465996633373754673247323866426264676164586464323367676754997366747261597575285870579276776577656566747399727165373837484735576258625939636126265726906161626240553561598457595745364567',
} as const;
/** An accent takes no room of its own. Letters of other scripts are taken for as wide as most, those of East Asia for squares. */
const wide = (letter: string, weight: keyof typeof WIDTHS) => {
  const code = letter.codePointAt(0)!, at = 2 * (code - 32);
  return /\p{M}/u.test(letter) ? 0 : code < 127 ? Number(WIDTHS[weight].slice(at, at + 2)) / 100 : code > 0x2e7f ? 1 : 0.6;
};

/** Measures like a canvas, near enough to know how large words can be and where their lines break. */
export function pagePen(): Pen {
  let weight: keyof typeof WIDTHS = 400, px = 10, mono = false;
  return {
    set font(font: string) { weight = font.startsWith('6') ? 600 : 400; px = parseFloat(font.slice(4)); mono = font.includes('monospace'); },
    measureText: (text) => ({ width: px * [...text.normalize('NFD')].reduce((sum, letter) => sum + (mono ? 0.6 : wide(letter, weight)), 0) }),
  };
}
