// A code as an SVG: the file, and the picture on the page.
import { lineAt } from '../../lib/blend';
import { REACH, inksOf, sideOf, signInk, type Drawn } from './drawing';
import type { Settings } from './settings';
import { box } from './shapes';

export interface Place { x: number; y: number; w: number; h: number; r: number }
/** How much of a plate what is on it fills: a square fits in a round one. */
const ON_PLATE = 0.64;
/** Where the plate and what is on it go, in squares. */
export function placesOf({ code, space }: Drawn, { badge, sign }: Settings, ratio: number): { plate?: Place; thing: Place } | null {
  if (!space) return null;
  // Signs bring some room of their own along.
  const gap = badge || sign === 'own' ? 0.6 + 0.3 * space.round : 0.2, w = space.across - 2 * gap, h = space.down - 2 * gap;
  const at = (wide: number, tall: number): Place => ({ x: (code.size - wide) / 2, y: (code.size - tall) / 2, w: wide, h: tall, r: (Math.min(wide, tall) / 2) * space.round });
  const within = badge ? ON_PLATE : 1, tall = Math.min(h * within, (w * within) / ratio);
  return { ...(badge && { plate: at(w, h) }), thing: at(tall * ratio, tall) };
}

/** Without what no file may hold: a text out of a PDF or a table can have some of it, and an SVG that has does not open. */
export const escaped = (s: string) => s.replace(/[^\t\n\r\P{Cc}]|\p{Cs}|[\ufffe\uffff]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const short = (v: number) => String(Math.round(v * 1000) / 1000);

/** A picture of somebody's own: how wide it is for its height, and how it is written where it goes. */
export interface Own { ratio: number; tag: (at: Place) => string }
export const imageTag = (href: string) => ({ x, y, w, h }: Place) => `<image href="${escaped(href)}" x="${short(x)}" y="${short(y)}" width="${short(w)}" height="${short(h)}"/>`;

/** What stands in the middle: a picture, or a sign as its shapes (`signOf` in signs.ts). A page brings along the one sign it needs, so the others are not part of this file. */
export interface Middle { own?: Own; sign: string[] | undefined }

/** What a code is drawn with, its first square at 0: the parts others point to, and what is seen. `name` keeps two codes on one page apart. */
export function partOf(d: Drawn, set: Settings, { own, sign, name }: Middle & { name: string }): { defs: string; drawn: string } {
  const { size } = d.code, inks = inksOf(set), places = placesOf(d, set, own?.ratio ?? 1);
  const fill = inks.length > 1 ? `url(#${name}-ink)` : inks[0], stops = inks.map((c, i) => `<stop offset="${i / 4}" stop-color="${c}"/>`).join('');
  const [x1, y1, x2, y2] = lineAt(set.angle, size).map(short), units = `id="${name}-ink" gradientUnits="userSpaceOnUse"`;
  const defs = [
    inks.length > 1 && (set.blend === 'linear' ? `<linearGradient ${units} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>` : `<radialGradient ${units} cx="${size / 2}" cy="${size / 2}" r="${short(size * REACH)}">${stops}</radialGradient>`),
    own && places && places.thing.r > 0 && `<clipPath id="${name}-cut"><path d="${plate(places.thing)}"/></clipPath>`,
  ].filter(Boolean).join('');
  const middle = places && [
    places.plate && `<path fill="${set.badge}" d="${plate(places.plate)}"/>`,
    own ? (places.thing.r > 0 ? `<g clip-path="url(#${name}-cut)">${own.tag(places.thing)}</g>` : own.tag(places.thing))
      : sign && `<g fill="${signInk(set)}" fill-rule="evenodd" transform="translate(${short(places.thing.x)} ${short(places.thing.y)}) scale(${short(places.thing.w / 18)})">${sign.map((p) => `<path d="${p}"/>`).join('')}</g>`,
  ].filter(Boolean).join('');
  return { defs, drawn: `<path fill="${fill}" d="${d.body}"/><path fill="${set.marks ?? fill}" d="${d.marks}"/>${middle ?? ''}` };
}
/** `width`: in pixels, or with a unit for paper ("30mm"). Without one it is as large as its place. */
export function svgOf(d: Drawn, set: Settings, { own, sign, title, width, name = 'qr' }: Middle & { title?: string; width?: number | string; name?: string }): string {
  const side = sideOf(d, set), { defs, drawn } = partOf(d, set, { own, sign, name });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}"${width ? ` width="${width}" height="${width}"` : ''}${title ? ' role="img"' : ' aria-hidden="true"'}>${title ? `<title>${escaped(title)}</title>` : ''}${defs && `<defs>${defs}</defs>`}`
    + `${set.clear ? '' : `<path fill="${set.ground}"${set.veil ? ` fill-opacity="${set.veil}"` : ''} d="M0 0h${side}v${side}H0z"/>`}${set.margin ? `<g transform="translate(${set.margin} ${set.margin})">${drawn}</g>` : drawn}</svg>`;
}
/** A box with its corners, as a path. */
export const plate = ({ x, y, w, h, r }: Place) => box(x, y, w, h, [r, r, r, r]);
