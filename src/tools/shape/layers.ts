// What a divider and a picture of many layers are made of: lines and their colors. The preview, the files
// and the code are all drawn from these.
import { along, mixed } from '../../lib/blend';
import { moved } from './path';
import { sizeOf, type Divider, type Picture } from './settings';
import { linesOf, twice, under } from './wave';

/** `opacity`: together, see-through layers add up to the same even steps as solid ones. */
export interface Layer { d: string; colour: string; opacity: number }

/* ---------- between two sections ---------- */

/** The page a divider is drawn for. Narrower ones get it smaller. */
export const WIDTH = 1440;
export const canMove = (d: Divider) => d.edge !== 'slant';
export const isMoving = (d: Divider) => d.moves && canMove(d);
/** How high it is on a screen `w` wide, in px. */
export const LEAST = 0.4;
export const heightAt = (d: Divider, w: number) => Math.min(d.height, Math.max(d.height * LEAST, (d.height * w) / WIDTH));
/** What the shape is made of, and what it reaches into. */
export const inkOf = (d: Divider) => (d.hangs ? d.above : d.below), groundOf = (d: Divider) => (d.hangs ? d.below : d.above);
/** A color of its own for the layer furthest behind. The front one is always of the section it belongs to. */
export const behindOf = (d: Divider) => (d.layers > 1 ? d.behind : undefined);

/** The layers, the one behind first. `long`: two pages of each, for one that moves. `more`: they go on that far into the section they belong to, the front one furthest, as edges on one line would show. */
export function dividerLayers(d: Divider, long = false, more = 0): Layer[] {
  const own = behindOf(d);
  return linesOf(d, WIDTH, d.height).map((line, i) => ({
    d: under(long ? twice(line, WIDTH) : line, d.height, d.hangs, (more * (i + 1)) / d.layers),
    ...(own ? { colour: mixed(own, inkOf(d), i / (d.layers - 1)), opacity: 1 } : d.clear ? { colour: inkOf(d), opacity: 1 / (d.layers - i) } : { colour: mixed(groundOf(d), inkOf(d), (i + 1) / d.layers), opacity: 1 }),
  }));
}
/** Each layer goes on that much further than the one behind it: where two of them end on one line in the middle of a pixel, all their colors show there. */
export const MORE = 6;
/** Seconds for one pass: what is nearer goes faster. */
export const passOf = (d: Divider, i: number) => Math.round(d.seconds * (1 + 0.5 * (d.layers - 1 - i)) * 10) / 10;

/* ---------- a picture of many layers ---------- */

/** `more`: they go on past the edge of the picture, where that edge may lie between two pixels. */
export function pictureLayers(p: Picture, more = 0): Layer[] {
  const { w, h } = sizeOf(p), area = h * p.share, tall = area * p.tall, n = p.layers, step = (area - tall) / n;
  return linesOf(p, w, area, step * (n - 1), step).map((line, i): Layer => ({
    d: under(moved(line, ([x, y]) => [x, y + h - area]), h, p.hangs, more * (i + 1)), colour: along(p.colours, (i + 1) / n), opacity: 1,
  }));
}
