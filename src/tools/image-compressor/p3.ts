// The colors of a phone (Display P3) as a color profile. Some files name them by a number only, and a JPG has no other way to say so than a profile.

const four = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], word = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const kind = (is: string, ...inside: number[]) => [...word(is), ...four(0), ...inside], parts = (all: number[]) => all.flatMap((n) => four(Math.round(n * 65536)));
const text = (s: string) => kind('mluc', ...four(1), ...four(12), ...word('enUS'), ...four(s.length * 2), ...four(28), ...word(s).flatMap((c) => [0, c]));
/** The light that profiles count in, and its white. */
const WHITE = [0.9642, 1, 0.8249];

/** Made when it is needed: 500 bytes. The numbers are those of its three lights, and of how sRGB gets brighter. */
export function p3(): Uint8Array {
  const curve = kind('para', 0, 3, 0, 0, ...parts([2.4, 1 / 1.055, 0.055 / 1.055, 1 / 12.92, 0.04045]));
  const tags: [string, number[]][] = [
    ['desc', text('Display P3')], ['cprt', text('None')], ['wtpt', kind('XYZ ', ...parts(WHITE))],
    ['chad', kind('sf32', ...parts([1.04788, 0.02292, -0.0502, 0.02959, 0.99048, -0.01706, -0.00923, 0.01508, 0.75168]))],
    ['rXYZ', kind('XYZ ', ...parts([0.51512, 0.2412, -0.00105]))], ['gXYZ', kind('XYZ ', ...parts([0.29198, 0.69225, 0.04189]))], ['bXYZ', kind('XYZ ', ...parts([0.1571, 0.06657, 0.78407]))],
    ['rTRC', curve], ['gTRC', curve], ['bTRC', curve],
  ];
  const table: number[] = [], body: number[] = [], start = 132 + tags.length * 12;
  let at = 0;
  tags.forEach(([name, data], i) => {
    // The three curves are one.
    if (data !== tags[i - 1]?.[1]) { at = start + body.length; body.push(...data, ...Array<number>(-data.length & 3).fill(0)); }
    table.push(...word(name), ...four(at), ...four(data.length));
  });
  const out = new Uint8Array(start + body.length);
  out.set(four(out.length));
  out.set([4, 48, 0, 0, ...word('mntrRGB XYZ '), 7, 234, 0, 1, 0, 1], 8);
  out.set(word('acsp'), 36);
  out.set(parts(WHITE), 68);
  out.set([...four(tags.length), ...table, ...body], 128);
  return out;
}
