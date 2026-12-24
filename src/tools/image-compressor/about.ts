import { notesIn, partsOf } from './notes';
import { chunksOf } from './png-read';

// What a file says beside its picture: where and when it was taken, with what, by whom, and pictures and films hidden behind it. A page that
// only shows the picture never tells, but everybody who gets the file can read it.

export type Kind = 'place' | 'date' | 'camera' | 'person' | 'program' | 'edits' | 'small' | 'film' | 'light' | 'origin';
export interface Fact { kind: Kind; text: string }
export interface About { facts: Fact[]; /** Several pictures, one after the other. */ moves: boolean; /** How it has to be turned, 1 to 8, as cameras say it. */ turn: number }

const ascii = (b: Uint8Array) => String.fromCharCode(...b.subarray(0, 4096));
const text = (b: Uint8Array) => new TextDecoder().decode(b);

/** The notes of a camera: a small tree of numbered things (TIFF). */
function notesOf(b: Uint8Array, out: Fact[]): number {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), little = b[0] === 0x49, two = (at: number) => v.getUint16(at, little), four = (at: number) => v.getUint32(at, little);
  type Note = { is: number; many: number; at: number };
  const branch = (at: number): Map<number, Note> => {
    const all = new Map<number, Note>();
    if (at < 8 || at + 2 > b.length) return all;
    for (let i = 0, n = two(at), p = at + 2; i < n && p + 12 <= b.length; i++, p += 12) { const is = two(p + 2), many = four(p + 4), size = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8][is] * many || 0, from = size > 4 ? four(p + 8) : p + 8; if (from + size <= b.length) all.set(two(p), { is, many, at: from }); }
    return all;
  };
  const words = (n?: Note) => (n && n.is === 2 ? text(b.subarray(n.at, n.at + n.many)).replace(/\0[\s\S]*$/, '').trim() : ''), number = (n?: Note) => (n ? (n.is === 3 ? two(n.at) : four(n.at)) : 0), part = (n: Note, i: number) => { const under = four(n.at + i * 8 + 4); return under ? four(n.at + i * 8) / under : 0; };
  if ((b[0] !== 0x49 && b[0] !== 0x4d) || two(2) !== 42) return 1;
  const top = branch(four(4)), more = branch(number(top.get(0x8769))), place = branch(number(top.get(0x8825)));
  const angle = (n: Note | undefined, side: string) => (n && n.is === 5 && n.many >= 3 ? (part(n, 0) + part(n, 1) / 60 + part(n, 2) / 3600) * (/[SW]/.test(side) ? -1 : 1) : NaN), up = angle(place.get(2), words(place.get(1))), across = angle(place.get(4), words(place.get(3)));
  if (Number.isFinite(up) && Number.isFinite(across) && (up || across)) out.push({ kind: 'place', text: `${Math.abs(up).toFixed(4)}° ${up < 0 ? 'S' : 'N'}, ${Math.abs(across).toFixed(4)}° ${across < 0 ? 'W' : 'E'}` });
  const when = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(words(more.get(0x9003)) || words(top.get(0x132)));
  if (when && +when[1]) out.push({ kind: 'date', text: `${when[1]}-${when[2]}-${when[3]} ${when[4]}:${when[5]}` });
  const make = words(top.get(0x10f)), model = words(top.get(0x110)), number_ = words(more.get(0xa431)), camera = model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]) ? model : `${make} ${model}`.trim();
  if (camera) out.push({ kind: 'camera', text: camera + (number_ ? `, serial number ${number_}` : '') });
  const who = words(more.get(0xa430)) || words(top.get(0x13b)) || words(top.get(0x8298));
  if (who) out.push({ kind: 'person', text: who });
  const program = words(top.get(0x131));
  if (program) out.push({ kind: 'program', text: program });
  // The next branch is a small copy, which can still show what was cut off later.
  const start = four(4), next = start + 2 + two(start) * 12;
  if (next + 4 <= b.length && number(branch(four(next)).get(0x202))) out.push({ kind: 'small', text: '' });
  const turn = number(top.get(0x112));
  return turn >= 1 && turn <= 8 ? turn : 1;
}
/** What programs write about a picture (XMP). */
function writtenOf(xml: string, out: Fact[]) {
  const is = (name: string) => new RegExp(`${name}(?:="([^"]*)"|>([^<]*)<)`).exec(xml)?.slice(1).find(Boolean)?.trim() ?? '';
  const program = is('xmp:CreatorTool'), who = /<dc:creator>[\s\S]*?<rdf:li[^>]*>([^<]+)</.exec(xml)?.[1].trim();
  if (who) out.push({ kind: 'person', text: who });
  if (program) out.push({ kind: 'program', text: program });
  if (/xmpMM:History|photoshop:DocumentAncestors/.test(xml)) out.push({ kind: 'edits', text: '' });
  if (/trainedAlgorithmicMedia/i.test(xml)) out.push({ kind: 'origin', text: 'made with AI' });
}

/** What the file says about itself. */
export function aboutOf(b: Uint8Array): About {
  const facts: Fact[] = [], { exif, xmp } = notesIn(b), turn = exif ? notesOf(exif, facts) : 1;
  let moves = false;
  if (xmp) writtenOf(text(xmp), facts);
  if (b[0] === 0xff && b[1] === 0xd8) {
    let at = 2;
    while (at + 4 <= b.length && b[at] === 0xff && b[at + 1] !== 0xd9) {
      const id = b[at + 1], long = b[at + 2] * 256 + b[at + 3];
      if (long < 2) break;
      if (id === 0xeb && ascii(b.subarray(at + 4, at + 44)).includes('jumb')) facts.push({ kind: 'origin', text: '' });
      at += 2 + long;
      // Behind the head of a scan come its bits, up to the next mark that is none of them.
      if (id === 0xda) while (at + 1 < b.length && !(b[at] === 0xff && b[at + 1] && b[at + 1] !== 0xff && !(b[at + 1] >= 0xd0 && b[at + 1] <= 0xd7))) at++;
    }
    // Behind the end: the film of a moving photo, or a second picture that says how bright it is on a screen that can do more.
    const rest = b.subarray(at + 2);
    if (rest.length > 1000) facts.push({ kind: ascii(rest.subarray(0, 64)).includes('ftyp') || ascii(rest.subarray(0, 4096)).includes('ftypmp4') ? 'film' : 'light', text: '' });
  } else if (b[0] === 137) {
    for (const { type, data } of chunksOf(b) ?? []) {
      if (type === 'acTL') moves = true;
      else if (type === 'caBX') facts.push({ kind: 'origin', text: '' });
      else if (type === 'tEXt') { const [name, ...said] = text(data).split('\0'); if (/^(Software|Author|Creation Time|Comment|Description|parameters|prompt|workflow)$/i.test(name) && said.join('').trim()) facts.push(/^(parameters|prompt|workflow)$/i.test(name) ? { kind: 'origin', text: 'made with AI' } : { kind: name === 'Author' ? 'person' : name === 'Creation Time' ? 'date' : 'program', text: said.join('').trim().slice(0, 60) }); }
    }
  } else if (ascii(b.subarray(0, 4)) === 'RIFF' && ascii(b.subarray(8, 12)) === 'WEBP') moves = partsOf(b).some(({ type }) => type === 'ANIM');
  else if (ascii(b.subarray(0, 3)) === 'GIF') {
    // Block by block: a second picture means that it moves.
    let at = 13 + (b[10] & 128 ? 3 << ((b[10] & 7) + 1) : 0), many = 0;
    while (at < b.length && many < 2) { const is = b[at]; if (is === 0x2c) { many++; at += 10 + (b[at + 9] & 128 ? 3 << ((b[at + 9] & 7) + 1) : 0) + 1; } else if (is === 0x21) at += 2; else break; while (b[at]) at += b[at] + 1; at++; }
    moves = many > 1;
  } else if (ascii(b.subarray(4, 8)) === 'ftyp') {
    moves = ascii(b.subarray(8, 12)) === 'avis';
    // The name of the second picture is in the list at the front.
    if (text(b.subarray(0, 65536)).includes('hdrgainmap')) facts.push({ kind: 'light', text: '' });
  }
  // Two places can say the same, and some say nothing ("--", "17.4.1").
  const told = facts.filter(({ kind, text }) => !text || (kind !== 'camera' && kind !== 'program') || /\p{L}/u.test(text));
  return { facts: told.filter((f, i) => told.findIndex((g) => g.kind === f.kind) === i), moves, turn };
}
