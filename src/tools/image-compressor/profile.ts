import { readHeif } from '../../lib/heic/read';
import { cleanWebp } from './clean';
import { joined, partsOf } from './notes';
import { p3 } from './p3';
import { chunksOf, unpacked } from './png-read';

// What the numbers of a picture mean. Every screen can show sRGB, and a canvas knows nothing else. Phones and Macs take stronger colors as well (Display P3), and
// say so in a profile. A picture that has some of them keeps its numbers, and its profile goes along. All others become sRGB: that is right in every program.

const says = (b: Uint8Array, word: string, at = 0) => [...word].every((c, i) => b[at + i] === c.charCodeAt(0));

/** The profile in a file, and the file without it: a browser then leaves the numbers as they are. Photos of an iPhone (HEIC) have to be opened for that. */
export async function profileIn(b: Uint8Array): Promise<{ icc: Uint8Array; bare?: Uint8Array } | null> {
  if (b[0] === 0xff && b[1] === 0xd8) {
    const parts: Uint8Array[] = [], bare = [b.subarray(0, 2)];
    let at = 2;
    while (at + 4 <= b.length && b[at] === 0xff && b[at + 1] !== 0xda) {
      const end = at + 2 + b[at + 2] * 256 + b[at + 3];
      if (b[at + 1] === 0xe2 && says(b, 'ICC_PROFILE\0', at + 4)) parts[b[at + 16]] = b.subarray(at + 18, end); else bare.push(b.subarray(at, end));
      at = end;
    }
    return parts.length ? { icc: joined(parts.filter(Boolean)), bare: joined([...bare, b.subarray(at)]) } : null;
  }
  const chunks = chunksOf(b);
  if (chunks) {
    const c = chunks.find(({ type }) => type === 'iCCP'), left: Uint8Array[] = [];
    // Numbers for well-known colors count for more than a profile.
    if (!c || chunks.some(({ type }) => type === 'cICP')) return null;
    let from = 0;
    // The others say it once more, in short: that counts when there is no profile.
    for (const { type, data } of chunks) if (/^(iCCP|gAMA|cHRM|sRGB)$/.test(type)) { const at = data.byteOffset - b.byteOffset; left.push(b.subarray(from, at - 8)); from = at + data.length + 4; }
    return { icc: await unpacked(c.data.subarray(c.data.indexOf(0) + 2)), bare: joined([...left, b.subarray(from)]) };
  }
  if (says(b, 'RIFF') && says(b, 'WEBP', 8)) {
    const icc = partsOf(b).find(({ type }) => type === 'ICCP')?.data;
    return icc ? { icc, bare: cleanWebp(b, true) } : null;
  }
  if (!says(b, 'ftyp', 4)) return null;
  const { icc: own, numbers, primaries, transfer } = readHeif(b), icc = own ?? (primaries === 12 && transfer === 13 ? p3() : null);
  if (!icc || !says(b, 'avi', 8)) return icc && { icc };
  // The box around it is called something that nobody looks for.
  const bare = asScreen(b, numbers);
  if (own) bare.set([102, 114, 101, 101], own.byteOffset - b.byteOffset - 8);
  return { icc, bare };
}
/** An AVIF that says its numbers are those of every screen (1 and 13), whatever they are: a browser then leaves them alone. `numbers`: where it says so. */
export function asScreen(b: Uint8Array, numbers?: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = Uint8Array.from(b);
  if (numbers) out.set([0, 1, 0, 13], numbers.byteOffset - b.byteOffset);
  return out;
}

type Color = [number, number, number];
/** What the numbers of a profile come to in sRGB. */
export interface Means {
  /** From 0 to 255: what lies beyond that, an ordinary screen cannot show. */
  (r: number, g: number, b: number): Color;
  /** The other way around: the numbers for a color of sRGB ("#FF8800"). */
  numbers: (hex: string) => string;
}
/** From the light that profiles count in to that of sRGB. */
const LIGHT = [[3.1338561, -1.6168667, -0.4906146], [-0.9787684, 1.9161415, 0.033454], [0.0719453, -0.2289914, 1.4052427]];
/** Null when a profile says what its colors are in another way than by three lights and how bright they get. */
export function meansOf(icc: Uint8Array): Means | null {
  try {
    const v = new DataView(icc.buffer, icc.byteOffset, icc.byteLength), tags = new Map<string, number>(), part = (at: number) => v.getInt32(at) / 65536;
    const tag = (name: string) => { const at = tags.get(name); if (!at) throw new Error(`No ${name}`); return at; };
    if (!says(icc, 'RGB XYZ ', 16)) return null;
    for (let i = 0, at = 132; i < Math.min(99, v.getUint32(128)); i++, at += 12) tags.set(String.fromCharCode(...icc.subarray(at, at + 4)), v.getUint32(at + 4));
    const lights = ['r', 'g', 'b'].map((c) => { const at = tag(`${c}XYZ`); return [0, 1, 2].map((i) => part(at + 8 + i * 4)); }), to = LIGHT.map((row) => lights.map((xyz) => row.reduce((n, k, i) => n + k * xyz[i], 0)));
    const curves = ['r', 'g', 'b'].map((c) => {
      const at = tag(`${c}TRC`), how = v.getUint16(at + 8), many = v.getUint32(at + 8);
      let bright: (x: number) => number;
      if (says(icc, 'para', at)) {
        const [g, a = 1, b = 0, c = 0, d = how ? -b / a : 0, e = 0, f = 0] = Array.from({ length: [1, 3, 4, 5, 7][how] }, (_, i) => part(at + 12 + i * 4));
        bright = how === 2 ? (x) => (x >= -b / a ? (a * x + b) ** g : 0) + c : (x) => (x >= d ? Math.max(0, a * x + b) ** g + e : how > 2 ? c * x + f : 0);
      } else if (!says(icc, 'curv', at)) throw new Error('No curve');
      else if (many < 2) { const g = many ? v.getUint16(at + 12) / 256 : 1; bright = (x) => x ** g; } else bright = (x) => { const p = x * (many - 1), i = Math.min(many - 2, Math.floor(p)), of = (n: number) => v.getUint16(at + 12 + n * 2) / 65535; return of(i) + (of(i + 1) - of(i)) * (p - i); };
      return Float64Array.from({ length: 256 }, (_, i) => bright(i / 255));
    });
    if ([...to.flat(), ...curves.flatMap((c) => [...c])].some((n) => !Number.isFinite(n))) return null;
    const volume = ([a, b, c]: number[][]) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), columns = [0, 1, 2].map((i) => to.map((row) => row[i]));
    return Object.assign((...n: Color) => {
      const bright = curves.map((c, i) => c[n[i]]);
      return to.map((row) => { const l = row[0] * bright[0] + row[1] * bright[1] + row[2] * bright[2], far = Math.abs(l); return Math.sign(l) * (far <= 0.0031308 ? 12.92 * far : 1.055 * far ** (1 / 2.4) - 0.055) * 255; }) as Color;
    }, {
      numbers: (hex: string) => {
        const light = [1, 3, 5].map((at) => { const x = parseInt(hex.slice(at, at + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
        return `#${curves.map((c, i) => { const l = volume(columns.map((v, k) => (k === i ? light : v))) / volume(columns); let n = 0; c.forEach((v, k) => { if (Math.abs(v - l) < Math.abs(c[n] - l)) n = k; }); return n.toString(16).padStart(2, '0'); }).join('')}`;
      },
    });
  } catch { return null; }
}
/** How far beyond sRGB a color lies, in its numbers. */
const beyond = (c: Color) => Math.max(...c.map((n) => Math.max(n - 255, -n)));
/** So far nobody sees it, and neither in so few of all pixels: of a photo that is 1,200 pixels wide, that is a spot of 20. */
const FAR = 5, FEW = 0.0005;
/** Whether a profile says what goes without saying: that its numbers are sRGB. Then the picture is the same without it. */
export const ordinary = (means: Means) => Array.from({ length: 125 }, (_, i) => [i % 5, Math.floor(i / 5) % 5, Math.floor(i / 25)].map((n) => Math.round(n * 63.75)) as Color).every((c) => means(...c).every((n, k) => Math.abs(Math.max(0, Math.min(255, n)) - c[k]) < 1));
/** Whether there can be stronger colors than those of sRGB at all. */
export const reaches = (means: Means) => [means(255, 0, 0), means(0, 255, 0), means(0, 0, 255)].some((c) => beyond(c) > FAR);
/** Whether a picture has some. `data`: a small copy of it, in the numbers of its profile. */
export function strongIn(means: Means, data: Uint8ClampedArray): boolean {
  let many = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 127 && beyond(means(data[i], data[i + 1], data[i + 2])) > FAR) many++;
  return many > (data.length / 4) * FEW;
}
/** How far apart two small copies of a picture are in the mean: one in the numbers of its profile, one in sRGB. */
export function apart(means: Means, data: Uint8ClampedArray, screen: Uint8ClampedArray): number {
  let sum = 0;
  if (data.length !== screen.length) return Infinity;
  for (let i = 0; i < data.length; i += 4) means(data[i], data[i + 1], data[i + 2]).forEach((n, k) => { sum += Math.abs(Math.max(0, Math.min(255, n)) - screen[i + k]); });
  return sum / ((data.length / 4) * 3);
}
