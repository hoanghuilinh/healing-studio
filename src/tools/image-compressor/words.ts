import { SVG_TYPE, typeOf } from '@/lib/drop';
import { fileSlug } from '@/lib/save';
import type { Fact, Kind } from './about';
import type { Made, Result, Shown } from './bench';
import type { How } from './settings';

/** What a file says beside its picture, in the words of the person it belongs to. */
export const FACTS: Record<Kind, string> = {
  place: 'Where it was taken',
  date: 'When',
  camera: 'Camera',
  serial: 'Serial number of the camera',
  person: 'By',
  program: 'Made with',
  origin: 'A note on where it comes from',
  edits: 'A list of what was changed',
  small: 'A small copy, which can show what was cut off since',
  film: 'A short film behind the picture',
  light: 'A second picture, for bright HDR screens',
};

/** How a picture turned out, in one line. */
export function resultText({ left, look, mime, photo, first, dark, shrunk, but, width, height }: Result, how: How, file: File, /** As a PNG it is smaller. */ png?: boolean): string {
  if (left === 'moves') return 'It moves, so its pictures stay as they are.';
  if (left === 'kind') return mime === 'image/webp' ? 'Safari cannot write WebP. Save it as JPG or PNG to make it smaller.' : 'Browsers cannot write this kind of file. Save it as WebP, JPG or PNG to make it smaller.';
  if (left === 'deep') return 'It has 16 bits for each color, and lossless keeps them. Pick “Looks the same” to make it smaller.';
  if (left) return photo ? 'As a JPG it would be far smaller.' : 'It is as small as it gets this way.';
  const made = shrunk ? `Made ${width}×${height} to fit. ` : but === 'sized' ? `Made ${width}×${height}. ` : typeOf(file) === SVG_TYPE ? `Drawn at ${width}×${height}. ` : '';
  if (photo) return `${made}${shrunk ? 'A JPG keeps more of it.' : 'As a JPG it would be far smaller.'}`;
  if (first) return `${made}This is the first of its pictures: a ${mime === 'image/jpeg' ? 'JPG' : 'PNG'} does not move.`;
  if (dark) return `${made}It is for HDR screens, and this browser does not show it right. The new one is as it should be.`;
  if (png) return `${made}As a PNG it would be smaller still.`;
  if (look >= 100) return but === 'near' ? `${made}Nothing you can see is lost: your browser changes pixels by a hair when a page reads them.` : but === 'round' ? `${made}Nothing is lost, but browsers round the colors of what is half see-through.` : made ? `${made}Nothing else is lost.` : 'Not one pixel has changed.';
  if (how === 'exact') return 'A JPG always loses a little. PNG and WebP can keep every pixel.';
  return made + (look >= 77 ? 'Side by side at 100%, you cannot tell them apart.' : look >= 67 ? 'Hard to notice without the original beside it.' : look >= 55 ? 'Up close, it shows.' : 'It shows.');
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'image/heic': 'heic' };
/** The name a picture is saved under: its own, as it goes where the old one was. A JPG that Windows has called .jfif is a .jpg again: many programs know no other name. */
export function nameOf(file: File, mime: string): string {
  const [, base, ext = ''] = /^(.*?)(?:\.([^.]*))?$/.exec(file.name)!, is = EXT[mime] ?? 'png', same = ext.toLowerCase().replace(/^jpeg$/, 'jpg') === is;
  return `${base || 'picture'}.${same ? ext : is}`;
}
/** Pictures from two folders can have one name. */
export function namesOf(all: { file: File; mime: string }[]): string[] {
  const used = new Set<string>();
  return all.map(({ file, mime }) => {
    const name = nameOf(file, mime), dot = name.lastIndexOf('.');
    let now = name;
    for (let n = 2; used.has(now.toLowerCase()); n++) now = `${name.slice(0, dot)} ${n}${name.slice(dot)}`;
    used.add(now.toLowerCase());
    return now;
  });
}

/** The day a photo was taken, by the clock on the wall there, or else that of its file: a file that was sent around is from the day it came. */
export function dayOf(file: File, facts: Fact[]): number {
  const taken = facts.find((f) => f.kind === 'date' && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(f.text));
  return (taken && Date.parse(taken.text.replace(' ', 'T'))) || file.lastModified;
}

/** The names of files of several widths: easy to use in an address, with their width at the end. No two are alike. */
export function namesByWidth(all: { file: File; files: { mime: string; width: number }[] }[]): string[][] {
  const used = new Set<string>();
  return all.map(({ file, files }) => {
    const slug = fileSlug(file.name.replace(/\.[^.]*$/, ''), 'picture');
    let now = slug;
    for (let n = 2; used.has(now); n++) now = `${slug}-${n}`;
    used.add(now);
    return files.map((f) => `${now}-${f.width}.${EXT[f.mime] ?? 'png'}`);
  });
}

export const bytesOf = ({ files }: Made) => files.reduce((n, f) => n + f.blob.size, 0);
/** What all of them came to. */
export const sumOf = (all: Shown[]) => all.reduce((s, p) => ({ before: s.before + p.file.size, after: s.after + (p.done ? bytesOf(p.done) : p.file.size) }), { before: 0, after: 0 });
