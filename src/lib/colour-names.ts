// Plain English names for colours, for lists and for tokens.
import { rgbToLab } from '@/engine/color';

// Hues in OKLCH degrees, each up to the number given.
const HUES: [number, string][] = [
  [12, 'pink'], [38, 'red'], [78, 'orange'], [108, 'yellow'], [130, 'lime'], [160, 'green'], [212, 'teal'],
  [238, 'sky'], [272, 'blue'], [300, 'violet'], [330, 'purple'], [360, 'pink'],
];

const labOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [l, a, b] = rgbToLab([(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
  return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
};

/** The colour's family in one word: "blue", "brown", "grey". */
export function hueWord(hex: string): string {
  const { l, c, h } = labOf(hex);
  if (c < 0.018 || l < 0.18) return 'grey';
  if (h > 25 && h <= 105 && l < 0.62 && c < 0.14) return 'brown';
  const hue = HUES.find(([to]) => h <= to)![1];
  return hue === 'red' && l > 0.72 ? 'pink' : hue;
}

/** A plain English name for a colour, e.g. "Deep blue". */
export function describe(hex: string): string {
  const { l, c } = labOf(hex);
  if (l < 0.18) return 'Black';
  if (c < 0.018) return l > 0.96 ? 'White' : l > 0.82 ? 'Light grey' : l > 0.5 ? 'Grey' : 'Dark grey';
  const hue = hueWord(hex);
  const tone = l > 0.88 ? 'Pale' : l < 0.36 ? 'Deep' : l < 0.5 ? 'Dark' : c < 0.06 ? 'Soft' : l > 0.76 ? 'Light' : '';
  return tone ? `${tone} ${hue}` : hue[0].toUpperCase() + hue.slice(1);
}

/** Names for a whole palette; a repeated one gets a number, so each can be a token. */
export function nameAll(hexes: string[]): string[] {
  const seen = new Map<string, number>();
  return hexes.map((hex) => {
    const name = describe(hex);
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    return n > 1 ? `${name} ${n}` : name;
  });
}
