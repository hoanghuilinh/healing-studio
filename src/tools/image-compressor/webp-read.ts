import { partsOf } from './notes';

/**
 * How coarse the steps are that a WebP was written in: 4 is the finest, 80 looks bad. Null for one that has lost nothing. The first few bits of
 * the picture say it (RFC 6386, 9.2 to 9.6), once for each of up to four kinds of places in it, and this is their mean.
 */
export function stepsOf(file: Uint8Array): number | null {
  const b = partsOf(file).find(({ type }) => type === 'VP8 ')?.data;
  if (!b || b.length < 40) return null;
  let at = 12, value = (b[10] << 8) | b[11], range = 255, many = 0;
  const bit = () => {
    const part = 1 + ((range - 1) >> 1), one = value >= part << 8;
    if (one) { range -= part; value -= part << 8; } else range = part;
    for (; range < 128; range <<= 1) { value <<= 1; if (++many === 8) { many = 0; value |= b[at++]; } }
    return +one;
  };
  const number = (bits: number) => { let v = 0; while (bits--) v = v * 2 + bit(); return v; }, signed = (bits: number) => { const v = number(bits); return bit() ? -v : v; }, maybe = (bits: number) => (bit() ? signed(bits) : 0);
  let places: number[] | null = null, whole = 0;
  number(2);
  if (bit()) {
    const map = bit();
    if (bit()) { whole = bit(); places = [0, 0, 0, 0].map(() => maybe(7)); for (let i = 0; i < 4; i++) maybe(6); }
    if (map) for (let i = 0; i < 3; i++) if (bit()) number(8);
  }
  number(10);
  if (bit() && bit()) for (let i = 0; i < 8; i++) maybe(6);
  number(2);
  const all = number(7), each = places?.map((p) => (whole ? p : all + p)) ?? [all];
  return each.reduce((x, y) => x + y) / each.length + 4;
}
