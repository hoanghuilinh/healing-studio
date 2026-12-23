// A button with a gradient, and what happens to it under the pointer.
import { hexToLab, hexToRgb } from '../../engine/color';
import { inOrder, shown, turned, type Gradient } from './gradient';
import { WORDS, bestWords } from './look';
import { classOf, sheetOf, twice, type Rule } from './rules';

export type Hover = 'slide' | 'deepen' | 'glow';
export const HOVERS: { id: Hover; label: string; note: string }[] = [
  { id: 'slide', label: 'Slide', note: 'The colors change places: the gradient is twice as wide as the button, and moves along.' },
  { id: 'deepen', label: 'Deepen', note: 'A darker one fades in over it, or a paler one where the words are dark. They read even better then.' },
  { id: 'glow', label: 'Glow', note: 'A shadow in its own colors, the first on the left and the last on the right.' },
];
export interface Button { g: Gradient; hover: Hover; radius: number }

/** There and back again, across twice the width. */
const wide = (g: Gradient): Gradient => {
  const half = (s: Gradient['stops'], from: number) => s.map((x) => ({ ...x, at: from + x.at / 2 }));
  return { ...g, angle: 90, stops: [...half(inOrder(g.stops), 0), ...half(turned(g), 50).slice(1)] };
};
/** The same one further away from its words: darker under white ones, paler under dark ones. */
const deeper = (g: Gradient): Gradient => {
  const white = bestWords(g).colour === WORDS.white;
  return { ...g, stops: g.stops.map((s) => { const [l, a, b] = hexToLab(s.hex); return { ...s, hex: shown(white ? l * 0.84 : l + (1 - l) * 0.45, a, b) }; }) };
};
const glow = (hex: string, x: number) => `${x}px 8px 24px -8px rgb(${hexToRgb(hex).map((v) => Math.round(v * 255)).join(' ')} / 80%)`;

/** `over`: how the state under the pointer is written. The sample on the page shows it on a button of its own. */
function rulesOf({ g, hover, radius }: Button, today: boolean, over = ':hover'): Rule[] {
  const all = inOrder(g.stops), pointer = over === ':hover' ? '(hover: hover)' : undefined;
  const base = ['display: inline-block', 'padding: 0.75em 1.5em', 'border: 1px solid transparent', `border-radius: ${radius}px`, `color: ${bestWords(g).colour.toLowerCase()}`, 'font: inherit', 'font-weight: 600', 'text-align: center', 'text-decoration: none', 'cursor: pointer'];
  const own: Record<Hover, Rule[]> = {
    slide: [
      { set: [...base, ...twice(wide(g), today, (i) => `background: ${i} 0 0 / 200% 100% border-box`), 'transition: background-position 0.4s'] },
      { of: `&${over}`, media: pointer, set: ['background-position: 100% 0'] },
      { media: '(prefers-reduced-motion: reduce)', set: ['transition: none'] },
    ],
    deepen: [
      { set: ['position: relative', 'isolation: isolate', ...base, ...twice(g, today, (i) => `background: ${i} border-box`)] },
      { of: '&::before', set: ['content: ""', 'position: absolute', 'inset: -1px', 'z-index: -1', 'border-radius: inherit', ...twice(deeper(g), today, (i) => `background: ${i}`), 'opacity: 0', 'transition: opacity 0.3s'] },
      { of: `&${over}::before`, media: pointer, set: ['opacity: 1'] },
    ],
    glow: [
      { set: [...base, ...twice(g, today, (i) => `background: ${i} border-box`), 'transition: box-shadow 0.3s'] },
      { of: `&${over}`, media: pointer, set: [`box-shadow: ${glow(all[0].hex, -8)}, ${glow(all[all.length - 1].hex, 8)}`] },
    ],
  };
  return [...own[hover], { of: '&:active', set: ['scale: 0.98'] }, { of: '&:focus-visible', set: ['outline-offset: 3px'] }, { of: '&:disabled', set: ['opacity: 0.5', 'pointer-events: none'] }];
}

export const BUTTON = 'gradient-button';
export const buttonCss = (b: Button, over?: string, name = BUTTON) => sheetOf(name, rulesOf(b, false, over));
export const buttonTailwind = (b: Button) => classOf(BUTTON, rulesOf(b, true));
