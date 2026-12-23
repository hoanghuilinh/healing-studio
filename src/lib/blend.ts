// Colors between others, and where a gradient begins and ends.
import { hexToLab, labToHex, type Lab } from '../engine/color';

/** The colour a part of the way from one to another, mixed in OKLab. */
export function mixed(a: string, b: string, t: number): string {
  const x = hexToLab(a), y = hexToLab(b);
  return labToHex(x.map((v, i) => v + (y[i] - v) * t) as Lab);
}
/** The colour a part of the way through a list of them. */
export function along(colours: string[], t: number): string {
  const at = t * (colours.length - 1), i = Math.min(colours.length - 2, Math.floor(at));
  return mixed(colours[i], colours[i + 1], at - i);
}
/** Five colours from one to another, a quarter apart: as even in SVG and on a canvas as mixed in OKLab. */
export const fiveOf = (a: string, b: string) => [0, 0.25, 0.5, 0.75, 1].map((t) => mixed(a, b, t));
/** Where a gradient at an angle of CSS begins and ends, in a square or in a box. */
export function lineAt(angle: number, w: number, h = w): [number, number, number, number] {
  const a = (angle * Math.PI) / 180, x = Math.sin(a), y = -Math.cos(a), half = (Math.abs(x) * w + Math.abs(y) * h) / 2;
  return [w / 2 - x * half, h / 2 - y * half, w / 2 + x * half, h / 2 + y * half];
}
