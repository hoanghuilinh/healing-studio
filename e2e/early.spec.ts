import { expect, test, type Locator } from '@playwright/test';
import { holdScripts } from './hold';
import { PAGES } from '../src/data/examples';

test('what is typed before the script of the page is there counts', async ({ page }) => {
  const go = await holdScripts(page);
  await page.goto('/', { waitUntil: 'commit' });
  const search = page.getByRole('searchbox', { name: 'Find a tool' });
  await search.fill('favicon');
  await expect(page.getByRole('heading', { name: 'Tools found' })).toHaveCount(0);
  go();
  await expect(page.getByRole('heading', { name: 'Tools found' })).toBeVisible();
  await expect(search).toHaveValue('favicon');
});

test('a color typed into a conversion page before its script is there is converted', async ({ page }) => {
  const go = await holdScripts(page);
  await page.goto('/tools/color-converter/hex-to-rgb', { waitUntil: 'commit' });
  const main = page.getByRole('main'), field = main.getByRole('textbox');
  await field.fill('#C2185B');
  await expect(main.locator('output')).toHaveText('rgb(244 63 94)');
  go();
  await expect(main.locator('output')).toHaveText('rgb(194 24 91)');
  await expect(field).toHaveValue('#C2185B');
});

test('words and a color typed into a gradient page before its script is there are in the gradient', async ({ page }) => {
  const go = await holdScripts(page);
  await page.goto('/tools/css-gradient/gradient-text', { waitUntil: 'commit' });
  const main = page.getByRole('main'), words = main.getByRole('textbox', { name: 'Your words' }), code = main.getByRole('region', { name: 'CSS code' });
  await words.fill('Nine lives');
  await main.getByRole('textbox', { name: 'First color, in any format' }).fill('teal');
  await expect(main.getByText('Nine lives', { exact: true })).toHaveCount(0);
  go();
  await expect(main.getByText('Nine lives', { exact: true })).toHaveCount(2); // on a light page and on a dark one
  await expect(code).toContainText('#008080');
  await expect(words).toHaveValue('Nine lives');
});

/** What somebody might type into a field, by what it is for: another value than the one in it, and none twice. */
const typed = (el: HTMLInputElement, i: number): string => {
  const label = el.getAttribute('aria-label') ?? el.labels?.[0]?.textContent ?? '';
  if (el.tagName === 'TEXTAREA') return /CSS|file/.test(label) ? `a { color: #12345${i}; font-size: 2${i}px }` : `Hello, table ${i}`;
  if (el.type === 'datetime-local') return `2027-06-0${i + 1}T19:30`;
  if (el.type === 'range') return String(Number(el.value) + Number(el.step) <= Number(el.max) ? Number(el.value) + Number(el.step) : Number(el.value) - Number(el.step));
  if (el.getAttribute('role') === 'spinbutton') { const now = Number(el.value); return String(now + 1 <= Number(el.getAttribute('aria-valuemax')) ? now + 1 : now - 1); }
  if (/color|format/i.test(label)) return `#A1B2C${i}`;
  return /^(Link|Website)$/.test(label) ? `example.com/${i}` : /number/i.test(label) ? '+44 7700 900124' : `Try ${i}`;
};
/** Two fields for one thing, where the last one counts: on these pages the second is left alone. */
const TWICE = /\/type-scale\/(px-to-rem|rem-to-px|px-to-em|pt-to-px|letter-spacing-calculator|line-height-calculator)$/;

test('whatever is typed into the fields of a page before its script is there counts, all of it', async ({ page, request, browserName }) => {
  test.skip(browserName !== 'chromium', 'Nothing in it depends on the browser.');
  test.setTimeout(240_000);
  const off: string[] = [];
  let pages = 0;
  for (const [tool, list] of Object.entries(PAGES)) for (const { slug } of list) {
    const path = `/tools/${tool}/${slug}`, html = await (await request.get(path)).text();
    if (!/<main[\s\S]*(<textarea|<input (?![^>]*type="(checkbox|file|color|radio)"))[\s\S]*<\/main>/.test(html)) continue;
    pages++;
    const go = await holdScripts(page);
    await page.goto(path, { waitUntil: 'commit' });
    await expect(page.getByRole('contentinfo')).toBeAttached();
    const fields = page.getByRole('main').locator('textarea, input:not([type=checkbox], [type=file], [type=color], [type=radio])'), said: string[] = [];
    for (let i = 0; i < await fields.count(); i++) {
      const field = fields.nth(i);
      said.push(i === 1 && TWICE.test(path) ? '' : await field.evaluate(typed, i));
      if (said[i]) await field.fill(said[i]);
    }
    go();
    // What the field shows and what the page knows of it are two things: React has the second.
    const known = () => fields.evaluateAll((list) => list.map((el) => { const key = Object.keys(el).find((k) => k.startsWith('__reactProps')); return key ? String((el as unknown as Record<string, { value: unknown }>)[key].value) : 'asleep'; }));
    await expect.poll(async () => (await known()).includes('asleep')).toBe(false);
    await page.waitForTimeout(100);
    // It is handed over a moment after the page has come to life: a busy computer takes longer than that.
    const lost = async () => { const now = await known(); return said.flatMap((text, i) => (text && now[i] !== text ? [`${path}, field ${i + 1}: ${now[i]}, not ${text}`] : [])); };
    let wrong = await lost();
    for (const start = Date.now(); wrong.length && Date.now() - start < 5000; wrong = await lost()) await page.waitForTimeout(50);
    off.push(...wrong);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
  expect(off).toEqual([]);
  expect(pages).toBeGreaterThan(50);
});

/** Things to tick, to choose from and to pick a color with. Not what stops the samples of a page: CSS does that by itself. */
const CHOICES = 'select, input:is([type=checkbox], [type=color]):not([data-pause])';
/** Another choice than the one there is. */
async function choose(field: Locator, i: number) {
  const kind = await field.evaluate((e) => (e as HTMLInputElement).type);
  if (kind === 'checkbox') { await field.setChecked(!await field.isChecked()); return; }
  if (kind === 'color') { await field.fill(`#a1b2c${i}`); return; }
  await field.selectOption({ index: await field.evaluate((e: HTMLSelectElement) => (e.selectedIndex + 1) % e.options.length) });
}
/** What a field shows, and what the page knows of it. */
const both = (e: Element) => {
  const field = e as HTMLInputElement, key = Object.keys(field).find((k) => k.startsWith('__reactProps')), props = key && (field as unknown as Record<string, { value?: unknown; checked?: unknown }>)[key];
  return field.type === 'checkbox' ? [String(field.checked), props ? String(props.checked) : 'asleep'] : [field.value, props ? String(props.value) : 'asleep'];
};

test('whatever is ticked, chosen or picked on a page before its script is there counts, all of it', async ({ page, request, browserName }) => {
  test.skip(browserName !== 'chromium', 'Nothing in it depends on the browser.');
  test.setTimeout(240_000);
  const off: string[] = [];
  let pages = 0;
  for (const [tool, list] of Object.entries(PAGES)) for (const { slug } of list) {
    const path = `/tools/${tool}/${slug}`, html = await (await request.get(path)).text();
    if (!/<main[\s\S]*(<select|<input (?![^>]*data-pause)[^>]*type="(checkbox|color)")[\s\S]*<\/main>/.test(html)) continue;
    pages++;
    const go = await holdScripts(page);
    await page.goto(path, { waitUntil: 'commit' });
    await expect(page.getByRole('contentinfo')).toBeAttached();
    const fields = page.getByRole('main').locator(CHOICES), count = await fields.count(), all = await fields.elementHandles();
    for (let i = 0; i < count; i++) await choose(fields.nth(i), i);
    const said = await Promise.all(all.map(async (field) => (await field.evaluate(both))[0]));
    go();
    // A choice may take another one off the page.
    const now = () => Promise.all(all.map((field, i) => field.evaluate((e) => e.isConnected).then(async (there) => (there ? (await field.evaluate(both)).join() : `${said[i]},${said[i]}`))));
    await expect.poll(now, path).toEqual(said.map((one) => `${one},${one}`)).catch(async () => { off.push(`${path}: ${(await now()).join(' ')}, not ${said.join(' ')}`); });
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
  expect(off).toEqual([]);
  expect(pages).toBeGreaterThan(20);
});

test('a page that the browser loads anew is what its fields say', async ({ page, browserName }) => {
  // Firefox puts old values back into the fields when a page is loaded anew, Chrome when it goes back to a page it has not kept.
  // They came back in a part of the fields, and the page went on without them. Now all of it is new. WebKit still fills in what
  // was chosen from a list, and the page takes that over.
  for (const path of ['/tools/css-gradient/tailwind-gradient', '/tools/css-gradient/gradient-border', '/tools/qr-code/colored-qr-code', '/tools/shape/slanted-section', '/tools/type-scale/line-height-calculator']) {
    await page.goto(path);
    const fields = page.getByRole('main').locator(`${CHOICES}, input[type=range]`), now = () => fields.evaluateAll((all, read) => all.map((e) => (new Function(`return ${read}`)() as (e: Element) => string[])(e)), both.toString());
    await expect.poll(async () => (await now()).flat().includes('asleep'), path).toBe(false);
    const first = await now(), choices = page.getByRole('main').locator(CHOICES);
    for (let i = 0; i < await choices.count(); i++) await choose(choices.nth(i), i);
    expect(await now(), path).not.toEqual(first);
    if (browserName === 'firefox') await page.reload(); else { await page.goto('/robots.txt'); await page.goBack(); }
    if (browserName === 'webkit') await expect.poll(async () => (await now()).filter(([shown, known]) => shown !== known), path).toEqual([]);
    else await expect.poll(now, path).toEqual(first);
  }
});

test('no letter is lost when a picture gets ready at the very moment it comes in', async ({ page }) => {
  // WebKit without the listener to `beforeinput` in src/lib/early-script.ts: about ten of the 120 letters were gone.
  await page.goto('/tools/logo-intro');
  const title = page.getByRole('textbox', { name: 'Title', exact: true });
  await title.fill('');
  // One picture after the other that takes a while to draw; each one that is ready changes something in the tool.
  await page.evaluate(async () => {
    const chips = ['MP4', 'WebM'].map((name) => [...document.querySelectorAll('button')].find((b) => b.textContent === name)!);
    const heavy = () => `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768">${Array.from({ length: 1500 }, (_, i) => `<path d="M${i} 9L700 ${Math.random() * 700}" stroke="red"/>`).join('')}</svg>`;
    const next = async (i: number) => {
      const picture = new Image(), url = URL.createObjectURL(new Blob([heavy()], { type: 'image/svg+xml' }));
      picture.src = url;
      await picture.decode();
      chips[i % 2].click();
      URL.revokeObjectURL(url);
    };
    await next(0);
    (async () => { for (let i = 1; i < 2000; i++) await next(i); })();
  });
  for (let i = 0; i < 12; i++) {
    await Promise.all(Array.from({ length: 10 }, () => page.keyboard.insertText('a')));
    await page.waitForTimeout(15 + i);
  }
  await expect(title).toHaveValue('a'.repeat(120));
});
