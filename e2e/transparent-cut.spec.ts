import { expect, test } from '@playwright/test';
import { inflateSync } from 'node:zlib';
import { cut, groundOf, type Color, type Cut, type Picture, type Wish } from '../src/tools/transparent-background/cut';
import { Desk, type Ask } from '../src/tools/transparent-background/desk';
import { ink } from '../src/tools/transparent-background/ink';
import { isPhoto, kindOf } from '../src/tools/transparent-background/kind';
import { askOf, defaultSettings, isSettings, markOf } from '../src/tools/transparent-background/settings';
import { placed } from '../src/tools/transparent-background/shape';
import { asJpg, disc, offBy, painted, stroke } from './painted';

// Taking a background out, without a page: on pictures painted here, of which it is known what should come out.
const WHITE: Color = [255, 255, 255], BLACK: Color = [0, 0, 0], NAVY: Color = [22, 33, 62], RED: Color = [220, 60, 40];
const wish: Wish = { ground: null, reach: 50, inside: 'auto', shadow: true, spots: [] };
const at = ({ width, data }: Picture, x: number, y: number) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
/** How much is left at a place, 0 to 255. */
const left = (p: Picture, x: number, y: number) => at(p, x, y)[3];
type Shape = (x: number, y: number) => boolean;
const box = (x0: number, y0: number, x1: number, y1: number, r = 0): Shape => (x, y) => { const dx = Math.max(x0 + r - x, 0, x - x1 + r), dy = Math.max(y0 + r - y, 0, y - y1 + r); return x >= x0 && x <= x1 && y >= y0 && y <= y1 && Math.hypot(dx, dy) <= r + 1e-9; };
const minus = (a: Shape, ...others: Shape[]): Shape => (x, y) => a(x, y) && !others.some((b) => b(x, y));
/** Four points, with sides that bend inwards. */
const star = (cx: number, cy: number, r: number): Shape => (x, y) => Math.hypot(x - cx, y - cy) <= r * (0.45 + 0.55 * Math.abs(Math.cos(Math.atan2(y - cy, x - cx) * 2)) ** 3);
/** To play: a triangle that points to the right. */
const play = (x0: number, y0: number, wide: number, high: number): Shape => (x, y) => x >= x0 && Math.abs(y - y0 - high / 2) <= (high / 2) * (1 - (x - x0) / wide);
/** One badge with a white star, and one with a round hole. */
const badges = (x: number, y: number): Color | null => (disc(60, 60, 45)(x, y) ? (star(60, 60, 26)(x, y) ? WHITE : NAVY) : minus(disc(160, 60, 45), disc(160, 60, 20))(x, y) ? NAVY : null);

/** How dark the soft shadow of a box with round corners is at a place, 0 to 1. */
const shadowOf = (x0: number, y0: number, x1: number, y1: number, r: number, soft: number, much: number) => (x: number, y: number) => {
  const dx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, dy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r, far = Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy)) - r;
  return much / (1 + Math.exp((1.7 * far) / soft));
};
const shaded = (dark: (x: number, y: number) => number) => (x: number, y: number): Color => { const v = 255 * (1 - dark(x + 0.5, y + 0.5)); return [v, v, v]; };

test('the background goes, whichever color it has, and no light or dark rim is left', () => {
  for (const [name, ground] of Object.entries({ white: WHITE, black: BLACK, yellow: [250, 210, 40], gray: [128, 128, 128] } satisfies Record<string, Color>)) {
    const ring = minus(disc(60, 60, 44), disc(60, 60, 22)), p = painted(190, 120, ground, (x, y) => (ring(x, y) ? RED : stroke(120, 30, 170, 90, 7)(x, y) ? [40, 90, 220] : null)), made = cut(p, wish);
    expect(made.ground, name).toEqual(ground);
    expect(left(made, 3, 3), name).toBe(0);
    expect(left(made, 60, 60), `${name}, the hole`).toBe(0);
    expect(at(made, 60, 25), name).toEqual([...RED, 255]);
    for (const on of [BLACK, WHITE, [255, 0, 140]] satisfies Color[]) { const { mean, worst } = offBy(made.data, p.truth, on); expect(mean, `${name} on ${on}`).toBeLessThan(0.6); expect(worst, `${name} on ${on}`).toBeLessThan(20); }
    expect(made.plain, name).toBe(1);
  }
});

test('holes go and shapes stay, unless something else is chosen', () => {
  const p = painted(220, 120, WHITE, badges), look = (inside: Wish['inside']) => { const made = cut(p, { ...wish, inside }); return [left(made, 60, 60), left(made, 160, 60)]; };
  expect(look('auto'), 'the star stays, the round hole goes').toEqual([255, 0]);
  expect(look('away')).toEqual([0, 0]);
  expect(look('stays')).toEqual([255, 255]);
});

test('knows a hole from what is drawn on a badge', () => {
  const on = (shape: Shape, badge: Shape = disc(70, 70, 60)) => { const p = painted(140, 140, WHITE, (x, y) => (badge(x, y) ? (shape(x, y) ? WHITE : NAVY) : null)); return (x: number, y: number) => left(cut(p, wish), x, y); };
  expect(on(play(56, 48, 38, 44))(66, 70), 'to play').toBe(255);
  const bars = on((x, y) => box(50, 48, 62, 92)(x, y) || box(78, 48, 90, 92)(x, y));
  expect([bars(56, 70), bars(84, 70)], 'two bars to pause').toEqual([255, 255]);
  expect(on((x, y) => disc(58, 58, 13)(x, y) || disc(82, 58, 13)(x, y) || (y > 62 && Math.abs(x - 70) < (100 - y) * 0.68))(70, 75), 'a heart').toBe(255);
  expect(on(disc(70, 70, 24))(70, 70), 'a ring').toBe(0);
  expect(on(disc(30, 70, 6), box(10, 45, 130, 95, 12))(30, 70), 'the hole of a tag').toBe(0);
  expect(on(box(45, 45, 95, 95, 10))(70, 70), 'a frame').toBe(0);
  // Two letters: one has a hole, and one is open to the side.
  const p = painted(150, 90, WHITE, (x, y) => (minus(disc(40, 45, 30), disc(40, 45, 17))(x, y) || minus(disc(110, 45, 30), disc(110, 45, 17), box(110, 32, 150, 58))(x, y) ? NAVY : null)), made = cut(p, wish);
  expect([left(made, 40, 45), left(made, 110, 45), left(made, 40, 20)]).toEqual([0, 0, 255]);
  // Lines in a ring: nearly all of it is hole.
  const lines = painted(140, 140, WHITE, (x, y) => (minus(disc(70, 70, 60), disc(70, 70, 56))(x, y) || stroke(40, 90, 70, 45, 4)(x, y) || stroke(70, 45, 100, 90, 4)(x, y) || stroke(40, 90, 100, 90, 4)(x, y) ? NAVY : null)), drawn = cut(lines, wish);
  expect([left(drawn, 70, 75), left(drawn, 70, 25), left(drawn, 70, 90)]).toEqual([0, 0, 255]);
});

test('a press takes a part out, or brings it back', () => {
  const p = painted(220, 120, WHITE, badges), press = (...spots: Wish['spots']) => cut(p, { ...wish, spots });
  const back = press({ x: 160 / 220, y: 0.5, away: false });
  expect(at(back, 160, 60), 'the hole is white again').toEqual([...WHITE, 255]);
  expect(back.areas.filter((a) => !a.away)).toHaveLength(2);
  const gone = press({ x: 30 / 220, y: 0.5, away: true });
  expect([left(gone, 30, 60), left(gone, 60, 60), left(gone, 130, 60)], 'the badge goes, the star on it stays').toEqual([0, 255, 255]);
  expect(offBy(gone.data, painted(220, 120, WHITE, (x, y) => (star(60, 60, 26)(x, y) ? WHITE : x > 110 ? badges(x, y) : null)).truth, BLACK).mean).toBeLessThan(2.5);
  expect(left(press({ x: 30 / 220, y: 0.5, away: true }, { x: 60 / 220, y: 0.5, away: true }), 60, 60), 'then the star too').toBe(0);
  // Beside a small hole is near enough.
  const small = painted(200, 100, WHITE, (x, y) => (minus(box(10, 10, 190, 90, 8), disc(40, 50, 4))(x, y) ? NAVY : null)), beside = { x: 47 / 200, y: 0.5, away: false };
  expect(left(cut(small, wish), 40, 50)).toBe(0);
  expect(left(cut(small, { ...wish, spots: [{ ...beside, near: 0.04 }] }), 40, 50)).toBe(255);
  expect(left(cut(small, { ...wish, spots: [{ ...beside, near: 0.01 }] }), 40, 50), 'but not from anywhere').toBe(0);
});

test('a soft shadow stays soft and see-through, or goes', () => {
  for (const soft of [3, 6, 12]) {
    const button = box(40, 34, 160, 82, 24), p = painted(200, 130, shaded(shadowOf(40, 38, 160, 86, 24, soft, 0.45)), (x, y) => (button(x, y) ? (play(92, 48, 20, 20)(x, y) ? WHITE : RED) : null)), made = cut(p, wish);
    expect(made.shadow, `${soft}`).toBe(true);
    // The shadow is black: on black only the button is left, and on white it is as it was.
    expect(offBy(made.data, p.truth, BLACK).mean, `${soft} on black`).toBeLessThan(1.5);
    expect(offBy(made.data, p.data, WHITE).mean, `${soft} on white`).toBeLessThan(3);
    expect(at(made, 96, 58), 'what is drawn on it').toEqual([...WHITE, 255]);
    expect(Math.abs(left(made, 100, 85) - (255 - at(p, 100, 85)[0])), `${soft}, right under it`).toBeLessThan(14);
    const bare = cut(p, { ...wish, shadow: false });
    expect(bare.shadow, 'it is found all the same').toBe(true);
    expect([left(bare, 100, 85), left(bare, 100, 92), left(bare, 100, 60)]).toEqual([0, 0, 255]);
  }
});

test('the shadow of a JPG ends as softly as it was, not where its noise begins', () => {
  // Dark letters leave the bumps in the white around them that tell how rough the file is.
  const button = box(60, 50, 220, 120, 30), letters = [30, 45, 60, 75, 90, 105, 190, 205, 220, 235, 250].map((x) => stroke(x, 14, x + 5, 32, 4));
  const p = painted(280, 200, shaded(shadowOf(60, 62, 220, 132, 30, 14, 0.45)), (x, y) => (button(x, y) ? [47, 91, 255] : letters.some((l) => l(x, y)) ? NAVY : null));
  for (const much of [0.4, 0.8]) {
    const made = cut(asJpg(p, much), wish);
    expect(made.shadow).toBe(true);
    expect(offBy(made.data, p.data, WHITE).mean, 'on white it is as it was').toBeLessThan(3.5);
    // Straight down from under the button: darkest there, nothing at the end, and no step on the way that could be seen.
    const down = Array.from({ length: 70 }, (_, i) => left(made, 140, 126 + i)), step = Math.max(...down.slice(1).map((v, i) => Math.abs(down[i] - v)));
    expect(down[0]).toBeGreaterThan(65); expect(down[69]).toBe(0);
    expect(step, down.join(' ')).toBeLessThan(10);
    expect([left(made, 4, 4), left(made, 275, 100), left(made, 140, 24)], 'and no dust around it').toEqual([0, 0, 0]);
  }
});

test('a white card on white stays, as its shadow says where it is', () => {
  const card = box(40, 30, 160, 95, 10), p = painted(200, 130, shaded(shadowOf(40, 34, 160, 99, 10, 6, 0.3)), (x, y) => (card(x, y) ? (box(52, 44, 110, 50)(x, y) || box(52, 58, 130, 62)(x, y) ? NAVY : WHITE) : null)), made = cut(p, wish);
  expect(made.shadow).toBe(true);
  expect([left(made, 100, 80), left(made, 60, 36), left(made, 60, 47), left(made, 5, 5)]).toEqual([255, 255, 255, 0]);
  expect(offBy(made.data, p.truth, BLACK).mean).toBeLessThan(2);
});

test('a shadow falls into the holes of letters too', () => {
  const ring = (cx: number) => minus(disc(cx, 50, 20), disc(cx, 50, 9)), dark = (x: number, y: number) => { let v = 0; for (const cx of [40, 92, 144]) { const d = Math.hypot(x - cx, y - 53); v = Math.max(v, 0.42 / (1 + Math.exp((Math.abs(d - 14.5) - 6) / 2))); } return v; };
  const p = painted(184, 100, shaded(dark), (x, y) => ([40, 92, 144].some((cx) => ring(cx)(x, y)) ? [17, 17, 17] : null)), made = cut(p, wish);
  expect(made.shadow).toBe(true);
  expect(offBy(made.data, p.truth, BLACK).mean).toBeLessThan(1.5);
  expect(offBy(made.data, p.data, WHITE).mean).toBeLessThan(3);
});

test('pale letters and a pale outline are no shadow', () => {
  const pale: Color = [214, 214, 218], p = painted(200, 100, WHITE, (x, y) => (disc(35, 50, 22)(x, y) ? RED : [80, 100, 120, 140, 160, 180].some((cx) => stroke(cx, 35, cx, 65, 4)(x, y)) || stroke(75, 50, 185, 50, 3)(x, y) ? pale : null)), made = cut(p, wish);
  expect(made.shadow).toBe(false);
  expect(at(made, 100, 40)).toEqual([...pale, 255]);
  expect(offBy(made.data, p.truth, BLACK).mean).toBeLessThan(2);
  const sticker = painted(140, 140, WHITE, (x, y) => (disc(70, 70, 44)(x, y) ? RED : disc(70, 70, 52)(x, y) ? [218, 218, 218] : null)), cutOut = cut(sticker, wish);
  expect(cutOut.shadow).toBe(false);
  expect(at(cutOut, 70, 22)).toEqual([218, 218, 218, 255]);
});

test('a background that changes slowly goes as well', () => {
  const p = painted(220, 120, (x, y) => [250 - y * 0.3, 240 - x * 0.2, 230 - y * 0.2], badges), made = cut(p, wish);
  expect(kindOf(p)).toBe('logo');
  expect([left(made, 3, 3), left(made, 216, 116), left(made, 160, 60), left(made, 60, 60)]).toEqual([0, 0, 0, 255]);
  expect(offBy(made.data, p.truth, BLACK).mean).toBeLessThan(0.5);
  expect(isPhoto(p, made)).toBe(false);
});

test('more or less goes with it, or another color', () => {
  const p = painted(200, 100, WHITE, (x, y) => (disc(50, 50, 30)(x, y) ? NAVY : disc(150, 50, 30)(x, y) ? [243, 243, 243] : null));
  expect([left(cut(p, wish), 150, 50), left(cut(p, { ...wish, reach: 100 }), 150, 50), left(cut(p, { ...wish, reach: 100 }), 50, 50)]).toEqual([255, 0, 255]);
  // The badge around the picture stays when somebody says that its blue is to go.
  const blue = painted(120, 120, [30, 90, 200], (x, y) => (disc(60, 60, 40)(x, y) ? WHITE : null)), made = cut(blue, { ...wish, ground: WHITE });
  expect(groundOf(blue)).toEqual([30, 90, 200]);
  expect(left(cut(blue, wish), 60, 60)).toBe(255);
  expect([left(made, 60, 60), left(made, 5, 5)]).toEqual([0, 255]);
});

test('ink comes off its paper, in an even color, without the shadow of the hand or the line below', () => {
  // Paper with some grain, darker on the left.
  const paper = (x: number, y: number): Color => { const k = 1 - 0.35 * Math.max(0, Math.min(1, (90 - x) / 60)), grain = ((x * 7 + y * 13) % 5) - 2; return [238 * k + grain, 234 * k + grain, 224 * k + grain]; };
  const points = Array.from({ length: 66 }, (_, i) => [40 + i * 4, 80 + 38 * Math.sin((40 + i * 4) / 14)]), parts = points.slice(1).map(([x, y], i) => stroke(points[i][0], points[i][1], x, y, 4.5));
  const wave: Shape = (x, y) => { const i = Math.floor((x - 40) / 4); for (let k = Math.max(0, i - 2); k <= Math.min(parts.length - 1, i + 2); k++) if (parts[k](x, y)) return true; return false; };
  const BLUE: Color = [24, 40, 130], sign = painted(340, 170, paper, (x, y) => (wave(x, y) ? BLUE : stroke(20, 126.5, 320, 126.5, 2)(x, y) ? [60, 60, 60] : null));
  expect(kindOf(sign)).toBe('ink');
  const made = ink(sign, { reach: 50, one: null, lines: false, spots: [] });
  expect(made.lines, 'one straight line').toBe(1);
  expect(made.many).toBe(false);
  expect([left(made, 30, 126), left(made, 310, 126), left(made, 5, 5), left(made, 20, 160)], 'the line and the paper are gone').toEqual([0, 0, 0, 0]);
  const all = Array.from({ length: made.data.length / 4 }, (_, i) => i * 4).filter((o) => made.data[o + 3]), first = [...made.data.subarray(all[0], all[0] + 3)];
  expect(all.every((o) => first.every((v, k) => made.data[o + k] === v)), 'one color').toBe(true);
  for (let k = 0; k < 3; k++) expect(Math.abs(first[k] - BLUE[k])).toBeLessThan(24);
  // Nearly all of the ink is there, and hardly anything else.
  let lost = 0, extra = 0, many = 0; for (let y = 0; y < 115; y++) for (let x = 0; x < 340; x++) { const a = made.data[(y * 340 + x) * 4 + 3], t = wave(x + 0.5, y + 0.5); if (t) { many++; if (a < 128) lost++; } else if (a > 128) extra++; }
  expect(lost / many).toBeLessThan(0.03); expect(extra / many).toBeLessThan(0.12);
  expect(left(ink(sign, { reach: 50, one: null, lines: true, spots: [] }), 310, 126), 'the line stays when it is wanted').toBeGreaterThan(200);
  const pressed = ink(sign, { reach: 50, one: null, lines: true, spots: [{ x: points[40][0] / 340, y: points[40][1] / 170, away: true }] });
  expect(left(pressed, Math.round(points[40][0]), Math.round(points[40][1])), 'a press takes it out').toBe(0);
  expect(pressed.areas).toHaveLength(1);
});

test('takes a printed box for lines, and the straight strokes of a letter for ink', () => {
  const paper = (x: number, y: number): Color => { const grain = ((x * 7 + y * 13) % 5) - 2; return [240 + grain, 238 + grain, 232 + grain]; }, INK: Color = [20, 20, 30], GRAY: Color = [70, 70, 70];
  // "T l", with bars as straight as a ruler, and a round letter.
  const letters: Shape = (x, y) => stroke(60, 60, 180, 60, 4)(x, y) || stroke(120, 60, 118, 150, 4)(x, y) || stroke(230, 50, 228, 150, 4)(x, y) || minus(disc(280, 125, 24), disc(280, 125, 20))(x, y);
  const name = painted(340, 200, paper, (x, y) => (letters(x, y) ? INK : null)), made = ink(name, { reach: 50, one: null, lines: false, spots: [] });
  expect(made.lines).toBe(0);
  expect([left(made, 80, 60), left(made, 119, 110), left(made, 229, 100)].every((a) => a > 200)).toBe(true);
  const frame = [[20, 20, 320, 20], [20, 180, 320, 180], [20, 20, 20, 180], [320, 20, 320, 180]].map(([a, b, c, d]) => stroke(a, b, c, d, 2)), field = painted(340, 200, paper, (x, y) => (letters(x, y) ? INK : frame.some((f) => f(x, y)) ? GRAY : null)), out = ink(field, { reach: 50, one: null, lines: false, spots: [] });
  expect(out.lines).toBe(4);
  expect([left(out, 170, 20), left(out, 170, 180), left(out, 20, 100), left(out, 320, 100)]).toEqual([0, 0, 0, 0]);
  expect([left(out, 80, 60), left(out, 119, 110), left(out, 229, 100)].every((a) => a > 200)).toBe(true);
});

test('tells a logo, ink on paper and a photo apart', () => {
  const logo = painted(220, 120, WHITE, badges);
  expect(kindOf(logo)).toBe('logo');
  expect(isPhoto(logo, cut(logo, wish))).toBe(false);
  // Leaves, of all kinds of green.
  const leaves = painted(200, 150, (x, y) => { const v = Math.sin(x / 5) * Math.cos(y / 7) * 60 + Math.sin((x * y) / 90) * 40 + ((x * 31 + y * 17) % 23); return [90 + v, 130 + v, 60 + v / 2]; }, () => null);
  expect(isPhoto(leaves, cut(leaves, wish))).toBe(true);
});

test('whatever it is given, it comes to an end soon', () => {
  let seed = 7; const any = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 255;
  const made = (width: number, height: number, of: (x: number, y: number) => number[]): Picture => { const data = new Uint8ClampedArray(width * height * 4); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(of(x, y), (y * width + x) * 4); return { width, height, data }; };
  const all: Picture[] = [[1, 1], [2, 1], [1, 2], [3, 3], [1, 9], [40, 3]].flatMap(([w, h]) => [made(w, h, () => [255, 255, 255, 255]), made(w, h, () => [0, 0, 0, 0]), made(w, h, () => [any(), any(), any(), 255]), made(w, h, (x) => [x * 6, 0, 0, 128])]);
  all.push(made(400, 300, () => [any(), any(), any(), 255]), made(400, 300, (x, y) => ((x + y) % 2 ? [0, 0, 0, 255] : [255, 255, 255, 255])), made(400, 300, (x, y) => (x % 4 < 2 && y % 4 < 2 ? [20, 40, 200, 255] : [255, 255, 255, 255])));
  const from = performance.now(), spots = [{ x: 0.5, y: 0.5, away: true, near: 0.02 }, { x: 0.4, y: 0.6, away: false }, { x: 0.99, y: 0.99, away: true }];
  for (const p of all) for (const inside of ['auto', 'away'] as const) {
    const c = cut(p, { ...wish, inside, spots: inside === 'auto' ? [] : spots }), i = ink(p, { reach: 50, one: null, lines: false, spots });
    expect([c.data.length, i.data.length]).toEqual([p.data.length, p.data.length]);
    expect(['logo', 'ink']).toContain(kindOf(p)); isPhoto(p, c);
  }
  // This took more than half a minute once.
  expect(performance.now() - from).toBeLessThan(15_000);
});

test('the file is as large, as square and as roomy as was asked for', () => {
  const size = { width: 1000, height: 600 }, frame = { x: 0.1, y: 0.2, width: 0.5, height: 0.25 }, shape = { trim: true, room: 0, square: false, long: 0 };
  expect(placed(size, frame, shape)).toEqual({ width: 500, height: 150, k: 1, part: { left: 100, top: 120, width: 500, height: 150 }, left: 0, top: 0 });
  expect(placed(size, frame, { ...shape, trim: false })).toMatchObject({ width: 1000, height: 600, left: 0, top: 0 });
  expect(placed(size, frame, { ...shape, room: 10 })).toMatchObject({ width: 600, height: 250, left: 50, top: 50 });
  expect(placed(size, frame, { ...shape, room: 10, square: true })).toMatchObject({ width: 600, height: 600, left: 50, top: 225 });
  expect(placed(size, frame, { ...shape, square: true, long: 250 })).toMatchObject({ width: 250, height: 250, k: 0.5 });
  expect(placed(size, frame, { ...shape, long: 2048 }), 'never larger than it is').toMatchObject({ width: 500, height: 150, k: 1 });
});

test('only whole settings are taken, and a color in one asks for the holes', () => {
  const s = defaultSettings();
  expect(isSettings(JSON.parse(JSON.stringify(s)))).toBe(true);
  const spot = { x: 0.5, y: 0.5, away: true, near: 0.01 };
  expect(isSettings({ ...s, mark: { ...s.mark, spots: [spot], frame: { x: 0, y: 0, width: 0.5, height: 1 }, ground: '#FFFFFF', kind: 'ink' } })).toBe(true);
  for (const mark of [{ spots: [{ ...spot, x: 2 }] }, { spots: null }, { frame: { x: 0, y: 0, width: 0, height: 1 } }, { ground: 'red' }, { reach: 101 }, { inside: 'some' }, { kind: 'photo' }, { shades: 'yes' }, { of: 3 }]) expect(isSettings({ ...s, mark: { ...s.mark, ...mark } }), JSON.stringify(mark)).toBe(false);
  for (const look of [{ hex: '#12' }, { long: 100 }, { room: 7 }, { trim: 1 }, { color: 'red' }]) expect(isSettings({ ...s, look: { ...s.look, ...look } }), JSON.stringify(look)).toBe(false);
  for (const v of [null, 3, 'x', {}, { look: s.look }]) expect(isSettings(v)).toBe(false);

  const mark = { ...markOf('a'), spots: [{ x: 0.5, y: 0.5, away: true }, { x: 0.1, y: 0.1, away: false }], frame: { x: 0.25, y: 0.25, width: 0.5, height: 0.5 } };
  expect(askOf(mark, 'own', '#2350A5')).toMatchObject({ inside: 'auto', color: null, spots: [{ x: 0.5, y: 0.5, away: true }] });
  expect(askOf(mark, 'black', '#2350A5')).toMatchObject({ inside: 'away', color: [0, 0, 0] });
  expect(askOf({ ...mark, inside: 'stays' }, 'one', '#2350A5')).toMatchObject({ inside: 'stays', color: [35, 80, 165] });
});

test('in one color, two parts that touch do not grow together', () => {
  const DARK: Color = [31, 111, 92], LIGHT: Color = [140, 201, 161], white = askOf(markOf('a'), 'white', '#000000');
  const shown = (p: Picture, more: Partial<Ask> = {}) => { const desk = new Desk(); desk.take(p); const { picture, found } = desk.show({ ...white, ...more }); return { shades: found.shades, left: (x: number, y: number) => left(picture, x, y) }; };
  const halves = painted(160, 120, WHITE, (x, y) => (disc(80, 60, 45)(x, y) ? (x < 80 ? LIGHT : DARK) : null));
  for (const p of [halves, asJpg(halves)]) {
    const two = shown(p);
    expect(two.shades).toBe(true); expect(two.left(100, 60)).toBe(255); expect(two.left(5, 5)).toBe(0);
    expect(two.left(55, 60)).toBeGreaterThan(70); expect(two.left(55, 60)).toBeLessThan(130);
    expect(shown(p, { shades: false })).toMatchObject({ shades: false }); expect(shown(p, { shades: false }).left(55, 60)).toBe(255);
    expect(shown(p, { color: null }).shades, 'not when it keeps its colors').toBeNull();
  }
  // With a gap between them there are two anyway, and both are solid.
  const apart = painted(200, 120, WHITE, (x, y) => (disc(50, 60, 35)(x, y) ? LIGHT : disc(150, 60, 35)(x, y) ? DARK : null));
  expect(shown(apart).shades).toBe(false); expect(shown(apart).left(50, 60)).toBe(255);
  expect(shown(apart, { shades: true }).left(50, 60)).toBeLessThan(130);
  expect(shown(painted(100, 100, WHITE, (x, y) => (disc(50, 50, 30)(x, y) ? DARK : null))).shades, 'one color has no lighter part').toBeNull();
  // On gray a white star is no hole, and would be gone in a white badge.
  const badge = shown(painted(140, 140, [214, 216, 220], (x, y) => (star(70, 70, 34)(x, y) ? WHITE : disc(70, 70, 55)(x, y) ? NAVY : null)));
  expect(badge.shades).toBe(true); expect([badge.left(70, 70), badge.left(30, 95), badge.left(3, 3)]).toEqual([0, 255, 0]);
});

test('makes the picture and its file', async () => {
  const p = painted(220, 120, WHITE, badges), desk = new Desk(), ask: Ask = { ...askOf(markOf('a'), 'own', '#000000') }, shape = { trim: true, room: 0, square: false, long: 0 };
  desk.take(p);
  const { picture, found } = desk.show(ask);
  expect(found).toMatchObject({ kind: 'logo', ground: WHITE, shadow: false, photo: false, clear: false, light: false });
  expect(found.box!.x * 220).toBeCloseTo(15, 0); expect(found.box!.width * 220).toBeCloseTo(190, 0);
  expect(desk.show({ ...ask }).picture, 'the same is not worked out twice').toBe(picture);
  expect(desk.show({ ...ask, kind: 'logo' }).picture).toBe(picture);
  const white = desk.show({ ...ask, color: [255, 255, 255] });
  expect(at(white.picture, 30, 60)).toEqual([255, 255, 255, 255]); expect(white.found.light).toBe(true);

  /** The pixels of a file that has colors with alpha. */
  const opened = (png: Uint8Array) => {
    const b = Buffer.from(png), parts: Buffer[] = []; let width = 0, height = 0, kind = 0;
    for (let o = 8; o < b.length; ) { const long = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8); if (type === 'IHDR') { width = b.readUInt32BE(o + 8); height = b.readUInt32BE(o + 12); kind = b[o + 17]; } if (type === 'IDAT') parts.push(b.subarray(o + 8, o + 8 + long)); o += long + 12; }
    return { width, height, kind, long: inflateSync(Buffer.concat(parts)).length };
  };
  const file = opened(await desk.file(ask, shape));
  expect([file.width, file.height]).toEqual([Math.round(found.box!.width * 220), Math.round(found.box!.height * 120)]);
  expect(opened(await desk.file(ask, { ...shape, square: true, room: 10 }))).toMatchObject({ width: file.width + 2 * Math.round(file.width / 10), height: file.width + 2 * Math.round(file.width / 10) });

  // Only a part of the picture, and nothing at all.
  const part = desk.show({ ...ask, frame: { x: 0.5, y: 0, width: 0.5, height: 1 } });
  expect([part.picture.width, part.picture.height]).toEqual([110, 120]);
  const empty = { ...ask, spots: [{ x: 30 / 220, y: 0.5, away: true }, { x: 60 / 220, y: 0.5, away: true }, { x: 130 / 220, y: 0.5, away: true }] };
  expect(desk.show(empty).found.box).toBeNull();
  await expect(desk.file(empty, shape)).rejects.toThrow('nothing left');
  // One that can be seen through already stays as it is.
  const again = new Desk(); again.take(picture as Cut);
  expect(again.show(ask).found.clear).toBe(true);
  expect(offBy(again.show(ask).picture.data, p.truth, BLACK).mean).toBeLessThan(0.6);
});
