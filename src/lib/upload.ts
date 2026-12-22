'use client';

import { useEffect, useRef } from 'react';

// Files people bring into a tool: read and drawn in the browser, never sent anywhere.

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml'];
/** What the file button asks for. Without HEIC, so that an iPhone hands its photos over as JPG. */
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');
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

/** The type of a file, from its name when the system does not know it (HEIC on Windows). */
const typeOf = (file: File) => {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()!.toLowerCase();
  return ({ jpg: 'image/jpeg', svg: 'image/svg+xml', heif: 'image/heic' } as Record<string, string>)[ext] ?? (/^(png|jpeg|webp|avif|gif|heic)$/.test(ext) ? `image/${ext}` : '');
};
const isHeic = (type: string) => /^image\/hei[cf]/.test(type);

/** The shortest long side an SVG is opened at: icons are often 24 px, and would be exported at that size. */
const SVG_MIN = 512;

/**
 * Makes an SVG safe to draw: drops scripts, foreign HTML, event handlers and links to anything
 * outside the file. Browsers already ignore scripts in an SVG shown as an image, but foreign
 * HTML or outside links can still taint the canvas and stop the export, and a clean file is
 * safer if it is ever shown another way. Also gives the SVG a size when it only has a viewBox, and
 * a larger one when it is as small as an icon.
 */
export function sanitizeSvg(text: string): string | null {
  let doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  // Copied out of a web page, an SVG has no namespace, and no browser draws it as a picture.
  if (doc.documentElement.nodeName === 'svg' && !doc.documentElement.namespaceURI) {
    const links = /xlink:href/.test(text) && !/xmlns:xlink/.test(text) ? ' xmlns:xlink="http://www.w3.org/1999/xlink"' : '';
    doc = new DOMParser().parseFromString(text.replace(/<svg\b/, `<svg xmlns="http://www.w3.org/2000/svg"${links}`), 'image/svg+xml');
  }
  const svg = doc.documentElement;
  if (svg.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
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

/** Reads an image file the person picked, dropped or pasted. Throws a message fit to show them. */
export async function loadImageFile(file: File): Promise<LoadedImage> {
  const type = typeOf(file);
  if (!IMAGE_TYPES.includes(type) && !isHeic(type)) throw new Error('Use a PNG, JPG, WebP, AVIF, GIF or SVG file');
  if (file.size > MAX_BYTES) throw new Error('That file is over 40 MB');
  let blob: Blob = file;
  let svg: string | undefined;
  if (type === 'image/svg+xml') {
    const clean = sanitizeSvg(await file.text());
    if (!clean) throw new Error('That SVG could not be read');
    svg = clean;
    blob = new Blob([clean], { type: 'image/svg+xml' });
  }
  const url = URL.createObjectURL(blob);
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(isHeic(type) ? 'Only Safari opens HEIC photos. Save it as JPG first' : 'That image could not be opened');
  }
  return { image, width: image.naturalWidth, height: image.naturalHeight, name: file.name.replace(/\.[^.]+$/, '') || 'image', url, svg };
}

/**
 * Takes image files dropped anywhere on the page or pasted with Cmd/Ctrl+V (outside text fields).
 * onDragging tells the tool when to show its drop hint.
 */
export function useImageDrop(onFile: (file: File, all: File[]) => void, onDragging?: (on: boolean) => void) {
  const handlers = useRef({ onFile, onDragging });
  useEffect(() => { handlers.current = { onFile, onDragging }; });
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const enter = (e: DragEvent) => { if (!hasFiles(e)) return; depth++; handlers.current.onDragging?.(true); };
    const leave = (e: DragEvent) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) handlers.current.onDragging?.(false); };
    const over = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      handlers.current.onDragging?.(false);
      // With no picture among them the first file goes on, and the person is told what works.
      const files = Array.from(e.dataTransfer?.files ?? []), file = files.find((f) => typeOf(f).startsWith('image/')) ?? files[0];
      if (file) handlers.current.onFile(file, files);
    };
    const paste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, textarea, [contenteditable]')) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
      if (file) { e.preventDefault(); handlers.current.onFile(file, [file]); }
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
    };
  }, []);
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
    if (typeof name !== 'string' || typeof dataUrl !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(dataUrl)) return null;
    const blob = await (await fetch(dataUrl)).blob();
    return new File([blob], name, { type: blob.type });
  } catch {
    return null;
  }
}
