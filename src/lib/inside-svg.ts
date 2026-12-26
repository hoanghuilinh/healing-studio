// A picture of somebody's own as a part of an SVG that other programs open. It comes with the first file that has one.
// A photo goes in as a PNG. A drawing stays one, and looks there as it does by itself:
// - Its stylesheet would speak for everything in the file: a favicon says path{fill:red}, and so a whole QR code would
//   be one red square. What it says is written into the parts it speaks of.
// - An SVG inside an SVG is left out by some programs. It becomes a group, moved and scaled to its place.
import { drawPicture, newCanvas } from './draw-picture';
import { canvasBlob } from './save';
import { ownCss, type LoadedImage } from './upload';

const NS = 'http://www.w3.org/2000/svg', XLINK = 'http://www.w3.org/1999/xlink', XML = 'http://www.w3.org/XML/1998/namespace';

export interface Box { x: number; y: number; w: number; h: number }

/** How strong a selector is, as CSS counts: ids, then classes and the like, then names. */
const strength = (s: string) => [/#[\w-]+/g, /\.[\w-]+|\[[^\]]*\]|:[\w-]+/g, /(^|[\s>+~])[a-z]/gi].reduce((n, r) => n * 100 + (s.match(r)?.length ?? 0), 0);

/** Writes the rules of its stylesheets into its parts. What goes out is looked at once more: an address may be spelled so that only a browser knows it (`\75rl(...)`). */
function tellParts(svg: SVGSVGElement, parts: SVGElement[]) {
  const says: { one: string; style: string; at: number }[] = [], rest: string[] = [];
  const read = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) for (const one of rule.selectorText.split(/,(?![^(]*\))/)) says.push({ one, style: rule.style.cssText, at: strength(one) });
      else if (rule instanceof CSSGroupingRule) { if (!(rule instanceof CSSMediaRule) || matchMedia(rule.media.mediaText).matches) read(rule.cssRules); }
      else rest.push(ownCss(rule.cssText)); // Fonts and movements have names of their own.
    }
  };
  for (const el of parts.filter((p) => p.localName === 'style')) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(el.textContent ?? '');
    read(sheet.cssRules);
  }
  says.sort((a, b) => a.at - b.at);
  // What is said last counts, and what a part says of itself comes after all rules.
  const told = parts.map((el) => [...says.filter(({ one }) => el.matches(one)).map(({ style }) => style), el.getAttribute('style')].filter(Boolean).join(';'));
  parts.forEach((el, i) => { if (told[i]) el.style.cssText = told[i]; });
  // By itself a drawing is seen, as large as it is asked to be, and ends where its picture ends, whatever its style says.
  svg.removeAttribute('overflow');
  for (const p of ['width', 'height', 'display', 'overflow']) svg.style.removeProperty(p);
  for (const el of parts) if (el.hasAttribute('style')) { if (el.style.length) el.setAttribute('style', ownCss(el.style.cssText).replace(/"(#[^"]+)"/g, '$1')); else el.removeAttribute('style'); }
  parts.filter((p) => p.localName === 'style').forEach((el) => el.remove());
  if (rest.length) svg.prepend(Object.assign(svg.ownerDocument.createElementNS(NS, 'style'), { textContent: rest.join('') }));
}

/** Percentages of these are of what they are put on, unless they say otherwise. */
const OF_WHAT_THEY_ARE_ON = /^((linear|radial)Gradient|pattern|mask|filter)$/, UNITS = ['gradientUnits', 'patternUnits', 'maskUnits', 'filterUnits'];
const ACROSS = /^(x\d?|cx|rx|fx|dx|width)$/, DOWN = /^(y\d?|cy|ry|fy|dy|height)$/, ANY_WAY = /^(f?r|stroke-width|stroke-dashoffset)$/;
/** A size in percent is one of the drawing, and in a group it would be one of the whole file: it is written as a number. */
function countOut(svg: SVGSVGElement, parts: SVGElement[], w: number, h: number) {
  const other = Math.hypot(w, h) / Math.SQRT2;
  for (const el of parts) {
    // An SVG or a symbol further in is what its own parts are measured by.
    if (el === svg || el.parentElement?.closest('svg, symbol') !== svg || (OF_WHAT_THEY_ARE_ON.test(el.localName) && !UNITS.some((u) => el.getAttribute(u) === 'userSpaceOnUse'))) continue;
    for (const { name, value } of Array.from(el.attributes)) {
      const share = /^\s*(-?[\d.]+)%\s*$/.exec(value), whole = ACROSS.test(name) ? w : DOWN.test(name) ? h : ANY_WAY.test(name) ? other : 0;
      if (share && whole) el.setAttribute(name, String(+((Number(share[1]) / 100) * whole).toFixed(4)));
    }
    // Without a size these are as large as the drawing.
    const to = el.localName === 'use' ? svg.ownerDocument.getElementById(el.getAttributeNS(XLINK, 'href')?.slice(1) ?? '') : el;
    if (to && /^(svg|symbol)$/.test(to.localName)) for (const [name, size] of [['width', w], ['height', h]] as const) if (!el.hasAttribute(name)) el.setAttribute(name, String(size));
  }
}

/** Whether something of it reaches over the edge of its picture (`seen`, in its own units), where it is cut off. */
function reachesOver(svg: SVGSVGElement, seen: Box): boolean {
  const here = document.importNode(svg, true), most = Math.max(seen.w, seen.h) * 0.002;
  here.style.cssText += ';position:fixed;left:0;top:0;width:100px;height:100px;opacity:0;pointer-events:none';
  here.setAttribute('aria-hidden', 'true');
  document.body.append(here);
  try {
    const back = here.getScreenCTM()?.inverse();
    return !!back && Array.from(here.querySelectorAll<SVGGraphicsElement>('path, rect, circle, ellipse, line, polyline, polygon, text, image, use')).some((el) => {
      if (el.closest('defs, symbol, clipPath, mask, pattern, marker')) return false;
      const m = el.getScreenCTM();
      if (!m) return false;
      const { x, y, width, height } = el.getBBox();
      if (!width && !height) return false;
      const look = getComputedStyle(el), line = look.stroke === 'none' ? 0 : (parseFloat(look.strokeWidth) || 0) / 2, to = back.multiply(m);
      return [[x - line, y - line], [x + width + line, y - line], [x + width + line, y + height + line], [x - line, y + height + line]].some(([px, py]) => {
        const p = new DOMPoint(px, py).matrixTransform(to);
        return p.x < seen.x - most || p.y < seen.y - most || p.x > seen.x + seen.w + most || p.y > seen.y + seen.h + most;
      });
    });
  } finally {
    here.remove();
  }
}

/** What a style measures by the picture it is in, and a group is none: a place or a size in percent, not a color or a letter. */
const PLACES = ['x', 'y', 'r', 'cx', 'cy', 'rx', 'ry', 'width', 'height', 'stroke-width', 'stroke-dasharray', 'stroke-dashoffset', 'transform', 'transform-origin'];
const byPicture = ({ style }: SVGElement) => PLACES.some((p) => /[\d.](%|vw|vh|vmin|vmax)|center|left|right|top|bottom/.test(style.getPropertyValue(p)));
const OF_THE_FILE = ['width', 'height', 'x', 'y', 'viewBox', 'preserveAspectRatio', 'version', 'baseProfile'];
const round = (v: number) => String(+v.toFixed(3));

/** `text`: an SVG as `loadImageFile` gives it, `width` and `height` as large as that says it is. */
function nested(text: string, width: number, height: number): (at: Box) => string {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.documentElement as unknown as SVGSVGElement;
  // What it is called, and notes of drawing programs. A page reads what stands in a title or a description as its own.
  svg.querySelectorAll('title, desc, metadata').forEach((el) => el.remove());
  const parts = [svg, ...Array.from(svg.querySelectorAll<SVGElement>('*'))];
  for (const el of parts) for (const { name, namespaceURI } of Array.from(el.attributes)) if (namespaceURI && ![XLINK, XML].includes(namespaceURI)) el.removeAttribute(name);
  tellParts(svg, parts);
  // What a part points to: under its older name, the only one that many programs know.
  for (const el of parts) if (el.hasAttribute('href')) { if (!el.hasAttributeNS(XLINK, 'href')) el.setAttributeNS(XLINK, 'xlink:href', el.getAttribute('href')!); el.removeAttribute('href'); }

  const box = (svg.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number), [vx, vy, vw, vh] = box.length === 4 && box[2] > 0 && box[3] > 0 ? box : [0, 0, width, height];
  const fit = svg.getAttribute('preserveAspectRatio') ?? '', where = (axis: string) => (fit.includes(`${axis}Min`) ? 0 : fit.includes(`${axis}Max`) ? 1 : 0.5);
  /** Where its own 0 comes to lie in a place, and how large one of its units is there. */
  const into = ({ x, y, w, h }: Box) => {
    const all = [w / vw, h / vh], one = fit.includes('slice') ? Math.max(...all) : Math.min(...all), [kx, ky] = fit.includes('none') ? all : [one, one];
    return { x: x + (w - vw * kx) * where('x') - vx * kx, y: y + (h - vh * ky) * where('Y') - vy * ky, kx, ky };
  };
  const by = into({ x: 0, y: 0, w: width, h: height }), seen = { x: -by.x / by.kx, y: -by.y / by.ky, w: width / by.kx, h: height / by.ky };
  const make = (tag: string, say: Record<string, string> = {}, ...inside: Node[]) => { const el = doc.createElementNS(NS, tag); for (const [k, v] of Object.entries(say)) el.setAttribute(k, v); el.append(...inside); return el; };
  const edge = `M${round(seen.x)} ${round(seen.y)}h${round(seen.w)}v${round(seen.h)}h${round(-seen.w)}z`;
  // A color behind all of it, as only an SVG by itself has one.
  const ground = svg.style.backgroundColor;
  if (ground) svg.prepend(make('path', { d: edge, fill: ground, 'fill-opacity': '1', stroke: 'none' }));
  const write = (el: Element) => new XMLSerializer().serializeToString(el).replace(` xmlns="${NS}"`, '');

  // What these do cannot be counted out: they stay an SVG in an SVG.
  if (parts.some(byPicture) || Array.from(svg.querySelectorAll('style')).some((el) => el.textContent?.includes('@keyframes'))) {
    svg.setAttribute('viewBox', [vx, vy, vw, vh].join(' '));
    return ({ x, y, w, h }) => {
      for (const [k, v] of Object.entries({ x, y, width: w, height: h })) svg.setAttribute(k, round(v));
      return write(svg);
    };
  }

  countOut(svg, parts, vw, vh);
  const over = reachesOver(svg, seen);
  let group = make('g');
  for (const { name, value, namespaceURI } of Array.from(svg.attributes)) if (!OF_THE_FILE.includes(name)) group.setAttributeNS(namespaceURI, name, value);
  if (parts.some((el) => el.hasAttributeNS(XLINK, 'href'))) group.setAttributeNS('http://www.w3.org/2000/xmlns/', 'xmlns:xlink', XLINK);
  while (svg.firstChild) group.append(svg.firstChild);
  if (over) group = make('g', { 'clip-path': 'url(#own-edge)' }, make('clipPath', { id: 'own-edge' }, make('path', { d: edge })), group);
  return (at) => {
    const { x, y, kx, ky } = into(at);
    group.setAttribute('transform', `translate(${round(x)} ${round(y)}) scale(${+kx.toPrecision(6)}${kx === ky ? '' : ` ${+ky.toPrecision(6)}`})`);
    return write(group);
  };
}

/** Not the file itself: programs know no WebP or AVIF in an SVG, and do not turn a photo as its notes say. */
async function photo({ image, width, height }: LoadedImage, most: number): Promise<(at: Box) => string> {
  const k = Math.min(1, most / Math.max(width, height)), c = newCanvas(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))) as HTMLCanvasElement;
  drawPicture(c.getContext('2d')!, image, 0, 0, c.width, c.height);
  const blob = await canvasBlob(c), reader = new FileReader();
  const url = await new Promise<string>((done, failed) => { reader.onload = () => done(reader.result as string); reader.onerror = () => failed(reader.error); reader.readAsDataURL(blob); });
  return ({ x, y, w, h }) => `<image xmlns:xlink="${XLINK}" xlink:href="${url}" x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}"/>`;
}

/** Its code for the place where it is to stand. A photo takes at most `most` pixels on a side along. */
export const insideSvg = async (own: LoadedImage, most: number) => (own.svg ? nested(own.svg, own.width, own.height) : photo(own, most));
