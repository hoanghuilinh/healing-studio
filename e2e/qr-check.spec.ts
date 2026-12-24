import { expect, test } from '@playwright/test';
import { FLYER, FLYER_CODE, FLYER_FACTS } from '../src/data/qr-sample';
import { findingsOf } from '../src/tools/qr-code/check';
import { drawingOf } from '../src/tools/qr-code/drawing';
import { codeOf, encode } from '../src/tools/qr-code/encode';
import { factsOf, type Facts } from '../src/tools/qr-code/facts';
import { LOOKS } from '../src/tools/qr-code/looks';
import { meaningOf } from '../src/tools/qr-code/meaning';
import { checkOf, type Check } from '../src/tools/qr-code/points';
import { readCodes, type Pixels } from '../src/tools/qr-code/read';
import { DEFAULTS, type Settings } from '../src/tools/qr-code/settings';
import { signOf } from '../src/tools/qr-code/signs';
import { svgOf } from '../src/tools/qr-code/svg';
import { pageErrors, refusals } from './errors';
import { photo, type Shot } from './photo';
import { open } from './qr-maker';
import { choose, codes, frames, give, outside, picture, png, reads, scanner, status } from './qr-scanner';
import { asUrl } from './shot';

// The page that says whether others will read a code: what is measured, what is made of it, and the page itself. Its reader: qr-read.spec.ts.

const HERE = 'qr-code-checker', LINK = 'https://garden-cafe.example/menu', CODE = encode(LINK, 'M')!;

/* ---------- what is measured, and what is made of it ---------- */

/** Read, measured and judged as the worker of the page does it. */
function check(pixels: Pixels) {
  const found = readCodes(pixels);
  expect(found).toHaveLength(1);
  const [read] = found, code = codeOf(read.data, read.version, read.level, read.mask), facts = factsOf(pixels, read, code);
  return { read, code, facts, check: checkOf(facts, code, read, meaningOf(read.text)) };
}
/** A drawing, on something dark: every pixel has one of its colors. */
const flat = (more: Shot = {}, dark: ArrayLike<number> = CODE.dark) => photo({ size: CODE.size, dark }, { px: 10, blur: 0, noise: 0, behind: [20, 20, 20], ...more });
const grades = ({ points }: Check) => Object.fromEntries(points.map((p) => [p.id, p.grade])), says = ({ points }: Check, id: string) => points.find((p) => p.id === id)!.says;
/** The picture seen in a mirror. */
const flipped = ({ data, width, height }: Pixels): Pixels => { const out = new Uint8ClampedArray(data.length); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out.set(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4), (y * width + width - 1 - x) * 4); return { data: out, width, height }; };
/** Painted dark from a line on, on one side of it: 0 above, 1 right, 2 below, 3 left. */
const beside = (pixels: Pixels, side: number, from: number): Pixels => { const { width, height } = pixels, data = new Uint8ClampedArray(pixels.data); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if ([from - y, x - from + 1, y - from + 1, from - x][side] > 0) data.set([20, 20, 20, 255], (y * width + x) * 4); return { data, width, height }; };

test('qr check: a drawing is measured as it was drawn', () => {
  for (const [paper, ink, margin] of [[[255, 255, 255], [0, 0, 0], 4], [[250, 204, 21], [23, 20, 31], 3], [[255, 255, 255], [245, 158, 11], 2], [[240, 230, 220], [150, 40, 90], 1], [[255, 255, 255], [23, 20, 31], 0]] as const) {
    const { facts, check: c } = check(flat({ paper: [...paper], ink: [...ink], margin, ...(!margin && { behind: [90, 100, 110] }) })), hex = (rgb: readonly number[]) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`, luma = (rgb: readonly number[]) => (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255, what = `${paper} and ${ink}, margin ${margin}`;
    expect([facts.drawn, facts.colors, facts.clear, facts.off, facts.mirrored, facts.turn], what).toEqual([true, [hex(paper), hex(ink)], false, [], false, 0]);
    expect([facts.ground, facts.ink, facts.marks.ink].map((v) => +v.toFixed(2)), what).toEqual([paper, ink, ink].map((c) => +luma(c).toFixed(2)));
    expect(Math.abs(facts.each - 10), what).toBeLessThan(0.05);
    expect(facts.room.map((r) => [r.squares, r.cut]), what).toEqual(Array(4).fill([margin, false]));
    if (margin < 4) expect(facts.room.every((r) => r.dark), what).toBe(true);
    // Where it lies, to a fifth of a square.
    const side = (CODE.size + margin * 2) * 10, start = (Math.round(side * 1.6) - side) / 2 + margin * 10, far = start + CODE.size * 10;
    facts.corners.forEach((p, i) => p.forEach((v, axis) => expect(Math.abs(v - [[start, start], [far, start], [far, far], [start, far]][i][axis]), `${what}, corner ${i}`).toBeLessThan(2)));
    expect(c.doubt).toBeUndefined();
    expect(grades(c).room).toBe([2, 1, 0, 0, 0][margin]);
  }
  // Nothing behind it, and light on dark.
  const clear = flat({ behind: [255, 255, 255] });
  for (let i = 0; i < clear.data.length; i += 4) if (clear.data[i] > 200) clear.data[i + 3] = 0;
  expect([check(clear).facts.clear, says(check(clear).check, 'colors')]).toEqual([true, 'Nothing is behind its squares, so it has to lie on something light.']);
  const light = check(flat({ paper: [23, 20, 31], ink: [255, 255, 255] }));
  expect([light.read.inverted, light.check.grade, says(light.check, 'colors')]).toEqual([true, 2, 'It is light on dark. Half of the scanners we tried only read dark on light.']);
});

test('qr check: the picture may end beside it, and it may lie on its side or be seen in a mirror', () => {
  for (const margin of [0, 1, 2, 3]) {
    const { facts, check: c } = check(flat({ margin, around: 0 }));
    expect(facts.room.map((r) => [r.squares, r.cut])).toEqual(Array(4).fill([margin, true]));
    expect([grades(c).room, c.grade]).toEqual(margin < 2 ? [1, 1] : [0, 0]);
    expect(says(c, 'room')).toContain(['The picture ends right beside it.', 'The picture ends 1 square beside it.', 'At least 2 squares on every side.', 'At least 3 squares on every side.'][margin]);
  }
  // Something dark on one side of the picture: whichever way the code lies, it is told where it is, and the small picture shows it there too.
  for (const mirror of [false, true]) for (const [turn, degrees] of [0, 90, 180, 270].entries()) for (const side of [0, 1, 2, 3]) {
    const plain = flat({ turned: [0, 0, mirror ? -degrees : degrees], behind: [255, 255, 255], px: 6 }), whole = mirror ? flipped(plain) : plain, half = whole.width / 2, long = (CODE.size * 6) / 2;
    const { facts, check: c } = check(beside(whole, side, half + long * [-1, 1, 1, -1][side])), what = `turned by ${degrees}${mirror ? ' in a mirror' : ''}, dark on side ${side}`;
    expect([facts.mirrored, facts.turn, facts.room.map((r) => r.squares)], what).toEqual([mirror, turn, [0, 1, 2, 3].map((s) => (s === side ? 0 : 4))]);
    expect(says(c, 'room'), what).toContain(`Nothing is free ${['above it', 'on the right', 'below it', 'on the left'][side]}.`);
    const short = c.drawing.room.indexOf(0), [, by, flip] = /^rotate\((\d+)\)( scale\(-1 1\))?$/.exec(c.drawing.lies)!, [x, y] = [[0, -1], [1, 0], [0, 1], [-1, 0]][short], angle = (Number(by) * Math.PI) / 180, X = flip ? -x : x;
    expect([Math.round(X * Math.cos(angle) - y * Math.sin(angle)), Math.round(X * Math.sin(angle) + y * Math.cos(angle))].map((v) => v + 0), what).toEqual([[0, -1], [1, 0], [0, 1], [-1, 0]][side]);
  }
});

test('qr check: squares that something hides are found, one by one', () => {
  const { size, dark } = CODE, middle = (size - 1) / 2;
  for (const [what, wide, x0, y0] of [['a dot', 1, 12, 14], ['a logo', 5, middle, middle], ['a sticker', 4, 20, 20]] as const) for (const kind of [0, 1]) {
    const hit = Array.from(dark.keys()).filter((k) => Math.abs((k % size) - x0) < wide / 2 && Math.abs(Math.floor(k / size) - y0) < wide / 2 && dark[k] !== kind), after = dark.map((v, k) => (hit.includes(k) ? kind : v));
    if (!hit.length) continue;
    const { read, facts, check: c } = check(flat({}, after));
    expect(facts.off, `${what}, ${kind}`).toEqual(hit);
    expect(facts.colors).toEqual(['#FFFFFF', '#000000']);
    expect(grades(c).repair, `${what}: ${read.used}`).toBe(read.used > 0.9 ? 2 : read.used > 0.5 ? 1 : 0);
    expect(says(c, 'repair')).toContain(what === 'a logo' ? 'What lies in the middle takes' : 'What hides its squares takes');
    expect(c.drawing.off).not.toBe('');
  }
});

test('qr check: photos of a good code say nothing bad about it, and what is only the picture is said', () => {
  const good = (shot: Shot, seed = 3) => check(photo(CODE, { px: 6, ...shot }, seed));
  for (const shot of [{ turned: [12, -14, 6] }, { turned: [-30, 20, 95] }, { light: 0.4, turned: [8, 10, -20] }, { moved: [0.8, 40] }, { margin: 2, behind: [30, 30, 30], turned: [10, 10, 4] }] as Shot[]) {
    const { facts, check: c } = good(shot), what = JSON.stringify(shot);
    expect([facts.drawn, c.grade, c.doubt, c.drawing.off], what).toEqual([false, 0, undefined, '']);
    expect(says(c, 'colors'), what).toMatch(/^Dark on light, about [789]\d of 100 apart\. 40 are enough\.$/);
  }
  expect(good({ px: 4, blur: 0.55 }).check.doubt).toBe('This picture is not sharp. The code may be better than it looks here.');
  expect(good({ px: 2.2, blur: 0.25 }).check.doubt).toMatch(/^This picture has only 2\.\d pixels for each square/);
  // A shadow is neither something dark beside it nor a mark that is hidden.
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { check: c } = good({ shade: 0.34, turned: [6, -8, 5] }, seed);
    expect([grades(c).colors, grades(c).room, grades(c).marks], `seed ${seed}: ${JSON.stringify(c.points.filter((p) => p.grade))}`).toEqual([0, 0, 0]);
    expect(c.doubt).toBe('A part of it is much darker in this picture. If that is a shadow, the code may be better than it looks here.');
  }
  // What is wrong with the code itself is seen in a photo as well.
  expect(grades(good({ ink: [250, 204, 21], turned: [8, 6, 0] }).check).colors).toBe(2);
  expect(grades(good({ margin: 0, behind: [30, 30, 30], turned: [6, -8, 3] }).check).room).toBe(2);
  expect(good({ cover: [0, 0, 0.32, 0.32], turned: [6, -8, 3] }).check.points[0]).toMatchObject({ id: 'repair', grade: 2 });
});

test('qr check: each limit does what the page says about it', () => {
  const free = { squares: 4, cut: false, dark: false, bent: false }, fine: Omit<Facts, 'corners'> = { each: 10, drawn: true, sharp: 1, even: 1, ground: 1, ink: 0.1, colors: ['#FFFFFF', '#1A1A1A'], clear: false, room: [free, free, free, free], turn: 0, mirrored: false, off: [], marks: { round: false, ink: 0.1, hidden: [] }, fill: 1 };
  const of = (more: Partial<typeof fine>, { size = CODE.size, wrong = 0, used = 0, text = 'Hello' } = {}) => checkOf({ ...fine, ...more }, { size, dark: new Uint8Array(size * size), level: 'M' }, { wrong, used, inverted: false }, meaningOf(text)), room = (one: Partial<typeof free>) => ({ room: [free, { ...free, ...one }, free, free] as Facts['room'] });
  const cases: [string, Check, string, Check['grade'] | null][] = [
    ['40 apart', of({ ink: 0.6 }), 'colors', 0], ['39 apart', of({ ink: 0.61 }), 'colors', 1], ['26 apart', of({ ink: 0.74 }), 'colors', 1], ['25 apart', of({ ink: 0.75 }), 'colors', 2], ['pale marks', of({ marks: { round: false, ink: 0.8, hidden: [] } }), 'colors', 2],
    ['a ground of 60', of({ ground: 0.6 }), 'colors', 0], ['a ground of 59', of({ ground: 0.59 }), 'colors', 1], ['a ground of 45', of({ ground: 0.45, ink: 0 }), 'colors', 1], ['a ground of 44', of({ ground: 0.44, ink: 0 }), 'colors', 2],
    ['2 squares', of(room({ squares: 2, dark: true })), 'room', 0], ['1 square', of(room({ squares: 1, dark: true })), 'room', 1], ['none, something light', of(room({ squares: 0 })), 'room', 1], ['none, something dark', of(room({ squares: 0, dark: true })), 'room', 2],
    ['cut in a photo', of({ ...room({ squares: 1, cut: true }), drawn: false }), 'room', null], ['bent there', of(room({ squares: 0, dark: true, bent: true })), 'room', 0], ['bent all around', of({ drawn: false, room: Array(4).fill({ ...free, bent: true }) as Facts['room'] }), 'room', null],
    ['half of the repair', of({ off: [300, 301] }, { wrong: 5, used: 0.5 }), 'repair', 0], ['more than half', of({ off: [300, 301] }, { wrong: 6, used: 0.51 }), 'repair', 1], ['nearly all of it', of({ off: [300, 301] }, { wrong: 9, used: 0.91 }), 'repair', 2],
    ['round marks', of({ marks: { round: true, ink: 0.1, hidden: [] } }), 'marks', 1], ['a hidden mark', of({ marks: { round: false, ink: 0.1, hidden: [{ at: [-0.7, 0.7], off: [0, 1, 2, 3, 4] }] } }), 'marks', 2], ['a corner of one', of({ marks: { round: false, ink: 0.1, hidden: [{ at: [0.1, -1], off: [0, 1], corner: true }] } }), 'marks', 1],
    ['73 squares', of({}, { size: 73 }), 'squares', 0], ['77 squares', of({}, { size: 77 }), 'squares', 1], ['small dots', of({ fill: 0.44 }), 'squares', 1], ['dots', of({ fill: 0.6 }), 'squares', 0],
  ];
  for (const [what, c, id, grade] of cases) {
    expect(grades(c)[id], `${what}: ${says(c, id)}`).toBe(grade);
    expect(c.grade, what).toBe(grade ?? 0);
    // The worst stands first, and everything is a whole sentence.
    if (grade) expect(c.points[0].id, what).toBe(id);
    for (const p of c.points) expect(p.says, `${what}, ${p.id}`).toMatch(/^[A-Z\d][^\n]*[^ .]\.$/);
  }
  expect(of({ ...room({ squares: 0, bent: true }), drawn: false }).doubt).toBe('The code is bent in this picture. Flat it may be better than it looks here.');
  // Where a link leads is told as well, and is no fault of the code.
  const trap = of({}, { text: 'https://yourbank.com.m7x.example/login' });
  expect([trap.grade, trap.points[0].id, trap.points[0].grade]).toEqual([0, 'link', 1]);
  expect(says(of({}, { text: LINK }), 'link')).toBe('Straight to garden-cafe.example: no service in between, as far as we can tell.');
  expect(of({}).points.map((p) => p.id)).toEqual(['colors', 'room', 'repair', 'marks', 'squares']);
});

test('qr check: what the tool says about a code before it is saved is what is found in the file', async ({ page }) => {
  test.setTimeout(120_000);
  const set = (more: Partial<Settings>): Settings => ({ ...DEFAULTS, words: { link: LINK }, ...more });
  const cases: [string, Settings, px?: number][] = [
    ...LOOKS.map((l): [string, Settings] => [l.name, set(l.set)]),
    ['yellow', set({ ink: '#FACC15' })], ['light on dark', set({ ink: '#FFFFFF', ground: '#17141F' })], ['on red', set({ ground: '#DC2626' })], ['on gray', set({ ground: '#777777' })], ['gray', set({ ink: '#AAAAAA' })], ['pale marks', set({ marks: '#F9A8D4' })],
    ['two good colors', set({ ink: '#1D4ED8', second: '#9333EA' })], ['nothing behind it', set({ clear: true })], ['no room', set({ margin: 0 })], ['a little room', set({ margin: 1 })], ['enough room', set({ margin: 2 })],
    ['a small heart', set({ sign: 'heart', share: 0.16 })], ['a large heart', set({ sign: 'heart', share: 0.36 })], ['one that is too large', set({ sign: 'heart', share: 0.32, repair: 'M' })], ['a small file', set({}), 3],
  ];
  await page.goto('/robots.txt');
  for (const [name, s, px = 12] of cases) {
    const d = drawingOf(s.words.link!, s)!, wide = (d.code.size + s.margin * 2) * px, svg = svgOf(d, s, { sign: signOf(s.sign), title: 'x', width: wide });
    const b64 = await page.evaluate(async ([src, w]) => {
      const img = new Image(); img.src = src as string; await img.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = w as number; g.drawImage(img, 0, 0, w as number, w as number);
      const { data } = g.getImageData(0, 0, c.width, c.height); let s = '';
      for (let i = 0; i < data.length; i += 0x8000) s += String.fromCharCode(...data.subarray(i, i + 0x8000));
      return btoa(s);
    }, [asUrl(svg), wide]);
    const { check: c, read } = check({ data: new Uint8ClampedArray(Buffer.from(b64, 'base64')), width: wide, height: wide }), own = findingsOf(d, s);
    expect(read.text, name).toBe(LINK);
    expect(c.grade, `${name}: the tool says ${JSON.stringify(own.map((f) => [f.id, f.grade]))}, here ${JSON.stringify(c.points.filter((p) => p.grade).map((p) => [p.id, p.grade, p.says]))}`).toBe(own[0]?.grade ?? 0);
  }
});

/* ---------- the page ---------- */

test('qr checker: the flyer it begins with is judged as the page says', async ({ page, browserName }) => {
  const errors = pageErrors(page), refused = refusals(page);
  // What is written down about it is what is measured, and the page is made of that.
  expect(checkOf(FLYER_FACTS, encode(FLYER_CODE.text, FLYER_CODE.level)!, FLYER_CODE, meaningOf(FLYER_CODE.text)).points.slice(0, 3).map((p) => [p.id, p.grade])).toEqual([['room', 2], ['colors', 1], ['repair', 1]]);
  await open(page, HERE);
  await expect(status(page)).toHaveText('A sample with three mistakes. Choose a picture to check yours.');
  await reads(page, 'Hard to scan');
  const words = () => codes(page).innerText(), frame = async () => (await frames(page))[0], before = [await words(), await frame()] as const, file = await page.request.get(FLYER.src);
  await choose(page, { name: 'sample-flyer.webp', mimeType: 'image/webp', buffer: await file.body() });
  await expect(status(page)).toHaveText('1 QR code in this picture', { timeout: 20_000 });
  // Browsers open a WebP a little differently: a number may be another one, but nothing else.
  const plain = (text: string) => (browserName === 'chromium' ? text : text.replace(/\d+ of 100/g, 'some of 100'));
  expect(plain(await words())).toBe(plain(before[0]));
  (await frame()).forEach((v, i) => expect(Math.abs(v - before[1][i])).toBeLessThan(0.004));
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr checker: says of a picture that is chosen, dropped or pasted how easy it is, and why', async ({ page, request }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  const sent = outside(page), points = async () => (await codes(page).getByRole('listitem').allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' ')), small = codes(page).getByRole('img', { name: /^The code as a scanner makes it out, / });
  // No camera here: the promise on /privacy is that only the page that reads codes may ask for it.
  await expect(page.getByRole('button', { name: 'Use the camera' })).toHaveCount(0);
  expect((await request.get(`/tools/qr-code/${HERE}`)).headers()['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');

  await choose(page, picture(LINK, { px: 6, turned: [14, -18, 9] }));
  await reads(page, 'Easy to scan');
  expect((await points()).sort()).toEqual([
    'Fine: Colors Dark on light, about 87 of 100 apart. 40 are enough.', 'Fine: Corner marks Three squares, as every scanner looks for them.', 'Fine: Link Straight to garden-cafe.example: no service in between, as far as we can tell.',
    'Fine: Logo and damage Nothing hides its squares. All that it can repair, about 25 of 100, is left for dirt and scratches.', 'Fine: Room around it All 4 squares on every side that the standard asks for.', 'Fine: Squares 29 across: at least 6\u00a0cm (2\u00bd\u00a0in) wide on a table, 15\u00a0cm (6\u00a0in) on a poster.',
  ].map((t) => (/Colors/.test(t) ? expect.stringMatching(/^Fine: Colors Dark on light, about [89]\d of 100 apart\. 40 are enough\.$/) : t)));
  await expect(small).toHaveAccessibleName('The code as a scanner makes it out, 29 by 29 squares');

  await give(page, 'drop', picture(LINK, { ink: [150, 150, 150], turned: [8, -6, 3] }));
  await reads(page, 'Some may miss it');
  expect((await points())[0]).toMatch(/^Look at this: Colors The squares are too pale for the background: about \d\d of 100 apart\. From 40 on nothing gets lost\.$/);

  await give(page, 'paste', picture(LINK, { margin: 0, behind: [30, 30, 30], cover: [0, 0, 0.32, 0.32] }));
  await reads(page, 'Hard to scan');
  expect((await points()).slice(0, 2).map((t) => /^Change this: (Room around it|Logo and damage) /.exec(t)?.[1]).sort()).toEqual(['Logo and damage', 'Room around it']);
  await expect(small).toHaveAccessibleName('The code as a scanner makes it out, 29 by 29 squares. What it takes for something else is red');

  // Two codes, each by itself; and none.
  const two = await page.request.get('/tools/sample-codes.webp');
  await choose(page, { name: 'two.webp', mimeType: 'image/webp', buffer: await two.body() });
  await expect(status(page)).toHaveText('2 QR codes in this picture', { timeout: 20_000 });
  await expect(codes(page).getByRole('heading')).toHaveText([/^Code 1: /, /^Code 2: /]);
  await choose(page, { name: 'wall.png', mimeType: 'image/png', buffer: png(photo({ size: 21, dark: new Uint8Array(441) })) });
  await expect(status(page)).toHaveText('No QR code found in this picture');
  await expect(scanner(page).getByText('others will hardly read it either: too much of it is hidden')).toBeVisible();
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr checker: makes a clean one of it in the tool', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, HERE);
  await page.getByRole('link', { name: 'Make a clean one' }).click();
  await page.waitForURL('**/tools/qr-code');
  await expect(page.getByRole('img', { name: 'QR code. Opens linden.example/menu' })).toBeVisible();
  await expect(page.getByText('Easy to scan', { exact: true }).first()).toBeVisible();
  // A code that is fine is made again just as well, and a password goes with it.
  await open(page, HERE);
  await choose(page, picture('WIFI:T:WPA;S:Garden Cafe;P:lemon-tree-4410;;'));
  await reads(page, 'Easy to scan');
  await page.getByRole('link', { name: 'Make it again' }).click();
  await page.waitForURL('**/tools/qr-code');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('lemon-tree-4410');
  expect(errors).toEqual([]);
});
