import { expect, test, type Page } from '@playwright/test';
import { live } from './live';

// Code that stands on a page among words: a button beside each piece, and what it copies.

/** Writes down what is copied, in every browser alike. `no`: the browser refuses. */
const clipboard = (page: Page, no = false) => page.addInitScript((no) => {
  const all: string[] = [];
  Object.assign(window, { copied: all });
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { if (no) throw new DOMException('no', 'NotAllowedError'); all.push(text); } } });
}, no);
const copied = (page: Page) => page.evaluate(() => (window as unknown as { copied: string[] }).copied);

test('every piece of code has a button to copy it, and none is cut short', async ({ page, request, browserName }) => {
  test.skip(browserName !== 'chromium', 'The same HTML for all');
  const paths = [...(await (await request.get('/sitemap.xml')).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((p) => p.split('/').length > 3);
  await page.goto('/robots.txt');
  const all = await page.evaluate(async (paths) => (await Promise.all(paths.map(async (path) => {
    const doc = new DOMParser().parseFromString(await (await fetch(path)).text(), 'text/html');
    // What a maker writes has its button above it.
    return [...doc.querySelectorAll('main pre')].filter((pre) => !pre.hasAttribute('data-code')).map((pre) => ({ path, label: pre.getAttribute('aria-label') ?? '', code: pre.textContent!, button: pre.parentElement!.querySelector('button')?.getAttribute('aria-label') ?? '' }));
  }))).flat(), paths);
  expect(all.length).toBeGreaterThan(150);
  // Lists and a sketch are not to be copied. What a page makes of somebody's own file or color has buttons above it.
  const plain = ['The files in the ZIP', 'The table in the ZIP', 'The white inside: the code', 'Your CSS in px', 'Your CSS in rem'], files = all.filter((p) => p.path.startsWith('/tools/design-kit/')).map((p) => p.label);
  expect(all.filter((p) => !p.button.startsWith('Copy the code: ')).map((p) => p.label).sort()).toEqual([...plain, ...files].sort());
  // "…" stands where people write words of their own, and nowhere else.
  expect(all.filter((p) => p.button && p.code.replace(/alt="…"|>…</g, '').includes('…')).map((p) => `${p.path} ${p.label}`)).toEqual([]);
});

test('one press copies the code as it stands there, and says so for a moment', async ({ page }) => {
  await clipboard(page);
  for (const [path, name] of [['/tools/css-gradient/animated-gradient', 'A moving gradient for a large area'], ['/tools/shape/section-divider', ''], ['/tools/pattern/dot-pattern', 'CSS for this '], ['/tools/shadow/card-shadow', 'CSS for this card shadow']] as const) {
    await page.goto(path);
    await live(page, 'button[aria-label^="Copy the code"]');
    const button = page.getByRole('button', { name: `Copy the code: ${name}` }).first(), box = button.locator('xpath=ancestor::div[pre][1]'), code = box.getByRole('region');
    await button.click();
    await expect(box.getByText('Copied', { exact: true })).toBeVisible();
    await expect(page.locator('body > [role=status]')).toHaveText('Copied');
    const text = await code.evaluate((pre) => pre.textContent);
    expect(text!.length).toBeGreaterThan(30);
    expect(await copied(page)).toEqual([text]);
  }
  await expect(page.getByRole('main').getByText('Copied', { exact: true })).toHaveCount(0);
});

test('where the browser refuses, the code is marked and one key is left to press', async ({ page }) => {
  await clipboard(page, true);
  await page.goto('/tools/css-gradient/animated-gradient');
  await live(page, 'button[aria-label^="Copy the code"]');
  const code = page.getByRole('region', { name: 'A moving gradient for a large area' });
  await page.getByRole('button', { name: 'Copy the code: A moving gradient for a large area' }).click();
  await expect(page.getByText('Press Cmd/Ctrl+C')).toBeVisible();
  expect(await page.evaluate(() => getSelection()!.toString().trim())).toBe((await code.evaluate((pre) => pre.textContent!)).trim());
});

test('where scrollbars take room, the button stands beside that of the code', async ({ playwright, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be told to draw them');
  const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }), page = await browser.newPage({ baseURL });
  await page.goto('/tools/color-converter/tailwind-colors');
  const code = page.getByRole('region', { name: 'Tailwind theme in HEX' }), room = await code.evaluate((pre: HTMLElement) => pre.offsetWidth - pre.clientWidth);
  expect(room).toBeGreaterThan(4);
  await expect.poll(async () => { const [a, b] = await Promise.all([code.boundingBox(), page.getByRole('button', { name: 'Copy the code: Tailwind theme in HEX' }).boundingBox()]); return Math.round(a!.x + a!.width - b!.x - b!.width); }).toBe(room + 8);
  await browser.close();
});
