// What is left of a code when something covers a part of it: the words that are lost, and the marks that a scanner finds it by.
// The words are counted. How many scanners give up over a covered mark was measured: HIDDEN in src/data/qr-measured.ts.
import { SAFE, lightness } from './drawing';
import { marksOf, type Code } from './encode';
import { plainPath } from './shapes';

export type Spot = readonly [x: number, y: number];
/** Something over a code. Its places are parts of the picture, with the room around the code: 0 to 1 across and down. A line `wide` across, as somebody paints it, or without that all that is inside. What is darker than a middle gray looks like a dark square. */
export interface Cover { points: readonly Spot[]; wide?: number; color: string }

type Lies = (x: number, y: number) => boolean;
/** Inside of an outline. */
const within = (points: readonly Spot[]): Lies => (x, y) => {
  let odd = false;
  for (let i = 0, k = points.length - 1; i < points.length; k = i++) { const [ax, ay] = points[i], [bx, by] = points[k]; if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }
  return odd;
};
/** Not further than that from a line. */
const beside = ([[ax, ay], [bx, by]]: readonly Spot[], far: number): Lies => {
  const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy;
  return (x, y) => { const t = long ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long)) : 0, ex = ax + t * dx - x, ey = ay + t * dy - y; return ex * ex + ey * ey <= far * far; };
};
/** Where a square is looked at, from its own top left corner, and how much each place counts. The middle counts most, but a scratch that is thinner than a third of a square leaves nearly all of them as they are: pictures are a little blurred. Held against 115 covered codes, twelve pictures of each, in which our own reader counted the wrong words: off by half a word for each code. */
const ACROSS = 9, PLACES = Array.from({ length: ACROSS ** 2 }, (_, i) => { const u = ((i % ACROSS) + 0.5) / ACROSS, v = (Math.floor(i / ACROSS) + 0.5) / ACROSS; return { u, v, counts: Math.exp(-((u - 0.5) ** 2 + (v - 0.5) ** 2) / (2 * 0.3 ** 2)) }; }), WHOLE = PLACES.reduce((sum, p) => sum + p.counts, 0);

/** What lies where: for each place of each square 1 if something dark is on it, 0 if something light, and -1 if nothing. And the squares that anything comes near to. */
export interface Laid { looks: Int8Array; hit: Set<number> }
/** `room`: the squares that are free around the code. `under`: what lies there already. */
export function laid(size: number, covers: readonly Cover[], room: number, under?: Laid): Laid {
  const all = size + room * 2, looks = under ? under.looks.slice() : new Int8Array(size * size * PLACES.length).fill(-1), hit = new Set(under?.hit);
  for (const { points, wide = 0, color } of covers) {
    // Counted in squares from here on.
    const on = lightness(color) < 0.5 ? 1 : 0, spots = points.map(([x, y]): Spot => [x * all - room, y * all - room]), far = (wide / 2) * all;
    // A line is taken piece by piece: most squares are far from most of them.
    for (const part of wide ? spots.map((p, i): readonly Spot[] => [spots[Math.max(0, i - 1)], p]) : [spots]) {
      const lies = wide ? beside(part, far) : within(part), reach = (k: 0 | 1) => { const at = part.map((p) => p[k]); return [Math.max(0, Math.floor(Math.min(...at) - far)), Math.min(size - 1, Math.floor(Math.max(...at) + far))]; }, [left, right] = reach(0), [top, below] = reach(1);
      for (let y = top; y <= below; y++) for (let x = left; x <= right; x++) {
        const at = y * size + x;
        hit.add(at);
        PLACES.forEach(({ u, v }, i) => { if (lies(x + u, y + v)) looks[at * PLACES.length + i] = on; });
      }
    }
  }
  return { looks, hit };
}

/** 0: scanners read it. 1: some give up. 2: most do. 3: more is lost than can be put right. */
export type Grief = 0 | 1 | 2 | 3;
export interface Harm {
  /** Row by row, as a scanner sees them: 1 for a dark square. */
  seen: Uint8Array;
  /** The squares that are not as they should be. */
  off: Set<number>;
  /** Words that are lost, and how many of them in the block that has it worst. */
  lost: number;
  worst: number;
  grade: Grief;
  /** Why, the worst first. */
  why: { grade: Grief; says: string }[];
}

/** From here on, as a part of what can be put right, close pictures are lost as well. Measured with the pictures behind STANDS (src/data/qr-measured.ts), of 100 that are read when nothing is on the code: up to a half 98 are left close up and 86 from further away, up to here 97 and 80, up to all of it 73 and 65, up to 1.3 times as much 32 and 33, and beyond that 3 and 2. */
const HARD = 0.7;
const words = (n: number) => `${n} word${n === 1 ? '' : 's'}`;
export function harmOf({ size, version, dark, word, block, repairs }: Pick<Code, 'size' | 'version' | 'dark' | 'word' | 'block' | 'repairs'>, { looks, hit }: Laid): Harm {
  const seen = Uint8Array.from(dark), off = new Set<number>(), gone = new Set<number>(), each = new Map<number, number>();
  for (const at of hit) seen[at] = +(PLACES.reduce((sum, { counts }, i) => { const v = looks[at * PLACES.length + i]; return sum + (v < 0 ? dark[at] : v) * counts; }, 0) > WHOLE / 2);
  seen.forEach((v, i) => { if (v !== dark[i]) { off.add(i); if (word[i] >= 0) gone.add(word[i]); } });
  for (const w of gone) each.set(block[w], (each.get(block[w]) ?? 0) + 1);
  const lost = gone.size, worst = Math.max(0, ...each.values()), blocks = block[block.length - 1] + 1, why: Harm['why'] = [], add = (grade: Grief, says: string) => { why.push({ grade, says }); };

  /** Wrong squares in a part of it. */
  const wrong = (left: number, top: number, w: number, h: number) => [...off].filter((i) => { const x = i % size, y = Math.floor(i / size); return x >= left && y >= top && x < left + w && y < top + h; }).length;
  const end = size - 7, marks = [[0, 0], [end, 0], [0, end]].map(([x, y]) => ({ all: wrong(x, y, 7, 7), middle: wrong(x + 2, y + 2, 3, 3) })), blind = marks.filter((m) => m.all > 4 || m.middle > 1).length;
  if (blind > 1) add(3, `${blind > 2 ? 'All three' : 'Two'} corner marks are covered. A scanner does not even see that there is a code.`);
  else if (blind) add(2, 'A corner mark is covered. Scanners find a code by these three, and no level puts them right.');
  else if (marks.some((m) => m.all)) add(1, 'A corner mark is damaged. Then some scanners do not find the code, whatever its level.');
  // What says how to read it is there twice, in 15 squares each. Three of them may be wrong.
  if (wrong(0, 8, 9, 1) + wrong(8, 0, 1, 8) > 3 && wrong(size - 8, 8, 8, 1) + wrong(8, end, 1, 7) > 3) add(3, 'The squares that say how to read it are covered, in both of their places.');
  if (marksOf(version).length && wrong(size - 9, size - 9, 5, 5) > 1) add(1, 'The small mark near the fourth corner is covered. When the phone is tilted, half of the scanners need it.');
  if (Math.max(wrong(8, 6, size - 16, 1), wrong(6, 8, 1, size - 16)) > (size - 16) / 4) add(1, 'A dotted line is covered. Some scanners count the squares there.');

  // A word can only be put right by its own block.
  const share = worst / repairs, where = blocks > 1 ? `In one of its ${blocks} blocks ` : '', who = blocks > 1 ? 'a block' : 'it';
  if (share > 1) add(3, `${where}${words(worst)} of eight squares are lost, and ${who} can put ${repairs} right.`);
  else if (share > SAFE) add(1, `${where}${worst === repairs ? `${where ? 'all' : 'All'} ${worst} words` : `${worst} of the ${words(repairs)}`} that ${who} can put right are lost. ${share > HARD ? 'One picture in four is no longer read, and more from further away' : 'Close up that is fine, but from further away some scanners give up'}.`);
  else if (lost) add(0, `${words(lost)} of eight squares ${lost === 1 ? 'is' : 'are'} lost, and ${blocks > 1 ? `each of its ${blocks} blocks` : 'it'} can put ${repairs} right.`);
  why.sort((a, b) => b.grade - a.grade);
  return { seen, off, lost, worst, grade: why[0]?.grade ?? 0, why };
}
/** For a picture of it: its dark squares that are right, and all that are wrong. */
export const harmed = (size: number, { seen, off }: Harm) => ({ size, squares: plainPath(size, (i) => seen[i] === 1 && !off.has(i)), off: plainPath(size, (i) => off.has(i)), room: [4, 4, 4, 4] });
