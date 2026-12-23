// Colors between others.
import { hexToLab, labToHex, type Lab } from '../../engine/color';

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
