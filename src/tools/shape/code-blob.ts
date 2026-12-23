// A blob as an SVG, still or moving, or as a class for an element of any size.
import { lineAt } from '../../lib/blend';
import type { Rule } from '../../lib/css-rule';
import { svgUrl } from '../../lib/svg-url';
import { SIDE, blobsOf, boxOf, closed, stopsOf } from './blob';
import { STILL, classOutput, pathTag, round, viewBox, type Format, type Output } from './markup';
import { short, type Line } from './path';
import type { BlobLook } from './settings';

/** How many shapes one that moves goes through before it is back at the first. */
const TURNS = 4;

export function blobSvg(b: BlobLook): string {
  const shapes = blobsOf(b, b.moves ? TURNS : 1).map(closed), { from, side } = boxOf(b), id = `blob-${b.seed}`, [x1, y1, x2, y2] = lineAt(b.angle, SIDE).map(short);
  const fill = b.fill === 'gradient' ? `fill="url(#${id})"` : b.fill === 'outline' ? `fill="none" stroke="${b.colour}" stroke-width="${b.line}"` : `fill="${b.colour}"`;
  const defs = b.fill === 'gradient' ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopsOf(b).map((c, i) => `<stop offset="${i * 0.25}" stop-color="${c}"/>`).join('')}</linearGradient></defs>\n` : '';
  // CSS cannot stop an animate element: for people who ask for less motion there is a path without one.
  const path = b.moves ? `<style>
@media (prefers-reduced-motion: reduce) { .${id}-moves { display: none; } }
@media (prefers-reduced-motion: no-preference) { .${id}-still { display: none; } }
</style>
${pathTag(`class="${id}-still" ${fill}`, shapes[0])}
<path class="${id}-moves" ${fill} d="${shapes[0]}">
<animate attributeName="d" dur="${b.seconds}s" repeatCount="indefinite" calcMode="spline" keyTimes="${shapes.map((_, i) => round(i / TURNS)).join(';')};1" keySplines="${shapes.map(() => '0.45 0 0.55 1').join(';')}" values="${[...shapes, shapes[0]].join(';')}"/>
</path>` : pathTag(fill, shapes[0]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${short(from)} ${short(from)} ${side} ${side}" width="${SIDE}" height="${SIDE}">\n${defs}${path}\n</svg>\n`;
}

/** A closed line for `clip-path`, in parts of the box it cuts. */
export function shapeCss(l: Line): string {
  const at = ([x, y]: number[]) => `${round((x / SIDE) * 100)}% ${round((y / SIDE) * 100)}%`;
  return `shape(from ${at(l.from)}, ${l.to.map(([a, b, end]) => `curve to ${at(end)} with ${at(a)} / ${at(b)}`).join(', ')}, close)`;
}

function blobRule(b: BlobLook): { name: string; rule: Rule; after: string } {
  const box = ['aspect-ratio: 1'];
  if (b.fill === 'outline') return { name: 'blob', rule: { set: [...box, `background: url("${svgUrl(blobSvg(b))}") center / contain no-repeat`], when: [] }, after: '' };
  if (b.fill === 'photo') box.push('object-fit: cover');
  else box.push(`background: ${b.fill === 'gradient' ? `linear-gradient(${b.angle}deg, ${stopsOf(b).join(', ')})` : b.colour}`);
  const shapes = blobsOf(b, b.moves ? TURNS : 1);
  if (!b.moves) {
    const mask = `url("${svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" ${viewBox(SIDE, SIDE)}><path d="${closed(shapes[0])}"/></svg>`)}")`;
    return { name: 'blob', rule: { set: [...box, `--shape: ${mask}`, '-webkit-mask: var(--shape) center / 100% 100% no-repeat', 'mask: var(--shape) center / 100% 100% no-repeat'], when: [] }, after: '' };
  }
  return {
    name: 'blob',
    rule: {
      set: [...box, `clip-path: ${shapeCss(shapes[0])}`, `animation: blob ${b.seconds}s ease-in-out infinite`],
      when: [
        { at: '@media (prefers-reduced-motion: reduce)', set: ['animation: none'] },
        { at: '@supports not (clip-path: shape(from 0 0, line to 1px 1px))', note: 'For browsers from before 2025: round, and still.', set: ['border-radius: 58% 42% 45% 55% / 52% 57% 43% 48%'] },
      ],
    },
    after: `\n@keyframes blob {\n${shapes.slice(1).map((s, i) => `  ${round(((i + 1) / TURNS) * 100)}% {\n    clip-path: ${shapeCss(s)};\n  }\n`).join('')}}\n`,
  };
}

export function blobOutput(b: BlobLook, format: Format): Output {
  if (format === 'png') return { file: 'blob.png', mime: 'image/png', note: `${SIDE * 2}×${SIDE * 2} px, see-through around the blob.` };
  if (format === 'svg') return { code: blobSvg(b), file: 'blob.svg', mime: 'image/svg+xml', note: b.fill === 'photo' ? 'The shape alone: put it over your photo in Figma as a mask.' : b.moves ? `One file that moves by itself, also in an img tag. ${STILL}` : 'Sharp at any size, and a shape you can edit in Figma.' };
  return classOutput(blobRule(b), format, b.fill === 'photo' ? 'A class for the img tag of your photo.' : 'A class for an empty element, as wide as you like.');
}
