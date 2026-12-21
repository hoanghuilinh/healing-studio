'use client';

import { useEffect, useRef } from 'react';

// Files people bring into a tool: read and drawn in the browser, never sent anywhere.

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];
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

/**
 * Makes an SVG safe to draw: drops scripts, foreign HTML, event handlers and links to anything
 * outside the file. Browsers already ignore scripts in an SVG shown as an image, but foreign
 * HTML or outside links can still taint the canvas and stop the export, and a clean file is
 * safer if it is ever shown another way. Also gives the SVG a size when it only has a viewBox.
 */
export function sanitizeSvg(text: string): string | null {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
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
  const hasSize = /^\d/.test(svg.getAttribute('width') ?? '') && /^\d/.test(svg.getAttribute('height') ?? '') && !/%$/.test(svg.getAttribute('width') ?? '');
  if (!hasSize) {
    const [w, h] = box && box.length === 4 && box[2] > 0 && box[3] > 0 ? [box[2], box[3]] : [512, 512];
    const k = 1024 / Math.max(w, h); // draw large enough to stay sharp on a 2x export
    svg.setAttribute('width', String(Math.round(w * k)));
    svg.setAttribute('height', String(Math.round(h * k)));
  }
  return new XMLSerializer().serializeToString(doc);
}

/** Reads an image file the person picked, dropped or pasted. Throws a message fit to show them. */
export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Use a PNG, JPG, WebP, GIF or SVG file');
  if (file.size > MAX_BYTES) throw new Error('That file is over 40 MB');
  let blob: Blob = file;
  let svg: string | undefined;
  if (file.type === 'image/svg+xml') {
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
    throw new Error('That image could not be opened');
  }
  return { image, width: image.naturalWidth, height: image.naturalHeight, name: file.name.replace(/\.[^.]+$/, '') || 'image', url, svg };
}

/**
 * Takes image files dropped anywhere on the page or pasted with Cmd/Ctrl+V (outside text fields).
 * onDragging tells the tool when to show its drop hint.
 */
export function useImageDrop(onFile: (file: File) => void, onDragging?: (on: boolean) => void) {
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
      const file = Array.from(e.dataTransfer?.files ?? []).find((f) => f.type.startsWith('image/'));
      if (file) handlers.current.onFile(file);
    };
    const paste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, textarea, [contenteditable]')) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
      if (file) { e.preventDefault(); handlers.current.onFile(file); }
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
