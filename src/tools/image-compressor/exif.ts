// The notes of a camera (EXIF): a small tree of numbered things, as in a TIFF. Read here, and written anew with only some of them.

export interface Note { is: number; many: number; /** Where its value stands, and how many bytes it takes. */ at: number; long: number }
/** How many bytes one of each kind takes. */
const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
/** Where the other branches begin: how the photo was taken, and where. */
const MORE = 0x8769, PLACE = 0x8825;
const TURN = 0x112;
/** They say where something stands in the file they were written for, so they mean nothing in another one: the two branches, notes that only the maker of the camera understands, how pixels are kept, and other trees. */
const POINTS = [MORE, PLACE, 0x927c, 0xa005, 0x14a, 0x111, 0x117, 0x144, 0x145, 0x201, 0x202];

export const isTiff = (b: Uint8Array, at = 0) => ['II*\0', 'MM\0*'].some((word) => [...word].every((c, i) => b[at + i] === c.charCodeAt(0)));

export function treeOf(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), little = b[0] === 0x49, two = (at: number) => v.getUint16(at, little), four = (at: number) => v.getUint32(at, little);
  const branch = (at: number): Map<number, Note> => {
    const all = new Map<number, Note>();
    if (at < 8 || at + 2 > b.length) return all;
    for (let i = 0, n = two(at), p = at + 2; i < n && p + 12 <= b.length; i++, p += 12) { const is = two(p + 2), many = four(p + 4), long = SIZE[is] * many || 0, from = long > 4 ? four(p + 8) : p + 8; if (from + long <= b.length) all.set(two(p), { is, many, at: from, long }); }
    return all;
  };
  const number = (n?: Note) => (n ? (n.is === 3 ? two(n.at) : four(n.at)) : 0), start = b.length >= 14 && isTiff(b) ? four(4) : 0, top = branch(start), after = top.size ? start + 2 + two(start) * 12 : b.length;
  // The one behind the first is about a small copy of the picture.
  return { little, four, number, top, more: branch(number(top.get(MORE))), place: branch(number(top.get(PLACE))), small: branch(after + 4 <= b.length ? four(after) : 0) };
}

/** Only the notes that stay, by their number and their length, and with or without the place. A small copy of the picture never does. Nothing when none is left. */
function some(exif: Uint8Array, stays: (tag: number, long: number) => boolean, where: boolean): Uint8Array | undefined {
  const { little, top, more, place } = treeOf(exif);
  type Row = { tag: number; is: number; many: number; value: Uint8Array };
  const rows = (all: Map<number, Note>): Row[] => [...all].filter(([tag, { long }]) => !POINTS.includes(tag) && long && stays(tag, long)).map(([tag, { is, many, at, long }]) => ({ tag, is, many, value: exif.subarray(at, at + long) }));
  const room = (all: Row[]) => (all.length ? all.reduce((n, { value: { length } }) => n + 12 + (length > 4 ? length + (length & 1) : 0), 6) : 0);
  const a = rows(top), b = rows(more), c = where ? rows(place) : [], second = 8 + room(a) + (a.length ? 0 : 6) + ((b.length && 12) + (c.length && 12)), third = second + room(b);
  if (!a.length && !b.length && !c.length) return;
  const out = new Uint8Array(third + room(c)), v = new DataView(out.buffer), to = (tag: number, at: number): Row => { const value = new Uint8Array(4); new DataView(value.buffer).setUint32(0, at, little); return { tag, is: 4, many: 1, value }; };
  const write = (at: number, all: Row[]) => {
    v.setUint16(at, all.length, little);
    let p = at + 2, behind = p + all.length * 12 + 4;
    for (const { tag, is, many, value } of all.sort((x, y) => x.tag - y.tag)) {
      v.setUint16(p, tag, little); v.setUint16(p + 2, is, little); v.setUint32(p + 4, many, little);
      if (value.length > 4) { v.setUint32(p + 8, behind, little); out.set(value, behind); behind += value.length + (value.length & 1); } else out.set(value, p + 8);
      p += 12;
    }
  };
  out.set(exif.subarray(0, 4)); v.setUint32(4, 8, little);
  write(8, [...a, ...(b.length ? [to(MORE, second)] : []), ...(c.length ? [to(PLACE, third)] : [])]);
  if (b.length) write(second, b);
  if (c.length) write(third, c);
  return out;
}

/** The day and the time, the camera and its lens, how the photo was taken, and how it has to be turned. Not in it: the place, names, numbers of one device, and the time zone, which says in which part of the world it was. */
const DAY = new Set([0x132, 0x9003, 0x9004, 0x9290, 0x9291, 0x9292]), CAMERA = new Set([0x10f, 0x110, 0xa432, 0xa433, 0xa434]);
const TAKEN = new Set([TURN, 0x829a, 0x829d, 0x8822, 0x8827, 0x8830, 0x9000, 0x9201, 0x9202, 0x9203, 0x9204, 0x9205, 0x9207, 0x9208, 0x9209, 0x920a, 0xa402, 0xa403, 0xa404, 0xa405, 0xa406]);
export function dayAndCamera(exif: Uint8Array): Uint8Array | undefined {
  const { top, more } = treeOf(exif), says = [...top.keys(), ...more.keys()].some((tag) => DAY.has(tag) || CAMERA.has(tag));
  return says ? some(exif, (tag, long) => (DAY.has(tag) || CAMERA.has(tag) || TAKEN.has(tag)) && long < 256, false) : undefined;
}
/** All of them but those that take much room: for a file that has none for more. */
export const lean = (exif: Uint8Array) => some(exif, (_, long) => long < 2048, true);

/** How the picture has to be turned: from 1, not at all, to 8. */
export function turnOf(exif: Uint8Array): number { const { top, number } = treeOf(exif), turn = number(top.get(TURN)); return turn >= 1 && turn <= 8 ? turn : 1; }
/** Notes that say how a picture has to be turned, and nothing else. */
export const onlyTurn = (turn: number) => Uint8Array.of(77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0);
/** The notes for a picture that is upright already: they no longer say how it has to be turned. */
export function upright(exif: Uint8Array): Uint8Array {
  const out = Uint8Array.from(exif), { top, little } = treeOf(exif), turn = top.get(TURN);
  if (turn?.is === 3) new DataView(out.buffer).setUint16(turn.at, 1, little);
  return out;
}
