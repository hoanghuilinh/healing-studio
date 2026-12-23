// A section with slanted edges, cut by its own CSS: the angle is the same on every screen, so the cut gets higher as the page gets wider.
import type { Rule } from '../../lib/css-rule';
import { HEIGHT, type Divider } from './settings';

export type Edges = 'both' | 'top' | 'bottom';
export interface Slant {
  /** In degrees. */
  angle: number;
  edges: Edges;
  /** Up to the right, / and not \. */
  rises: boolean;
  /** With both edges: they lean the same way. */
  parallel: boolean;
  /** The sections around it have backgrounds of their own, which go on behind the corners that are cut off. */
  over: boolean;
  colour: string;
  before: string;
  after: string;
}
export const ANGLES = [1, 12] as const;
export const EDGES_OF: { id: Edges; label: string }[] = [{ id: 'both', label: 'Both edges' }, { id: 'top', label: 'Top' }, { id: 'bottom', label: 'Bottom' }];

/** How high the cut is, for a page `w` wide. */
export const cutAt = (angle: number, w: number) => Math.tan((angle * Math.PI) / 180) * w;
const bottomRises = (s: Slant) => (s.edges === 'both' && !s.parallel ? !s.rises : s.rises);

/** The four corners of the section, in px, as they are drawn. */
export function corners(s: Slant, w: number, top: number, bottom: number): [number, number][] {
  const cut = cutAt(s.angle, w), up = s.edges === 'bottom' ? 0 : cut, down = s.edges === 'top' ? 0 : cut, b = bottomRises(s);
  return [[0, top + (s.rises ? up : 0)], [w, top + (s.rises ? 0 : up)], [w, bottom - (b ? down : 0)], [0, bottom - (b ? 0 : down)]];
}

export function slantRule(s: Slant): Rule {
  const up = s.edges !== 'bottom', down = s.edges !== 'top', side = s.edges === 'both' ? 'block' : s.edges, b = bottomRises(s), low = 'calc(100% - var(--cut))';
  const polygon = [`0 ${up && s.rises ? 'var(--cut)' : '0'}`, `100% ${up && !s.rises ? 'var(--cut)' : '0'}`, `100% ${down && b ? low : '100%'}`, `0 ${down && !b ? low : '100%'}`];
  return {
    set: [
      `/* ${s.angle}deg on every screen: tan(${s.angle}deg) * 100vw */\n  --cut: ${Math.round(cutAt(s.angle, 1) * 1e4) / 100}vw`,
      `clip-path: polygon(${polygon.join(', ')})`,
      `/* Your own space, and as much again as is cut off. */\n  padding-${side}: calc(4rem + var(--cut))`,
      ...(s.over ? [`/* The sections around it go on behind the cut corners. */\n  margin-${side}: calc(-1 * var(--cut))`, ...(down ? ['position: relative', 'z-index: 1'] : [])] : []),
      `background: ${s.colour}`,
    ],
    when: [],
  };
}

/** The nearest divider of the tool: one edge, as high as this one is on a page 1440px wide. */
export const asDivider = (s: Slant): Partial<Divider> => ({
  edge: 'slant', count: 1, uneven: 0, layers: 1, seed: 1, moves: false, clear: false,
  height: Math.min(HEIGHT[1], Math.max(HEIGHT[0], Math.round(cutAt(s.angle, 1440)))),
  hangs: s.edges === 'bottom', mirror: !s.rises, above: s.edges === 'bottom' ? s.colour : s.before, below: s.edges === 'bottom' ? s.after : s.colour,
});
