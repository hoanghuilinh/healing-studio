// Everything the tool gives out, for each of its three kinds. The pages under /tools/shape take only the
// writer they need.
import { blobOutput } from './code-blob';
import { dividerCss, dividerFormats, dividerHtml, dividerOutput, nameOf } from './code-divider';
import { pictureOutput } from './code-picture';
import { behindOf, isMoving } from './layers';
import type { Format, Output } from './markup';
import type { Divider, Kind, Settings } from './settings';

function dividerGuide(d: Divider): string {
  const what = { waves: 'waves', arcs: 'arcs', peaks: 'peaks', slant: 'a slant', steps: 'steps', drips: 'dripping paint', torn: 'torn paper' }[d.edge], ink = d.hangs ? 'above' : 'below';
  const rules = [
    d.clear ? `\`--${ink}\` is the background of the section ${ink} it. The ${d.hangs ? 'start of the section below' : 'end of the section above'} shows behind the shape: give that section ${d.height}px more padding there.`
      : '`--above` is the background of the section before it, `--below` that of the section after it. Set both to the colors those sections have, dark mode included.',
    ...(behindOf(d) ? ['`--behind` is the color of the layer that lies furthest behind. It may be any color.'] : []),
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

const FORMATS: Record<Kind, Format[]> = { divider: ['html', 'css', 'tailwind', 'react', 'svg', 'png', 'guide'], picture: ['png', 'svg', 'css', 'tailwind'], blob: ['svg', 'png', 'css', 'tailwind'] };
export const formatsOf = (s: Settings) => (s.kind === 'divider' ? dividerFormats(s.divider, FORMATS.divider) : FORMATS[s.kind]);
/** What to give out: the one that was chosen, or the usual one. An SVG has the shape of a photo, not the photo. */
export const formatOf = (s: Settings, chosen?: Format): Format => formatsOf(s).find((f) => f === chosen) ?? (s.kind === 'blob' && s.blob.fill === 'photo' ? 'png' : FORMATS[s.kind][0]);

export function outputOf(s: Settings, format: Format): Output {
  if (s.kind === 'picture') return pictureOutput(s.picture, format);
  if (s.kind === 'blob') return blobOutput(s.blob, format);
  if (format === 'guide') return { code: dividerGuide(s.divider), file: `${nameOf(s.divider)}.md`, mime: 'text/markdown', note: 'The code and when to use it, for Claude, Cursor or any coding assistant.' };
  return dividerOutput(s.divider, format);
}
