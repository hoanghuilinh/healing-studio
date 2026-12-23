// What a gradient is used for, and how CSS, Tailwind and SVG write it.
import { modes, type DarkBy } from '../../lib/dark-mode';
import { hexToRgb } from '../../engine/color';
import { BLENDS, agreed, inOrder, inSteps, reachOf, toldBlend, type Blend, type Gradient, type Stop } from './gradient';

export type Use = 'background' | 'text' | 'border' | 'overlay';
export const USES: { id: Use; label: string }[] = [{ id: 'background', label: 'Background' }, { id: 'text', label: 'Text' }, { id: 'border', label: 'Border' }, { id: 'overlay', label: 'Overlay' }];
/** The class in the code. */
export const CLASS: Record<Use, string> = { background: 'gradient', text: 'gradient-text', border: 'gradient-border', overlay: 'photo-shade' };

/** The look of a border: how thick, how round, and whether what is behind shows inside it. */
export interface Frame { line: number; radius: number; hollow: boolean }
export const LINE = [1, 12] as const, RADIUS = [0, 48] as const;

/* ---------- one gradient ---------- */

const num = (v: number) => String(+v.toFixed(1));
/** A colour as CSS writes it: hex, or rgb() where it lets something through. */
export const colourCss = ({ hex, alpha }: Pick<Stop, 'hex' | 'alpha'>) =>
  (alpha >= 100 ? hex.toLowerCase() : `rgb(${hexToRgb(hex).map((v) => Math.round(v * 255)).join(' ')} / ${num(alpha)}%)`);

/** Places are left out where a browser puts the colours there by itself. */
function list(all: Stop[]): string {
  const even = all.every((s, i) => Math.abs(s.at - (i * 100) / (all.length - 1)) < 0.05);
  return all.map((s) => colourCss(s) + (even ? '' : ` ${num(s.at)}%`)).join(', ');
}
const at = (g: Gradient) => (g.x === 50 && g.y === 50 ? '' : `at ${num(g.x)}% ${num(g.y)}%`);
/** What stands before the colours: which way it goes, and the blend where it is not the classic one. */
function way(g: Gradient, blend: Blend): string {
  const own = g.shape === 'linear' ? [`${num(g.angle)}deg`] : g.shape === 'radial' ? [g.circle ? 'circle' : '', at(g)] : [g.angle ? `from ${num(g.angle)}deg` : '', at(g)];
  return [...own, blend === 'srgb' ? '' : `in ${blend}`].filter(Boolean).join(' ');
}
const call = (g: Gradient, stops: Stop[], blend: Blend) => `${g.shape}-gradient(${[way(g, blend), list(stops)].filter(Boolean).join(', ')})`;

const told = (g: Gradient): Gradient => ({ ...g, blend: toldBlend(g) });
/** Whether CSS has words for it that every browser of today takes the same way. For soft ends it has none. */
const plain = (g: Gradient) => !g.soft && agreed(g);
/** For browsers of today, and the same one in words that older ones know too. Both are one where the newer words would not do. */
export function imagesOf(of: Gradient): { now: string; any: string } {
  const g = told(of);
  const any = call(g, inSteps(g, plain(g) ? 4 : 2), 'srgb');
  return { any, now: g.blend === 'srgb' || !plain(g) ? any : call(g, inOrder(g.stops), g.blend) };
}
/** Just as somebody wrote it, also where browsers do not blend it alike. */
export const imageAsWritten = (g: Gradient) => call(g, inOrder(g.stops), g.blend);

/* ---------- CSS ---------- */

export const PAGE = { light: '#FFFFFF', dark: '#18181B' };
interface Block { set: string[]; before?: string[]; plain?: string[]; note?: string }

/** What a class sets. `plain` is what it sets on paper and in high contrast, where backgrounds are left out. */
function blockOf(g: Gradient, use: Use, frame: Frame, images: string[]): Block {
  const name = CLASS[use];
  const twice = (write: (image: string) => string) => images.map(write);
  if (use === 'text') {
    return {
      set: [...twice((i) => `background: ${i}`), '-webkit-background-clip: text', 'background-clip: text', 'color: transparent'],
      plain: ['background: none', 'color: CanvasText'], note: 'On paper and in high contrast there are no backgrounds, and see-through text would be gone.',
    };
  }
  if (use === 'overlay') return { set: ['position: absolute', 'inset: 0', ...twice((i) => `background: ${i}`), 'pointer-events: none'] };
  if (use === 'background') return { set: twice((i) => `background: ${i}`) };
  if (!frame.hollow) {
    const inside = `linear-gradient(var(--${name}-inside), var(--${name}-inside)) padding-box`;
    return { set: [`border: ${frame.line}px solid transparent`, `border-radius: ${frame.radius}px`, ...twice((i) => `background: ${inside}, ${i} border-box`)] };
  }
  return {
    set: ['position: relative', `border-radius: ${frame.radius}px`],
    before: [
      'content: ""', 'position: absolute', 'inset: 0', `padding: ${frame.line}px`, 'border-radius: inherit', ...twice((i) => `background: ${i}`),
      // All of it, less what is inside the padding.
      '-webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', '-webkit-mask-composite: xor',
      'mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)', 'pointer-events: none',
    ],
    plain: [`border: ${frame.line}px solid`],
  };
}
const PLAIN = '@media print, (forced-colors: active)';
const lines = (all: string[], pad: string) => all.map((l) => `${pad}${l};\n`).join('');

export interface Whole extends Frame { use: Use; darkBy: DarkBy }
/** The two colours inside a border that is not see-through. */
const vars = (s: Whole) => (s.use === 'border' && !s.hollow ? `${modes(...([PAGE.light, PAGE.dark].map((c) => [`${CLASS[s.use]}-inside: ${c.toLowerCase()}`]) as [string[], string[]]), s.darkBy)}\n` : '');

/** The same everywhere, as a shade may be: that is a colour and no gradient. */
const flat = (g: Gradient, use: Use) => (use === 'overlay' && g.stops.every((s) => colourCss(s) === colourCss(g.stops[0])) ? g.stops[0] : null);
/** A line with var() in it is only looked into when it is too late to fall back on the one before it: there, one line has to do for every browser. */
function linesOf(g: Gradient, { use, hollow }: Whole): string[] {
  const one = flat(g, use), { now, any } = imagesOf(g);
  return one ? [colourCss(one)] : (use === 'border' && !hollow) || now === any ? [any] : [any, now];
}
export function cssOf(g: Gradient, s: Whole): string {
  const name = CLASS[s.use], b = blockOf(g, s.use, s, linesOf(g, s));
  return `${vars(s)}.${name} {\n${lines(b.set, '  ')}}\n`
    + (b.before ? `\n.${name}::before {\n${lines(b.before, '  ')}}\n` : '')
    + (b.plain ? `\n${b.note ? `/* ${b.note} */\n` : ''}${PLAIN} {\n  .${name} {\n${lines(b.plain, '    ')}  }\n}\n` : '');
}

/* ---------- Tailwind 4 ---------- */

/** A clear one written with /0 loses its colour, and round the colour wheel its hue counts: there it stays whole. */
const arbitrary = (s: Stop, blend: Blend) => (!s.alpha && blend === 'oklch' ? `[${colourCss(s).replaceAll(' / ', '/').replaceAll(' ', '_')}]`
  : `[${s.hex.toLowerCase()}]${s.alpha >= 100 ? '' : `/${num(s.alpha).includes('.') ? `[${num(s.alpha)}%]` : num(s.alpha)}`}`);
const SIDE: Record<number, string> = { 0: 't', 90: 'r', 180: 'b', 270: 'l' };
/** Its own classes: they know three colours and no soft ends. Null where that is not enough. `asWritten`: also where browsers do not blend it alike. */
export function classesOf(of: Gradient, use: Use, asWritten = false): string | null {
  const g = asWritten ? of : told(of);
  const all = inOrder(g.stops), names = ['from', 'via', 'to'].filter((_, i) => all.length > 2 || i !== 1);
  if (use === 'border' || g.soft || !(asWritten || agreed(g)) || all.length > 3) return null;
  const mode = g.blend === 'oklab' ? '' : `/${g.blend}`, where = at(g).replaceAll(' ', '_');
  const one = flat(g, use), side = SIDE[g.angle];
  const image = one ? '' : g.shape === 'linear' ? `bg-linear-${side ? `to-${side}` : num(g.angle)}${mode}`
    : g.shape === 'radial' ? (g.circle || where ? `bg-radial-[${[g.circle ? 'circle' : '', where].filter(Boolean).join('_')}_in_${g.blend}]` : `bg-radial${mode}`)
      : where ? `bg-conic-[from_${num(g.angle)}deg_${where}_in_${g.blend}]` : g.angle ? `bg-conic-${num(g.angle)}${mode}` : `bg-conic${mode}`;
  const even = all.every((s, i) => Math.abs(s.at - (i * 100) / (all.length - 1)) < 0.05);
  const stops = one ? [`bg-${arbitrary(one, g.blend)}`] : all.flatMap((s, i) => [`${names[i]}-${arbitrary(s, g.blend)}`, ...(even ? [] : [`${names[i]}-${Number.isInteger(s.at) ? `${s.at}%` : `[${num(s.at)}%]`}`])]);
  const rest = { background: [], text: ['bg-clip-text', 'text-transparent', 'print:text-black', 'forced-colors:text-[CanvasText]'], overlay: ['pointer-events-none', 'absolute', 'inset-0'] }[use];
  return [...rest.slice(0, use === 'overlay' ? 3 : 0), image, ...stops, ...(use === 'text' ? rest : [])].filter(Boolean).join(' ');
}

/** A class of one's own for what they cannot do. Browsers that Tailwind 4 runs in know the newer blends. */
export function utilityOf(g: Gradient, s: Whole): string {
  const name = CLASS[s.use], one = flat(g, s.use), b = blockOf(g, s.use, s, [one ? colourCss(one) : imagesOf(g).now]);
  return `@import "tailwindcss";\n\n${vars(s)}@utility ${name} {\n${lines(b.set, '  ')}`
    + (b.before ? `\n  &::before {\n${lines(b.before, '    ')}  }\n` : '')
    + (b.plain ? `\n  ${PLAIN} {\n${lines(b.plain, '    ')}  }\n` : '') + '}\n';
}

/* ---------- SVG ---------- */

/** A picture of it, or null: SVG has no conic gradients. Design apps read its colours as a gradient they can edit. */
export function svgOf(g: Gradient, w = 1600, h = 900): string | null {
  if (g.shape === 'conic') return null;
  const stops = inSteps(g, 2, true).map((s) => `      <stop offset="${num(s.at)}%" stop-color="${s.hex.toLowerCase()}"${s.alpha < 100 ? ` stop-opacity="${+(s.alpha / 100).toFixed(3)}"` : ''}/>\n`).join('');
  const RAD = Math.PI / 180, round = (v: number) => +v.toFixed(2);
  let open: string;
  if (g.shape === 'linear') {
    const sin = Math.sin(g.angle * RAD), cos = Math.cos(g.angle * RAD), half = (Math.abs(w * sin) + Math.abs(h * cos)) / 2;
    open = `linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${round(w / 2 - sin * half)}" y1="${round(h / 2 + cos * half)}" x2="${round(w / 2 + sin * half)}" y2="${round(h / 2 - cos * half)}"`;
  } else {
    const { rx, ry } = reachOf(g, w, h), x = (g.x / 100) * w, y = (g.y / 100) * h;
    open = g.circle ? `radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${round(x)}" cy="${round(y)}" r="${round(rx)}"`
      : `radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${round(x)} ${round(y)}) scale(${round(rx)} ${round(ry)})"`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n  <defs>\n    <${open}>\n${stops}    </${open.split(' ')[0]}>\n  </defs>\n  <rect width="${w}" height="${h}" fill="url(#g)"/>\n</svg>\n`;
}

export const spaceOf = (blend: Blend) => BLENDS.find((b) => b.id === blend)!.space;
