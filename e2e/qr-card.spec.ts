import { expect, test, type Page } from '@playwright/test';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { readFile } from './read-qr';
import { DRAFT_KEY, isSettings } from '../src/tools/qr-code/draft';
import { CARDS, DEFAULTS, type Card, type Settings } from '../src/tools/qr-code/settings';
import { PAPERS, sheetOf } from '../src/tools/qr-code/sheet';

// The card around a QR code: its words and colors, its files, and what goes to the printer.

const PASSWORD = 'Zq8vWn3kXr7TbY2mLp9sHd4fGj6aCe1uNo5iRt0wQxVzKyBhMlPcSgDaFeJuIoT';
const CARD: Card = { size: 'a6', paint: 'ink', plain: true };
const pic = (page: Page) => page.getByRole('main').getByRole('img', { name: /QR code/ });
const field = (page: Page, name: string) => page.getByRole('complementary', { name: 'Content' }).getByLabel(name, { exact: true });
const words = (page: Page, name: 'Title' | 'Line under it') => page.getByRole('region', { name: 'Card' }).getByLabel(name, { exact: true });
const press = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click();
/** The tool as somebody left it. */
async function open(page: Page, more: Partial<Settings> = {}, wide = 1280, high = 900) {
  await page.setViewportSize({ width: wide, height: high });
  // A page of the site without links: what they load ahead, cut off, now and then ends WebKit's network process on Linux.
  await page.goto('/robots.txt');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [DRAFT_KEY, JSON.stringify({ ...DEFAULTS, card: CARD, ...more })]);
  await page.goto('/tools/qr-code');
  await expect(pic(page).locator('text, path').first()).toBeAttached();
}
async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** What stands on the card as it is on the screen, and what is wrong with where it stands. */
const layout = (page: Page) => pic(page).evaluate((el) => {
  const box = (e: Element) => e.getBoundingClientRect(), svg = el.querySelector('svg'), off: string[] = [];
  if (!svg) return { off: ['no card'], says: [], fills: [], grounds: [], share: 0 };
  const all = box(svg), plate = box(svg.querySelectorAll(':scope > path')[1]), texts = [...svg.querySelectorAll('text')];
  const parts = texts.map((t) => ({ says: t.textContent!, fill: t.getAttribute('fill')!, box: box(t) })), slack = 0.5;
  for (const { says, box: b } of parts) {
    if (b.left < all.left - slack || b.right > all.right + slack || b.top < all.top - slack || b.bottom > all.bottom + slack) off.push(`"${says}" sticks out of the card`);
    if (b.left < plate.right - slack && b.right > plate.left + slack && b.top < plate.bottom - slack - b.height * 0.2 && b.bottom > plate.top + slack + b.height * 0.2) off.push(`"${says}" is on the code`);
  }
  for (const [i, a] of parts.entries()) for (const b of parts.slice(i + 1)) {
    // Lines of one text may be close; letters are lower than their line.
    const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left), y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
    if (x > 1 && y > Math.min(a.box.height, b.box.height) * 0.4) off.push(`"${a.says}" is on "${b.says}"`);
  }
  return { off, says: parts.map((p) => p.says), fills: [...new Set(parts.map((p) => p.fill))], grounds: [...svg.querySelectorAll('[id$="-ground"] stop')].map((s) => s.getAttribute('stop-color')!).concat(svg.querySelector(':scope > path')!.getAttribute('fill')!).filter((c) => c.startsWith('#')), share: plate.width / all.width };
});
const reads = (a: string, b: string) => {
  const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('qr card: every size holds its words, short or long, in any script, and leaves the code alone', async ({ page }) => {
  test.setTimeout(150_000);
  const off: string[] = [], cases: [string, Partial<Settings>, string?][] = [
    ['link', { words: { link: 'example.com/menu' } }],
    ['long link', { words: { link: 'example.com/a-rather-long-address-that-somebody/copied/from-their-browser/2027/01/15?and=this' }, card: { ...CARD, title: 'Everything about our summer exhibition, in one place', text: 'Opening hours, tickets, the way here, and what the artists say about their work. '.repeat(2) } }],
    ['wifi', { kind: 'wifi', words: { network: 'Cafe guests' } }, 'oat-milk-2027'], ['long password', { kind: 'wifi', words: { network: 'The quite long name of a net' } }, PASSWORD],
    ['contact', { kind: 'contact', words: { first: 'Maximiliane', last: 'Schmidt-Hohenlohe', role: 'Head of design and research', company: 'Example Studio for Everything', tel: '+84 90 123 45 67', mail: 'maximiliane.schmidt-hohenlohe@example.com', site: 'https://www.example.com/' } }],
    ['event', { kind: 'event', words: { title: 'Opening night', from: '2027-03-05T19:00', until: '2027-03-07T22:30', where: '12 Lake Street, Hanoi' } }],
    ['Vietnamese', { words: { link: 'example.vn' }, card: { ...CARD, title: 'Mời bạn dùng Wi-Fi miễn phí', text: 'Đưa máy ảnh điện thoại vào mã để vào mạng.' } }],
    ['Japanese', { words: { link: 'example.jp' }, card: { ...CARD, title: 'メニューはこちらからご覧ください', text: 'スマートフォンのカメラをコードに向けてください。' } }],
    ['Arabic', { words: { link: 'example.com' }, card: { ...CARD, title: 'قائمة الطعام', text: 'امسح الرمز بكاميرا هاتفك' } }], ['no words', { words: { link: 'example.com' }, card: { ...CARD, title: '', text: '', plain: false } }],
  ];
  for (const [what, more, password] of cases) {
    await open(page, more);
    if (password) await field(page, 'Password').fill(password);
    for (const size of CARDS) {
      await press(page, 'Size of the card', size.label);
      const { off: wrong, says, share } = await layout(page);
      off.push(...wrong.map((w) => `${what}, ${size.label}: ${w}`));
      if (size.id !== 'slide' && share < 0.4) off.push(`${what}, ${size.label}: the code takes only ${Math.round(share * 100)}% of it`);
      // A password is all there, however long it is.
      if (password && size.id !== 'label' && !says.join('').includes(password)) off.push(`${what}, ${size.label}: ${says.join('|')}`);
    }
  }
  expect(off).toEqual([]);
});

test('qr card: the words suit what is in the code until somebody types others', async ({ page }) => {
  await open(page, { card: undefined });
  const has = async (...says: string[]) => expect.poll(async () => (await layout(page)).says).toEqual(says);
  await page.getByRole('checkbox', { name: 'Put it on a card' }).check();
  await expect(pic(page)).toHaveAccessibleName('Card with a QR code. Opens healingstudio.vercel.app');
  await has('Scan me', 'Point the camera of', 'your phone at the code.');
  await page.getByRole('checkbox', { name: 'In plain letters too' }).check();
  await has('Scan me', 'Point the camera of', 'your phone at the code.', 'healingstudio.vercel.app');
  await press(page, 'Kind of content', 'Contact');
  await field(page, 'First name').fill('An');
  await field(page, 'Job title').fill('Designer');
  await has('An', 'Designer');
  await press(page, 'Kind of content', 'Phone');
  await field(page, 'Number').fill('+84 90 123 45 67');
  await has('Call us', 'Scan the code to call.', '+84 90 123 45 67');
  // Typed words stay, none is none, and the ready ones typed again are the ready ones.
  await words(page, 'Title').fill('Order a cake');
  await words(page, 'Line under it').fill('');
  await has('Order a cake', '+84 90 123 45 67');
  await press(page, 'Kind of content', 'Link');
  await has('Order a cake', 'healingstudio.vercel.app');
  await words(page, 'Title').fill('Scan me');
  await press(page, 'Kind of content', 'Phone');
  await has('Call us', '+84 90 123 45 67');
  await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).card, DRAFT_KEY)).toEqual({ size: 'a6', paint: 'ink', plain: true, text: '' });
  await page.getByRole('checkbox', { name: 'Put it on a card' }).uncheck();
  await expect(pic(page)).toHaveAccessibleName('QR code. Calls +84 90 123 45 67');
});

test('qr card: every ready color reads on all three grounds', async ({ page }) => {
  await open(page, { kind: 'wifi', words: { network: 'Cafe guests' }, lock: 'nopass' });
  const colors = page.getByRole('list', { name: 'Ready colors' }).getByRole('button'), off: string[] = [];
  // Colors nobody would offer too: pale squares, and light on dark.
  const odd = [{ ink: '#FFD166', ground: '#FFFFFF', second: undefined }, { ink: '#F2B8C6', second: '#9BE7C4', ground: '#FFFFFF' }, { ink: '#FFFFFF', ground: '#14532D' }, { ink: '#777777', second: '#888888', ground: '#808080' }];
  for (let i = 0; i < await colors.count() + odd.length; i++) {
    const name = i < await colors.count() ? await colors.nth(i).innerText() : JSON.stringify(odd[i - await colors.count()]);
    if (i < await colors.count()) await colors.nth(i).click(); else await open(page, { kind: 'wifi', words: { network: 'Cafe guests' }, lock: 'nopass', ...odd[i - await colors.count()] });
    for (const paint of ['Light', 'Full color', 'Gradient']) {
      await press(page, 'Colors of the card', paint);
      const { fills, grounds } = await layout(page);
      expect(grounds.length).toBe(paint === 'Gradient' ? 5 : 1);
      for (const f of fills) for (const g of grounds) if (reads(f, g) < 4.49) off.push(`${name}, ${paint}: ${f} on ${g} is ${reads(f, g).toFixed(2)}`);
    }
  }
  expect(off).toEqual([]);
});

test('qr card: its files are as large as they say, and the code on them is read', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = pageErrors(page), refused = refusals(page), says = 'WIFI:T:WPA;S:Cafe guests;P:oat-milk-2027;;';
  await open(page, { kind: 'wifi', words: { network: 'Cafe guests' }, ink: '#4F2BD9', second: '#0E9F8E', sign: 'wifi' });
  await field(page, 'Password').fill('oat-milk-2027');
  for (const [i, size] of CARDS.entries()) {
    await press(page, 'Size of the card', size.label);
    await press(page, 'Colors of the card', ['Light', 'Full color', 'Gradient'][i % 3]);
    const { name, data } = await save(page), seen = await readFile(page, data, 'image/png', size.id === 'slide' ? 1500 : 800);
    expect(name).toBe('wi-fi-cafe-guests-qr-card.png');
    expect(seen.w, size.label).toBe(size.px);
    expect(Math.abs(seen.h - (size.px * size.h) / size.w), size.label).toBeLessThan(1.5);
    expect(seen.says, size.label).toBe(says);
    // It says how large it is on paper: a print of it has that size.
    const at = data.indexOf('pHYs');
    if (size.id === 'slide') expect(at).toBe(-1);
    else expect((seen.w / data.readUInt32BE(at + 4)) * 1000, size.label).toBeCloseTo(size.w, 0);
  }
  await press(page, 'Size of the card', 'A5 sign');
  await press(page, 'Format', 'SVG');
  const svg = (await save(page)).data;
  expect(svg.toString()).toContain('width="148mm" height="210mm"');
  expect(svg.toString()).toContain('<title>QR code. Joins the Wi-Fi Cafe guests</title>');
  expect(svg.toString()).toContain('>oat-milk-2027</text>');
  expect((await readFile(page, svg, 'image/svg+xml', 800)).says).toBe(says);
  // Words out of a PDF or a table of Word bring along what no file may hold: an SVG with it does not open anywhere.
  await words(page, 'Title').fill('Free\u0002 Wi\u0007-Fi\u000bfor\u0000 guests\uffff');
  await expect(pic(page).locator('text').first()).toHaveText('Free Wi-Fi');
  expect((await readFile(page, (await save(page)).data, 'image/svg+xml', 800)).says).toBe(says);
  // The password is on the card and in the code, and in nothing that is kept.
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).toContain('"size":"a5"');
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, document.cookie]))).not.toContain('oat-milk');
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr card: as many as fit go on the paper that is in the printer', () => {
  const on = (id: string, paper: 'a4' | 'letter' | 'own', many = true) => { const { w, h } = CARDS.find((c) => c.id === id)!; return sheetOf({ w, h }, paper, { many, label: id === 'label' }); };
  const count = (s: ReturnType<typeof sheetOf>) => s.cols * s.rows;
  expect(['label', 'a6', 'a5', 'a4', 'square'].map((id) => count(on(id, 'a4')))).toEqual([20, 4, 2, 1, 6]);
  expect(['label', 'a6', 'a5', 'letter', 'square'].map((id) => count(on(id, 'letter')))).toEqual([20, 4, 2, 1, 4]);
  for (const { id, w, h } of CARDS) for (const paper of ['a4', 'letter', 'own'] as const) for (const many of [true, false]) {
    const s = on(id, paper, many), same = PAPERS.some((p) => p.id === paper && p.w === w && p.h === h), what = `${id} on ${paper}, ${many ? 'many' : 'one'}`;
    expect(s.card.w / s.card.h, what).toBeCloseTo(w / h, 6);
    expect(count(s) === 1 || many, what).toBe(true);
    // A label is as large as it says. Paper of its own, or as large as the card, is filled; any other keeps a white edge.
    if (id === 'label') expect(s.card.w, what).toBe(40);
    if (paper === 'own' || same) { expect([s.w, s.h, s.card.x, s.card.y], what).toEqual([w, h, 0, 0]); continue; }
    const edges = [s.card.x, s.card.y, s.w - s.card.x - s.step.w * (s.cols - 1) - s.card.w, s.h - s.card.y - s.step.h * (s.rows - 1) - s.card.h];
    for (const e of edges) expect(e, what).toBeGreaterThan(4.49);
    expect(edges[0], what).toBeCloseTo(edges[2], 6);
    expect(edges[1], what).toBeCloseTo(edges[3], 6);
    if (s.cols > 1) expect(s.step.w - s.card.w, what).toBeGreaterThan(2.99);
    if (s.rows > 1) expect(s.step.h - s.card.h, what).toBeGreaterThan(2.99);
  }
});

test('qr card: the printer gets the cards and nothing else, as large as they say', async ({ page, browserName }) => {
  await page.addInitScript(() => { const w = window as unknown as { asked: number }; w.asked = 0; window.print = () => { w.asked++; }; });
  await open(page, { words: { link: 'example.com/menu' }, ink: '#1D3FD8' });
  const asked = () => page.evaluate(() => (window as unknown as { asked: number }).asked), mm = 96 / 25.4;
  await press(page, 'Paper in the printer', 'A4');
  await expect(page.getByRole('checkbox', { name: 'Fill the page' })).toBeChecked();
  await expect(page.getByText('4 of them, with lines to cut along.')).toBeVisible();
  await expect(page.getByText(/^Each is 96 × 135 mm\./)).toBeVisible();
  await page.getByRole('button', { name: 'Print', exact: true }).click();
  await expect.poll(asked).toBe(1);
  // On the screen nothing changes.
  await expect(page.locator('#print')).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  const sheet = await page.evaluate(() => {
    const seen = [...document.body.children].filter((e) => getComputedStyle(e).display !== 'none' && !['SCRIPT', 'STYLE'].includes(e.tagName)).map((e) => e.id || e.tagName), b = document.querySelector('#print > div > svg')!.getBoundingClientRect();
    return { seen, at: [b.left, b.top], size: [b.width, b.height], cards: document.querySelectorAll('#print use').length, titles: [...document.querySelectorAll('#print symbol text')].map((t) => t.textContent) };
  });
  expect(sheet.seen).toEqual(['print']);
  expect(sheet.at).toEqual([0, 0]);
  expect(sheet.size[0]).toBeCloseTo(210 * mm, 0);
  expect(sheet.size[1]).toBeCloseTo(297 * mm, 0);
  expect(sheet.cards).toBe(4);
  expect(sheet.titles[0]).toBe('Scan me');
  await page.emulateMedia({ media: null });
  if (browserName === 'chromium') {
    // One page, of that size, also without "Background graphics", which is off until somebody finds it.
    const pdf = async () => { const s = (await page.pdf({ preferCSSPageSize: true, printBackground: false })).toString('latin1'); return { pages: s.match(/\/Type\s*\/Page\b/g)?.length, size: /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(s)?.slice(1).map((v) => Math.round((Number(v) / 72) * 25.4)) }; };
    expect(await pdf()).toEqual({ pages: 1, size: [210, 297] });
    await press(page, 'Paper in the printer', 'As large as the card');
    await expect(page.getByText(/^105 × 148 mm on paper\./)).toBeVisible();
    await page.getByRole('button', { name: 'Print', exact: true }).click();
    await expect.poll(asked).toBe(2);
    expect(await pdf()).toEqual({ pages: 1, size: [105, 148] });
  }
  // Back on the page, it is this page again that would be printed.
  await page.getByRole('heading', { name: 'Card', exact: true }).click();
  await expect(page.locator('#print')).toHaveCount(0);
  // In inches where paper is.
  await press(page, 'Paper in the printer', 'US Letter');
  await expect(page.getByText(/^Each is 3\.7 × 5\.1 in\. The code is \d\.\d in wide, for phones up to \d\.\d ft away\./)).toBeVisible();
  await page.getByRole('checkbox', { name: 'Fill the page' }).uncheck();
  await expect(page.getByText(/^4\.1 × 5\.8 in on paper\./)).toBeVisible();
  // Without anything in the code there is nothing to print.
  await field(page, 'Link').fill('');
  await page.getByRole('button', { name: 'Print', exact: true }).click();
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: 'Type the link that the code opens.' })).toBeVisible();
  await press(page, 'Size of the card', 'Slide');
  await expect(page.getByRole('button', { name: 'Print', exact: true })).toHaveCount(0);
});

// To a page IFRAME is an iframe, and a note ends sooner than in a file, so that what stands in it is a part of the page. An
// SVG knows none of that, and nor did what cleans one: read as a page on its way to the printer, such a logo ran a script here.
test('qr card: a web page hidden in a logo does nothing, on paper or where its file is put into a page', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { asked: number }; w.asked = 0; window.print = () => { w.asked++; }; });
  await open(page, { words: { link: 'example.com/menu' }, sign: 'own' });
  const run = '<script>parent.ran = true</script>', away = '<meta http-equiv="refresh" content="0;url=/robots.txt">', live = `<iframe srcdoc="${run}"></iframe>${away}`, box = '<rect width="100" height="100" fill="#3B5BFF"/>';
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><desc><IFRAME srcdoc="${run.replaceAll('<', '&lt;')}"/>${away.replace('meta', 'META').replace('>', '/>')}`
    + `<title><!-- </title>${live} --></title><XMP><!-- </XMP>${live} --></XMP><?note >${live}?></desc><!--> ${live} --><style>rect{mask-image:\\75rl(https://example.com/seen.png)}</style><P><Base href="https://example.com/"/></P><SCRIPT>window.ran = true</SCRIPT><a><set attributeName="href" to="javascript:window.ran = true"/>${box}</a></svg>`;
  await page.getByLabel('Logo to use').setInputFiles({ name: 'mark.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(logo) });
  await expect(pic(page).locator('image')).toHaveCount(1);
  await page.getByRole('button', { name: 'Print', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1);
  // The picture is there, once, and nothing else.
  await expect(page.locator('#print rect[fill="#3B5BFF"]')).toHaveCount(1);
  const parts = 'iframe, meta, base, script, set, desc';
  await expect(page.locator('#print').locator(parts)).toHaveCount(0);
  await press(page, 'Format', 'SVG');
  const file = (await save(page)).data.toString(), other = await page.context().newPage();
  expect(file).not.toContain('example.com/seen');
  await other.setContent(`<!doctype html><title>A page of somebody's own</title><body>${file}</body>`);
  await expect(other.locator('rect[fill="#3B5BFF"]')).toHaveCount(1);
  await expect(other.locator('body').locator(parts)).toHaveCount(0);
  for (const where of [page, other]) expect(await where.evaluate(() => (window as unknown as { ran?: boolean }).ran)).toBeUndefined();
});

test('qr card: settings from outside are looked at', () => {
  const now = { ...DEFAULTS, card: CARD };
  expect(isSettings(DEFAULTS)).toBe(true);
  expect(isSettings(now)).toBe(true);
  expect(isSettings({ ...DEFAULTS, card: { ...CARD, title: '', text: 'x' } })).toBe(true);
  for (const wrong of [null, 'a6', {}, { ...CARD, size: 'a0' }, { ...CARD, paint: 'url(x)' }, { ...CARD, plain: 1 }, { ...CARD, title: 5 }, { ...CARD, text: 'x'.repeat(401) }]) expect(isSettings({ ...DEFAULTS, card: wrong }), JSON.stringify(wrong)?.slice(0, 60)).toBe(false);
});

test('qr card: passes axe in both themes and fits a phone', async ({ page }) => {
  const off: string[] = [];
  await open(page, { kind: 'wifi', words: { network: 'Cafe guests' }, lock: 'nopass' });
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const v of (await axe(page)).violations) off.push(`${scheme}: ${v.id} ${v.nodes[0].target}`);
  }
  await page.setViewportSize({ width: 375, height: 740 });
  await press(page, 'Panels', 'Card');
  for (const v of (await axe(page)).violations) off.push(`phone: ${v.id} ${v.nodes[0].target}`);
  for (const size of CARDS) {
    await press(page, 'Size of the card', size.label);
    const [card, room] = [(await pic(page).boundingBox())!, (await page.getByRole('main').boundingBox())!];
    expect(card.x >= room.x && card.x + card.width <= room.x + room.width + 0.5 && card.y >= room.y && card.y + card.height <= room.y + room.height + 0.5, `${size.label}: ${JSON.stringify([card, room])}`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), size.label).toBe(375);
  }
  // Another panel and back: what was chosen for the printer is still chosen.
  await press(page, 'Size of the card', 'A6 card');
  await press(page, 'Paper in the printer', 'US Letter');
  await press(page, 'Panels', 'Export');
  await expect(page.getByText(/^2480 pixels wide, 600 for each inch of paper\./)).toBeVisible();
  await press(page, 'Panels', 'Card');
  await expect(page.getByRole('group', { name: 'Paper in the printer' }).getByRole('button', { name: 'US Letter' })).toHaveAttribute('aria-pressed', 'true');
  expect(off).toEqual([]);
});
