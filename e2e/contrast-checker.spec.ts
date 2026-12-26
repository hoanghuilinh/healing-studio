import { readFile } from 'node:fs/promises';
import { axe } from './axe';
import { pageErrors } from './errors';
import { paste } from './paste';
import { expect, test, type Page } from '@playwright/test';
import { CONTRAST_PAGES } from '../src/data/contrast-pages';
import { readColour } from '../src/tools/color-converter/convert';
import { TAILWIND } from '../src/tools/color-converter/nearest';
import { coloursIn } from '../src/tools/color-converter/stylesheet';
import { changesFor, lcOf, passes, ratioOf, roomFor, scoreText, seen, type Goal, type Pair } from '../src/tools/contrast-checker/contrast';
import { paletteLink, readPalette } from '../src/tools/contrast-checker/link';
import { bestPlace, isEnough, judge, justEnough, type Pixels } from '../src/tools/contrast-checker/picture';
import { settled } from './settled';

const rgb = (hex: string) => seen(readColour(hex)!);
const wcag = (text: string, on: string) => scoreText(ratioOf(rgb(text), rgb(on)), 'wcag');
const apca = (text: string, on: string) => scoreText(Math.abs(lcOf(rgb(text), rgb(on))), 'apca');

/* ---------- the numbers ---------- */

test('contrast: the published values, and a ratio never rounded up', () => {
  // From the examples that come with APCA 0.1.9.
  for (const [text, on, lc] of [['#888', '#fff', 63.056469930209424], ['#fff', '#888', -68.54146436644962], ['#000', '#aaa', 58.146262578561334], ['#aaa', '#000', -56.24113336839742], ['#123', '#def', 91.66830811481631], ['#def', '#123', -93.06770049484275], ['#123', '#444', 8.32326136957393], ['#444', '#123', -7.526878460278154]] as const) {
    expect(lcOf(rgb(text), rgb(on)), `${text} on ${on}`).toBeCloseTo(lc, 6);
  }
  expect([wcag('#000', '#fff'), wcag('#fff', '#fff'), wcag('#777777', '#FFFFFF'), wcag('#767676', '#FFFFFF'), wcag('#FF0000', '#FFFFFF')]).toEqual(['21.00:1', '1.00:1', '4.47:1', '4.54:1', '3.99:1']);
  expect(scoreText(4.4999, 'wcag')).toBe('4.49:1');
  // Seen through: half black on white is the gray a screen makes of it.
  expect(seen(readColour('#00000080')!, [1, 1, 1]).map((v) => Math.round(v * 255))).toEqual([127, 127, 127]);
});

test('contrast: what is offered passes, and nothing nearer does', () => {
  const colours = ['#8090F8', '#F59E0B', '#16A34A', '#D6336C', '#777777', '#0F172A', '#FFFFFF', '#00FFFF', '#FF000080'], grounds = ['#FFFFFF', '#000000', '#18181B', '#FFC83D', '#3B5BFF', '#808080'];
  let offers = 0;
  for (const text of colours) for (const on of grounds) for (const rule of ['wcag', 'apca'] as const) for (const level of ['large', 'text', 'strict'] as const) {
    const pair: Pair = { text: readColour(text)!, on: readColour(on)! }, goal: Goal = { rule, level }, name = `${text} on ${on}, ${rule} ${level}`;
    if (passes(pair, goal)) {
      for (const part of ['text', 'on'] as const) expect(passes({ ...pair, [part]: roomFor(pair, part, goal) }, goal), `${name}: room for ${part}`).toBe(true);
      continue;
    }
    const changes = changesFor(pair, goal);
    expect(changes.map((c) => c.far), name).toEqual(changes.map((c) => c.far).sort((a, b) => a - b));
    for (const c of changes) {
      offers++;
      expect(passes({ ...pair, [c.part]: c.colour }, goal), `${name}: ${c.part} ${c.way}`).toBe(true);
      if (c.way === 'solid') continue;
      const from = pair[c.part], back = from.l + (c.colour.l - from.l) * 0.95;
      if (Math.abs(c.colour.l - from.l) > 0.1) expect(passes({ ...pair, [c.part]: { ...c.colour, l: back } }, goal), `${name}: less than ${c.part} ${c.way}`).toBe(false);
    }
  }
  expect(offers).toBeGreaterThan(200);
  // On a mid gray nothing reaches 7:1, not even black.
  expect(changesFor({ text: readColour('#444')!, on: readColour('#808080')! }, { rule: 'wcag', level: 'strict' }).every((c) => c.part === 'on')).toBe(true);
});

test('contrast: a palette is read from links, lists and files', () => {
  const link = paletteLink([{ name: 'Dusty rose', hex: '#C08081' }, { hex: '#FFFFFF' }, { name: 'a:b,c', hex: '#0F172A' }]);
  expect(readPalette(new URLSearchParams(link.split('#')[1]).get('palette')!)).toEqual([{ hex: '#C08081', name: 'Dusty rose' }, { hex: '#FFFFFF' }, { hex: '#0F172A', name: 'a b c' }]);
  expect(readPalette('3B5BFF-FFFFFF')).toBeNull();
  const cases: [string, [string, string?][]][] = [
    ['3B5BFF-FFFFFF', [['#3B5BFF'], ['#FFFFFF']]],
    ['https://coolors.co/264653-2a9d8f-e9c46a', [['#264653'], ['#2A9D8F'], ['#E9C46A']]],
    ['#3B5BFF, navy; rgb(240 124 124)', [['#3B5BFF'], ['#F07C7C']]],
    [':root { --brand: #3B5BFF; --soft: oklch(100% 0 0) } /* #000 */ a[href="#abc"] { color: var(--brand) }', [['#3B5BFF', 'brand'], ['#FFFFFF', 'soft']]],
    ['@theme { --color-sun: #FFC83D; --color-brand-500: #3B5BFF }', [['#FFC83D', 'sun'], ['#3B5BFF', 'brand-500']]],
    ['{ "ink": { "$value": "#0F172A" }, "mist": "#EEF2FF" }', [['#0F172A'], ['#EEF2FF', 'mist']]],
    ['white black', [['#FFFFFF', 'white'], ['#000000', 'black']]],
    ['nothing here', []],
  ];
  for (const [text, want] of cases) expect(coloursIn(text).map((c) => (c.name ? [c.hex, c.name] : [c.hex])), text).toEqual(want);
});

test('contrast on a picture: the best place has air around it, the weakest layer is just enough', () => {
  // Light above, dark below, as a photo of a street under a white sky.
  const picture = (w: number, h: number, at: (x: number, y: number) => number): Pixels => ({ w, h, data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? 255 : at((i >> 2) % w, Math.floor((i >> 2) / w)))) });
  const goal: Goal = { rule: 'wcag', level: 'text' }, white = rgb('#fff'), box = { x: 0.06, y: 0.06, w: 0.6, h: 0.12 }, none = { kind: 'none', dark: true, strength: 0 } as const;
  const street = picture(200, 260, (_, y) => (y < 150 ? 221 : 20)), best = bestPlace(street, box, white, goal);
  expect(isEnough(judge(street, [box], white, goal, none).share)).toBe(false);
  expect(isEnough(judge(street, [best], white, goal, none).share)).toBe(true);
  expect(best.y).toBeGreaterThan(150 / 260 + 0.03);
  expect(best.x).toBeCloseTo(box.x, 5); // no further than it takes
  for (const [kind, at] of [['even', 255], ['even', 180], ['fade', 221]] as const) {
    const plain = picture(120, 90, () => at), layer = { kind, dark: true, strength: 0 }, enough = justEnough(plain, [box], white, goal, layer)!;
    const share = (strength: number) => judge(plain, [box], white, goal, { ...layer, strength }).share;
    expect([isEnough(share(enough)), isEnough(share(enough - 0.01))], `${kind} on ${at}: ${enough}`).toEqual([true, false]);
  }
});

/* ---------- the tool ---------- */

const leave = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
const field = (page: Page, name: string) => page.getByRole('textbox', { name: `${name} color, in any format` });
const score = (page: Page) => page.getByRole('main').getByRole('status').first();
const kept = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test('two colors: type, paste, swap, take a change that passes, copy the result', async ({ page, browserName }) => {
  const errors = pageErrors(page);
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/contrast-checker');
  await expect(score(page)).toContainText(wcag('#8090F8', '#FFFFFF'));
  await field(page, 'Text').fill('navy');
  await field(page, 'Background').fill('rgb(255 200 61)');
  await expect(score(page)).toContainText(wcag('navy', '#FFC83D'));
  await expect(score(page)).toContainText('Good for any text');
  await page.waitForTimeout(450); // changes closer together than that are one step
  await page.getByRole('button', { name: 'Swap the two colors' }).click();
  await expect(field(page, 'Background')).toHaveValue('rgb(0 0 128)'); // each field keeps its notation
  await page.getByRole('button', { name: /^Undo/ }).click();
  await expect(field(page, 'Background')).toHaveValue('rgb(255 200 61)');

  await field(page, 'Text').fill('#8090F8');
  await field(page, 'Background').fill('#FFFFFF');
  const fix = page.getByRole('button', { name: /^Darker text #/ });
  await expect(fix).toContainText('4.5');
  await fix.click();
  await expect(score(page)).toContainText('Good for text');
  await expect(page.getByText('It passes. How far each color can go')).toBeVisible();
  await page.getByRole('button', { name: 'Strictest 7:1' }).click();
  await expect(page.getByText('Smallest change first')).toBeVisible();
  await page.getByRole('button', { name: 'APCA', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Strictest Lc 90' })).toHaveAttribute('aria-pressed', 'true');

  // Pasted anywhere, for the colour that is being changed.
  await leave(page);
  await paste(page, '#D6336C');
  await expect(field(page, 'Text')).toHaveValue('#D6336C');
  await page.getByRole('group', { name: 'Change' }).getByRole('button', { name: 'Background' }).click();
  await leave(page);
  await paste(page, 'background: #FFF0F6;');
  await expect(field(page, 'Background')).toHaveValue('#FFF0F6');
  await expect(score(page)).toContainText('4.18:1');
  if (browserName === 'chromium') {
    await page.keyboard.press('ControlOrMeta+c');
    await expect.poll(() => kept(page)).toBe('Text #D6336C on #FFF0F6\nWCAG 2.2: 4.18:1. Passes for large text (AA), icons and borders (AA).\nAPCA: Lc 63. Short text from 24px, or from 16px in bold.');
    await page.getByRole('banner').getByRole('button', { name: 'Copy CSS' }).click();
    await expect.poll(() => kept(page)).toBe('color: #D6336C;\nbackground-color: #FFF0F6;');
  }
  await page.reload();
  await expect(score(page)).toContainText('4.18:1');
  expect(errors).toEqual([]);
});

test('a palette: paste it, open a pair, put it back changed, copy the table; the link brings it along', async ({ page, browserName }) => {
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/contrast-checker');
  await expect(score(page)).toBeVisible();
  // A whole file among two colours: that is a palette.
  await paste(page, ':root { --brand: #3B5BFF; --soft: #E0E7FD; --ink: #0F172A }');
  await expect(page.getByRole('button', { name: 'A palette' })).toHaveAttribute('aria-pressed', 'true');
  await expect(score(page)).toContainText('2 of 6');
  const cell = (name: string) => page.getByRole('cell').getByRole('button', { name });
  await expect(cell('soft on ink, 14.46 to 1, passes')).toBeVisible();
  await cell('brand on soft, 4.12 to 1, fails').click();
  await expect(field(page, 'Text')).toHaveValue('#3B5BFF');
  await page.getByRole('button', { name: /^Darker text #/ }).click();
  await page.getByRole('button', { name: 'Put it in the palette' }).click();
  await expect(score(page)).toContainText('4 of 6');
  if (browserName === 'chromium') {
    await page.getByRole('banner').getByRole('button', { name: 'Copy table' }).click();
    await expect.poll(() => kept(page)).toMatch(/^\| Text, on: \| brand #\w{6} \| soft #E0E7FD \| ink #0F172A \|\n\| --- \| --- \| --- \| --- \|\n\| brand #\w{6} \| {2}\| 4\.5\d:1 pass \|/);
  }
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'CSV' }).click()]);
  expect((await readFile(await csv.path(), 'utf8')).split('\n')).toHaveLength(7);

  const add = page.getByRole('textbox', { name: 'Add a color, or paste many' });
  await add.fill('tomato');
  await add.press('Enter');
  await expect(score(page)).toContainText('of 12');
  await page.getByRole('button', { name: 'Remove tomato' }).click();
  await expect(score(page)).toContainText('4 of 6');
  await page.reload();
  await expect(score(page)).toContainText('4 of 6'); // where one was, not the first view

  await page.goto('/tools/contrast-checker#palette=Dusty%20rose:C08081,White:FFFFFF&goal=apca-large');
  await expect(score(page)).toContainText('pairs reach Lc 60');
  await expect(page.getByRole('rowheader', { name: 'Dusty rose' })).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/contrast-checker$/);
  await page.getByRole('button', { name: /^Undo/ }).click();
  await expect(score(page)).toContainText('4 of 6');
});

test('on a picture: the weakest layer that is enough, in the CSS and in the file', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/contrast-checker#picture');
  const words = page.getByRole('slider', { name: /Drag or use the arrow keys/ }), share = async () => Number((await score(page).textContent())!.match(/(\d+)% of the place/)?.[1] ?? 0);
  await expect(score(page)).toContainText('of the place is below 4.5:1');
  const before = await share(), left = async () => (await words.boundingBox())!.x;
  const x = await left();
  await words.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(left).toBeGreaterThan(x + 10);
  await page.getByRole('button', { name: 'Find the best place' }).click();
  await expect.poll(share).toBeLessThan(before);
  await page.getByRole('button', { name: 'Fade', exact: true }).click();
  await expect(score(page)).toContainText('it can be read everywhere');
  await expect(page.locator('pre')).toContainText('transparent');

  // White words on a white picture: black at 54% is what it takes, as the page about it says.
  await page.locator('input[type=file]').setInputFiles({ name: 'white.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><path fill="#fff" d="M0 0h800v500H0z"/></svg>') });
  await expect(page.getByText('white, 800×500.')).toBeVisible();
  await page.getByRole('button', { name: 'None', exact: true }).click();
  await expect(score(page)).toContainText('1.00:1');
  await page.getByRole('button', { name: 'Even', exact: true }).click();
  await expect(score(page)).toContainText('it can be read everywhere');
  await expect(page.locator('pre')).toContainText('rgb(0 0 0 / 54%)');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  expect(file.suggestedFilename()).toBe('white-for-text.jpg');
  const jpg = (await readFile(await file.path())).toString('base64');
  const { size, gray } = await page.evaluate(async (b64) => {
    const image = new Image();
    image.src = `data:image/jpeg;base64,${b64}`;
    await image.decode();
    const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }), g = c.getContext('2d')!;
    g.drawImage(image, 0, 0);
    return { size: [image.width, image.height], gray: [...g.getImageData(400, 250, 1, 1).data.slice(0, 3)] };
  }, jpg);
  expect(size).toEqual([800, 500]);
  for (const v of gray) expect(Math.abs(v - 255 * 0.46)).toBeLessThan(3);
  // The picture is a file of the person: it is gone with the page.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('white');
});

test('on a picture: a drawing for a billboard is made as large as the browser can', async ({ page }) => {
  await page.goto('/tools/contrast-checker#picture');
  await page.locator('input[type=file]').setInputFiles({ name: 'billboard.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40000" height="20000" viewBox="0 0 1000 500"><path fill="#00f" d="M0 0h1000v500H0z"/></svg>') });
  await expect(page.getByText('billboard, 40000×20000.')).toBeVisible();
  await page.getByRole('button', { name: 'None', exact: true }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  const made = await page.evaluate(async (b64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${b64}`)).blob());
    return [image.width, image.height];
  }, (await readFile(await file.path())).toString('base64'));
  expect(made).toEqual([6000, 3000]);
});

test('other tools open their colors in it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/color-scale');
  await page.getByRole('link', { name: 'Check every pair' }).click();
  await expect(score(page)).toContainText('of 132');
  await expect(page.getByRole('rowheader', { name: '950' })).toBeAttached();
  await page.goto('/tools/image-palette');
  await page.getByRole('link', { name: 'Check the contrast' }).click();
  await expect(score(page)).toContainText('pairs reach');
  await page.goto('/tools/color-converter#c=C2185B');
  await page.getByRole('link', { name: 'Check it with other colors' }).click();
  await expect(field(page, 'Background')).toHaveValue('#C2185B');
  await expect(field(page, 'Text')).toHaveValue('#FFFFFF');
});

for (const theme of ['light', 'dark']) {
  test(`contrast checker: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [width, height] of [[1280, 860], [375, 760]]) {
      await page.setViewportSize({ width, height });
      for (const start of ['#text=8090F8&on=FFFFFF', '#palette=White:FFFFFF,Brand:3B5BFF,Ink:0F172A,Sun:FFC83D', '#picture']) {
        await page.goto('/privacy');
        await page.goto(`/tools/contrast-checker${start}`);
        await expect(score(page).locator('strong')).toBeVisible();
        expect((await axe(page)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${start} at ${width}`).toEqual([]);
      }
    }
  });
}

/* ---------- a page for each question ---------- */

const URLS = CONTRAST_PAGES.map((p) => `/tools/contrast-checker/${p.slug}`);

test('contrast pages: in the sitemap, each with its own title, card and questions', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text(), titles = new Set<string>();
  for (const url of URLS) {
    expect(sitemap).toContain(`${url}</loc>`);
    const res = await request.get(url), html = await res.text();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toContain('"@type":"FAQPage"');
    expect((await request.get(`/og/contrast-${url.split('/').pop()}.jpg`)).status(), url).toBe(200);
  }
  expect(titles.size).toBe(URLS.length);
  for (const slug of ['no-such-page', 'x.y']) expect((await request.get(`/tools/contrast-checker/${slug}`)).status()).toBe(404);
});

test('contrast pages: the checker on the page works, and goes on in the tool', async ({ page }) => {
  for (const p of CONTRAST_PAGES) {
    if (!p.check) continue;
    await settled(page);
    await page.goto(`/tools/contrast-checker/${p.slug}`);
    const main = page.getByRole('main'), fields = main.getByRole('textbox'), says = main.getByRole('status').first();
    if (p.check.shows === 'ink') {
      await fields.fill('#1E3A8A');
      await expect(says).toContainText('White');
      await expect(says).toContainText('By WCAG 2 and by APCA');
      continue;
    }
    await fields.nth(0).fill('#C2185B');
    await fields.nth(1).fill('#FFF7ED');
    await expect(says).toContainText(p.check.shows === 'apca' ? apca('#C2185B', '#FFF7ED') : wcag('#C2185B', '#FFF7ED'));
    await expect(main.getByRole('link', { name: 'Change this pair in the tool' })).toHaveAttribute('href', /#text=%23C2185B&on=%23FFF7ED/);
  }
  await page.goto('/tools/contrast-checker/accessible-color-finder');
  await expect(page.getByRole('main').getByRole('button', { name: /^Copy #/ })).toHaveCount(3);
  await page.getByRole('link', { name: 'Change this pair in the tool' }).click();
  await expect(field(page, 'Text')).toHaveValue('#F59E0B');
  await page.goto('/tools/contrast-checker/color-palette-contrast-checker');
  await page.getByRole('link', { name: 'Open the contrast checker' }).click();
  await expect(score(page)).toContainText('of 30');
  await page.goto('/tools/contrast-checker/text-on-image-contrast-checker');
  await page.getByRole('link', { name: 'Open the contrast checker' }).click();
  await expect(page.getByRole('button', { name: 'On a picture' })).toHaveAttribute('aria-pressed', 'true');
});

test('contrast pages: the numbers in the words are the ones the checker finds', () => {
  const words = JSON.stringify(CONTRAST_PAGES), first = new Map<string, string>();
  for (const [text, on, ...said] of [
    ['#777777', '#FFFFFF', '4.47:1'], ['#767676', '#FFFFFF', '4.54:1'], ['#949494', '#FFFFFF', '3.03:1'], ['#737373', '#FFFFFF', '4.74:1'], ['#737373', '#121212', '3.95:1'], ['#E5E5E5', '#121212', '14.87:1'],
    ['#000000', '#F76707', '6.89:1', 'Lc 47'], ['#FFFFFF', '#F76707', '3.04:1', 'Lc 61'], ['#000000', '#EF4444', '5.58:1', 'Lc 40'], ['#FFFFFF', '#EF4444', '3.76:1'],
  ]) for (const value of said) {
    expect(value.startsWith('Lc') ? apca(text, on) : wcag(text, on), `${text} on ${on}`).toBe(value);
    expect(words, `${text} on ${on}`).toContain(value);
  }
  expect([wcag('#595959', '#FFFFFF'), apca('#FFFFFF', '#EF4444')]).toEqual(['7.00:1', 'Lc 69']);
  // From which step each colour of Tailwind carries white text.
  for (const t of TAILWIND) { const [family, step] = t.name.split('-'); if (step && !first.has(family) && ratioOf([1, 1, 1], seen(t.colour)) >= 4.5) first.set(family, step); }
  const from = (step: string, ...families: string[]) => { for (const f of families) expect(first.get(f), f).toBe(step); };
  from('500', 'indigo', 'slate', 'gray', 'zinc', 'neutral', 'stone', 'mauve', 'mist', 'taupe');
  from('600', 'red', 'blue', 'violet', 'purple', 'fuchsia', 'pink', 'rose', 'olive');
  from('700', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky');
  // The better of black and white is always enough for text.
  for (let v = 0; v < 256; v++) { const gray = [v, v, v].map((x) => x / 255) as [number, number, number]; expect(Math.max(ratioOf([0, 0, 0], gray), ratioOf([1, 1, 1], gray)), String(v)).toBeGreaterThan(4.6); }
});

test('contrast pages: phone width, and no axe violations in both themes', async ({ page, browserName }) => {
  test.setTimeout(120_000);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 760 });
    for (const url of URLS) {
      await settled(page);
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(width);
    }
  }
  if (browserName !== 'chromium') return;
  for (const theme of ['light', 'dark']) {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const url of URLS) {
      await page.goto(url);
      expect((await axe(page)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${url} ${theme}`).toEqual([]);
    }
  }
});
