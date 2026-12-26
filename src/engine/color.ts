// Colour maths. Gradients are mixed in OKLab so blends stay bright and even
// (no muddy grey in the middle the way plain sRGB mixing gives).
import { inLatin } from '../lib/typed';

export type Lab = [number, number, number];

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  const to = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** The light behind an sRGB value: twice the number is twice the light. Below 0 the curve is mirrored, as in CSS. */
export const toLinear = (c: number): number => (c < 0 ? -toLinear(-c) : c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

/** OKLab of an sRGB colour, each part 0..1. */
export const rgbToLab = (rgb: [number, number, number]): Lab => linearToLab(rgb.map(toLinear) as [number, number, number]);

/** OKLab of linear-light RGB. */
export function linearToLab([r, g, b]: [number, number, number]): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Linear-light RGB of an OKLab colour. Parts below 0 or above 1 are outside sRGB. */
export function labToLinear([L, a, b]: Lab): [number, number, number] {
  const x = L + 0.3963377774 * a + 0.2158037573 * b, y = L - 0.1055613458 * a - 0.0638541728 * b, z = L - 0.0894841775 * a - 1.291485548 * b;
  // Not `** 3`, which browsers work out as a general power, several times slower: searches for a colour come here thousands of times.
  const l = x * x * x, m = y * y * y, s = z * z * z;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export const fromLinear = (c: number): number => (c < 0 ? -fromLinear(-c) : c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

/** The sRGB colour of an OKLab one, clipped to what a screen can show. */
export const labToHex = (lab: Lab): string => rgbToHex(labToLinear(lab).map((v) => fromLinear(Math.min(1, Math.max(0, v)))) as [number, number, number]);

export const hexToLab = (hex: string): Lab => rgbToLab(hexToRgb(hex));

const round = (v: number, places: number) => Math.round(v * 10 ** places) / 10 ** places;
/** OKLCH of a colour: lightness 0..1, chroma, hue in degrees. */
export function oklch(hex: string): [number, number, number] {
  const [l, a, b] = hexToLab(hex);
  const c = Math.hypot(a, b);
  const h = c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return [round(l, 4), round(c, 4), round(h, 2)];
}

/** Perceived lightness 0..1, used to pick readable label colours and the darkest backdrop. */
export const lightness = (hex: string) => hexToLab(hex)[0];

export function randomHex(): string {
  // Pleasant random colour: random hue, medium-high chroma, varied lightness.
  const h = Math.random() * 360;
  const s = 0.45 + Math.random() * 0.4;
  const l = 0.35 + Math.random() * 0.5;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex([f(0), f(8), f(4)]);
}

/** WCAG relative luminance of a hex colour. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** 4.47 is 4.4:1, never 4.5:1: a ratio must not look like it passes when it does not. */
export const ratioText = (ratio: number) => `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`;

/** True when white text reads better than near-black text on this colour. */
export const wantsLightText = (bg: string) => contrast(bg, '#FFFFFF') > contrast(bg, '#17141F');

/* ---------- HSV, for the colour picker (h 0..360, s and v 0..1) ---------- */

export type Hsv = { h: number; s: number; v: number };

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return rgbToHex([f(5), f(3), f(1)]);
}

/** "#abc", "abc", "#AABBCC" or "aabbcc" as "#AABBCC"; anything else gives null. */
export function normaliseHex(text: string): string | null {
  const t = inLatin(text).trim().replace(/^#/, '');
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t)) return null;
  const six = t.length === 3 ? t.split('').map((c) => c + c).join('') : t;
  return `#${six.toUpperCase()}`;
}
