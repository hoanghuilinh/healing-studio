// What a checked code gets to hear, point by point: whether scanners will read it, and what to change. The limits are those of the
// maker (check.ts), measured with six open-source scanners. Pure, for a worker, for the page that shows a sample, and for a test.
import { APART, FULL, GROUND, printed, worse } from './check';
import { SAFE } from './drawing';
import type { Code } from './encode';
import type { Facts, Room } from './facts';
import type { Meaning } from './meaning';
import { plainPath } from './shapes';
import { sayWide } from './sizes';

/** 0: fine. 1: some scanners miss it. 2: most do. Null: the picture does not show it. */
export type Grade = 0 | 1 | 2 | null;
export interface Point { id: 'colors' | 'room' | 'repair' | 'marks' | 'squares' | 'link'; title: string; grade: Grade; says: string }
export interface Check {
  /** The worst of what a scanner minds. Where a link leads is none of that. */
  grade: 0 | 1 | 2;
  /** The worst first. */
  points: Point[];
  /** Its ground and its squares. */
  colors: Facts['colors'];
  /** What makes the rest unsure. */
  doubt?: string;
  /** The code as it was seen: its squares, those of them that were wrong, how it lies in the picture, and how much is free on its own four sides (2 where that cannot be known). */
  drawing: { size: number; squares: string; off: string; lies: string; room: number[] };
}

/** Where it is in the picture does not matter here. */
type Measured = Omit<Facts, 'corners'>;
const of = (v: number) => Math.round(v * 100);
/** 2.5 as 2½. */
const squares = (n: number) => `${Math.floor(n) || ''}${n % 1 ? '\u00bd' : ''} square${n > 1 ? 's' : ''}`;
const WAYS = ['above it', 'on the right', 'below it', 'on the left'];

function colors({ ground, ink, marks, clear, drawn }: Measured, inverted: boolean): Pick<Point, 'grade' | 'says'> {
  if (inverted) return { grade: 2, says: 'It is light on dark. Half of the scanners we tried only read dark on light.' };
  if (clear) return { grade: 0, says: 'Nothing is behind its squares, so it has to lie on something light.' };
  const palest = Math.max(ink, marks.ink), low = worse(ground, GROUND), near = worse(ground - palest, APART), about = drawn ? '' : 'about ';
  // Nearly black on a dark ground: it is not the squares that have to change.
  if (low && (low > near || palest < 0.2)) return { grade: low, says: `The background is dark for a scanner: ${about}${of(ground)} of 100 light. From ${of(GROUND[0])} on nothing gets lost.` };
  if (near) return { grade: near, says: `The ${marks.ink > ink + 0.1 ? 'corner marks' : 'squares'} are too pale for the background: ${about}${of(ground - palest)} of 100 apart. From ${of(APART[0])} on nothing gets lost.` };
  return { grade: 0, says: `Dark on light, ${about}${of(ground - palest)} of 100 apart. ${of(APART[0])} are enough.` };
}
function around(room: Room[], drawn: boolean): Pick<Point, 'grade' | 'says'> {
  const told = room.filter((r) => !r.bent), least = Math.min(...told.map((r) => r.squares)), way = room.findIndex((r) => !r.bent && r.squares === least);
  if (!told.length) return { grade: null, says: 'The code is bent in this picture, so this cannot be measured. It needs 4 squares on every side.' };
  if (least >= 4) return { grade: 0, says: 'All 4 squares on every side that the standard asks for.' };
  if (least >= 2) return { grade: 0, says: `At least ${squares(least)} on every side. The standard asks for 4, but 2 were enough for every scanner we tried.` };
  const { cut, dark } = room[way], ends = `The picture ends ${least ? `${squares(least)} beside it` : 'right beside it'}`;
  if (cut && !drawn) return { grade: null, says: `${ends}, so this cannot be seen here. It needs 4 squares on every side.` };
  if (cut) return { grade: 1, says: `${ends}. Leave 4 squares free wherever you put it: when it touches something dark, most scanners do not find it.` };
  return { grade: dark && least < 1 ? 2 : 1, says: `${least ? `Only ${squares(least)}` : 'Nothing'} ${least > 1 ? 'are' : 'is'} free ${WAYS[way]}${drawn ? '' : ', unless that is a shadow'}. Most scanners do not find a code that touches something dark. Leave 4 squares.` };
}
/** What it is that hides them. */
function what(off: number[], size: number, drawn: boolean): string {
  const middle = off.filter((k) => [k % size, Math.floor(k / size)].every((v) => Math.abs(v + 0.5 - size / 2) < size * 0.2)).length;
  return off.length > 3 && middle > off.length * 0.6 ? 'What lies in the middle' : drawn ? 'What hides its squares' : 'What cannot be made out in this picture';
}
const REPAIRS = { L: 7, M: 15, Q: 25, H: 30 };
/** Where something is, seen from the middle of the code. */
const where = ([x, y]: [number, number]) => { const high = Math.abs(y) > 0.4 && (y < 0 ? 'top' : 'bottom'), side = Math.abs(x) > 0.4 && (x < 0 ? 'left' : 'right'); return `${high ? 'at' : 'on'} the ${[high, side].filter(Boolean).join(' ')}`; };

export function checkOf(facts: Measured, { size, dark, level }: Pick<Code, 'size' | 'dark' | 'level'>, { wrong, used, inverted }: { wrong: number; used: number; inverted: boolean }, meaning: Pick<Meaning, 'href' | 'notes' | 'rows'>, least?: number): Check {
  // Squares that say nothing about its words do not count.
  const { marks, fill, each, sharp, even, drawn, room, turn, mirrored } = facts, off = wrong ? facts.off : [], lost = new Set([...off, ...marks.hidden.flatMap((m) => m.off)]), wide = (metres: number) => sayWide(printed({ code: { size } }, { margin: 4 }, metres)), gone = marks.hidden.find((m) => !m.corner), site = meaning.href && meaning.rows.find((r) => r.strong)?.value;
  const points: Point[] = [
    { id: 'colors', title: 'Colors', ...colors(facts, inverted) },
    { id: 'room', title: 'Room around it', ...around(room, drawn) },
    { id: 'repair', title: 'Logo and damage', ...(wrong
      ? { grade: used > 0.9 ? 2 : used > SAFE ? 1 : 0, says: `${what(off, size, drawn)} takes ${of(used)} of 100 of what the code can repair. ${used > SAFE ? (drawn ? 'A little dirt on top, and it is gone.' : 'When it is only a lamp or a shadow, take another picture.') : `Up to ${of(SAFE)} it stays as easy to read.`}` }
      : { grade: 0, says: `Nothing hides its squares. All that it can repair, about ${REPAIRS[level]} of 100, is left for dirt and scratches.` }) },
    { id: 'marks', title: 'Corner marks', ...(gone ? { grade: 2, says: `The one ${where(gone.at)} is hidden, or a part of it. Scanners look for all three, and most give up without one.` }
      : marks.hidden.length ? { grade: 1, says: `The one ${where(marks.hidden[0].at)} has lost a corner. Then about half of the scanners no longer find the code.` }
      : marks.round ? { grade: 1, says: 'Three of the six scanners we tried often miss corner marks of this shape. Rounded squares are fine.' } : { grade: 0, says: 'Three squares, as every scanner looks for them.' }) },
    { id: 'squares', title: 'Squares', ...(size > 73 ? { grade: 1, says: `${size} across, which is a lot of text. Shorten it, or print it large: at least ${wide(0.4)} wide on a table.` }
      // Measured in a picture it comes out a little more or less.
      : fill !== undefined && fill < FULL + 0.015 ? { grade: 1, says: 'There is a lot of space between them. From far away they fade.' }
        : { grade: 0, says: `${size} across: at least ${wide(0.4)} wide on a table, ${wide(1)} on a poster.${least ? ` The same text fits into ${least}, which can be read from further away.` : ''}` }) },
    ...(site ? [{ id: 'link', title: 'Link', ...(meaning.notes.length ? { grade: 1, says: meaning.notes.join(' ') } : { grade: 0, says: `Straight to ${site}: no service in between, as far as we can tell.` }) } as Point] : []),
  ];
  const grade = Math.max(...points.filter((p) => p.id !== 'link').map((p) => p.grade ?? 0)) as Check['grade'];
  const doubt = drawn ? '' : each < 2.5 ? `This picture has only ${each.toFixed(1)} pixels for each square, too few for most scanners. The code may be better than it looks here.` : sharp < 0.55 ? 'This picture is not sharp. The code may be better than it looks here.'
    : room.some((r) => r.bent) ? 'The code is bent in this picture. Flat it may be better than it looks here.' : even < 0.6 ? 'A part of it is much darker in this picture. If that is a shadow, the code may be better than it looks here.' : '';
  return {
    grade, points: points.sort((a, b) => (b.grade ?? 0.5) - (a.grade ?? 0.5)), colors: facts.colors, ...(doubt && { doubt }),
    // Its own top side is the one that shows upward when it is not turned.
    drawing: { size, squares: plainPath(size, (k) => dark[k] === 1 && !lost.has(k)), off: plainPath(size, (k) => lost.has(k)), lies: `rotate(${turn * 90})${mirrored ? ' scale(-1 1)' : ''}`, room: [0, 1, 2, 3].map((side) => room[(mirrored ? turn - side + 4 : turn + side) % 4]).map((r) => (r.bent || (r.cut && !drawn) ? Math.max(2, r.squares) : r.squares)) },
  };
}
