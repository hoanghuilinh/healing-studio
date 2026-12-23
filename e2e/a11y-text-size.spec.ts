import { expect, test, type Page } from '@playwright/test';
import { TOOLS } from '../src/data/tools';
import { shareSheet } from './share-sheet';

// The text size set in the browser itself (Chrome's "Very large", 24px in place of 16), which is not
// zoom: only what is sized in rem follows it. A size in px stays small beside the rest.
test.use({ launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--font-render-hinting=full', '--blink-settings=defaultFontSize=24'] } });

const PAGES = ['/', '/privacy', '/whats-new', '/gradients', '/gradients/aurora-gradient', '/for/app-makers', ...TOOLS.map((t) => t.href).filter((h) => h.startsWith('/tools/'))];

/** What does not fit, or did not grow. */
const wrong = (page: Page) => page.evaluate(() => {
  const root = document.documentElement, rem = parseFloat(getComputedStyle(root).fontSize), out: string[] = [];
  if (rem !== 24) out.push(`the page is at ${rem}px`);
  if (root.scrollWidth > root.clientWidth) out.push(`the page is ${root.scrollWidth - root.clientWidth}px too wide`);
  const title = document.querySelector('h1')!;
  if (title.clientWidth > 1 && title.scrollWidth > title.clientWidth + 1) out.push('its name is cut');
  const actions = [...document.querySelectorAll('main > div')].find((e) => getComputedStyle(e).position === 'fixed');
  if (actions && actions.scrollWidth > actions.clientWidth) out.push(`the actions are ${actions.scrollWidth - actions.clientWidth}px too wide`);
  for (const e of document.querySelectorAll('body *')) {
    // Step numbers on a colour scale: eleven side by side, they keep to their colour. Pictures in links are as wide as their frame, words and all.
    if (!e.getClientRects().length || e.closest('.sr-only, svg, [data-thumb], [aria-label$=" scale"]') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
    if (parseFloat(getComputedStyle(e).fontSize) < 0.6 * rem) out.push(`small text: ${e.textContent!.trim().slice(0, 30)}`);
  }
  return out;
});

for (const [width, height] of [[375, 812], [1440, 800]]) {
  test(`with a very large text size set in the browser, ${width}px: all text grows and everything fits`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    if (width < 1024) await shareSheet(page); // one more button in the actions
    for (const path of PAGES) {
      expect((await page.goto(path))!.status(), path).toBe(200);
      await expect(page.locator('#poster')).toHaveCount(0);
      await expect(page.locator('main')).toBeVisible();
      expect(await wrong(page), path).toEqual([]);
    }
  });
}

test('with a very large text size, every page about one question fits a phone, and its examples grow too', async ({ browser, request }) => {
  test.slow();
  const paths = [...(await (await request.get('/sitemap.xml')).text()).matchAll(/<loc>https?:\/\/[^/]+(\/[^<]+)<\/loc>/g)].map((m) => m[1]).filter((p) => /^\/(tools\/[^/]+|for)\/[^/]+$/.test(p));
  expect(paths.length).toBeGreaterThan(140);
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const found: Record<string, string[]> = {};
  await Promise.all([0, 1, 2].map(async (n) => {
    const page = await ctx.newPage();
    for (const path of paths.filter((_, i) => i % 3 === n)) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const out = await wrong(page);
      if (out.length) found[path] = out;
    }
  }));
  await ctx.close();
  expect(found).toEqual({});
});

test('with a very large text size, what opens over the page stays on the screen, whole', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/tools/gradient');
  const dialog = page.getByRole('dialog');
  const fits = async (what: string) => {
    await expect(dialog, what).toBeVisible();
    await expect.poll(() => dialog.evaluate((d) => { const b = d.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && d.scrollWidth <= d.clientWidth + 1; }), what).toBe(true);
  };
  await page.getByRole('button', { name: 'Export' }).filter({ visible: true }).click();
  for (const tab of ['Image', 'Video', 'Code']) {
    await dialog.getByRole('tab', { name: tab }).click();
    await fits(`Export, ${tab}`);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Search' }).click();
  await fits('Search');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Colours' }).click();
  await page.getByRole('button', { name: /^Edit / }).filter({ visible: true }).first().click();
  await fits('Colour');
});
