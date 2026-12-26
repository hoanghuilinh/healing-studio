import { expect, test, type Page } from '@playwright/test';
import { TOOLS } from '../src/data/tools';
import { live } from './live';
import { settled } from './settled';

// Every tool; /gradients is a list of pages.
const PAGES = TOOLS.map((t) => t.href).filter((h) => h.startsWith('/tools/'));

/** Sliders whose thumb is hidden: Base UI does that when it was measured inside a hidden panel. */
const lost = (page: Page) => page.locator('main input[type=range]').evaluateAll((all) => all.filter((x) => x.closest('aside, section')?.getClientRects().length && getComputedStyle(x).visibility === 'hidden').map((x) => x.getAttribute('aria-label') ?? '?'));
const tabs = (page: Page) => page.getByRole('group', { name: 'Panels' }).getByRole('button');

test('on a phone: every tab of every tool is on the screen and its sliders work', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 375, height: 760 });
  for (const href of PAGES) {
    await settled(page);
    await page.goto(href);
    await expect(tabs(page).first()).toBeVisible();
    const last = await tabs(page).last().boundingBox();
    expect(last!.x + last!.width, href).toBeLessThanOrEqual(375);
    for (let i = 1; i < await tabs(page).count(); i++) {
      await tabs(page).first().click();
      await tabs(page).nth(i).click();
      await expect.poll(() => lost(page), `${href}, tab ${i + 1}`).toEqual([]);
    }
  }
});

test('on a narrow phone: the gradient tool keeps its header on one line and its canvas bar inside', async ({ page }) => {
  for (const width of [320, 360, 375]) {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/tools/gradient');
    const full = page.getByRole('button', { name: 'Full screen preview' });
    await expect(full).toBeVisible();
    const box = (await full.boundingBox())!;
    expect(box.x + box.width, `${width}`).toBeLessThanOrEqual(width - 12);
    expect((await page.getByRole('navigation', { name: 'Main' }).boundingBox())!.y, `${width}`).toBeLessThan(70);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('on a small phone held on its side: the gradient tool has one header line and its canvas bar inside', async ({ page }) => {
  for (const [width, height] of [[568, 320], [667, 375], [740, 360]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/tools/gradient');
    const bar = (await page.getByRole('toolbar', { name: 'Canvas' }).boundingBox())!, full = (await page.getByRole('button', { name: 'Full screen preview' }).boundingBox())!;
    expect(full.x + full.width, `${width}`).toBeLessThanOrEqual(bar.x + bar.width);
    expect(bar.x + bar.width, `${width}`).toBeLessThanOrEqual(width / 2);
    expect((await page.getByRole('banner').boundingBox())!.height, `${width}`).toBeLessThan(70);

    // With a bar of colors under it, too, the picture keeps some height: its name, Undo and Redo stand between the actions.
    await page.goto('/tools/gradient?style=aurora');
    const main = page.getByRole('main'), box = async (name: string | RegExp) => (await main.getByRole('button', { name }).boundingBox())!;
    await expect(main.getByRole('button', { name: 'Export' })).toBeVisible();
    const row = [await box('Share'), (await main.locator('.bar-title').boundingBox())!, await box(/^Undo/), await box(/^Redo/), await box('Export')], middles = row.map((b) => b.y + b.height / 2);
    row.slice(1).forEach((b, i) => expect(b.x, `${width}: ${i + 1} beside the one before`).toBeGreaterThanOrEqual(row[i].x + row[i].width));
    expect(Math.max(...middles) - Math.min(...middles), `${width}: one line`).toBeLessThan(3);
    expect((await main.locator('canvas').first().boundingBox())!.height, `${width}`).toBeGreaterThan(90);
  }
});

test.describe('with a finger', () => {
  // Before the page is made: Playwright's Firefox refuses to be a phone.
  test.skip(({ browserName }) => browserName !== 'chromium', 'WebKit on Linux says that there is no finger');
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 760 } });

  test('text fields have letters of 16px, or an iPhone zooms the page into them', async ({ page }) => {
    test.slow();
    const small = () => page.locator('input:not([type=range], [type=checkbox], [type=radio], [type=file]), textarea').evaluateAll((all) => all.filter((e) => e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.getAttribute('aria-label') ?? e.closest('label')?.textContent ?? e.id));
    for (const path of ['/', ...PAGES, '/tools/color-converter/hex-to-oklch']) {
      await page.goto(path);
      for (let i = 0; i < await tabs(page).count(); i++) { await tabs(page).nth(i).click(); expect(await small(), path).toEqual([]); }
      expect(await small(), path).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(375);
    }
    // In what opens on top as well.
    await page.goto('/tools/shadow');
    await page.getByRole('button', { name: 'Save and share' }).click();
    await expect(page.getByRole('textbox', { name: 'Name of this version' })).toBeVisible();
    expect(await small()).toEqual([]);
    await page.goto('/tools/gradient');
    await tabs(page).filter({ hasText: 'Colors' }).click();
    await page.getByRole('button', { name: /^Edit / }).first().click();
    await expect(page.getByRole('dialog').getByRole('textbox')).toBeVisible();
    expect(await small()).toEqual([]);
  });
});

test('on a phone held on its side: the panel is beside the picture, not under it', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 740, height: 360 });
  for (const href of PAGES) {
    await settled(page);
    await page.goto(href);
    await expect(tabs(page).first()).toBeVisible();
    const canvas = (await page.getByRole('region', { name: 'Canvas', exact: true }).boundingBox())!, tab = (await tabs(page).first().boundingBox())!;
    expect(tab.x, href).toBeGreaterThanOrEqual(canvas.x + canvas.width);
    expect(tab.y, href).toBeLessThan(120);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), href).toBe(740);
  }
});

test('the shimmer samples are shown whole, on a phone and on a tablet', async ({ page }) => {
  await page.goto('/tools/shimmer');
  for (const [width, height] of [[375, 760], [820, 1180], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    for (const name of ['Light mode', 'Dark mode']) {
      const box = await page.getByRole('region', { name, exact: true }).evaluate((s) => { const a = s.getBoundingClientRect(), b = s.firstElementChild!.getBoundingClientRect(); return [b.top - a.top, a.bottom - b.bottom, a.right - b.right]; });
      expect(Math.min(...box), `${name}, ${width}`).toBeGreaterThanOrEqual(12);
    }
  }
});

test('on the narrowest three-column screen, the gradient tool has its header on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto('/tools/gradient');
  await expect(page.getByRole('banner').getByRole('button', { name: /^Export/ })).toBeVisible();
  expect((await page.getByRole('banner').boundingBox())!.height).toBeLessThan(70);
});

test('on a phone, Tab never lands on a control behind the tabs or the actions', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari leaves buttons out of the Tab order by default');
  test.slow();
  for (const [width, height] of [[375, 760], [740, 360]]) for (const tool of ['app-icon', 'design-kit', 'gradient', 'mockup', 'color-scale']) {
    await page.setViewportSize({ width, height });
    await page.goto(`/tools/${tool}`);
    await tabs(page).first().focus();
    const covered: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const name = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement;
        if (!e.closest('.tool-panel') || (e as HTMLInputElement).type === 'range') return '';
        const q = e.getBoundingClientRect(), top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return top && (e.contains(top) || top.contains(e) || e.closest('label')?.contains(top)) ? '' : e.ariaLabel || e.textContent || e.tagName;
      });
      if (name) covered.push(name);
    }
    expect(covered, `${tool}, ${width}`).toEqual([]);
  }
});

test('turning a tablet keeps what you are typing in, and the color picker by its color', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/tools/app-icon');
  await tabs(page).filter({ hasText: 'Export' }).click();
  const name = page.getByLabel(/^App name/);
  await name.fill('Sea');
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(name).toBeFocused();

  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/tools/loader');
  await tabs(page).filter({ hasText: 'Look' }).click();
  await page.getByRole('button', { name: /^Loader/ }).last().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect.poll(async () => (await page.getByRole('dialog').boundingBox())!.x).toBeGreaterThan(500);
});

test('a tablet turned on its side: the sliders that were behind a tab are there', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/tools/loader');
  await expect(tabs(page).first()).toBeVisible();
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(page.getByRole('slider', { name: 'Size' })).toBeVisible();
  expect(await lost(page)).toEqual([]);
});

test('a message never covers the actions at the bottom, and its button is easy to hit', async ({ page }) => {
  for (const [width, height] of [[375, 760], [740, 360], [820, 1180]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/tools/gradient');
    const actions = (await page.getByRole('button', { name: 'Export' }).filter({ visible: true }).boundingBox())!;
    await page.getByRole('button', { name: 'Save', exact: true }).filter({ visible: true }).click();
    const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'Open Saved' });
    // It slides up into its place.
    await expect.poll(async () => { const b = (await toast.boundingBox())!; return b.y + b.height; }, `${width}`).toBeLessThanOrEqual(actions.y - 8);
    expect(Math.round((await toast.getByRole('button', { name: 'Open Saved' }).boundingBox())!.height), `${width}`).toBeGreaterThanOrEqual(36);
  }
});

test('a message that comes in while something is being pressed does not take that press', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/tools/transparent-background');
  await live(page, '[data-stage]');
  const download = page.getByRole('button', { name: 'Download', exact: true }).filter({ visible: true }), chip = page.getByRole('group', { name: 'See it on' }).getByRole('button', { name: 'Black' });
  await expect(download).not.toHaveAttribute('aria-disabled', 'true');
  await tabs(page).filter({ hasText: 'Color' }).click();
  // Pressed first, let go once the message is in its place, however long this machine takes: the time in which it is coming is held.
  await page.evaluate(() => new MutationObserver((_, me) => {
    const li = document.querySelector('[data-sonner-toast]'); if (!li) return;
    me.disconnect(); requestAnimationFrame(() => { for (const a of li.getAnimations()) if (a instanceof CSSTransition) a.finish(); else a.pause(); li.setAttribute('data-held', ''); });
  }).observe(document.body, { childList: true, subtree: true }));
  await chip.scrollIntoViewIfNeeded();
  const b = (await chip.boundingBox())!, [x, y] = [b.x + b.width / 2, b.y + b.height / 2], message = page.locator('[data-sonner-toast]');
  await page.mouse.move(x, y); await page.mouse.down();
  await download.evaluate((button: HTMLElement) => button.click());
  await expect(page.locator('[data-held]')).toContainText('Downloaded');
  await page.mouse.up();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  // Once it stands there, it can be pressed and swiped away.
  await message.evaluate((li) => { for (const a of li.getAnimations()) a.finish(); });
  const to = (await message.boundingBox())!;
  expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-sonner-toast]'), [to.x + to.width / 2, to.y + to.height / 2])).toBe(true);
});

test('on a computer a message stands above what can be pressed at the lower edge of the picture', async ({ page }) => {
  const press = (name: string) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click();
  const speak = {
    '/tools/gradient': () => press('Save'),
    // Under these there is a bar of colors as well, and more to say about it.
    '/tools/gradient?style=aurora': () => press('Save'),
    '/tools/gradient?style=rang': () => press('Save'),
    '/tools/css-gradient': () => press('Download CSS'),
    '/tools/image-compressor': async () => { await press('Try it with a sample'); await press('Download'); },
  };
  for (const [width, height] of [[1024, 700], [1440, 900]]) for (const [href, say] of Object.entries(speak)) {
    await page.setViewportSize({ width, height });
    await page.goto(href);
    await say();
    const toast = page.locator('[data-sonner-toast]'), low = page.locator('[data-low]').filter({ visible: true });
    await expect.poll(async () => { const t = (await toast.boundingBox())!, l = (await low.boundingBox())!; return Math.round(l.y - t.y - t.height); }, `${href}, ${width}`).toBeGreaterThanOrEqual(8);
  }
});
