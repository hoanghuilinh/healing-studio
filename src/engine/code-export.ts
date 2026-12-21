// Code exports, after the original Gradient Builder's export list (SVG, HTML, JSON, React):
// the picture itself is drawn by the Renderer, so each file shows exactly what the canvas shows.
import { colourName } from '@/data/palettes';
import { STYLES } from '@/data/styles';
import { hexToLab, hexToRgb } from '@/engine/color';
import { paramsOf, type Design } from '@/state/design';
import { kasaneNorm } from '@/engine/pro/kasane';
import { meltNorm } from '@/engine/pro/melt';
import { rangNorm } from '@/engine/pro/rang';

const round = (v: number, n = 4) => Math.round(v * 10 ** n) / 10 ** n;

/** OKLCH of a colour: lightness 0..1, chroma, hue in degrees. */
export function oklch(hex: string): [number, number, number] {
  const [l, a, b] = hexToLab(hex);
  const c = Math.hypot(a, b);
  const h = c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return [round(l), round(c), round(h, 2)];
}

/** The dials of the current style, in the words the panel uses. */
function dialsOf(d: Design): Record<string, unknown> {
  if (d.style === 'rang') return { ...rangNorm(d.rang ?? {}) };
  if (d.style === 'melt') return { ...meltNorm(d.melt ?? {}) };
  if (d.style === 'kasane') return { ...kasaneNorm(d.kasane ?? {}) };
  const style = STYLES.find((s) => s.id === d.style)!;
  const values = paramsOf(d);
  return Object.fromEntries(style.params.map((p, i) => [p.key, round(values[i], 3)]));
}

/** Everything needed to rebuild the design, plus each colour in hex, RGB and OKLCH. */
export function toJson(d: Design, name: string, link: string): string {
  return JSON.stringify({
    name,
    style: d.style,
    colours: d.colours.map((c) => ({ name: colourName(c.hex) ?? undefined, hex: c.hex.toUpperCase(), rgb: hexToRgb(c.hex), oklch: oklch(c.hex) })),
    dividers: d.divs,
    dials: dialsOf(d),
    grain: d.grain,
    speed: d.speed,
    link,
    made: 'Healing Studio',
  }, null, 2) + '\n';
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** An SVG holding the rendered picture, so it scales in any layout and opens in design tools. */
export function toSvg(pngDataUrl: string, w: number, h: number, name: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <title>${esc(name)}</title>
  <image href="${pngDataUrl}" width="${w}" height="${h}" preserveAspectRatio="none"/>
</svg>
`;
}

/** A plain colour shown under the picture while it loads: the first colour of the CSS. */
const base = (css: string) => css.match(/#[0-9a-fA-F]{6}/)?.[0] ?? '#000';

/** A ready web page: the picture fills the window, over a plain colour while it loads. */
export function toHtml(imageDataUrl: string, name: string, fallbackCss: string): string {
  const bg = base(fallbackCss);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<style>
  html, body { margin: 0; height: 100%; }
  body {
    background: url("${imageDataUrl}") center / cover no-repeat, ${bg};
  }
</style>
</head>
<body></body>
</html>
`;
}

/** Name for a component: "Dawn horizon" becomes DawnHorizonGradient. */
export const componentName = (name: string) => {
  const words = name.normalize('NFKD').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const base = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('').replace(/^[0-9]+/, '');
  return `${base || 'Healing'}Gradient`;
};

/** A dependency-free React component that paints the picture as a background and holds children. */
export function toReact(imageDataUrl: string, name: string, fallbackCss: string): string {
  const comp = componentName(name);
  const bg = base(fallbackCss);
  return `// ${name}, made in Healing Studio. Drop this file in and use <${comp} /> like a <div>.
import type { CSSProperties, ReactNode } from 'react';

const IMAGE = '${imageDataUrl}';

export function ${comp}({ className, style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div
      className={className}
      style={{ background: \`url("\${IMAGE}") center / cover no-repeat, ${bg}\`, ...style }}
    >
      {children}
    </div>
  );
}

export default ${comp};
`;
}
