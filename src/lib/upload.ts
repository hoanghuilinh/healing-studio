// Pictures people bring into a tool: read and drawn in the browser, never sent anywhere.
import { toast } from 'sonner';
import { isDrawing } from './draw-picture';
import { IMAGE_TYPES, ONLY_LINK, SVG_TYPE, isLink, typeOf } from './drop';
import { whyFailed } from './not-loaded';

export { IMAGE_ACCEPT } from './drop';
const MAX_BYTES = 40 * 1024 * 1024;

export interface LoadedImage {
  /** Ready to draw on a canvas. */
  image: HTMLImageElement;
  width: number;
  height: number;
  /** File name without its extension, for the exported file. */
  name: string;
  /** Object URL behind image: revoke it with URL.revokeObjectURL when the image is replaced. */
  url: string;
  /** For an SVG, its cleaned source: the logo intro draws its strokes from it. */
  svg?: string;
}

const isHeic = (type: string) => /^image\/hei[cf]/.test(type);

/** The shortest long side an SVG is opened at: icons are often 24 px and logos 50 mm (190 px), and would be exported at that size. */
const SVG_MIN = 512;
/** What the units of a drawing program come to in pixels. */
const PX: Record<string, number> = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };

/** What an SVG says. Drawing programs also write Latin-1, Windows-1251 or UTF-16, as the first line of the file tells, and pack it (.svgz). */
async function wordsOf(file: Blob): Promise<string> {
  const [zip, zip2] = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  const plain = zip === 0x1f && zip2 === 0x8b ? new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))) : file;
  const bytes = new Uint8Array(await plain.arrayBuffer()), [a, b] = bytes;
  const named = /encoding\s*=\s*["']([\w-]+)/.exec(new TextDecoder('latin1').decode(bytes.subarray(0, 150)))?.[1] ?? '';
  const as = a === 0xff || b === 0 ? 'utf-16le' : a === 0xfe || a === 0 ? 'utf-16be' : /^utf-?16/i.test(named) ? '' : named;
  try { return new TextDecoder(as || 'utf-8').decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}

/**
 * A stylesheet without what it takes from outside its file. All else stays: the colors of a drawing often stand beside the
 * font that it asks Google for. Of a drawing with a light and a dark look (a favicon) it is always the light one: a
 * picture is not to change with the device it is opened on.
 */
export const ownCss = (css: string) => css
  .replace(/(prefers-)?color-scheme\s*:([^;{})]+)/gi, (_, asks, what) => (!asks ? 'color-scheme:light' : /dark/i.test(what) ? 'max-width:0' : 'min-width:0'))
  .replace(/@import\s*(?:url\((?:\s*"[^"]*"\s*|\s*'[^']*'\s*|[^)"']*)\)|"[^"]*"|'[^']*')[^;{}]*;?/gi, '')
  .replace(/url\((?!\s*["']?\s*(?:#|data:))(?:\s*"[^"]*"\s*|\s*'[^']*'\s*|[^)"']*)\)/gi, 'none');

const SVG = 'http://www.w3.org/2000/svg';
function readSvg(text: string): Document | null {
  const as = (source: string) => {
    const doc = new DOMParser().parseFromString(source, SVG_TYPE), { localName, namespaceURI } = doc.documentElement;
    return localName === 'svg' && namespaceURI === SVG && !doc.querySelector('parsererror') ? doc : null;
  };
  const doc = as(text);
  if (doc) return doc;
  // Copied out of a web page, which asks for less than a file does: no namespaces, quotes or closed tags. So it is read
  // as a page would and written out again, without what only a page understands (@click, :class, <x:part>).
  const svg = new DOMParser().parseFromString(text, 'text/html').querySelector('svg');
  if (!svg) return null;
  svg.querySelectorAll('*').forEach((el) => { if (el.localName.includes(':')) el.remove(); });
  for (const el of [svg, ...svg.querySelectorAll('*')]) for (const { name, namespaceURI } of [...el.attributes]) if (!namespaceURI && !/^[a-z_][\w.-]*$/i.test(name)) el.removeAttribute(name);
  return as(new XMLSerializer().serializeToString(svg));
}

/**
 * Sites with icons write on the drawing itself that it is turned or mirrored, around its middle. Safari does not look for it
 * there, and in a part of another picture it would be another middle: it goes to what is inside. `box`: what the picture
 * shows, `per`: how many pixels one of its units was.
 */
function turnInside(svg: SVGSVGElement, [x, y, w, h]: number[], per: number) {
  const own = svg.transform.baseVal.consolidate()?.matrix;
  let turn: DOMMatrix;
  try { turn = new DOMMatrix(svg.style.transform || (own ? [own.a, own.b, own.c, own.d, own.e, own.f] : 'none')); } catch { return; }
  if (turn.isIdentity) return;
  const { a, b, c, d, e, f } = turn, mx = x + w / 2, my = y + h / 2, g = svg.ownerDocument.createElementNS(SVG, 'g');
  g.setAttribute('transform', `matrix(${[a, b, c, d, mx + e / per - a * mx - c * my, my + f / per - b * mx - d * my].map((v) => +v.toFixed(5)).join(' ')})`);
  g.append(...Array.from(svg.childNodes));
  svg.append(g);
  svg.removeAttribute('transform');
  svg.style.removeProperty('transform');
}

/** What an SVG may have that no picture can hold: people are told, or they would look for it. */
const LOST = {
  words: 'The words in this SVG are left out: they are parts of a web page. Use a PNG of it instead.',
  picture: 'A picture in this SVG is only a link, so it is left out. Embed it when you save the SVG, or use a PNG.',
};

/**
 * Whether it is no part of a drawing: a script, a piece of a web page, a note of a drawing program, or a name that the
 * browser does not know in an SVG. None of them is drawn. IFRAME is such a name, and yet an iframe once a page has it.
 */
const isStranger = (el: Element) => el.namespaceURI !== SVG || Object.getPrototypeOf(el) === SVGElement.prototype || /^(script|foreignObject)$/.test(el.localName);

/**
 * Makes an SVG safe to draw: drops scripts, foreign HTML, event handlers and links to anything
 * outside the file. Browsers already ignore scripts in an SVG shown as an image, but foreign
 * HTML or outside links can still taint the canvas and stop the export. And a logo goes on inside
 * other files (inside-svg.ts), which people put into pages of their own: nothing of it may come alive there.
 * Also gives the SVG a size when it only has a viewBox, and a larger one when it is as small as an icon.
 */
function sanitizeSvg(text: string): { svg: string; lost: keyof typeof LOST | '' } | null {
  const doc = readSvg(text), svg = doc?.documentElement as SVGSVGElement | undefined;
  if (!doc || !svg) return null;
  // Mermaid writes its words as HTML. Other programs have plain ones beside them, for a program that cannot show a page.
  let lost: keyof typeof LOST | '' = Array.from(doc.querySelectorAll('foreignObject')).some((el) => el.textContent?.trim() && !el.closest('switch')) ? 'words' : '';
  // Notes go first. They end elsewhere in a page than in a file, and what stands in them is a part of the page then.
  const notes = doc.createNodeIterator(svg, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION);
  for (let note = notes.nextNode() as CharacterData | null; note; note = notes.nextNode() as CharacterData | null) note.replaceWith(note.nodeType === Node.CDATA_SECTION_NODE ? note.data : '');
  for (const el of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
    if (isStranger(el)) { el.remove(); continue; }
    // Fonts and pictures from outside do not come, and the rest of the sheet is not to go with them.
    if (el.localName === 'style') el.textContent = ownCss(el.textContent ?? '');
    for (const attr of Array.from(el.attributes)) {
      const name = attr.localName.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if (name === 'style' || value.includes('url(')) attr.value = ownCss(attr.value);
      else if (name === 'attributename' && value.endsWith('href')) el.remove(); // A link that changes by itself.
      else if (/^(href|src)$/.test(name) && !(/image$/i.test(el.localName) ? /^(#|data:image\/)/ : /^#/).test(value)) {
        if (value && el.localName === 'image') lost ||= 'picture';
        el.removeAttribute(attr.name);
      }
    }
  }
  // Taken out of a page it may be hidden there (Firefox then draws nothing), or have the color of the words around it: by
  // itself that is black, and white in a Safari that is set to dark, on white paper too.
  svg.style.removeProperty('display');
  if (!svg.hasAttribute('color')) svg.setAttribute('color', '#000');
  // An SVG with no width and height draws at 0 or 150px: size it from its viewBox.
  const box = svg.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  const boxed = box?.length === 4 && box[2] > 0 && box[3] > 0;
  /** A side in pixels; 0 when it is missing, or measured against something else (%, em). */
  const side = (name: string) => { const m = /^\s*(\d*\.?\d+)\s*(p[xtc]|[cm]m|in)?\s*$/.exec(svg.getAttribute(name) ?? ''); return m ? Number(m[1]) * PX[m[2] ?? 'px'] : 0; };
  const own = [side('width'), side('height')];
  const hasSize = own[0] > 0 && own[1] > 0, [w, h] = hasSize ? own : boxed ? [box[2], box[3]] : [512, 512];
  turnInside(svg, boxed ? box : [0, 0, w, h], boxed ? w / box[2] : 1);
  if (!hasSize || Math.max(...own) < SVG_MIN) {
    if (hasSize && !boxed) svg.setAttribute('viewBox', `0 0 ${w} ${h}`); // so the drawing grows with it
    const k = 1024 / Math.max(w, h); // draw large enough to stay sharp on a 2x export
    svg.setAttribute('width', String(Math.round(w * k)));
    svg.setAttribute('height', String(Math.round(h * k)));
  }
  // Without the first line, which may name other letters than those it is written in from here on.
  return { svg: new XMLSerializer().serializeToString(svg), lost };
}

/** An element with the picture in it, and the address behind it. Nothing when the browser does not know its kind, or it is damaged. */
async function shown(blob: Blob) {
  const url = URL.createObjectURL(blob), image = new Image();
  image.decoding = 'async';
  image.src = url;
  try { await image.decode(); } catch { URL.revokeObjectURL(url); return null; }
  return { image, url };
}
const NOT_OPENED = 'That image could not be opened';
/** Photos of an iPhone (HEIC) as a PNG: only Safari shows them by itself. Their first bytes tell, as they are often called .jpg. */
export async function fromHeic(file: Blob, quiet?: boolean): Promise<Blob> {
  if (!/^ftyp(he[iv][cxms]|mif1|msf1)/.test(await file.slice(4, 12).text())) throw new Error(NOT_OPENED);
  const { openHeic } = await import('./heic').catch((e) => { throw new Error(whyFailed(e, NOT_OPENED)); });
  return openHeic(file, quiet);
}

/** Reads an image file the person picked, dropped or pasted. Throws a message fit to show them. */
export async function loadImageFile(file: File): Promise<LoadedImage> {
  const type = typeOf(file);
  if (isLink(file)) throw new Error(ONLY_LINK);
  if (!IMAGE_TYPES.includes(type) && !isHeic(type)) throw new Error('Use a PNG, JPG, HEIC, WebP, AVIF, GIF or SVG file');
  if (file.size > MAX_BYTES) throw new Error('That file is over 40 MB');
  let blob: Blob = file;
  const clean = type === SVG_TYPE ? sanitizeSvg(await wordsOf(file).catch(() => '')) : undefined, svg = clean?.svg;
  if (clean === null) throw new Error('That SVG could not be read');
  if (svg) blob = new Blob([svg], { type: SVG_TYPE });
  const opened = await shown(blob) ?? await shown(await fromHeic(file));
  if (!opened) throw new Error(NOT_OPENED);
  const { image, url } = opened;
  if (svg) isDrawing(image);
  if (clean?.lost) toast(LOST[clean.lost], { duration: 9000 });
  return { image, width: image.naturalWidth, height: image.naturalHeight, name: file.name.replace(/\.[^.]+$/, '') || 'image', url, svg };
}

/* ---------- passing a picture from one tool to another ---------- */

// One picture at a time, for this tab only (sessionStorage), and taken out as soon as it is read:
// people's work never stays stored.
const HANDOFF_KEY = 'gs-handoff-v1';

/** Keeps a picture for the next tool to open in this tab. Returns false if the browser refused. */
export async function handOffImage(blob: Blob, name: string): Promise<boolean> {
  const dataUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
  try {
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ name, dataUrl }));
    return true;
  } catch {
    return false; // too large for this browser, or storage blocked
  }
}

/** The picture another tool left, as a file; null when there is none or it is not a picture. */
export async function takeHandOff(): Promise<File | null> {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(HANDOFF_KEY);
    sessionStorage.removeItem(HANDOFF_KEY);
  } catch {
    return null;
  }
  try {
    const v: unknown = JSON.parse(raw ?? 'null');
    const { name, dataUrl } = (v ?? {}) as { name?: unknown; dataUrl?: unknown };
    if (typeof name !== 'string' || typeof dataUrl !== 'string' || !/^data:image\/(png|jpeg|webp|avif|gif|svg\+xml);base64,/.test(dataUrl)) return null;
    const blob = await (await fetch(dataUrl)).blob();
    return new File([blob], name, { type: blob.type });
  } catch {
    return null;
  }
}
