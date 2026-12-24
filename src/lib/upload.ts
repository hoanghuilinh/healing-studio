// Pictures people bring into a tool: read and drawn in the browser, never sent anywhere.
import { isDrawing } from './draw-picture';
import { IMAGE_TYPES, SVG_TYPE, typeOf } from './drop';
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

/** The shortest long side an SVG is opened at: icons are often 24 px, and would be exported at that size. */
const SVG_MIN = 512;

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
 * Makes an SVG safe to draw: drops scripts, foreign HTML, event handlers and links to anything
 * outside the file. Browsers already ignore scripts in an SVG shown as an image, but foreign
 * HTML or outside links can still taint the canvas and stop the export, and a clean file is
 * safer if it is ever shown another way. Also gives the SVG a size when it only has a viewBox, and
 * a larger one when it is as small as an icon.
 */
export function sanitizeSvg(text: string): string | null {
  const doc = readSvg(text), svg = doc?.documentElement;
  if (!doc || !svg) return null;
  doc.querySelectorAll('script, foreignObject, iframe, object, embed, audio, video, handler, listener').forEach((el) => el.remove());
  for (const el of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'xlink:href' || name === 'src') && !value.startsWith('#') && !value.startsWith('data:image/')) el.removeAttribute(attr.name);
      else if (name === 'style' && /url\(\s*['"]?(?!#|data:image\/)/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  }
  // <style> blocks may pull in outside fonts or pictures.
  doc.querySelectorAll('style').forEach((el) => { if (/@import|url\(\s*['"]?(?!#|data:image\/)/i.test(el.textContent ?? '')) el.remove(); });
  // An SVG with no width and height draws at 0 or 150px: size it from its viewBox.
  const box = svg.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  const boxed = box?.length === 4 && box[2] > 0 && box[3] > 0;
  /** A side in pixels; 0 when it is missing, or measured against something else (%, em). */
  const side = (name: string) => { const m = /^\s*(\d*\.?\d+)\s*(px)?\s*$/.exec(svg.getAttribute(name) ?? ''); return m ? Number(m[1]) : 0; };
  const own = [side('width'), side('height')];
  // Millimetres and the like are sizes too: the browser knows what they come to.
  const inUnits = ['width', 'height'].every((n) => /^\s*\d*\.?\d+\s*(pt|pc|mm|cm|in)\s*$/.test(svg.getAttribute(n) ?? ''));
  const hasSize = own[0] > 0 && own[1] > 0;
  if (!inUnits && (!hasSize || Math.max(...own) < SVG_MIN)) {
    const [w, h] = hasSize ? own : boxed ? [box[2], box[3]] : [512, 512];
    if (hasSize && !boxed) svg.setAttribute('viewBox', `0 0 ${w} ${h}`); // so the drawing grows with it
    const k = 1024 / Math.max(w, h); // draw large enough to stay sharp on a 2x export
    svg.setAttribute('width', String(Math.round(w * k)));
    svg.setAttribute('height', String(Math.round(h * k)));
  }
  return new XMLSerializer().serializeToString(doc);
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
  if (!IMAGE_TYPES.includes(type) && !isHeic(type)) throw new Error('Use a PNG, JPG, HEIC, WebP, AVIF, GIF or SVG file');
  if (file.size > MAX_BYTES) throw new Error('That file is over 40 MB');
  let blob: Blob = file;
  let svg: string | undefined;
  if (type === SVG_TYPE) {
    const clean = sanitizeSvg(await file.text());
    if (!clean) throw new Error('That SVG could not be read');
    svg = clean;
    blob = new Blob([clean], { type: SVG_TYPE });
  }
  const opened = await shown(blob) ?? await shown(await fromHeic(file));
  if (!opened) throw new Error(NOT_OPENED);
  const { image, url } = opened;
  if (svg) isDrawing(image);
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
