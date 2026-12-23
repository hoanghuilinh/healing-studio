// A card with a code on it, to print or to post: a few words, the code on a plate, and what is in it in plain
// letters. The page, the SVG, the PNG and the printer all draw what `cardOf` says.
import { fiveOf, lineAt, mixed } from '@/lib/blend';
import { newCanvas } from '@/lib/draw-picture';
import { fitText, split, wrap } from '@/lib/text';
import { hexToRgb } from '@/engine/color';
import { ratioOf, type Rgb } from '@/tools/contrast-checker/contrast';
import { until } from './check';
import { lightness, sideOf, type Drawing } from './drawing';
import { CARDS, type Card, type Settings } from './settings';
import { partOf, plate, short, escaped, type Own } from './svg';
import { linkOf, type Kind } from './words';

/* ---------- words ---------- */

const READY: Record<Kind, [title: string, text: string]> = {
  link: ['Scan me', 'Point the camera of your phone at the code.'],
  wifi: ['Free Wi-Fi', 'Scan the code to join. No typing.'],
  contact: ['Keep in touch', 'Scan the code to save my contact.'],
  text: ['Scan me', 'Point the camera of your phone at the code.'],
  email: ['Write to us', 'Scan the code, and the email is ready.'],
  phone: ['Call us', 'Scan the code to call.'],
  sms: ['Text us', 'Scan the code, and the message is ready.'],
  event: ['Save the date', 'Scan the code to put it in your calendar.'],
  place: ['Find us', 'Scan the code for the way.'],
};
/** The words on the card: those typed, or the ones that suit what is in the code. */
export function wordsOf({ kind, words }: Settings, card: Card): { title: string; text: string } {
  const w = (id: string) => (words[id] ?? '').trim(), ready = { title: READY[kind][0], text: READY[kind][1] };
  if (kind === 'contact') {
    const name = [w('first'), w('last')].filter(Boolean).join(' ') || w('company'), role = [w('role'), w('first') || w('last') ? w('company') : ''].filter(Boolean).join(', ');
    if (name) ready.title = name;
    if (role) ready.text = role;
  }
  if (kind === 'event' && w('title')) ready.title = w('title');
  return { title: card.title ?? ready.title, text: card.text ?? ready.text };
}

export interface Fact { label?: string; value: string; mono?: boolean }
/** What is in the code, for people who cannot scan it. */
export function factsOf({ kind, words, lock }: Settings, password: string): Fact[] {
  const w = (id: string) => (words[id] ?? '').trim(), only = (...values: string[]): Fact[] => values.filter(Boolean).map((value) => ({ value }));
  switch (kind) {
    case 'link': return only(linkOf(w('link'))?.says ?? '');
    case 'wifi': return w('network') ? [{ label: 'Network', value: w('network') }, ...(lock !== 'nopass' && password ? [{ label: 'Password', value: password, mono: true }] : [])] : [];
    case 'contact': return only(w('tel'), w('mail'), w('site').replace(/^https?:\/\//i, '').replace(/\/$/, ''));
    case 'email': return only(w('to'));
    case 'phone': return only(w('number'));
    case 'sms': return only(w('smsto'));
    case 'place': return only(w('place'));
    case 'event': return only(...whenOf(w('from'), w('until')), w('where'));
    case 'text': return [];
  }
}
/** A day, and its hours on a line of their own, the way this device writes them. */
function whenOf(from: string, until: string): string[] {
  const start = new Date(from), end = new Date(until);
  if (Number.isNaN(+start)) return [];
  const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  if (!(+end > +start)) return [day.format(start), time.format(start)];
  if (start.toDateString() === end.toDateString()) return [day.format(start), time.formatRange(start, end)];
  const both = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  return [both.format(start), both.format(end)];
}

/* ---------- colors ---------- */

const rgb = (hex: string): Rgb => hexToRgb(hex);
/** Small text reads on it: 4.5 to 1. */
const reads = (text: string, on: string) => ratioOf(rgb(text), rgb(on)) >= 4.5;

/** What the card is painted with, and what is written on it. All of it comes from the colors of the code. */
export function paintOf(set: Settings, card: Card): { inks: string[]; text: string; quiet: string } {
  let inks: string[], text: string;
  if (card.paint === 'paper') {
    inks = [set.ground];
    text = until(set.ink, lightness(set.ground) > 0.5 ? '#000000' : '#FFFFFF', (c) => reads(c, set.ground));
  } else {
    // The words have the color the squares stand on. Where they would be hard to read, the card gets deeper.
    text = set.ground;
    const away = lightness(text) > 0.5 ? '#000000' : '#FFFFFF';
    inks = (card.paint === 'ink' ? [set.ink] : fiveOf(set.ink, set.second ?? mixed(set.ink, set.ground, 0.4))).map((c) => until(c, away, (x) => reads(text, x)));
  }
  const quiet = [0.3, 0.2, 0.1].map((t) => mixed(text, inks[0], t)).find((c) => inks.every((on) => reads(c, on))) ?? text;
  return { inks, text, quiet };
}

/* ---------- where everything goes ---------- */

/** The shorter side of every card, in the units of its drawing. */
const SHORT = 1000;
export interface Run { text: string; x: number; y: number; size: number; weight: 400 | 600; mono?: boolean; quiet?: boolean; /** What of the text stands at x. */ at: 'left' | 'middle' | 'right'; rtl: boolean }
export interface Fonts { sans: string; mono: string }
export interface CardDrawing {
  w: number;
  h: number;
  inks: string[];
  /** The way of its gradient. */
  line: [number, number, number, number];
  /** How round its own corners are. Only a label has any: paper is cut straight. */
  round: number;
  text: string;
  quiet: string;
  runs: Run[];
  /** The code with the room around it. */
  code: { x: number; y: number; side: number; r: number };
}

/** Letters stand this close in a title, for each pixel of its size. */
export const TIGHT = -0.025;
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
type Look = Pick<Run, 'weight' | 'mono' | 'quiet'>;
interface Block { lines: string[]; px: number; high: number; line: number; look: Look }
interface Room { wide: number; /** The largest and the smallest its letters may be. */ from: number; to: number; lines: number; /** How high a line is, for each pixel of its letters. */ line: number }

/** Words as large as they fit, in lines about as long as each other. */
function blockOf(g: CanvasRenderingContext2D, fonts: Fonts, words: string, { wide, from, to, lines: most, line }: Room, look: Look): Block | null {
  const text = words.trim(), font = (px: number) => `${look.weight} ${px}px ${look.mono ? fonts.mono : fonts.sans}`, done = (px: number, lines: string[]): Block => ({ px, lines, high: lines.length * px * line, line, look });
  if (!text) return null;
  if (look.mono) {
    // A password: every letter of it, as it is. It goes on in a second line, and gets smaller before it is cut.
    for (let px = from; ; px *= 0.94) {
      g.font = font(px);
      const lines = [''];
      for (const letter of split(words, 'grapheme')) { if (g.measureText(lines[lines.length - 1] + letter).width > wide) lines.push(letter); else lines[lines.length - 1] += letter; }
      if (lines.length <= most) return done(px, lines);
    }
  }
  const { px, lines } = fitText(g, text, font, from, to, wide, most);
  if (lines.length < 2 || lines[lines.length - 1].endsWith('…')) return done(px, lines);
  // The narrowest that takes as many lines: no word is left alone in the last one.
  g.font = font(px);
  let best = lines;
  for (let least = wide / lines.length, room = wide, i = 0; i < 12; i++) {
    const half = (least + room) / 2, next = wrap(g, text, half);
    if (next.length <= lines.length && next.every((l) => g.measureText(l).width <= half)) { room = half; best = next; } else least = half;
  }
  return done(px, best);
}
/** A fact: what it is, small, above what it says. `whole`: at a good size and on one line. */
function factOf(make: (words: string, room: Room, look: Look) => Block | null, { label, value, mono }: Fact, wide: number, from: number) {
  const small = label ? make(label, { wide, from: from * 0.62, to: from * 0.62, lines: 1, line: 1.3 }, { weight: 400, quiet: true }) : null, large = make(value, { wide, from, to: Math.min(from, 26), lines: 2, line: 1.3 }, { weight: 600, mono });
  const blocks = [small, large].filter((b) => b !== null);
  return { blocks, high: blocks.reduce((sum, b) => sum + b.high, 0), whole: !!large && large.lines.length === 1 && large.px > from * 0.7 };
}

/** `squares`: how many the code has on a side, with the room around it. */
export function cardOf(set: Settings, card: Card, password: string, squares: number, fonts: Fonts): CardDrawing {
  const size = CARDS.find((c) => c.id === card.size)!, k = SHORT / Math.min(size.w, size.h), { title, text } = wordsOf(set, card);
  const g = newCanvas(1, 1).getContext('2d') as CanvasRenderingContext2D, w = size.w * k, label = card.size === 'label', h = label && !title.trim() ? w : size.h * k;
  const make = (words: string, room: Room, look: Look) => blockOf(g, fonts, words, room, look), runs: Run[] = [], bold: Look = { weight: 600 }, quiet: Look = { weight: 400, quiet: true };
  /** A title stays on one line, down to `least` if that is all it takes. On more than one its letters are up to `from` high. */
  const makeTitle = (room: Omit<Room, 'line'>, least = room.from * 0.72, from = room.from) => {
    const one = make(title, { ...room, to: least, lines: 1, line: 1.04 }, bold);
    return one?.lines[0] === title.trim() ? one : make(title, { ...room, from, line: 1.04 }, bold);
  };
  const toLeft = (words: string) => RTL.test(words.match(/\p{L}/u)?.[0] ?? ''), begins = toLeft(title || text) ? 'right' : 'left';
  /** Puts words there, from `top` on down: in the middle at x, or at the side where they begin. */
  const put = (b: Block, x: number, top: number, at: Run['at'] = 'middle') => {
    b.lines.forEach((text, i) => runs.push({ text, x, y: top + b.px * (b.line * (i + 0.5) + 0.36), size: b.px, ...b.look, at, rtl: toLeft(text) }));
    return top + b.high;
  };
  const { inks, ...ink } = paintOf(set, card), done = (x: number, y: number, side: number, round = 0): CardDrawing => (
    // Its corners may take a bite out of the room around the code, never out of the code.
    { w, h, inks, line: lineAt(set.angle, w, h), round, ...ink, runs, code: { x, y, side, r: Math.min(side * 0.055, (3 * set.margin * side) / squares) } });

  if (label) {
    const pad = 62, side = w - 2 * pad, band = h - pad - side;
    const b = makeTitle({ wide: side, from: 190, to: 48, lines: 2 }, 104, 108);
    if (b) put(b, w / 2, pad + side + (band - b.high) / 2 - 8);
    return done(pad, pad, side, 96);
  }

  const facts = card.plain ? factsOf(set, password) : [];
  if (w / h > 1.3) {
    const pad = 100, side = h - 2 * pad, wide = w - side - 3 * pad;
    const head = makeTitle({ wide, from: 150, to: 72, lines: 3 }), say = make(text, { wide, from: 54, to: 38, lines: 5, line: 1.36 }, quiet), rest = facts.map((f) => factOf(make, f, wide, 48));
    const gap = head && say ? 28 : 0, before = rest.length && (head || say) ? 52 : 0, between = 24;
    let y = (h - (head?.high ?? 0) - gap - (say?.high ?? 0) - before - rest.reduce((sum, f) => sum + f.high + between, rest.length ? -between : 0)) / 2;
    const x = begins === 'right' ? pad + wide : pad;
    if (head) y = put(head, x, y, begins) + gap;
    if (say) y = put(say, x, y, begins);
    y += before;
    for (const f of rest) { for (const b of f.blocks) y = put(b, x, y, begins); y += between; }
    return done(w - pad - side, pad, side);
  }

  const square = h === w, pad = square ? 66 : 84, wide = w - 2 * pad, labels = facts.some((f) => f.label), space = 40, half = (wide - space) / 2, between = labels ? 20 : 2;
  /** The words above and below the code, `z` times their usual size. */
  const around = (z: number) => {
    const head = makeTitle({ wide, from: (square ? 98 : 138) * z, to: 58 * z, lines: 2 }), say = make(text, { wide, from: (square ? 40 : 50) * z, to: 34 * z, lines: 3, line: 1.36 }, quiet);
    // Two short facts stand next to each other, more or longer ones under each other.
    const value = (square ? 38 : 46) * z, pair = facts.length === 2 && labels ? facts.map((f) => factOf(make, f, half, value)) : [], next = pair.length === 2 && pair.every((f) => f.whole), foot = next ? pair : facts.map((f) => factOf(make, f, wide, value));
    const footHigh = next ? Math.max(...foot.map((f) => f.high)) : foot.reduce((sum, f) => sum + f.high + between, foot.length ? -between : 0), gap = head && say ? 16 : 0, above = head || say ? (square ? 38 : 54) * z : 0, below = foot.length ? (square ? 32 : 46) * z : 0;
    const high = (head?.high ?? 0) + gap + (say?.high ?? 0) + above + below + footHigh;
    return { head, say, foot, next, gap, above, below, high, side: Math.min(wide, h - 2 * pad - high) };
  };
  // Many words get smaller before the code does: it is what the card is for.
  let z = 1, on = around(z);
  while (on.side < w * 0.5 && z > 0.7) on = around((z -= 0.05));
  const { head, say, foot, next, gap, above, below, high, side } = on;
  let y = (h - high - side) / 2;
  if (head) y = put(head, w / 2, y) + gap;
  if (say) y = put(say, w / 2, y);
  const at = y + above;
  y = at + side + below;
  if (next) foot.forEach((f, i) => { let top = y; for (const b of f.blocks) top = put(b, pad + (half + space) * i + half / 2, top); });
  else for (const f of foot) { for (const b of f.blocks) y = put(b, w / 2, y); y += between; }
  return done((w - side) / 2, at, side);
}

/* ---------- as an SVG ---------- */

/** What SVG calls the place of a text: one that runs from right to left starts at its right. */
const anchorOf = ({ at, rtl }: Run) => (at === 'middle' ? ' text-anchor="middle"' : (at === 'right') !== rtl ? ' text-anchor="end"' : '');
/** The card as an SVG. Its words stay words. `mm`: how large it is on paper. */
export function cardSvg(c: CardDrawing, d: Drawing, set: Settings, { fonts, own, title, mm, name = 'card' }: { fonts: Fonts; own?: Own; title?: string; mm?: { w: number; h: number }; name?: string }): string {
  const { x, y, side, r } = c.code, squares = sideOf(d, set), part = partOf(d, set, { own, name }), [x1, y1, x2, y2] = c.line.map(short);
  const stops = c.inks.map((ink, i) => `<stop offset="${i / 4}" stop-color="${ink}"/>`).join(''), fill = c.inks.length > 1 ? `url(#${name}-ground)` : c.inks[0];
  const defs = `${c.inks.length > 1 ? `<linearGradient id="${name}-ground" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>` : ''}${part.defs}`;
  const said = c.runs.map((t) => `<text x="${short(t.x)}" y="${short(t.y)}" font-family="${escaped(t.mono ? fonts.mono : fonts.sans)}" font-size="${short(t.size)}" font-weight="${t.weight}"${t.weight === 600 && !t.mono ? ` letter-spacing="${short(TIGHT * t.size)}"` : ''}${anchorOf(t)}${t.rtl ? ' direction="rtl"' : ''}${t.mono ? ' xml:space="preserve"' : ''} fill="${t.quiet ? c.quiet : c.text}">${escaped(t.text)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${short(c.w)} ${short(c.h)}"${mm ? ` width="${mm.w}mm" height="${mm.h}mm"` : ''}${title ? ' role="img"' : ' aria-hidden="true"'}>${title ? `<title>${escaped(title)}</title>` : ''}${defs && `<defs>${defs}</defs>`}`
    + `<path fill="${fill}" d="${plate({ x: 0, y: 0, w: c.w, h: c.h, r: c.round })}"/><path fill="${set.ground}" d="${plate({ x, y, w: side, h: side, r })}"/>`
    + `<g transform="translate(${short(x + (set.margin * side) / squares)} ${short(y + (set.margin * side) / squares)}) scale(${(side / squares).toFixed(5)})">${part.drawn}</g>${said.join('')}</svg>`;
}
