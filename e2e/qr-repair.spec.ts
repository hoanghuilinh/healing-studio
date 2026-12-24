import { expect, test, type Page } from '@playwright/test';
import { STANDS } from '../src/data/qr-measured';
import { REPAIR as PAGE } from '../src/data/qr-pages';
import { LEVELS, encode, type Level } from '../src/tools/qr-code/encode';
import { harmOf, laid, type Cover, type Spot } from '../src/tools/qr-code/harm';
import { HARMS } from '../src/tools/qr-code/harms';
import { readCodes, type Pixels } from '../src/tools/qr-code/read';
import { pageErrors, refusals } from './errors';
import { chance } from './photo';
import { goOn, maker, open, press, save, type } from './qr-maker';
import { pixelsIn, readPixels } from './read-qr';

// The page where a code can be spoiled, to see how much each of the four levels of repair stands: what is counted, and the page itself.

const HERE = 'qr-code-error-correction', LINK = 'https://example.com/menu', ROOM = 4;
const at = (level: Level, text = LINK) => encode(text, level, { raise: false })!;
type Code = ReturnType<typeof at>;
const harm = (code: Code, covers: readonly Cover[]) => harmOf(code, laid(code.size, covers, ROOM));

/** The code with that on it, eight pixels to a square, with nothing blurred. Drawn here once more, so that both can be wrong only in the same way by chance. */
function drawn({ size, dark }: Code, covers: readonly Cover[]): Pixels & { data: Uint8ClampedArray } {
  const all = size + ROOM * 2, width = all * 8, data = new Uint8ClampedArray(width * width * 4).fill(255);
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), wide = (c: Cover) => (c.wide ?? 0) / 2;
  const far = ([ax, ay]: Spot, [bx, by]: Spot, x: number, y: number) => { const long = Math.hypot(bx - ax, by - ay) || 1, u = [(bx - ax) / long, (by - ay) / long], t = Math.min(long, Math.max(0, (x - ax) * u[0] + (y - ay) * u[1])); return Math.hypot(x - ax - u[0] * t, y - ay - u[1] * t); };
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const sx = Math.floor(x / 8) - ROOM, sy = Math.floor(y / 8) - ROOM, u = (x + 0.5) / width, v = (y + 0.5) / width;
    let color = sx >= 0 && sy >= 0 && sx < size && sy < size && dark[sy * size + sx] ? [23, 20, 31] : [255, 255, 255];
    for (const c of covers) if (c.points.some((p, i) => far(c.points[Math.max(0, i - 1)], p, u, v) <= wide(c))) color = rgb(c.color);
    data.set(color, (y * width + x) * 4);
  }
  return { data, width, height: width };
}

test('qr repair: what is said about a covered code is what readers make of it', () => {
  test.setTimeout(180_000);
  const next = chance(11), pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)], seen = [0, 0, 0, 0], other: Record<string, string[]> = { counted: [], fine: [], lost: [] };
  for (let n = 0; n < 80; n++) {
    const code = at(pick(LEVELS), pick([LINK, 'https://example.com/spring-fair', 'https://garden-cafe.example/table/12'])), all = code.size + ROOM * 2;
    // Somewhere between the marks: blots, and lines of any width.
    const spot = (): Spot => { const k = () => (ROOM + 9 + next() * (code.size - 15)) / all; return [k(), k()]; };
    const covers = Array.from({ length: 1 + Math.floor(next() * 4) }, (): Cover => { const line = next() < 0.5, from = spot(), to = spot(); return { color: pick(['#1E2F7D', '#FFFFFF', '#FACC15']), points: line ? [from, to] : [from], wide: line ? 0.008 + next() * 0.03 : 0.04 + next() * 0.14 }; });
    const h = harm(code, covers), picture = drawn(code, covers), [read] = readCodes(picture), theirs = readPixels(picture.data, picture.width), share = h.worst / code.repairs, what = `${n}: level ${code.level}, ${h.worst} of ${code.repairs}, ${h.why.map((w) => w.says).join(' ')}`;
    seen[h.grade]++;
    // As many wrong words as the reader has to put right.
    if (read && Math.abs(read.wrong - h.lost) > 2) other.counted.push(`${what} The reader finds ${read.wrong} wrong words, not ${h.lost}.`);
    if (!h.grade && !(read && theirs)) other.fine.push(`${what} Not read by ${read ? 'jsQR' : 'ours'}.`);
    // What is plainly gone costs ours half as much, so it goes on for twice as long.
    if ((share > 1.5 && theirs) || (share > 2 && read)) other.lost.push(`${what} Read all the same.`);
  }
  // Some of each kind, or this shows little. Where the edge of a blot runs through many squares a reader may see a few of them otherwise.
  expect(Math.min(seen[0], seen[1], seen[3]), seen.join(' ')).toBeGreaterThan(8);
  for (const [kind, list] of Object.entries(other)) expect(list.length, `${kind}\n${list.join('\n')}`).toBeLessThanOrEqual(2);
});

test('qr repair: what is covered beside the words is told by itself', () => {
  const code = at('Q'), all = code.size + ROOM * 2, box = (x: number, y: number, w: number, h: number, color = '#FFFFFF'): Cover => ({ color, points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]): Spot => [(a + ROOM) / all, (b + ROOM) / all]) }), end = code.size - 7;
  const cases: [string, Cover[], number, RegExp | null][] = [
    ['nothing', [], 0, null], ['the room around it', [box(-3, 5, 2, 20, '#000000')], 0, null], ['one square of a mark', [box(0, 0, 1, 1)], 1, /^A corner mark is damaged/], ['its corner', [box(0, 0, 3, 3)], 2, /^A corner mark is covered/],
    ['the middle of another', [box(end + 2, 2, 3, 3)], 2, /^A corner mark is covered/], ['two of them', [box(0, 0, 7, 7), box(0, end, 7, 7)], 3, /^Two corner marks are covered/], ['all three', [box(0, 0, 7, 7), box(0, end, 7, 7), box(end, 0, 7, 7)], 3, /^All three corner marks/],
    ['what says how to read it, once', [box(0, 8, 9, 1), box(8, 0, 1, 8)], 0, null], ['the same, in both places', [box(0, 8, 9, 1), box(8, 0, 1, 8), box(code.size - 8, 8, 8, 1), box(8, end, 1, 7)], 3, /^The squares that say how to read it/],
    ['the small mark', [box(code.size - 9, code.size - 9, 5, 5)], 1, /^The small mark near the fourth corner/], ['a dotted line', [box(9, 6, 10, 1)], 1, /^A dotted line is covered/],
  ];
  for (const [what, covers, grade, says] of cases) {
    const h = harm(code, covers), about = h.why.find((w) => says?.test(w.says));
    expect(h.grade, `${what}: ${h.why.map((w) => w.says).join(' ')}`).toBe(grade);
    if (says) expect(about?.grade, what).toBe(grade); else expect(h.why.every((w) => /^\d+ words? of eight squares (is|are) lost, and each of its 2 blocks can put 9 right\.$/.test(w.says)), what).toBe(true);
    // The worst comes first, in whole sentences.
    expect(h.why.map((w) => w.grade)).toEqual([...h.why.map((w) => w.grade)].sort((a, b) => b - a));
    for (const { says } of h.why) expect(says).toMatch(/^[A-Z\d][^\n]*[^ .]\.$/);
  }
  // Dark on dark is not seen, and a thin scratch leaves a square as it is.
  expect(harm(code, [{ color: '#000000', points: [[(ROOM + 0.5) / all, (ROOM + 0.5) / all]], wide: 0.6 / all }]).off.size).toBe(0);
  expect(harm(code, [{ color: '#FFFFFF', points: [[ROOM / all, (ROOM + 12.5) / all], [1 - ROOM / all, (ROOM + 12.5) / all]], wide: 0.25 / all }]).off.size).toBe(0);
  expect(harm(code, [{ color: '#FFFFFF', points: [[ROOM / all, (ROOM + 12.5) / all], [1 - ROOM / all, (ROOM + 12.5) / all]], wide: 0.7 / all }]).off.size).toBeGreaterThan(8);
});

test('qr repair: the numbers in the words of the page are the measured ones', () => {
  const words = (q: string) => PAGE.faq.find((f) => f.q.startsWith(q))!.a;
  expect(words('Does a higher level')).toContain(`read ${Math.round(STANDS.far[1])} of 100 pictures of codes at level M, and ${Math.round(STANDS.far[3])} at level H`);
  // How much of a code one round blot takes until it is lost: the middle one of many places.
  const next = chance(5), least = (level: Level) => {
    const all: number[] = [];
    for (const text of [LINK, 'https://example.com/spring-fair', `${LINK}?utm_source=flyer&utm_medium=print&utm_campaign=spring`]) for (let n = 0; n < 24; n++) {
      const code = at(level, text), wide = code.size + ROOM * 2, spot: Spot = [0, 1].map(() => (ROOM + 9 + next() * (code.size - 13)) / wide) as unknown as Spot;
      let r = 0; do r += 0.006; while (harm(code, [{ color: n % 2 ? '#1E2F7D' : '#FFFFFF', points: [spot], wide: r * 2 }]).worst <= code.repairs);
      all.push((Array.from({ length: code.size ** 2 }, (_, i) => Math.hypot(((i % code.size) + ROOM + 0.5) / wide - spot[0], (Math.floor(i / code.size) + ROOM + 0.5) / wide - spot[1]) <= r).filter(Boolean).length / code.size ** 2) * 100);
    }
    return all.sort((a, b) => a - b)[Math.floor(all.length / 2)];
  };
  const [, ...said] = /about (\d+) are enough at level L, (\d+) at M, (\d+) at Q and (\d+) at H/.exec(words('What do 30%'))!.map(Number);
  LEVELS.forEach((level, i) => expect(Math.abs(least(level) - said[i]), `level ${level}`).toBeLessThan(2.5));
});

/* ---------- the page ---------- */

const says = (page: Page) => maker(page).getByRole('status').first(), four = (page: Page) => maker(page).getByRole('list', { name: 'The same at each level' }).getByRole('button'), stage = (page: Page) => maker(page).locator('[data-stage]');
const chip = (page: Page, group: string, name: string) => maker(page).getByRole('group', { name: group }).getByRole('button', { name, exact: true });
const TITLES = ['Easy to read', 'Some scanners miss it', 'Most scanners give up', 'Too much is lost'], SHORT = ['Reads', 'Some miss it', 'Most miss it', 'Lost'];
/** What the page should say about these four, and in full about one of them. */
async function expects(page: Page, covers: readonly Cover[], level: Level, text = LINK) {
  const all = LEVELS.map((l) => harm(at(l, text), covers)), mine = all[LEVELS.indexOf(level)];
  await expect(four(page)).toHaveText(LEVELS.map((l, i) => `Level ${l}, ${[7, 15, 25, 30][i]}%${SHORT[all[i].grade]}`));
  await expect(says(page)).toHaveText(`${TITLES[mine.grade]}${mine.why.slice(0, 2).map((w) => w.says).join(' ') || 'All of it is there. Spill something on it.'}`);
}

test('qr repair: what happens to a code is seen at all four levels, and the files stay clean', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  await expect(chip(page, 'What happens to it', 'Ink')).toHaveAttribute('aria-pressed', 'true');
  await expects(page, HARMS[1].covers, 'M');
  // It begins with one that is lost, while others stand it.
  await expect(four(page).nth(1)).toHaveText(/Lost$/);
  await expect(four(page).nth(2)).not.toHaveText(/Lost$/);
  for (const { label, covers } of HARMS) {
    await chip(page, 'What happens to it', label).click();
    await expects(page, covers, 'M');
  }
  await four(page).nth(3).click();
  await expect(four(page).nth(3)).toHaveAttribute('aria-pressed', 'true');
  await expects(page, HARMS.at(-1)!.covers, 'H');
  // Another link, another code.
  await type(page, 'Link', 'https://garden-cafe.example/table/12');
  await expects(page, HARMS.at(-1)!.covers, 'H', 'https://garden-cafe.example/table/12');
  await type(page, 'Link', LINK);
  const { data } = await save(page, 'Download PNG'), [read, ...more] = readCodes(await pixelsIn(page, data, 'image/png', 700));
  expect([read.text, read.level, read.wrong, more.length]).toEqual([LINK, 'H', 0, 0]);
  await type(page, 'Link', '');
  await expect(says(page)).toHaveText('Type the link that the code opens.');
  await type(page, 'Link', LINK);
  await goOn(page, 'QR code. Opens example.com/menu', HERE);
  await expect(page.getByRole('group', { name: 'Can repair' }).getByRole('button', { name: '30%', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr repair: a press makes a blot, a line can be drawn across it, and nothing cleans it', async ({ page }) => {
  await open(page, HERE);
  await chip(page, 'What happens to it', 'Nothing').click();
  // Pressing something further down may have moved the page: where the code lies is asked each time.
  const to = async (x: number, y: number) => { await stage(page).scrollIntoViewIfNeeded(); const box = (await stage(page).boundingBox())!; return [box.x + x * box.width, box.y + y * box.height] as const; }, lines = () => stage(page).locator('> svg path');
  await page.mouse.click(...await to(0.5, 0.5));
  await expect(lines()).toHaveCount(1);
  await expects(page, [{ color: '#1E2F7D', points: [[0.5, 0.5]], wide: 0.1 }], 'M');
  await expect(maker(page).getByRole('group', { name: 'What happens to it' }).locator('[aria-pressed="true"]')).toHaveCount(0);
  // The line grows while it is drawn, and may leave the picture.
  await chip(page, 'Paint with', 'White').click();
  await page.mouse.move(...await to(0.25, 0.4));
  await page.mouse.down();
  await page.mouse.move(...await to(0.6, 0.62), { steps: 12 });
  await expect(lines()).toHaveCount(2);
  const half = await says(page).innerText();
  await page.mouse.move(...await to(1.2, 0.8), { steps: 12 });
  await expect(says(page)).not.toHaveText(half.replace(/\s*\n\s*/g, ''));
  await page.mouse.up();
  await expect(lines()).toHaveCount(2);
  await expect(lines().last()).toHaveAttribute('stroke', '#FFFFFF');
  await expect(maker(page).getByRole('img').first()).toHaveAccessibleName('QR code with something on it. Opens example.com/menu');
  await press(page, 'Nothing');
  await expect(lines()).toHaveCount(0);
  await expects(page, [], 'M');
});

test('qr repair: a finger paints from side to side, and scrolls the page up and down', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium takes fingers from a test');
  const context = await browser.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true }), page = await context.newPage(), fingers = await context.newCDPSession(page);
  await open(page, HERE);
  await chip(page, 'What happens to it', 'Nothing').tap();
  await stage(page).scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const swipe = async (from: Spot, by: Spot) => {
    const box = (await stage(page).boundingBox())!, touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', k = 0) => fingers.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + (from[0] + by[0] * k) * box.width, y: box.y + (from[1] + by[1] * k) * box.height }] });
    await touch('touchStart');
    for (let i = 1; i <= 12; i++) { await touch('touchMove', i / 12); await page.waitForTimeout(16); }
    await touch('touchEnd');
  }, lines = stage(page).locator('> svg path'), top = () => page.evaluate(() => Math.round(scrollY)), before = await top();
  await swipe([0.3, 0.5], [0.4, 0.06]);
  await expect(lines).toHaveCount(1);
  expect(await top()).toBe(before);
  await swipe([0.5, 0.6], [0.03, -0.4]);
  await expect.poll(top).toBeGreaterThan(before + 40);
  await expect(lines).toHaveCount(1);
  await context.close();
});

test('qr repair: how much fits and where the level stands, as the encoder has it', async ({ page }) => {
  await open(page, HERE);
  const rows = await page.getByRole('region', { name: 'Letters by size and level' }).locator('tbody tr').evaluateAll((all) => all.map((r) => [...r.children].map((c) => Number(c.textContent))));
  expect(rows.length).toBeGreaterThan(6);
  for (const [size, ...fits] of rows) fits.forEach((n, i) => expect([at(LEVELS[i], 'a'.repeat(n)).size, at(LEVELS[i], 'a'.repeat(n + 1)).size], `${n} letters at level ${LEVELS[i]}`).toEqual([size, size + 4]));
  for (const level of LEVELS) { const { size, dark } = at(level); await expect(page.getByRole('heading', { name: `${[dark[8 * size], dark[8 * size + 1]].map((d) => (d ? 'dark' : 'light')).join(', ').replace(/^./, (c) => c.toUpperCase())}: ${level}`, exact: true })).toBeVisible(); }
});
