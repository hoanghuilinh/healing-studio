// The edge between two sections as code: an element of its own, or a class for one of the two.
import type { Rule } from '../../lib/css-rule';
import { svgUrl } from '../../lib/svg-url';
import { LEAST, MORE, WIDTH, behindOf, dividerLayers, groundOf, inkOf, isMoving, passOf } from './layers';
import { STILL, attributes, classOutput, pathTag, round, viewBox, type Format, type Output } from './markup';
import { short } from './path';
import { edgeById, type Divider } from './settings';

const heightCss = (d: Divider) => `clamp(${Math.round(d.height * LEAST)}px, ${short((d.height / WIDTH) * 100)}vw, ${d.height}px)`;

export function dividerSvg(d: Divider): string {
  const moves = isMoving(d), name = `${edgeById(d.edge).name}-drift`, style = moves ? `<style>
.${name} path { animation: ${name} ${passOf(d, d.layers - 1)}s linear infinite; }
${Array.from({ length: d.layers - 1 }, (_, i) => `.${name} path:nth-of-type(${i + 1}) { animation-duration: ${passOf(d, i)}s; }\n`).join('')}@keyframes ${name} { to { transform: translateX(-${WIDTH}px); } }
@media (prefers-reduced-motion: reduce) { .${name} path { animation: none; } }
</style>\n` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${moves ? ` class="${name}"` : ''} viewBox="0 0 ${WIDTH} ${d.height}" width="${WIDTH}" height="${d.height}" preserveAspectRatio="none">
${style}${d.clear ? '' : `<rect width="${WIDTH}" height="${d.height}" fill="${groundOf(d)}"/>\n`}${dividerLayers(d, moves).map((l) => pathTag(attributes(l), l.d)).join('\n')}
</svg>
`;
}

/** What its files, its class and its component are called after. */
export const nameOf = (d: Divider) => `${edgeById(d.edge).name}-divider`;
/** Its own class, on an element between the sections. */
export function dividerCss(d: Divider): string {
  const name = nameOf(d), moves = isMoving(d), [ink, ground] = d.hangs ? ['above', 'below'] : ['below', 'above'], shape = moves ? 'svg' : 'path', own = behindOf(d);
  const behind = Array.from({ length: d.layers - 1 }, (_, i) => {
    const share = Math.round((own ? i / (d.layers - 1) : (i + 1) / d.layers) * 100);
    const set = [own ? `fill: ${i ? `color-mix(in oklab, var(--${ink}) ${share}%, var(--behind))` : 'var(--behind)'}` : d.clear ? `fill-opacity: ${round(1 / (d.layers - i))}` : `fill: color-mix(in oklab, var(--${ink}) ${share}%, var(--${ground}))`, ...(moves ? [`animation-duration: ${passOf(d, i)}s`] : [])];
    return `.${name} ${shape}:nth-of-type(${i + 1}) {\n${set.map((l) => `  ${l};\n`).join('')}}\n`;
  });
  const over = d.clear ? `  /* It lies over the ${d.hangs ? 'start of the section below' : 'end of the section above'}. */
  position: relative;
  z-index: 1;
  margin: ${d.hangs ? '-1px 0 calc(-1 * var(--height))' : 'calc(-1 * var(--height)) 0 -1px'};
  pointer-events: none;
` : `${moves ? '  position: relative;\n' : ''}  /* A little over both sections, or a thin line may show. */
  margin: -1px 0;
  background: var(--${ground});
`;
  return `.${name} {
${d.clear ? `  --${ink}: ${inkOf(d)};\n` : `  --above: ${d.above};\n  --below: ${d.below};\n`}${own ? `  --behind: ${own};\n` : ''}  /* Lower on small screens, so that it keeps its shape. */
  --height: ${heightCss(d)};
${over}${moves ? `  /* Cut off at the sides only, or a thin line may show ${d.hangs ? 'above' : 'below'} it. */
  overflow: hidden;
  overflow: clip visible;
  height: var(--height);
` : ''}}
.${name} svg {
${moves ? `  position: absolute;
  top: 0;
  left: 0;
  width: 200%;
  height: 100%;
  overflow: visible;
  fill: var(--${ink});
  animation: ${name} ${passOf(d, d.layers - 1)}s linear infinite;
` : `  display: block;
  width: 100%;
  height: var(--height);
  overflow: visible;
  fill: var(--${ink});
`}}
${behind.join('')}${moves ? `@keyframes ${name} {
  to { transform: translateX(-50%); }
}
@media (prefers-reduced-motion: reduce) {
  .${name} svg { animation: none; }
}
` : ''}`;
}

function dividerMarkup(d: Divider, pad: string): string {
  const moves = isMoving(d), paths = dividerLayers(d, moves, MORE).map((l) => `<path d="${l.d}"/>`);
  return moves ? paths.map((p) => `${pad}<svg ${viewBox(WIDTH * 2, d.height)}>${p}</svg>\n`).join('') : `${pad}<svg ${viewBox(WIDTH, d.height)}>\n${paths.map((p) => `${pad}  ${p}\n`).join('')}${pad}</svg>\n`;
}
export const dividerHtml = (d: Divider) => `<!-- Between the two sections -->\n<div class="${nameOf(d)}" aria-hidden="true">\n${dividerMarkup(d, '  ')}</div>\n`;

function dividerReact(d: Divider): string {
  const name = nameOf(d), component = name.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(''), ink = d.hangs ? 'above' : 'below', props = [...(d.clear ? [ink] : ['above', 'below']), ...(behindOf(d) ? ['behind'] : [])];
  const said = d.clear ? `Its color is that of the section ${ink} it; the ${d.hangs ? 'start of the one below' : 'end of the one above'} shows behind it.` : 'Its colors are the backgrounds of the section above and of the one below.';
  return `import type { CSSProperties } from 'react';

const css = \`
${dividerCss(d)}\`;

/** Goes between two sections. ${said} */
export function ${component}({ ${props.map((p) => `${p} = '${d[p as 'above' | 'below' | 'behind']}'`).join(', ')} }: { ${props.map((p) => `${p}?: string`).join('; ')} }) {
  return (
    <div className="${name}" aria-hidden="true" style={{ ${props.map((p) => `'--${p}': ${p}`).join(', ')} } as CSSProperties}>
      <style>{css}</style>
${dividerMarkup(d, '      ')}    </div>
  );
}
`;
}

/** The edge as a mask of the section itself: whatever its background is takes the shape. */
function maskRule(d: Divider): { name: string; rule: Rule } {
  const side = d.hangs ? 'bottom' : 'top', solid = d.hangs ? 'top' : 'bottom';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${viewBox(WIDTH, d.height)}>${dividerLayers({ ...d, clear: true }).map((l) => (l.opacity < 1 ? pathTag(`fill-opacity="${round(l.opacity)}"`, l.d) : `<path d="${l.d}"/>`)).join('')}</svg>`;
  const mask = `var(--shape) ${side} / 100% var(--edge) no-repeat, linear-gradient(#000 0 0) ${solid} / 100% calc(100% - var(--edge) + 2px) no-repeat`;
  return {
    name: `${edgeById(d.edge).name}-${side}`,
    rule: {
      set: [
        `--edge: ${heightCss(d)}`, `--shape: url("${svgUrl(svg)}")`,
        `/* It reaches over the ${d.hangs ? 'start of the section below' : 'end of the section above'}. */\n  margin-${side}: calc(-1 * var(--edge))`,
        `/* Add the space your section has there already. */\n  padding-${side}: var(--edge)`,
        `-webkit-mask: ${mask}`, `mask: ${mask}`,
        ...(d.hangs ? ['/* Over the section below, whatever comes with that one. */\n  position: relative', 'z-index: 1'] : []),
      ],
      when: [],
    },
  };
}

/** One class can only show the section's own background: a layer in another color needs an element. */
export const dividerFormats = (d: Divider, all: Format[]) => (behindOf(d) ? all.filter((f) => f !== 'css' && f !== 'tailwind') : all);

export function dividerOutput(d: Divider, format: Format): Output {
  const name = nameOf(d), still = isMoving(d) ? ` ${STILL}` : '';
  if (format === 'png') return { file: `${name}.png`, mime: 'image/png', note: `${WIDTH * 2}×${d.height * 2} px, sharp on dense screens.` };
  if (format === 'svg') return { code: dividerSvg(d), file: `${name}.svg`, mime: 'image/svg+xml', note: `For Figma, or an img tag between the sections.${still}` };
  if (format === 'css' || format === 'tailwind') return classOutput(maskRule(d), format, `One class on the section ${d.hangs ? 'above' : 'below'}. Its own background takes the shape: a color, a gradient or a photo.`);
  if (format === 'react') return { code: dividerReact(d), file: `${name}.tsx`, mime: 'text/plain', note: `A component that takes the ${d.clear && !behindOf(d) ? 'color' : 'colors'} as props.` };
  return { code: `${dividerHtml(d)}\n<style>\n${dividerCss(d)}</style>\n`, file: `${name}.html`, mime: 'text/html', note: `Goes between the two sections, and keeps its shape on small screens.${still}` };
}
