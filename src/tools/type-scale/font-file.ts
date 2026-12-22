// Fonts people bring: a file, opened in this browser and never sent anywhere, or one that is on
// their device already.
import { NAME_MAX, cleanName } from './settings';

const TYPES = /\.(ttf|otf|woff2?)$/i;
export const FONT_ACCEPT = '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2';
export const isFontFile = (file: File) => TYPES.test(file.name);
const MAX_BYTES = 30 * 1024 * 1024;

const WEIGHTS: [RegExp, number][] = [
  [/thin|hairline/i, 100], [/(extra|ultra)[-_ ]?light/i, 200], [/light/i, 300], [/medium/i, 500], [/(semi|demi)[-_ ]?bold/i, 600], [/(extra|ultra)[-_ ]?bold/i, 800], [/bold/i, 700], [/black|heavy/i, 900],
];
const STYLE = /^((variablefont|variable|var|vf|webfont|regular|roman|book|normal|italic|oblique|upright|thin|hairline|(extra|ultra)?light|medium|(semi|demi|extra|ultra)?bold|black|heavy)+|\d{3}|v\d+|latin|(opsz|wght|wdth|slnt|ital|grad)(,\w+)*)$/i;

/** What a font is called, by the name of its file: GeneralSans-SemiboldItalic.woff2 is General Sans. */
export function fontName(file: string): string {
  const words = file.replace(TYPES, '').replace(/[[(].*$/, '').split(/[-_ ]+/).filter(Boolean);
  while (words.length > 1 && STYLE.test(words[words.length - 1])) words.pop();
  return words.join(' ').replace(/([a-z])([A-Z])/g, '$1 $2');
}

/** Whether a font file holds every weight. It has a table of axes then, and no format packs the list of its tables. */
export function isVariable(data: ArrayBuffer): boolean {
  const v = new DataView(data), text = (at: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => v.getUint8(at + i)));
  try {
    const kind = text(0);
    if (kind !== 'wOF2') {
      const packed = kind === 'wOFF', tables = v.getUint16(packed ? 12 : 4);
      return Array.from({ length: tables }, (_, i) => text(packed ? 44 + i * 20 : 12 + i * 16)).includes('fvar');
    }
    // WOFF2 writes most names as a number: fvar is 47, glyf and loca are 10 and 11, 63 means that the name follows.
    let at = 48;
    const skipNumber = () => { while (v.getUint8(at++) & 128); };
    for (let left = v.getUint16(12); left > 0; left--) {
      const flags = v.getUint8(at++), known = flags & 63;
      if (known === 47) return true;
      if (known === 63) { if (text(at) === 'fvar') return true; at += 4; }
      skipNumber();
      if (flags >> 6 !== (known === 10 || known === 11 ? 3 : 0)) skipNumber();
    }
  } catch { /* cut short: the browser will say so */ }
  return false;
}

export interface OpenedFont {
  /** What the browser knows it by here. */
  family: string;
  name: string;
  /** One for each file, or one with every weight. */
  faces: FontFace[];
}

let count = 0;
/** One family from one file, or from several with a weight each; a file of a font that is open already adds to it. Throws a message fit to show. */
export async function openFont(files: File[], open: ReadonlyMap<string, OpenedFont>): Promise<OpenedFont> {
  if (!files.length || !files.every(isFontFile)) throw new Error('Use a TTF, OTF, WOFF or WOFF2 file');
  if (files.some((f) => f.size > MAX_BYTES)) throw new Error('That file is over 30 MB');
  const name = cleanName(fontName(files[0].name)).slice(0, NAME_MAX).trim(), known = open.get(name), family = known?.family ?? `opened-font-${++count}`;
  const faces = await Promise.all(files.map(async (file) => {
    const data = await file.arrayBuffer();
    const weight = isVariable(data) ? '1 1000' : `${WEIGHTS.find(([word]) => word.test(file.name))?.[1] ?? 400}`;
    return new FontFace(family, data, { weight, style: /italic|oblique/i.test(file.name) ? 'italic' : 'normal' }).load();
  })).catch(() => { throw new Error('That font could not be opened'); });
  faces.forEach((f) => document.fonts.add(f));
  return { family, name, faces: [...known?.faces ?? [], ...faces] };
}

/** Whether the browser has to thicken the letters itself to get to this weight. */
export const isFaked = ({ faces }: OpenedFont, weight: number) => weight >= 600 && faces.every((f) => Number.parseInt(f.weight) < 600 && !f.weight.includes(' '));

/** Whether this device has a font of that name: text set in it is then as wide as in no stand-in. */
export function onDevice(name: string): boolean {
  const g = document.createElement('canvas').getContext('2d');
  if (!g || !name) return false;
  const width = (family: string) => { g.font = `72px ${family}`; return g.measureText('mmMwWLliI0&').width; };
  return ['monospace', 'serif'].some((plain) => width(`"${name}", ${plain}`) !== width(plain));
}
