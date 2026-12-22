// Colours as code and as files, shared by the image palette and the colour scales.
import { oklch } from '@/engine/code-export';
import { hexToRgb, wantsLightText } from '@/engine/color';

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

/** The palette as text; the PNG card is drawn by drawCard instead. */
/** Tailwind has its own black and white: a colour that is only close to one must not replace it. */
const notBuiltIn = (s: Swatch) => (/^(black|white)$/i.test(s.name) && !/^#(000000|FFFFFF)$/i.test(s.hex) ? { ...s, name: `Near ${s.name.toLowerCase()}` } : s);

export function toCode(swatches: Swatch[], format: Exclude<Format, 'png'>, notation: Notation, perRow?: number): string {
  if (format === 'css') return `:root {\n${lines(swatches, '', notation)}\n}\n`;
  if (format === 'tailwind') return `@import "tailwindcss";\n\n@theme {\n${lines(swatches.map(notBuiltIn), 'color-', notation)}\n}\n`;
  if (format === 'svg') return toSwatchSvg(swatches, perRow);
  const palette = Object.fromEntries(swatches.map((s) => [slug(s.name), tokenOf(s.hex)]));
  return JSON.stringify({ palette: { $type: 'color', ...palette } }, null, 2) + '\n';
}

/** The picture over its swatches, w by h. */
export function drawCard(image: CanvasImageSource, iw: number, ih: number, swatches: Swatch[], w: number, h: number, family: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, w, h);
  const top = Math.round(h * 0.7);
  const k = Math.max(w / iw, top / ih);
  g.save();
  g.beginPath();
  g.rect(0, 0, w, top);
  g.clip();
  g.drawImage(image, (w - iw * k) / 2, (top - ih * k) / 2, iw * k, ih * k);
  g.restore();
  const cell = w / swatches.length;
  swatches.forEach((s, i) => {
    const x = Math.round(i * cell), next = Math.round((i + 1) * cell);
    g.fillStyle = s.hex;
    g.fillRect(x, top, next - x, h - top);
    const size = Math.min(h * 0.026, cell * 0.12);
    g.fillStyle = wantsLightText(s.hex) ? '#FFFFFF' : '#17141F';
    g.textBaseline = 'alphabetic';
    g.font = `600 ${size}px ${family}`;
    g.fillText(s.name, x + size, h - size * 2.4, cell - size * 1.5);
    g.font = `400 ${size * 0.9}px ${family}`;
    g.fillText(s.hex, x + size, h - size * 1.1, cell - size * 1.5);
  });
  return c;
}
