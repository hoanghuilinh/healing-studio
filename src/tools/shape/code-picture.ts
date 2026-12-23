// A picture of many layers as an SVG, or as a class with the picture in it.
import type { Rule } from '../../lib/css-rule';
import { svgUrl } from '../../lib/svg-url';
import { pictureLayers } from './layers';
import { attributes, classOutput, pathTag, type Format, type Output } from './markup';
import { sizeOf, type Picture } from './settings';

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

export function pictureOutput(p: Picture, format: Format): Output {
  const { w, h } = sizeOf(p), name = `layered-${p.edge}`;
  if (format === 'png') return { file: `${name}.png`, mime: 'image/png', note: `${w}×${h} px, or twice that.` };
  if (format === 'svg') return { code: pictureSvg(p), file: `${name}.svg`, mime: 'image/svg+xml', note: 'Sharp at any size. In Figma each layer is a shape you can edit.' };
  return classOutput(pictureRule(p), format, 'A background for a section or a whole page. The picture is inside the code.');
}
