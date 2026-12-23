// What the page that turns CSS into Tailwind makes of a text. It comes with the first text somebody brings.
import { TAILWIND, nearestTailwind } from '../color-converter/nearest';
import { readColour, toHex } from '../color-converter/convert';
import { readGradient, type Found, type Problem } from './read-css';

export interface Converted extends Found { /** The color of Tailwind nearest to each hex, and how near. */ names: Record<string, { name: string; how: string }> }

/** Many colors of Tailwind are stronger than a hex can say. One that has the same hex is the same here. */
const nameOf = (hex: string) => {
  const twin = TAILWIND.find((t) => toHex(t.colour) === hex), { name, how } = nearestTailwind(readColour(hex)!);
  return twin ? { name: twin.name, how: 'The same' } : { name, how };
};
export function converted(text: string): Converted | Problem {
  const found = readGradient(text);
  return 'problem' in found ? found : { ...found, names: Object.fromEntries(found.gradient.stops.map(({ hex }) => [hex, nameOf(hex)])) };
}
