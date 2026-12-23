// Gradients that move: how each of the ways is written.
import { PAGE, imagesOf } from './code';
import { modes } from '../../lib/dark-mode';
import { closed, isClosed, type Gradient } from './gradient';
import { classOf, sheetOf, twice, type Rule } from './rules';

export type Motion = 'drift' | 'flow' | 'turn' | 'border';
export const MOTIONS: { id: Motion; label: string; note: string }[] = [
  { id: 'drift', label: 'Back and forth', note: 'The gradient is three times as large as its box, and the view of it wanders from one corner to the other and back.' },
  { id: 'flow', label: 'Round and round', note: 'It ends in the color it starts with and moves on by exactly one round, so that nobody sees where it begins again.' },
  { id: 'turn', label: 'Turning', note: 'Its direction goes round like the hand of a clock.' },
  { id: 'border', label: 'Around a border', note: 'A gradient that goes round its middle, seen only where the border is.' },
];
/** Seconds for one round: slow, medium, fast. */
export const PACES: Record<Motion, [number, number, number]> = { drift: [20, 12, 6], flow: [16, 8, 4], turn: [20, 10, 5], border: [9, 5, 3] };

const NAME = 'moving-gradient', ANGLE = '--gradient-angle', INSIDE = '--moving-gradient-inside';
const angle = (from: number) => `@property ${ANGLE} {\n  syntax: "<angle>";\n  inherits: false;\n  initial-value: ${from}deg;\n}\n`;
const loop = (g: Gradient): Gradient => (isClosed(g) ? g : { ...g, stops: closed(g) });
/**
 * With the direction in a variable. A browser looks into such a line too late to fall back on another
 * one, so there is only the one that all of them know.
 */
const turning = (g: Gradient, today: boolean) => imagesOf({ ...g, angle: 7 })[today ? 'now' : 'any'].replace('7deg', `var(${ANGLE})`);

export interface Moving { g: Gradient; motion: Motion; seconds: number }
/** `always`: also where people ask for less motion. For the sample, once they press Play. */
function partsOf({ g, motion, seconds }: Moving, today: boolean, always = false): { rules: Rule[]; top: string; end: string } {
  const move = (how: string, to: string, top = '', set: string[] = []) => ({
    top, end: `@keyframes gradient-${motion} {\n  to { ${to}; }\n}\n`,
    rules: [{ set }, { media: always ? 'all' : '(prefers-reduced-motion: no-preference)', set: [`animation: gradient-${motion} ${seconds}s ${how}`] }],
  });
  if (motion === 'drift') return move('ease-in-out infinite alternate', 'background-position: 100% 100%', '', twice(g, today, (i) => `background: ${i} 0 0 / 300% 300%`));
  if (motion === 'flow') return move('linear infinite', 'background-position: -200% 0', '', twice(loop({ ...g, angle: 90 }), today, (i) => `background: ${i} 0 0 / 200% 100%`));
  if (motion === 'turn') return move('linear infinite', `${ANGLE}: ${g.angle + 360}deg`, angle(g.angle), [`background: ${turning(g, today)}`]);
  const inside = modes(...([PAGE.light, PAGE.dark].map((c) => [`${INSIDE.slice(2)}: ${c.toLowerCase()}`]) as [string[], string[]]));
  return move('linear infinite', `${ANGLE}: 360deg`, `${angle(0)}\n${inside}`, [
    'border: 2px solid transparent', 'border-radius: 16px',
    `background: linear-gradient(var(${INSIDE}), var(${INSIDE})) padding-box, ${turning(loop({ ...g, shape: 'conic', x: 50, y: 50 }), today)} border-box`,
  ]);
}
export const motionCss = (m: Moving, always?: boolean) => { const { rules, top, end } = partsOf(m, false, always); return sheetOf(NAME, rules, top, end); };
export const motionTailwind = (m: Moving) => { const { rules, top, end } = partsOf(m, true); return classOf(NAME, rules, top, end); };
