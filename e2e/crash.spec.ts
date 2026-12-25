import { expect, test, type Page } from '@playwright/test';
import { PRESETS } from '../src/tools/easing/easing';
import { defaultDesign } from '../src/state/design';
import { live } from './live';

// A tool that stops with an error. Made here by browser features that fail while the work a person
// has in the tool holds a certain mark: as if that work were what stops the tool.
async function open(page: Page, tool: string, key: string, work: unknown, mark: string) {
  await page.addInitScript(([key, mark, text]) => {
    if (!sessionStorage.getItem('put')) { localStorage.setItem(key, text); sessionStorage.setItem('put', '1'); }
    const check = () => { if (localStorage.getItem(key)?.includes(mark)) throw new Error('Made to fail'); };
    const media = window.matchMedia.bind(window), Observer = window.ResizeObserver;
    window.matchMedia = (q) => { if (q.includes('reduced-motion')) check(); return media(q); };
    window.ResizeObserver = class extends Observer { constructor(f: ResizeObserverCallback) { check(); super(f); } };
  }, [key, mark, JSON.stringify(work)] as const);
  await page.goto(`/tools/${tool}`);
}
const stopped = (page: Page) => page.getByRole('heading', { name: 'This tool stopped working' });

test('easing: a tool that stops says so, and opens as new with the work under Save and share', async ({ page }) => {
  const work = { ...PRESETS[0].set, enter: { ...PRESETS[0].set.enter, ms: 777 } };
  await open(page, 'easing', 'gs-easing-draft-v1', work, '777');
  await expect(stopped(page)).toBeVisible();
  const report = new URL((await page.getByRole('link', { name: 'Report this problem' }).getAttribute('href'))!);
  expect(report.pathname).toBe('/hoanghuilinh/healing-studio/issues/new');
  expect(report.searchParams.get('what')).toContain('/tools/easing stopped with an error:\nError: Made to fail');

  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(stopped(page)).toBeVisible();
  await page.evaluate(() => localStorage.setItem('gs-easing-format-v1', '"tailwind"')); // this may be what stops it
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: 'Save and share' }).click();
  await expect(page.getByRole('list', { name: 'Saved versions' }).getByRole('listitem')).toHaveText([/^Before /]);
  const [kept, format] = await page.evaluate(() => [JSON.parse(localStorage.getItem('gs-easing-saved-v1')!)[0].value, localStorage.getItem('gs-easing-format-v1')]);
  expect([kept, format]).toEqual([work, null]);
});

test('gradient: the design that stops the tool moves to Saved', async ({ page }) => {
  await open(page, 'gradient', 'gs-draft-v1', { ...defaultDesign(), paletteName: 'Marked' }, 'Marked');
  await expect(stopped(page)).toBeVisible();
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: /^Saved/ }).click();
  await expect(page.getByRole('dialog', { name: 'Saved' }).getByText(/^Before /)).toBeVisible();
});

test('what every page has beside its own content may stop, and the page goes on', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('gs-theme', 'dark');
    window.matchMedia = () => { throw new Error('Made to fail'); };
  });
  await page.goto('/tools/color-converter/hex-to-rgb');
  await live(page, 'main input');
  await page.getByRole('main').getByRole('textbox').fill('#C2185B');
  await expect(page.getByRole('main').locator('output')).toHaveText('rgb(194 24 91)');
});

test('when there is no room for the work it stays where it is', async ({ page }) => {
  const work = { ...PRESETS[0].set, enter: { ...PRESETS[0].set.enter, ms: 777 } };
  await open(page, 'easing', 'gs-easing-draft-v1', work, '777');
  await expect(stopped(page)).toBeVisible();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k.includes('saved')) throw new DOMException('Full', 'QuotaExceededError'); set.call(this, k, v); };
  });
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByText(/could not be moved/)).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('gs-easing-draft-v1')!))).toEqual(work);
});
