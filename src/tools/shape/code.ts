// What the tool gives out: HTML, CSS, Tailwind, React, SVG and a guide for a coding assistant.
import { hexToLab, labToHex, type Lab } from '../../engine/color';
import { asClass, asUtility, type Rule } from '../../lib/css-rule';
import { svgUrl } from '../../lib/svg-url';
import { SIDE, blobsOf, closed } from './blob';
import { moved, short, type Line } from './path';
import { edgeById, sizeOf, type BlobLook, type Divider, type Kind, type Picture, type Settings } from './settings';
import { linesOf, twice, under } from './wave';

/** The colour a part of the way from one to another, mixed in OKLab. */
export function mixed(a: string, b: string, t: number): string {
  const x = hexToLab(a), y = hexToLab(b);
  return labToHex(x.map((v, i) => v + (y[i] - v) * t) as Lab);
}
/** The colour a part of the way through a list of them. */
export function along(colours: string[], t: number): string {
  const at = t * (colours.length - 1), i = Math.min(colours.length - 2, Math.floor(at));
  return mixed(colours[i], colours[i + 1], at - i);
}

/** `opacity`: together, see-through layers add up to the same even steps as solid ones. */
export interface Layer { d: string; colour: string; opacity: number }
const pathTag = (attributes: string, d: string) => `<path ${attributes} d="${d}"/>`;

/* ---------- between two sections ---------- */

/** The page a divider is drawn for. Narrower ones get it smaller. */
export const WIDTH = 1440;
export const canMove = (d: Divider) => d.edge !== 'slant';
export const isMoving = (d: Divider) => d.moves && canMove(d);
/** How high it is on a screen `w` wide, in px. */
export const LEAST = 0.4;
export const heightAt = (d: Divider, w: number) => Math.min(d.height, Math.max(d.height * LEAST, (d.height * w) / WIDTH));
const heightCss = (d: Divider) => `clamp(${Math.round(d.height * LEAST)}px, ${short((d.height / WIDTH) * 100)}vw, ${d.height}px)`;
/** What the shape is made of, and what it reaches into. */
export const inkOf = (d: Divider) => (d.hangs ? d.above : d.below), groundOf = (d: Divider) => (d.hangs ? d.below : d.above);

/** The layers, the one behind first. `long`: two pages of each, for one that moves. `more`: they go on that far into the section they belong to, the front one furthest, as edges on one line would show. */
export function dividerLayers(d: Divider, long = false, more = 0): Layer[] {
  return linesOf(d, WIDTH, d.height).map((line, i) => ({
    d: under(long ? twice(line, WIDTH) : line, d.height, d.hangs, (more * (i + 1)) / d.layers),
    colour: d.clear ? inkOf(d) : mixed(groundOf(d), inkOf(d), (i + 1) / d.layers),
    opacity: d.clear ? 1 / (d.layers - i) : 1,
  }));
}
/** Each layer goes on that much further than the one behind it: where two of them end on one line in the middle of a pixel, all their colors show there. */
export const MORE = 6;
/** Seconds for one pass: what is nearer goes faster. */
export const passOf = (d: Divider, i: number) => Math.round(d.seconds * (1 + 0.5 * (d.layers - 1 - i)) * 10) / 10;

const attributes = (l: Layer) => `fill="${l.colour}"${l.opacity < 1 ? ` fill-opacity="${short2(l.opacity)}"` : ''}`;
const short2 = (v: number) => String(Math.round(v * 100) / 100);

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

const nameOf = (d: Divider) => `${edgeById(d.edge).name}-divider`;
/** Its own class, on an element between the sections. */
function dividerCss(d: Divider): string {
  const name = nameOf(d), moves = isMoving(d), [ink, ground] = d.hangs ? ['above', 'below'] : ['below', 'above'], shape = moves ? 'svg' : 'path';
  const behind = Array.from({ length: d.layers - 1 }, (_, i) => {
    const share = Math.round(((i + 1) / d.layers) * 100);
    const set = [d.clear ? `fill-opacity: ${short2(1 / (d.layers - i))}` : `fill: color-mix(in oklab, var(--${ink}) ${share}%, var(--${ground}))`, ...(moves ? [`animation-duration: ${passOf(d, i)}s`] : [])];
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
${d.clear ? `  --${ink}: ${inkOf(d)};\n` : `  --above: ${d.above};\n  --below: ${d.below};\n`}  /* Lower on small screens, so that it keeps its shape. */
  --height: ${heightCss(d)};
${over}${moves ? '  overflow: hidden;\n  height: var(--height);\n' : ''}}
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

const viewBox = (w: number, h: number) => `viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"`;
function dividerMarkup(d: Divider, pad: string): string {
  const moves = isMoving(d), paths = dividerLayers(d, moves, MORE * d.layers).map((l) => `<path d="${l.d}"/>`);
  return moves ? paths.map((p) => `${pad}<svg ${viewBox(WIDTH * 2, d.height)}>${p}</svg>\n`).join('') : `${pad}<svg ${viewBox(WIDTH, d.height)}>\n${paths.map((p) => `${pad}  ${p}\n`).join('')}${pad}</svg>\n`;
}
const dividerHtml = (d: Divider) => `<!-- Between the two sections -->\n<div class="${nameOf(d)}" aria-hidden="true">\n${dividerMarkup(d, '  ')}</div>\n`;

function dividerReact(d: Divider): string {
  const name = nameOf(d), component = name.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(''), ink = d.hangs ? 'above' : 'below', props = d.clear ? [ink] : ['above', 'below'];
  const said = d.clear ? `Its color is that of the section ${ink} it; the ${d.hangs ? 'start of the one below' : 'end of the one above'} shows behind it.` : 'Its colors are the backgrounds of the section above and of the one below.';
  return `import type { CSSProperties } from 'react';

const css = \`
${dividerCss(d)}\`;

/** Goes between two sections. ${said} */
export function ${component}({ ${props.map((p) => `${p} = '${d[p as 'above' | 'below']}'`).join(', ')} }: { ${props.map((p) => `${p}?: string`).join('; ')} }) {
  return (
    <div className="${name}" aria-hidden="true" style={{ ${props.map((p) => `'--${p}': ${p}`).join(', ')} } as CSSProperties}>
      <style>{css}</style>
${dividerMarkup(d, '      ')}    </div>
  );
}
`;
}

/** The edge as a mask of the section itself: whatever its background is takes the shape. */
export function maskRule(d: Divider): { name: string; rule: Rule } {
  const side = d.hangs ? 'bottom' : 'top', solid = d.hangs ? 'top' : 'bottom';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${viewBox(WIDTH, d.height)}>${dividerLayers({ ...d, clear: true }).map((l) => (l.opacity < 1 ? pathTag(`fill-opacity="${short2(l.opacity)}"`, l.d) : `<path d="${l.d}"/>`)).join('')}</svg>`;
  const mask = `var(--shape) ${side} / 100% var(--edge) no-repeat, linear-gradient(#000 0 0) ${solid} / 100% calc(100% - var(--edge) + 1px) no-repeat`;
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

function dividerGuide(d: Divider): string {
  const what = { waves: 'waves', arcs: 'arcs', peaks: 'peaks', slant: 'a slant', steps: 'steps', drips: 'dripping paint', torn: 'torn paper' }[d.edge], ink = d.hangs ? 'above' : 'below';
  const rules = [
    d.clear ? `\`--${ink}\` is the background of the section ${ink} it. The ${d.hangs ? 'start of the section below' : 'end of the section above'} shows behind the shape: give that section ${d.height}px more padding there.`
      : '`--above` is the background of the section before it, `--below` that of the section after it. Set both to the colors those sections have, dark mode included.',
    'Use it where the background of the page changes, once or twice on a page. Not between two sections of the same color, and not inside a card.',
    'It is decoration: keep `aria-hidden="true"`, and put no text in it.',
    'Do not set another height, and do not change `preserveAspectRatio`: it is lower on small screens by itself.',
    ...(isMoving(d) ? ['Keep the `prefers-reduced-motion` rule.'] : []),
  ];
  return `# Section divider: ${what}

The edge between two sections of a page. Put the element between them. Do not draw a new shape.

\`\`\`html
${dividerHtml(d)}\`\`\`

\`\`\`css
${dividerCss(d)}\`\`\`

${rules.map((r) => `- ${r}`).join('\n')}
`;
}

/* ---------- a picture of many layers ---------- */

/** `more`: they go on past the edge of the picture, where that edge may lie between two pixels. */
export function pictureLayers(p: Picture, more = 0): Layer[] {
  const { w, h } = sizeOf(p), area = h * p.share, tall = area * p.tall, n = p.layers, step = (area - tall) / n;
  return linesOf(p, w, area, step * (n - 1), step).map((line, i): Layer => ({
    d: under(moved(line, ([x, y]) => [x, y + h - area]), h, p.hangs, more * (i + 1)), colour: along(p.colours, (i + 1) / n), opacity: 1,
  }));
}
export function pictureSvg(p: Picture): string {
  const { w, h } = sizeOf(p);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<rect width="${w}" height="${h}" fill="${p.colours[0]}"/>
${pictureLayers(p).map((l) => pathTag(attributes(l), l.d)).join('\n')}
</svg>
`;
}
const pictureRule = (p: Picture): { name: string; rule: Rule } => ({
  name: `layered-${p.edge}`,
  rule: { set: [`background: ${p.colours[0]} url("${svgUrl(pictureSvg(p))}") ${p.hangs ? 'top' : 'bottom'} / cover no-repeat`], when: [] },
});

/* ---------- a blob ---------- */

/** How many shapes one that moves goes through before it is back at the first. */
const TURNS = 4;
/** The colours of its gradient: five of them, so that it is as even in SVG and on a canvas as mixed in OKLab. */
export const stopsOf = (b: BlobLook) => [0, 0.25, 0.5, 0.75, 1].map((t) => mixed(b.colour, b.second, t));
/** Where a gradient at an angle of CSS begins and ends in a square of `side`. */
export function lineAt(angle: number, side: number): [number, number, number, number] {
  const a = (angle * Math.PI) / 180, x = Math.sin(a), y = -Math.cos(a), half = (side / 2) * (Math.abs(x) + Math.abs(y)), m = side / 2;
  return [m - x * half, m - y * half, m + x * half, m + y * half];
}
/** The outline needs room for half its width on each side. */
export const boxOf = (b: BlobLook) => (b.fill === 'outline' ? { from: -b.line / 2, side: SIDE + b.line } : { from: 0, side: SIDE });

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
<animate attributeName="d" dur="${b.seconds}s" repeatCount="indefinite" calcMode="spline" keyTimes="${shapes.map((_, i) => short2(i / TURNS)).join(';')};1" keySplines="${shapes.map(() => '0.45 0 0.55 1').join(';')}" values="${[...shapes, shapes[0]].join(';')}"/>
</path>` : pathTag(fill, shapes[0]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${short(from)} ${short(from)} ${side} ${side}" width="${SIDE}" height="${SIDE}">\n${defs}${path}\n</svg>\n`;
}

/** A closed line for `clip-path`, in parts of the box it cuts. */
function shapeCss(l: Line): string {
  const at = ([x, y]: number[]) => `${short2((x / SIDE) * 100)}% ${short2((y / SIDE) * 100)}%`;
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
    after: `\n@keyframes blob {\n${shapes.slice(1).map((s, i) => `  ${short2(((i + 1) / TURNS) * 100)}% {\n    clip-path: ${shapeCss(s)};\n  }\n`).join('')}}\n`,
  };
}

/* ---------- all of it ---------- */

export type Format = 'html' | 'css' | 'tailwind' | 'react' | 'svg' | 'png' | 'guide';
export const FORMATS: Record<Kind, Format[]> = { divider: ['html', 'css', 'tailwind', 'react', 'svg', 'png', 'guide'], picture: ['png', 'svg', 'css', 'tailwind'], blob: ['svg', 'png', 'css', 'tailwind'] };
export const LABELS: Record<Format, string> = { html: 'HTML', css: 'CSS', tailwind: 'Tailwind', react: 'React', svg: 'SVG', png: 'PNG', guide: 'AI guide' };
/** Without code for a picture, which is drawn when it is asked for. */
export interface Output { code?: string; file: string; mime: string; note: string }

/** What to give out until another one is chosen. An SVG has the shape of a photo, not the photo. */
export const usualOf = (s: Settings): Format => (s.kind === 'blob' && s.blob.fill === 'photo' ? 'png' : FORMATS[s.kind][0]);
/** What all its files are called. */
export const fileOf = (s: Settings) => (s.kind === 'divider' ? nameOf(s.divider) : s.kind === 'picture' ? `layered-${s.picture.edge}` : 'blob');

export function outputOf(s: Settings, format: Format): Output {
  const name = fileOf(s), d = s.divider, b = s.blob, still = 'It stands still for people who ask for less motion.';
  if (format === 'png') {
    const { w, h } = sizeOf(s.picture);
    return { file: `${name}.png`, mime: 'image/png', note: s.kind === 'divider' ? `${WIDTH * 2}×${d.height * 2} px, sharp on dense screens.` : s.kind === 'picture' ? `${w}×${h} px, or twice that.` : `${SIDE * 2}×${SIDE * 2} px, see-through around the blob.` };
  }
  if (format === 'svg') {
    return s.kind === 'divider' ? { code: dividerSvg(d), file: `${name}.svg`, mime: 'image/svg+xml', note: `For Figma, or an img tag between the sections.${isMoving(d) ? ` ${still}` : ''}` }
      : s.kind === 'picture' ? { code: pictureSvg(s.picture), file: `${name}.svg`, mime: 'image/svg+xml', note: 'Sharp at any size. In Figma each layer is a shape you can edit.' }
      : { code: blobSvg(b), file: `${name}.svg`, mime: 'image/svg+xml', note: b.fill === 'photo' ? 'The shape alone: put it over your photo in Figma as a mask.' : b.moves ? `One file that moves by itself, also in an img tag. ${still}` : 'Sharp at any size, and a shape you can edit in Figma.' };
  }
  if (format === 'css' || format === 'tailwind') {
    const made = s.kind === 'divider' ? maskRule(d) : s.kind === 'picture' ? pictureRule(s.picture) : blobRule(b), code = (format === 'css' ? asClass : asUtility)(made.name, made.rule) + ('after' in made ? made.after : '');
    const where = s.kind === 'divider' ? `One class on the section ${d.hangs ? 'above' : 'below'}. Its own background takes the shape: a color, a gradient or a photo.` : s.kind === 'picture' ? 'A background for a section or a whole page. The picture is inside the code.' : b.fill === 'photo' ? 'A class for the img tag of your photo.' : 'A class for an empty element, as wide as you like.';
    return { code, file: `${made.name}.css`, mime: 'text/css', note: format === 'css' ? where : `${where} In your CSS file it is a class of Tailwind 4, so md:${made.name} works too.` };
  }
  if (format === 'react') return { code: dividerReact(d), file: `${name}.tsx`, mime: 'text/plain', note: `A component that takes the ${d.clear ? 'color' : 'two colors'} as props.` };
  if (format === 'guide') return { code: dividerGuide(d), file: `${name}.md`, mime: 'text/markdown', note: 'The code and when to use it, for Claude, Cursor or any coding assistant.' };
  return { code: `${dividerHtml(d)}\n<style>\n${dividerCss(d)}</style>\n`, file: `${name}.html`, mime: 'text/html', note: `Goes between the two sections, and keeps its shape on small screens.${isMoving(d) ? ` ${still}` : ''}` };
}
