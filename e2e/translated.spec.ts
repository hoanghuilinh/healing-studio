import { expect, test } from '@playwright/test';
import { pageErrors } from './errors';
import { holdScripts } from './hold';
import { live } from './live';
import { told, translate, WAYS } from './translate';

// React holds on to the pieces of text it made, and a translator takes them out of the page: without src/lib/translated.ts most tools stop at the first press.
for (const how of WAYS) {
  test(`the tools go on while the browser translates them, as ${how} does`, async ({ page }) => {
    const errors = pageErrors(page), main = page.getByRole('main'), press = (name: string) => main.getByRole('button', { name: told(name), exact: true }).click();

    await page.goto('/tools/gradient');
    await live(page, 'main button');
    const back = await translate(page, how);
    for (const style of ['Melt', 'Rang', 'Silk', 'Aurora']) {
      await press(style);
      await expect(main.getByText(told(`${style} · 4 colors`), { exact: true })).toBeVisible();
    }
    // What came with the style is translated too, and a number that changes is the new one.
    await expect(page.getByRole('complementary', { name: told('Inspector') }).getByText(told('Height'), { exact: true })).toBeVisible();
    await press('Add color');
    await expect(main.getByText(told('Aurora · 5 colors'), { exact: true })).toBeVisible();
    if (how === 'chrome') {
      await back();
      await expect(page.locator('font')).toHaveCount(0);
      await main.getByRole('button', { name: 'Mist', exact: true }).click();
      await expect(main.getByText('Mist · 5 colors', { exact: true })).toBeVisible();
    }

    const open = async (tool: string) => { await page.goto(`/tools/${tool}`); await live(page, 'main button'); await translate(page, how); };
    const choose = (file: string) => page.locator('input[type=file]').first().setInputFiles(`public/${file}`);
    await open('screenshot');
    await page.getByRole('banner').getByRole('button', { name: told('Download'), exact: true }).click();
    await expect(page.locator('[data-sonner-toast]')).toContainText(told('Add a screenshot first'));
    await choose('tools/sample-landscape.svg');
    await expect(main.getByText(told('It never leaves your device.'))).toBeVisible();
    await open('image-palette');
    await choose('tools/sample-landscape.svg');
    await expect(main.getByText(told('It never leaves your device.'))).toBeVisible();
    await open('image-compressor');
    await choose('og.jpg');
    await expect(page.getByRole('list', { name: told('Your pictures') })).toContainText(told('smaller'));
    expect(errors).toEqual([]);
  });
}

test('a page that was translated before its script came works', async ({ page }) => {
  const go = await holdScripts(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/tools/color-converter/hex-to-rgb', { waitUntil: 'commit' });
  const main = page.getByRole('main');
  await main.getByRole('textbox').waitFor();
  await translate(page, 'chrome');
  await expect(page.locator('main h1 font')).toHaveCount(1);
  go();
  await live(page, 'main input');
  await main.getByRole('textbox').fill('#C2185B');
  await expect(main.locator('output')).toHaveText('rgb(194 24 91)');
  // The words were not the server's (React's error #418), so all of the page was made anew. It is as dark as before.
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
