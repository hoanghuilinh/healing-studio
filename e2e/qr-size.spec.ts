import { expect, test, type Page } from '@playwright/test';
import { PIXELS_READ } from '../src/data/qr-measured';
import { SIZE } from '../src/data/qr-pages';
import { printed } from '../src/tools/qr-code/check';
import { drawingOf, sideOf } from '../src/tools/qr-code/drawing';
import { grayUrl, seenBy } from '../src/tools/qr-code/seen';
import { DEFAULTS } from '../src/tools/qr-code/settings';
import { FAR, WELL, WIDE, dotsFor, pixelsEach, reachOf, sayFar, sayPixels, sayWide, untagged } from '../src/tools/qr-code/sizes';
import { said } from '../src/tools/qr-code/words';
import { pageErrors, refusals } from './errors';
import { maker, open, press, save, type } from './qr-maker';
import { readFile } from './read-qr';

// The page that says how wide a code has to be for the place it is read from, and makes a file that is that wide.

const HERE = 'qr-code-size', LINK = 'https://example.com/menu', TAGGED = `${LINK}?utm_source=flyer&utm_medium=print&utm_campaign=spring`, code = (link: string) => drawingOf(link, DEFAULTS)!;
/** A number and its unit never part at the end of a line. */
const tight = (s: string) => s.replace(/(\d|[\u00bc\u00bd\u00be]) (cm|m|in|ft)\b/g, '$1\u00a0$2');

test('qr sizes: a tenth of the way, more for more squares, and said in centimeters and in inches', () => {
  const short = code(LINK), tagged = code(TAGGED), wide = (d: typeof short, metres: number) => printed(d, DEFAULTS, metres);
  expect([short, tagged].map((d) => d.code.size)).toEqual([25, 37]);
  expect([0.2, 0.3, 0.4, 0.6, 1, 2, 3, 6, 15, 20].map((m) => wide(short, m))).toEqual([3, 4, 5.5, 8, 14, 27, 40, 80, 200, 270]);
  expect([0.2, 0.4, 1, 6].map((m) => wide(tagged, m))).toEqual([4, 7.5, 18, 110]);
  // Without the white room it is a tenth of the way for a short link, never less, and hardly more.
  for (const d of [short, tagged]) for (const m of FAR) { const bare = (wide(d, m) * d.code.size) / sideOf(d, DEFAULTS), asked = Math.max(2, d.code.size * 0.05, (m * 10 * d.code.size) / 25); expect(bare, `${d.code.size} squares from ${m} m`).toBeGreaterThanOrEqual(asked - 1e-9); expect(bare / asked, `${d.code.size} squares from ${m} m`).toBeLessThan(1.2); }
  // What comes out is what the camera needs, seen from the other side.
  for (const d of [short, tagged]) for (const m of FAR.filter((v) => v > 0.3)) { const { well, some, near } = reachOf(d, DEFAULTS, wide(d, m)); expect(well, `${m} m`).toBeGreaterThanOrEqual(m * 0.999); expect(pixelsEach(d, DEFAULTS, wide(d, m), well)).toBeCloseTo(WELL); expect(some > well && near < m).toBe(true); }

  expect([3, 5.5, 7.5, 14, 27, 29.5, 40, 80, 100, 140, 270, 360].map(sayWide)).toEqual(['3 cm (1\u00bc in)', '5.5 cm (2\u00bc in)', '7.5 cm (3 in)', '14 cm (5\u00bd in)', '27 cm (10\u00be in)', '29.5 cm (11\u00be in)', '40 cm (16 in)', '80 cm (32 in)', '1 m (40 in)', '1.4 m (4\u00bd ft)', '2.7 m (9 ft)', '3.6 m (12 ft)'].map(tight));
  expect([0.15, 0.2, 0.5, 0.6, 1, 2, 3, 6, 15, 20].map(sayFar)).toEqual(['15 cm (6 in)', '20 cm (8 in)', '50 cm (20 in)', '60 cm (2 ft)', '1 m (3\u00bc ft)', '2 m (6\u00bd ft)', '3 m (10 ft)', '6 m (20 ft)', '15 m (49 ft)', '20 m (66 ft)'].map(tight));
  const count = (s: string) => [...s].reduce((sum, c) => sum + ({ '\u00bc': 0.25, '\u00bd': 0.5, '\u00be': 0.75 }[c] ?? 0), Number(/^\d*/.exec(s)![0] || 0));
  // Nobody who goes by the inches prints it noticeably smaller, or much larger.
  for (const cm of [...WIDE, ...FAR.flatMap((m) => [wide(short, m), wide(tagged, m)])]) { const [, n, unit] = /\((\S+?)\u00a0(in|ft)\)/.exec(sayWide(cm))!, back = count(n) * (unit === 'in' ? 2.54 : 30.48); expect(back / cm, sayWide(cm)).toBeGreaterThan(0.95); expect(back / cm, sayWide(cm)).toBeLessThan(1.28); }
  expect([1.94, 9.94, 9.96, 163.6].map(sayPixels)).toEqual(['1.9', '9.9', '10', '164']);
});

test('qr sizes: enough pixels for a printer, and tags that only count are told from an address', () => {
  for (const cm of WIDE) { const side = 33, px = dotsFor(side, cm); expect(px % side).toBe(0); expect(px <= 4096 && (px / (cm / 2.54) >= 300 || px > 4096 - side), `${cm} cm: ${px}`).toBe(true); }
  for (const [from, to] of [
    [TAGGED, LINK], ['https://example.com/?id=4&utm_source=x', 'https://example.com/?id=4'], ['https://example.com/?utm_source=x&id=4#top', 'https://example.com/?id=4#top'], ['example.com/?utm_source=x#top', 'example.com/#top'],
    ['example.com/a?x=1&fbclid=AbC-1&y=2', 'example.com/a?x=1&y=2'], ['example.com/menu?table=12', 'example.com/menu?table=12'], ['example.com/utm_source=3', 'example.com/utm_source=3'], ['', ''],
  ]) expect(untagged(from), from).toBe(to);
});

test('qr sizes: what a camera gets of a code is a picture that every browser opens, clearer with each pixel', async ({ page }) => {
  const d = code(LINK), many = 36, apart = (each: number) => { const g = seenBy(d, 4, each, many), mean = g.reduce((a, b) => a + b, 0) / g.length; return Math.sqrt(g.reduce((sum, v) => sum + (v - mean) ** 2, 0) / g.length); };
  expect([1, 2, 3, 4, 6].map(apart).every((v, i, all) => !i || v > all[i - 1])).toBe(true);
  await page.goto('/robots.txt');
  for (const [each, wide] of [[2.5, 36], [6, 21]] as const) {
    const gray = seenBy(d, 4, each, wide), back = await page.evaluate(async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = img.width; c.height = img.height; g.drawImage(img, 0, 0);
      return Array.from(g.getImageData(0, 0, c.width, c.height).data).filter((_, i) => i % 4 === 0);
    }, grayUrl(gray, wide));
    expect(back).toEqual(Array.from(gray, (v) => v * 17));
  }
});

test('qr sizes: the numbers in the words of the page are the measured ones', () => {
  const words = (q: string) => tight(SIZE.faq.find((f) => f.q.startsWith(q))!.a), w = (link: string, metres: number) => sayWide(printed(code(link), DEFAULTS, metres));
  const contact = (more = {}) => said({ kind: 'contact', words: { first: 'Mai', last: 'Tran', tel: '+44 7700 900123', ...more }, lock: 'WPA', hidden: false }, '').text, whole = contact({ role: 'Architect', company: 'Lotus Studio', mail: 'mai@example.com' });
  expect(words('What is the smallest')).toContain(`about ${w(LINK, 0.2)} for a short link`);
  expect(words('How large should it be on a business card')).toContain(`${w(LINK, 0.2)} for a short link`);
  expect(words('How large should it be on a business card')).toContain(`needs ${w(whole, 0.2)}. With only a name and a number in it, ${w(contact(), 0.2)}`);
  expect(words('How large should it be on a poster')).toContain(`${w(LINK, 1)}. For a billboard 20\u00a0m away it is ${w(LINK, 20)}`);
  // From four pixels a square on, six readers do well; below two and a half some of them hardly read any.
  for (const { each, others } of PIXELS_READ) expect(Math.min(...others) > 85, `${each}`).toBe(each >= 4);
  expect(WELL).toBeGreaterThan(4);
});

/* ---------- the page ---------- */

const answer = (page: Page) => maker(page).getByRole('status').first(), facts = (page: Page) => maker(page).locator('dl').innerText();
const slide = (page: Page, name: string, to: number) => maker(page).getByRole('slider', { name }).fill(String(to));

test('qr size: says how wide it has to be for a place, and what becomes of another width', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  await expect(answer(page)).toHaveText(tight('At least 5.5 cm (2\u00bc in) wideWith the white room around it, to be read from 40 cm (16 in) away.'));
  for (const [place, wide, far, beside] of [['Business card', '3 cm (1\u00bc in)', '20 cm (8 in)', 'a coin'], ['Poster', '14 cm (5\u00bd in)', '1 m (3\u00bc ft)', 'a sheet of paper'], ['Billboard', '2.7 m (9 ft)', '20 m (66 ft)', 'a door']]) {
    await press(page, place);
    await expect(answer(page)).toHaveText(tight(`At least ${wide} wideWith the white room around it, to be read from ${far} away.`));
    await expect(maker(page).getByRole('img', { name: `What a phone sees from ${tight(far)} away: the code and ${beside}.` })).toBeVisible();
    await expect(maker(page).getByRole('slider', { name: 'How far away they are' })).toHaveAttribute('aria-valuetext', tight(far));
  }
  await press(page, 'On a table');
  expect((await facts(page)).replace(/\s+/g, ' ')).toBe('Squares 25 across, 1.7 mm each In print 660 pixels at 300 dpi In the camera 4.5 pixels for each square');
  // Its own width: enough, a little small, too small, and too much. One press goes back to what is needed.
  const steps: [cm: number, says: RegExp][] = [[8, /^8 cm \(3\u00bc in\) is enoughIt can be read from up to 6\d cm/], [4, /^4 cm \(1\u00be in\) is a little smallGood phones may read it\. For all of them people come as near as \d\d cm/], [1.5, /^1\.5 cm \(\u00be in\) is too smallPeople have to come as near as \d\d cm/], [80, /^80 cm \(32 in\) is too muchA phone sees all of it from 1 m/]];
  for (const [cm, says] of steps) {
    await slide(page, 'How wide the code is', WIDE.indexOf(cm));
    await expect.poll(async () => (await answer(page).textContent())!.replace(/\u00a0/g, ' '), { message: `${cm} cm` }).toMatch(says);
    await expect(maker(page).getByRole('slider', { name: 'How wide the code is' })).toHaveAttribute('aria-valuetext', sayWide(cm));
  }
  await press(page, `Make it ${tight('5.5 cm (2\u00bc in)')}`);
  await expect(answer(page)).toHaveText(/^At least 5\.5/);
  // Moving further away with a width of one's own keeps it.
  await slide(page, 'How wide the code is', WIDE.indexOf(8));
  await slide(page, 'How far away they are', FAR.indexOf(2));
  await expect(answer(page)).toHaveText(/^8\u00a0cm .* is too small/);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr size: a longer link needs a larger one, and says what its tags cost', async ({ page }) => {
  await open(page, HERE);
  await type(page, 'Link in the code', TAGGED);
  await expect(answer(page)).toHaveText(/^At least 7\.5/);
  await expect(maker(page).getByText(tight('Its tags for statistics make it larger. Without them 5.5 cm (2\u00bc in) would do.'))).toBeVisible();
  await press(page, 'Leave them out');
  await expect(maker(page).getByLabel('Link in the code')).toHaveValue(LINK);
  await expect(answer(page)).toHaveText(/^At least 5\.5/);
  await expect(maker(page).getByText('Its tags for statistics')).toHaveCount(0);
  await type(page, 'Link in the code', '');
  await expect(answer(page)).toHaveText('Type the link that the code opens.');
  await press(page, 'Download PNG');
  await expect(maker(page).getByRole('status').last()).toHaveText('Type the link that the code opens.');
});

test('qr size: both files say how wide they are, and the tool goes on with the code', async ({ page }) => {
  await open(page, HERE);
  await type(page, 'Link in the code', 'example.com/menu');
  for (const [place, cm] of [['On a table', 5.5], ['Shop window', 27]] as const) {
    await press(page, place);
    const png = await save(page, 'Download PNG'), svg = await save(page, 'Download SVG');
    expect([png.name, svg.name]).toEqual(['example-com-menu-qr-code.png', 'example-com-menu-qr-code.svg']);
    // A PNG says how many pixels go into a meter, an SVG its width.
    const at = png.data.indexOf('pHYs'), wide = png.data.readUInt32BE(16);
    expect([at > 0, png.data[at + 12]]).toEqual([true, 1]);
    expect((wide / png.data.readUInt32BE(at + 4)) * 100).toBeCloseTo(cm, 2);
    expect(wide / (cm / 2.54)).toBeGreaterThanOrEqual(300);
    expect(svg.data.toString()).toMatch(new RegExp(`^<svg[^>]* width="${cm}cm" height="${cm}cm"`));
    expect((await readFile(page, png.data, 'image/png', 700)).says).toBe(LINK);
    expect((await readFile(page, svg.data, 'image/svg+xml', 700)).says).toBe(LINK);
  }
  await page.getByRole('link', { name: 'Go on in the full tool' }).click();
  await expect(page.getByRole('main').getByRole('img', { name: 'QR code. Opens example.com/menu' })).toBeVisible();
});

test('qr size: on a phone the answer stays in view while somebody moves what is below it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await open(page, HERE);
  const slider = maker(page).getByRole('slider', { name: 'How wide the code is' });
  await slider.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight + 60));
  const at = (await answer(page).boundingBox())!, below = (await slider.boundingBox())!;
  expect([at.y >= 0, at.y + at.height <= below.y], JSON.stringify([at, below])).toEqual([true, true]);
  // Where the screen is as low as that, it would hide most of the rest.
  await page.setViewportSize({ width: 375, height: 480 });
  await slider.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 20));
  expect((await answer(page).boundingBox())!.y).toBeLessThan(0);
});
