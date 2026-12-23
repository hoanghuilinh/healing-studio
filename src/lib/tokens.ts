// Colours as code and as files, shared by the image palette and the colour scales.
import { hexToRgb, oklch, wantsLightText } from '@/engine/color';

export type Format = 'css' | 'tailwind' | 'tokens' | 'svg' | 'png';
export type Notation = 'hex' | 'oklch';
export interface Swatch { name: string; hex: string }

export const FORMATS: { id: Format; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'css', mime: 'text/css', note: 'Custom properties for any website.' },
  { id: 'tailwind', label: 'Tailwind', file: 'css', mime: 'text/css', note: 'A Tailwind 4 theme: bg-, text- and border- classes for every colour.' },
  { id: 'tokens', label: 'Tokens', file: 'tokens.json', mime: 'application/json', note: 'JSON in the Design Tokens Community Group format.' },
  { id: 'svg', label: 'SVG', file: 'svg', mime: 'image/svg+xml', note: 'Labelled swatches as vectors, for a design tool.' },
  { id: 'png', label: 'PNG', file: 'png', mime: 'image/png', note: 'A card with the picture and its colours, ready to post.' },
];

/** A name as an identifier. Accents go, letters stay: "Đỏ tươi" is do-tuoi. */
export const slug = (name: string) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-');

export function colourText(hex: string, notation: Notation): string {
  if (notation === 'hex') return hex;
  const [l, c, h] = oklch(hex);
  return `oklch(${+(l * 100).toFixed(2)}% ${c} ${h})`;
}

const lines = (swatches: Swatch[], prefix: string, notation: Notation) =>
  swatches.map((s) => `  --${prefix}${slug(s.name)}: ${colourText(s.hex, notation)};`).join('\n');

/** Labelled swatches, `perRow` to a row. */
export function toSwatchSvg(swatches: Swatch[], perRow = swatches.length): string {
  const w = 200, h = 240, rows = Math.ceil(swatches.length / perRow);
  const cells = swatches.map((s, i) => {
    const ink = wantsLightText(s.hex) ? '#FFFFFF' : '#17141F';
    const x = (i % perRow) * w, y = Math.floor(i / perRow) * h;
    return `  <g id="${slug(s.name)}">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${s.hex}"/>
    <text x="${x + 20}" y="${y + h - 44}" fill="${ink}" font-family="sans-serif" font-size="18" font-weight="600">${s.name}</text>
    <text x="${x + 20}" y="${y + h - 20}" fill="${ink}" font-family="monospace" font-size="15">${s.hex}</text>
  </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${perRow * w}" height="${rows * h}" viewBox="0 0 ${perRow * w} ${rows * h}">\n${cells.join('\n')}\n</svg>\n`;
}

/** One colour as a Design Tokens (DTCG) token; its group carries the type. */
export const tokenOf = (hex: string) => ({ $value: { colorSpace: 'srgb', components: hexToRgb(hex).map((v) => +v.toFixed(4)), alpha: 1, hex: hex.toLowerCase() } });

/** Tailwind has its own black and white: a colour that is only close to one must not replace it. */
const notBuiltIn = (s: Swatch) => (/^(black|white)$/i.test(s.name) && !/^#(000000|FFFFFF)$/i.test(s.hex) ? { ...s, name: `Near ${s.name.toLowerCase()}` } : s);

/** The colours as text. The PNG card of a picture's palette is drawn in src/tools/image-palette/card.ts. */
export function toCode(swatches: Swatch[], format: Exclude<Format, 'png'>, notation: Notation, perRow?: number): string {
  if (format === 'css') return `:root {\n${lines(swatches, '', notation)}\n}\n`;
  if (format === 'tailwind') return `@import "tailwindcss";\n\n@theme {\n${lines(swatches.map(notBuiltIn), 'color-', notation)}\n}\n`;
  if (format === 'svg') return toSwatchSvg(swatches, perRow);
  const palette = Object.fromEntries(swatches.map((s) => [slug(s.name), tokenOf(s.hex)]));
  return JSON.stringify({ palette: { $type: 'color', ...palette } }, null, 2) + '\n';
}
