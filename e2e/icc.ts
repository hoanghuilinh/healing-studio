// A color profile made here: three lights, as X, Y and Z under the light that profiles count in, and how bright their numbers get.

/** The lights of Display P3, the colors of a phone, and those of sRGB. */
export const P3 = [[0.51512, 0.2412, -0.00105], [0.29198, 0.69225, 0.04189], [0.1571, 0.06657, 0.78407]], SRGB = [[0.43607, 0.22249, 0.01392], [0.38515, 0.71687, 0.09708], [0.14307, 0.06061, 0.7141]];
const n4 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], part = (n: number) => n4(Math.round(n * 65536)), word = (s: string) => [...s].map((c) => c.charCodeAt(0));
const words = (s: string) => [...word('mluc'), ...n4(0), ...n4(1), ...n4(12), ...word('enUS'), ...n4(s.length * 2), ...n4(28), ...[...s].flatMap((c) => [0, c.charCodeAt(0)])], light = (xyz: number[]) => [...word('XYZ '), ...n4(0), ...xyz.flatMap(part)];
/** How bright: as sRGB says it, as a power, or as a list from 0 to 65,535. */
export type Bright = 'srgb' | number | number[];
export function profile(lights = P3, bright: Bright = 'srgb'): Uint8Array {
  const curve = bright === 'srgb' ? [...word('para'), ...n4(0), 0, 3, 0, 0, ...[2.4, 1 / 1.055, 0.055 / 1.055, 1 / 12.92, 0.04045].flatMap(part)]
    : [...word('curv'), ...n4(0), ...(typeof bright === 'number' ? [...n4(1), ...n4(Math.round(bright * 256)).slice(2)] : [...n4(bright.length), ...bright.flatMap((n) => n4(n).slice(2))])];
  const tags: [string, number[]][] = [['desc', words('Test')], ['cprt', words('Public domain')], ['wtpt', light([0.9642, 1, 0.8249])], ['rXYZ', light(lights[0])], ['gXYZ', light(lights[1])], ['bXYZ', light(lights[2])], ['rTRC', curve]];
  const head = 132 + 12 * 9, at = new Map<string, number>(), body: number[] = [];
  for (const [name, d] of tags) { at.set(name, head + body.length); body.push(...d, ...Array.from({ length: -d.length & 3 }, () => 0)); }
  const table = [...tags, ['gTRC', curve] as const, ['bTRC', curve] as const].flatMap(([name, d]) => [...word(name), ...n4(at.get(name) ?? at.get('rTRC')!), ...n4(d.length)]);
  const front = [...n4(head + body.length), ...n4(0), 4, 0x30, 0, 0, ...word('mntrRGB XYZ '), 0x07, 0xea, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, ...word('acsp'), ...Array.from({ length: 28 }, () => 0), ...part(0.9642), ...part(1), ...part(0.8249), ...Array.from({ length: 48 }, () => 0)];
  return Uint8Array.from([...front, ...n4(9), ...table, ...body]);
}
