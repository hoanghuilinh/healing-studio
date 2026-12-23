import { hexToRgb } from '../../engine/color';
import type { DarkBy } from '../../lib/dark-mode';
import { toCode } from '../../lib/share';
import { toolKey } from '../../lib/storage';
import { CLASS, LINE, RADIUS, USES, classesOf, colourCss, cssOf, spaceOf, svgOf, utilityOf, type Frame, type Use } from './code';
import { colourAt, inOrder, isGradient, standing, toldBlend, worst, type Gradient } from './gradient';
import { READY, SHADES } from './ready';

export const DRAFT_KEY = toolKey('css-gradient', 'draft');

export interface Settings extends Frame {
  use: Use;
  /** The gradient of a background, of text and of a border, and the one that lies over a photo: one that suits neither would be lost when the other is looked at. */
  main: Gradient;
  shade: Gradient;
  words: string;
  darkBy: DarkBy;
}
export const DEFAULTS: Settings = { use: 'background', main: READY[0].list[0].set, shade: SHADES[0].list[0].set, words: 'Make it glow', line: 2, radius: 16, hollow: false, darkBy: 'system' };
export const MAX_WORDS = 60;

export function isSettings(v: unknown): v is Settings {
  const s = v as Partial<Settings> | null, within = (x: unknown, [least, most]: readonly [number, number]) => typeof x === 'number' && x >= least && x <= most;
  return typeof s === 'object' && !!s && USES.some((u) => u.id === s.use) && isGradient(s.main) && isGradient(s.shade)
    && typeof s.words === 'string' && s.words.length <= MAX_WORDS && within(s.line, LINE) && within(s.radius, RADIUS)
    && typeof s.hollow === 'boolean' && (s.darkBy === 'system' || s.darkBy === 'class');
}

/** The one of the two that is being looked at. */
export const partOf = (use: Use) => (use === 'overlay' ? 'shade' : 'main');
export const gradientOf = (s: Settings) => s[partOf(s.use)];

/* ---------- what goes out ---------- */

export type Format = 'css' | 'tailwind' | 'svg' | 'guide';
export interface Output { label: string; code: string; file: string; mime: string; note: string }
export const FORMATS: { id: Format; label: string }[] = [{ id: 'css', label: 'CSS' }, { id: 'tailwind', label: 'Tailwind' }, { id: 'svg', label: 'SVG' }, { id: 'guide', label: 'AI guide' }];

/** Where the shade is strongest, a little in from the edge. */
function spot(g: Gradient): string {
  const { x, y } = standing(g), way = [['left: 24px', 'left: 50%', 'right: 24px'][x], ['top: 24px', 'top: 50%', 'bottom: 24px'][y]];
  return [...way, ...(x === 1 || y === 1 ? [`translate: ${x === 1 ? '-50%' : '0'} ${y === 1 ? '-50%' : '0'}`] : [])].join('; ');
}
const HTML: Record<Use, (g: Gradient) => string> = {
  background: () => '<section class="gradient">…</section>',
  text: () => '<h1>Plain words, <span class="gradient-text">glowing words</span></h1>',
  border: () => '<div class="gradient-border">…</div>',
  overlay: (g) => `<div style="position: relative">\n  <img src="photo.jpg" alt="…">\n  <div class="photo-shade"></div>\n  <p style="position: absolute; ${spot(g)}; color: white">Words on the photo</p>\n</div>`,
};
const RULES: Record<Use, (s: Settings) => string[]> = {
  background: (s) => {
    const [white, dark] = ['#FFFFFF', '#17141F'].map((c) => worst(s.main, c)), at = (v: number) => `${(Math.floor(v * 10) / 10).toFixed(1)}:1`;
    return [`Words on it are ${white >= dark ? 'white' : '#17141f'}: ${at(Math.max(white, dark))} at worst${Math.max(white, dark) < 4.5 ? ', which is too little for small text. Keep it to large headings, or put small text on a plain surface' : ''}.`,
      'Use it once on a screen. The rest stays plain.'];
  },
  text: () => ['For a few words in a heading, from 24px up. Never for running text.', 'Put the class on a `<span>` around the words, not on the whole line: the colours then end where the words end.', 'Do not remove the block for print and high contrast: the words would be gone there.'],
  border: (s) => [s.hollow ? 'What is behind shows inside the border. The words need to read on that.' : `The inside takes --${CLASS.border}-inside. Set it to the colour of your surface.`, 'For one card or button that matters more than the others.'],
  overlay: () => ['Put it between the photo and the words, in a box with `position: relative`.', 'Keep the words where the shade is strongest.', 'Do not darken the photo itself: another photo would need another file.'],
};

export function outputOf(s: Settings, format: Format): Output {
  const g = gradientOf(s), name = CLASS[s.use], goes = s.use === 'overlay' ? 'It goes between the photo and the words, in a box with position: relative. ' : '';
  if (format === 'tailwind') {
    const classes = classesOf(g, s.use);
    return classes ? { label: 'Classes', code: `${classes}\n`, file: `${name}.txt`, mime: 'text/plain', note: goes ? 'Classes of Tailwind 4 for an empty element between the photo and the words, in a box with relative.' : 'Classes of Tailwind 4, for any element.' }
      : { label: 'Tailwind', code: utilityOf(g, s), file: `${name}.css`, mime: 'text/css', note: `${goes}A class of your own for Tailwind 4: ${s.use === 'border' ? 'it has none for a gradient border' : 'its own ones do not reach this gradient'}. It works with md:, hover: and the rest.` };
  }
  const svg = format === 'svg' ? svgOf(g) : null;
  if (svg) return { label: 'SVG', code: svg, file: `${name}.svg`, mime: 'image/svg+xml', note: 'A picture of 1600×900 to scale as you like. Paste it into Figma or Illustrator and its colours stay a gradient you can edit.' };
  const css = cssOf(g, s);
  if (format !== 'guide') return { label: 'CSS', code: css, file: `${name}.css`, mime: 'text/css', note: goes + (css.includes(' in ok') ? `The first line is for browsers from before 2024. Newer ones take the second.${toldBlend(g) === g.blend ? '' : ' Beside white, black or grey, Vivid is the same as Even: that is why it says oklab.'}` : 'It looks the same in every browser.') };
  const stops = inOrder(g.stops).map((c) => `${colourCss(c)} at ${c.at}%`).join(', ');
  return {
    label: 'Guide', file: `${name}.md`, mime: 'text/markdown', note: 'The code and when to use it, for Claude, Cursor or any coding assistant.',
    code: `# Gradient: ${USES.find((u) => u.id === s.use)!.label.toLowerCase()}

A ${g.shape} gradient, blended in ${spaceOf(g.blend)}: ${stops}. Use the class \`${name}\`. Do not write a new gradient, and do not change its colours one by one.

\`\`\`css
${css}\`\`\`

\`\`\`html
${HTML[s.use](g)}
\`\`\`

${RULES[s.use](s).map((r) => `- ${r}`).join('\n')}
`,
  };
}

/** How many colours the gradient tool holds. */
const HELD = 6;
/**
 * The gradient tool with the same colours, where it becomes a picture, a wallpaper or a video. All its
 * colours are solid and blend evenly: more go in where that would look different.
 */
export function pictureLink(g: Gradient): string | null {
  const stops = inOrder(g.stops);
  if (stops.length > HELD || stops.some((c) => c.alpha < 100)) return null;
  const apart = (at: number) => { const [a, b] = [colourAt(g, at), colourAt({ stops, blend: 'oklab', soft: false }, at)].map((s) => hexToRgb(s.hex)); return Math.max(...a.map((v, i) => Math.abs(v - b[i]) * 255)); };
  while (stops.length < HELD) {
    const off = Array.from({ length: 24 }, (_, i) => apart(i * 4 + 4)), most = Math.max(...off);
    if (most < 6) break;
    stops.push(colourAt(g, off.indexOf(most) * 4 + 4));
  }
  // Its radial one is a circle, measured in heights of a picture of 16:10.
  const reach = Math.hypot((Math.max(g.x, 100 - g.x) / 100) * 1.6, Math.max(g.y, 100 - g.y) / 100);
  const dial = g.shape === 'radial' ? Math.min(1, (reach - 0.25) / 1.15) : (g.angle % 360) / 360;
  return `/tools/gradient#d=${toCode({ style: g.shape, colours: inOrder(stops).map((c, i) => ({ hex: c.hex, stop: c.at / 100, x: (i + 1) / (stops.length + 1), y: 0.5 })), params: { [g.shape]: [dial] }, center: { x: g.x / 100, y: g.y / 100 }, grain: 0, paletteName: 'Custom' })}`;
}
