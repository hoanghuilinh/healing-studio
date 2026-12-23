// How a gradient is put to use on a page, as styles: for the preview of the tool and for the pages about it.
import type { CSSProperties } from 'react';
import { PAGE, type Frame } from './code';
import { worst, type Gradient } from './gradient';

/** White and near-black, for words. */
export const WORDS = { white: '#FFFFFF', dark: '#17141F' };
/** The one that reads better on it, with its lowest contrast. */
export function bestWords(g: Gradient): { white: number; dark: number; colour: string } {
  const [white, dark] = [worst(g, WORDS.white), worst(g, WORDS.dark)];
  return { white, dark, colour: white >= dark ? WORDS.white : WORDS.dark };
}
/** Contrast with the page that words of this gradient stand on. */
export const onPages = (g: Gradient) => ({ light: worst(g, PAGE.light, PAGE.light), dark: worst(g, PAGE.dark, PAGE.dark) });

export const textStyle = (image: string): CSSProperties => ({ backgroundImage: image, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' });

/** `ring` is for an element of its own over the box, where what is behind shows inside the border. */
export function borderStyle(image: string, frame: Frame, inside: string): { box: CSSProperties; ring?: CSSProperties } {
  const round = { borderRadius: frame.radius };
  if (!frame.hollow) return { box: { ...round, border: `${frame.line}px solid transparent`, background: `linear-gradient(${inside}, ${inside}) padding-box, ${image} border-box` } };
  const all = 'linear-gradient(#000 0 0)';
  return { box: round, ring: { padding: frame.line, backgroundImage: image, WebkitMask: `${all} content-box, ${all}`, WebkitMaskComposite: 'xor', mask: `${all} content-box exclude, ${all}` } };
}
