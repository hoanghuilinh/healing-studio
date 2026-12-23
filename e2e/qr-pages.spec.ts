import { expect, test, type Page } from '@playwright/test';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { holdScripts } from './hold';
import { readFile } from './read-qr';
import { settled } from './settled';
import { unzip } from './unzip';
import { QR_PAGES, qrPageBySlug } from '../src/data/qr-pages';
import { SAMPLE_PASSWORD, STARTS } from '../src/data/qr-starts';
import { printed } from '../src/tools/qr-code/check';
import { DRAFT_KEY } from '../src/tools/qr-code/draft';
import { drawingOf, sideOf } from '../src/tools/qr-code/drawing';
import { encode } from '../src/tools/qr-code/encode';
import { WIDTHS } from '../src/tools/qr-code/letters';
import { LOOKS } from '../src/tools/qr-code/looks';
import { CARDS, DEFAULTS, type Settings } from '../src/tools/qr-code/settings';
import { said } from '../src/tools/qr-code/words';

// The pages under /tools/qr-code: each makes one kind of code right there. Another program reads what they give,
// the tool goes on from it, and the numbers in their words are so.

const at = (slug: string) => `/tools/qr-code/${slug}`;
const maker = (page: Page) => page.locator('main .bg-card').first();
const stage = (page: Page) => maker(page).getByRole('img').first();
/** Opens a page and waits until its maker listens: that part comes in a file of its own. */
async function open(page: Page, slug: string) {
  await settled(page);
  await page.goto(at(slug));
  await page.waitForFunction(() => Object.keys(document.querySelector('main .bg-card :is(input, textarea)') ?? {}).some((k) => k.startsWith('__react')));
}
const press = (page: Page, name: string | RegExp) => maker(page).getByRole('button', { name, exact: true }).click();
const type = (page: Page, label: string, text: string) => maker(page).locator('input, textarea').and(page.getByLabel(label, { exact: true })).fill(text);
async function save(page: Page, name: string | RegExp) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), press(page, name)]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
const kept = (page: Page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, document.cookie]));

test('qr pages: another program reads what each of them makes, and the tool goes on from it', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = pageErrors(page), refused = refusals(page);
  const steps: { slug: string; make: () => Promise<void>; text: string; says: string; file: string }[] = [
    {
      slug: 'wifi-qr-code', text: 'WIFI:T:WPA;S:Home 5G;P:blue\\;door 7;;', says: 'Joins the Wi-Fi Home 5G', file: 'wi-fi-home-5g-qr-card',
      make: async () => { await type(page, 'Name of the network', 'Home 5G'); await type(page, 'Password', 'blue;door 7'); await press(page, 'Label'); await press(page, 'Cobalt'); },
    },
    {
      slug: 'qr-code-with-logo', text: 'https://example.com/new', says: 'Opens example.com/new', file: 'example-com-new-qr-code',
      make: async () => { await type(page, 'Link', 'example.com/new'); await press(page, 'Star'); await maker(page).getByRole('slider', { name: 'Size', exact: true }).fill('20'); await press(page, 'Forest'); },
    },
    {
      slug: 'vcard-qr-code', says: 'Saves An Le as a contact', file: 'an-le-qr-code',
      text: ['BEGIN:VCARD', 'VERSION:3.0', 'N:Le;An;;;', 'FN:An Le', 'TEL;TYPE=CELL:+84901234567', 'URL:https://example.com/an', 'END:VCARD'].join('\r\n'),
      make: async () => { for (const [label, text] of [['First name', 'An'], ['Last name', 'Le'], ['Phone', '+84 90 123 45 67'], ['Email', ''], ['Company', ''], ['Job title', ''], ['Website', 'example.com/an']]) await type(page, label, text); },
    },
    {
      slug: 'whatsapp-qr-code', text: 'https://wa.me/447700900456?text=Hello%2C%20is%20this%20still%20available%3F', says: 'Opens a WhatsApp chat with +447700900456', file: 'whatsapp-chat-with-447700900456-qr-card',
      make: async () => { await type(page, 'Number with + and country code, or the link of a group', '+44 (0)7700 900456'); await press(page, 'Still available?'); await press(page, 'Square'); },
    },
    {
      slug: 'menu-qr-code', text: 'https://example.com/carta', says: 'Opens example.com/carta', file: 'example-com-carta-qr-card',
      make: async () => { await type(page, 'Link', 'example.com/carta'); await type(page, 'Title', 'La carta'); await type(page, 'Line under it', ''); await press(page, 'A5 sign'); },
    },
    {
      slug: 'google-review-qr-code', text: 'https://g.page/r/CaBcDeFgHiJkEAE/review', says: 'Opens g.page/r/CaBcDeFgHiJkEAE/review', file: 'g-page-r-cabcdefghijkeae-review-qr-card',
      make: async () => { await type(page, 'Link', 'https://g.page/r/CaBcDeFgHiJkEAE/review'); await press(page, 'Grape'); },
    },
    {
      slug: 'event-qr-code', says: 'Puts Quiet night in the calendar', file: 'quiet-night-qr-card',
      text: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'SUMMARY:Quiet night', 'DTSTART:20270814T200000', 'DTEND:20270814T223000', 'LOCATION:Old mill\\, back door', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'),
      make: async () => { await type(page, 'What', 'Quiet night'); await type(page, 'Starts', '2027-08-14T20:00'); await type(page, 'Ends', '2027-08-14T22:30'); await type(page, 'Where', 'Old mill, back door'); },
    },
  ];
  expect(steps.map((s) => s.slug).concat('bulk-qr-code-generator')).toEqual(QR_PAGES.map((p) => p.slug));
  for (const { slug, make, text, says, file } of steps) {
    await open(page, slug);
    await make();
    const name = `${file.endsWith('card') ? 'Card with a QR code' : slug === 'qr-code-with-logo' ? 'QR code with a sign in the middle' : 'QR code'}. ${says}`;
    await expect(stage(page)).toHaveAccessibleName(name);
    await expect(maker(page).getByText('Easy to scan', { exact: true })).toBeVisible();
    for (const format of ['PNG', 'SVG'] as const) {
      const { name, data } = await save(page, `Download ${format}`);
      expect(name).toBe(`${file}.${format.toLowerCase()}`);
      expect((await readFile(page, data, format === 'PNG' ? 'image/png' : 'image/svg+xml', 800)).says, `${slug}, ${format}`).toBe(text);
      if (format === 'SVG') expect(data.toString()).toContain(`<title>QR code. ${says}</title>`);
    }
    // The same in the tool: the code with its words, colors and card.
    const drawn = () => stage(page).evaluate((el) => el.querySelector('svg')!.outerHTML);
    const mine = await drawn();
    await settled(page);
    await page.getByRole('link', { name: 'Go on in the full tool' }).click();
    const theirs = page.getByRole('main').getByRole('img', { name: `${file.endsWith('card') ? 'Card with a QR code' : 'QR code'}. ${says}` });
    await expect(theirs, slug).toBeVisible();
    await expect.poll(() => theirs.evaluate((el) => el.querySelector('svg')!.outerHTML), { message: slug }).toBe(mine);
  }
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr pages: a password and a logo reach the tool, and nothing of them is kept', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, 'wifi-qr-code');
  // On the card in letters, for people who type.
  await expect(stage(page).locator('text').filter({ hasText: SAMPLE_PASSWORD })).toHaveCount(1);
  await type(page, 'Password', 'only-for-guests');
  await expect(stage(page).locator('text').filter({ hasText: 'only-for-guests' })).toHaveCount(1);
  expect(await kept(page)).not.toContain('only-for');
  const link = page.getByRole('link', { name: 'Go on in the full tool' });
  expect(await link.getAttribute('href')).not.toContain(Buffer.from('only-for').toString('base64').slice(0, 8));
  // In another tab nothing would take it out of the storage again, so it does not go there.
  await link.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault(), { once: true }));
  await link.click({ modifiers: ['ControlOrMeta'] });
  expect(await kept(page)).not.toContain('only-for');
  await link.click();
  const field = page.getByRole('complementary', { name: 'Content' }).getByLabel('Password', { exact: true });
  await expect(field).toHaveValue('only-for-guests');
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY)).toContain('Cafe guests');
  expect(await kept(page)).not.toContain('only-for');
  await page.reload();
  await expect(field).toHaveValue('');

  const logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><rect width="20" height="10" fill="#0E7490"/></svg>', photo = 'public/tools/sample-desktop.webp';
  for (const file of [{ name: 'mark.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(logo) }, photo]) {
    await open(page, 'qr-code-with-logo');
    await maker(page).locator('input[type=file]').setInputFiles(file);
    await expect(stage(page)).toHaveAccessibleName('QR code with your logo in the middle. Opens healingstudio.vercel.app');
    const { data } = await save(page, 'Download PNG');
    expect((await readFile(page, data, 'image/png', 800)).says).toBe('https://healingstudio.vercel.app');
    expect(await kept(page)).not.toMatch(/0E7490|sample-desktop|mark\./);
    await settled(page);
    await link.click();
    await expect(page.getByRole('main').getByRole('img', { name: /QR code/ }).locator('image')).toHaveCount(1);
    await expect(page.getByRole('group', { name: 'In the middle' }).getByRole('button', { name: 'Your logo' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('gs-')))).toEqual([]);
    expect(await kept(page)).not.toMatch(/0E7490|sample-desktop|mark\./);
  }
  // Something that is no picture says so, next to the button.
  await open(page, 'qr-code-with-logo');
  await maker(page).locator('input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') });
  await expect(maker(page).getByRole('alert')).toBeVisible();
  expect(errors).toEqual([]);
});

test('qr pages: a list becomes a ZIP with a file for each line, and pages of labels', async ({ page, browserName }) => {
  test.setTimeout(150_000);
  await page.addInitScript(() => { const w = window as unknown as { asked: number }; w.asked = 0; window.print = () => { w.asked++; }; });
  const errors = pageErrors(page), list = maker(page).getByLabel('One on each line: a link, or a name and a link'), codes = maker(page).getByRole('list', { name: 'The first codes' }).getByRole('listitem');
  await open(page, 'bulk-qr-code-generator');
  await expect(maker(page).getByText('And 6 more: 12 codes, on 1 page of labels.')).toBeVisible();
  await expect(codes).toHaveCount(6);
  await list.fill('Name\tLink\nMai Tran\texample.com/mai\nMai Tran\texample.com/mai-2\n"Quán, tầng 2"\texample.com/quan');
  await expect(maker(page).getByText('The first line names the columns, so it is left out.')).toBeVisible();
  await expect(codes.locator('text')).toHaveText(['Mai Tran', 'Mai Tran', 'Quán, tầng 2']);
  const read = async (data: Buffer, mime = 'image/png') => (await readFile(page, data, mime, 500)).says;
  const { name, data } = await save(page, 'Download 3 codes'), files = unzip(data);
  expect(name).toBe('qr-codes.zip');
  expect([...files.keys()]).toEqual(['mai-tran.png', 'mai-tran-2.png', 'quan-tang-2.png', 'list.csv']);
  expect([await read(files.get('mai-tran.png')!), await read(files.get('mai-tran-2.png')!), await read(files.get('quan-tang-2.png')!)]).toEqual(['https://example.com/mai', 'https://example.com/mai-2', 'https://example.com/quan']);
  expect(files.get('list.csv')!.toString()).toBe('\ufeffName,Content,File\r\nMai Tran,https://example.com/mai,mai-tran.png\r\nMai Tran,https://example.com/mai-2,mai-tran-2.png\r\n"Quán, tầng 2",https://example.com/quan,quan-tang-2.png\r\n');
  await expect(maker(page).getByText('3 codes in qr-codes.zip.')).toBeVisible();
  // Codes by themselves, as many pixels as asked at most, or as SVG.
  await press(page, 'Only the codes');
  await press(page, '512');
  const small = unzip((await save(page, 'Download 3 codes')).data).get('mai-tran.png')!, seen = await readFile(page, small, 'image/png');
  expect([seen.w <= 512, seen.w > 400, seen.says]).toEqual([true, true, 'https://example.com/mai']);
  await press(page, 'SVG');
  expect(await read(unzip((await save(page, 'Download 3 codes')).data).get('quan-tang-2.svg')!, 'image/svg+xml')).toBe('https://example.com/quan');
  // A file of its own, and one that is none.
  const input = maker(page).locator('input[type=file]');
  await input.setInputFiles({ name: 'stock.csv', mimeType: 'text/csv', buffer: Buffer.from('INV-001\r\nINV-002\r\n') });
  await expect(list).toHaveValue('INV-001\r\nINV-002\r\n'.replace(/\r/g, ''));
  await input.setInputFiles({ name: 'stock.xlsx', mimeType: 'application/zip', buffer: Buffer.from('PK\0\0') });
  await expect(maker(page).getByText('This is not a text file. Save the sheet as CSV first.')).toBeVisible();
  // What is too long for a code is named, and the others are made.
  await list.fill(`Short, example.com/a\nLong, https://example.com/${'x'.repeat(3000)}`);
  await expect(maker(page).getByText('Too long for a code', { exact: true })).toBeVisible();
  expect([...unzip((await save(page, 'Download 2 codes')).data).keys()]).toEqual(['short.svg', 'list.csv']);
  await expect(maker(page).getByText('1 code in qr-codes.zip. Too long for a code: Long.')).toBeVisible();

  // Labels: twenty on a page, each with its own name and its own code.
  await press(page, 'Labels with the names');
  await list.fill('Table {1-45}, https://example.com/menu?table={1-45}');
  await expect(maker(page).getByText('And 39 more: 45 codes, on 3 pages of labels.')).toBeVisible();
  await press(page, 'Print the labels');
  await expect.poll(() => page.evaluate(() => (window as unknown as { asked: number }).asked), { timeout: 20_000 }).toBe(1);
  const pages = await page.locator('#print > div').evaluateAll((list) => list.map((d) => [...d.querySelectorAll('text')].map((t) => t.textContent)));
  expect(pages.map((p) => p.length)).toEqual([20, 20, 5]);
  expect(pages.flat()).toEqual(Array.from({ length: 45 }, (_, i) => `Table ${i + 1}`));
  if (browserName === 'chromium') {
    const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: false })).toString('latin1');
    expect(pdf.match(/\/Type\s*\/Page\b/g)?.length).toBe(3);
  }
  const last = await page.locator('#print > div').nth(2).evaluate((d) => new XMLSerializer().serializeToString(d.querySelector('svg svg:nth-of-type(5)')!));
  expect(await read(Buffer.from(last), 'image/svg+xml')).toBe('https://example.com/menu?table=45');
  // Its words are a list again in the tool: the first of them, on a label.
  await maker(page).click({ position: { x: 40, y: 6 } });
  await expect(page.locator('#print')).toHaveCount(0);
  await page.getByRole('link', { name: 'Go on in the full tool' }).click();
  await expect(page.getByRole('main').getByRole('img', { name: 'Card with a QR code. Opens example.com/menu?table=1' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('qr pages: a line says which link of Google opens the review, and which hour other places get', async ({ page, browser, browserName }) => {
  await open(page, 'google-review-qr-code');
  const says = (text: RegExp) => maker(page).getByText(text), place = /^This link opens your place/, other = /^This does not look like the review link/;
  await expect(says(place).or(says(other))).toHaveCount(0);
  for (const [link, hint] of [['https://maps.app.goo.gl/abc', place], ['https://g.page/lotus-studio', place], ['https://www.google.com/maps/place/Lotus', place], ['example.com', other], ['https://search.google.com/local/writereview?placeid=ChIJ', null], ['https://g.page/r/CQ1a2B3c4D5eEAE/review', null]] as const) {
    await type(page, 'Link', link);
    await expect(says(place), link).toHaveCount(hint === place ? 1 : 0);
    await expect(says(other), link).toHaveCount(hint === other ? 1 : 0);
  }
  // Somebody in Hanoi: eight in the evening there is one in the afternoon in Greenwich.
  const far = await browser.newContext({ timezoneId: 'Asia/Ho_Chi_Minh', locale: browserName === 'webkit' ? undefined : 'en-US' }), there = await far.newPage();
  await open(there, 'event-qr-code');
  await type(there, 'Starts', '2027-08-14T20:00');
  await type(there, 'Ends', '2027-08-14T22:30');
  const text = async () => (await readFile(there, (await save(there, 'Download PNG')).data, 'image/png', 1240)).says!;
  expect(await text()).toMatch(/DTSTART:20270814T200000\r\nDTEND:20270814T223000/);
  await maker(there).getByLabel('People scan it in other time zones').check();
  expect(await text()).toMatch(/DTSTART:20270814T130000Z\r\nDTEND:20270814T153000Z/);
  await far.close();
});

test('qr pages: the numbers in their words are so', async ({ page }) => {
  const words = (slug: string, q: string) => qrPageBySlug(slug)!.faq.find((f) => f.q.startsWith(q))!.a;
  const person: Settings = { ...DEFAULTS, ...LOOKS[0].set, kind: 'contact', words: { first: 'Mai', last: 'Tran', tel: STARTS['vcard-qr-code'].words.tel, mail: 'mai@example.com' } }, code = drawingOf(said(person, '').text, person)!, cm = printed(code, person, 0.15);
  expect(words('vcard-qr-code', 'How large')).toContain(`${cm} cm, or ${(cm / 2.54).toFixed(1)} in, reads at once, and ${Math.ceil(sideOf(code, person) * 0.4) / 10} cm is the least`);
  expect(words('vcard-qr-code', 'Can I add my photo')).toContain('2,953 bytes');
  expect([encode('x'.repeat(2953), 'L')?.version, encode('x'.repeat(2954), 'L')]).toEqual([40, null]);
  // What the page says of its sizes is what the maker says once they are chosen.
  for (const slug of ['wifi-qr-code', 'menu-qr-code']) {
    await open(page, slug);
    const line = /The code is [\d.]+ cm wide, for phones up to [\d.]+ m away\./, sizes = page.locator('[data-size]');
    expect(await sizes.count()).toBe(4);
    for (let i = 0; i < 4; i++) {
      const id = await sizes.nth(i).getAttribute('data-size'), theirs = line.exec(await sizes.nth(i).innerText())![0];
      await maker(page).getByRole('group', { name: 'Size' }).getByRole('button', { name: CARDS.find((c) => c.id === id)!.label, exact: true }).click();
      await maker(page).getByRole('group', { name: 'Paper in the printer' }).getByRole('button', { name: id === 'a4' ? 'A4' : 'As large as the card', exact: true }).click();
      await expect(maker(page).getByText(line), `${slug}, ${id}`).toContainText(theirs);
    }
  }
  await open(page, 'qr-code-with-logo');
  await expect(page.getByRole('columnheader', { name: `Squares across for a link of ${'https://healingstudio.vercel.app'.length} letters` })).toBeVisible();
});

test('qr pages: a card stands in the page as it does once its font can be measured', async ({ page }) => {
  test.setTimeout(120_000);
  const off: string[] = [];
  /** Where its words stand, for each hundredth of its width. */
  const layout = () => stage(page).evaluate((el) => {
    const svg = el.querySelector('svg')!, all = svg.getBoundingClientRect(), at = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left - all.left, b.top - all.top, b.width, b.height].map((v) => (v / all.width) * 100); };
    return { size: [all.width, all.height], words: [...svg.querySelectorAll('text')].map((t) => ({ text: t.textContent, at: at(t) })), code: at(svg.querySelectorAll(':scope > path')[1]) };
  });
  for (const slug of ['wifi-qr-code', 'whatsapp-qr-code', 'menu-qr-code', 'google-review-qr-code', 'event-qr-code']) {
    await settled(page);
    const go = await holdScripts(page);
    await page.goto(at(slug), { waitUntil: 'commit' });
    await expect(page.getByRole('contentinfo')).toBeAttached();
    await page.evaluate(async () => { await Promise.all([400, 600].map((weight) => document.fonts.load(`${weight} 20px ${getComputedStyle(document.body).fontFamily.split(',')[0]}`))); });
    const first = await layout();
    go();
    await expect(stage(page).locator('svg[font-family], svg [font-family]').first()).not.toHaveAttribute('font-family', /inherit/);
    const then = await layout();
    expect(then.size, slug).toEqual(first.size);
    if (JSON.stringify(first.words.map((w) => w.text)) !== JSON.stringify(then.words.map((w) => w.text))) off.push(`${slug}: ${first.words.map((w) => w.text).join(' | ')} and then ${then.words.map((w) => w.text).join(' | ')}`);
    else for (const [i, w] of [...first.words, { text: 'the code', at: first.code }].entries()) { const now = then.words[i]?.at ?? then.code, by = Math.max(...w.at.map((v, k) => Math.abs(v - now[k]))); if (by > 1.5) off.push(`${slug}: ${w.text} moves by ${by.toFixed(1)}%`); }
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
  expect(off).toEqual([]);
  // The widths it goes by, letter for letter.
  const measured = await page.evaluate(() => {
    const g = document.createElement('canvas').getContext('2d')!, family = getComputedStyle(document.body).fontFamily;
    return Object.fromEntries([400, 600].map((weight) => { g.font = `${weight} 1000px ${family}`; return [weight, Array.from({ length: 95 }, (_, i) => g.measureText(String.fromCharCode(32 + i)).width / 10)]; }));
  });
  for (const weight of [400, 600] as const) measured[weight].forEach((w, i) => { const said = Number(WIDTHS[weight].slice(2 * i, 2 * i + 2)); if (Math.abs(said - Math.min(99, w)) > 1) off.push(`"${String.fromCharCode(32 + i)}" at ${weight}: ${w}, not ${said}`); });
  expect(off).toEqual([]);
});

test('qr pages: fit a small phone, and axe finds nothing on any of them, light or dark', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'axe reads the same page in every browser');
  test.slow();
  for (const { slug } of QR_PAGES) for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize(colorScheme === 'light' ? { width: 320, height: 640 } : { width: 1280, height: 900 });
    await open(page, slug);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), slug).toBeLessThanOrEqual(0);
    expect((await axe(page)).violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' '))]), `${slug}, ${colorScheme}`).toEqual([]);
  }
});
