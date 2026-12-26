import { expect, test, type Page } from '@playwright/test';
import { TOOLS } from '../src/data/tools';

// Zoomed in, a browser has a small window: 1280 by 585, a usual one on a Windows laptop, is 640 by 292 at 200% and 427 by 195 at 300%.
// WCAG 1.4.10 asks for 320 by 256. With scrollbars that take room, as there.
test.use({ launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--font-render-hinting=full'], ignoreDefaultArgs: ['--hide-scrollbars'] } });
const SIZES = [[320, 256], [427, 195], [640, 292], [853, 390], [1024, 468]];

/** What cannot be seen while the keyboard is on it: it is outside of the window, or something lies over it (WCAG 2.4.11). */
const unseen = (page: Page) => page.evaluate(() => {
  const out: string[] = [], root = document.documentElement;
  if (root.scrollWidth > root.clientWidth) out.push(`the page is ${root.scrollWidth - root.clientWidth}px too wide`);
  for (const e of document.querySelectorAll<HTMLElement>('a[href], button, input, textarea, select, summary, [tabindex="0"]')) {
    if (e.tabIndex < 0 || !e.getClientRects().length) continue;
    e.focus();
    if (document.activeElement !== e) continue;
    // A box to tick and a slider are drawn by what is around them.
    const box = (e.matches('[type=checkbox], [type=radio], [type=range]') ? e.closest('label') ?? e.parentElement! : e).getBoundingClientRect();
    const left = Math.max(box.left, 0), right = Math.min(box.right, innerWidth), top = Math.max(box.top, 0), bottom = Math.min(box.bottom, innerHeight);
    const over = right > left && bottom > top ? document.elementFromPoint((left + right) / 2, (top + bottom) / 2) : null;
    const name = (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40) || e.tagName;
    if (!over) out.push(`${name}: outside of the window`);
    else if (!e.contains(over) && !over.contains(e) && !e.parentElement!.contains(over)) out.push(`${name}: under ${over.tagName} ${over.textContent!.trim().slice(0, 30)}`);
    else if (bottom - top < Math.min(box.height, innerHeight) / 2) out.push(`${name}: cut`);
  }
  return out;
});

for (const part of [0, 1, 2]) {
  test(`zoomed in up to 400%, what the keyboard comes to can be seen in every tool, part ${part + 1} of 3`, async ({ page }) => {
    test.slow();
    for (const { href } of TOOLS.filter((_, i) => i % 3 === part)) {
      await page.setViewportSize({ width: 1280, height: 585 });
      await page.goto(href);
      await expect(page.locator('#poster')).toHaveCount(0);
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });
        await expect.poll(() => page.evaluate(() => innerWidth)).toBe(width);
        // Asked again until it holds: a slow machine draws the new size a fifth of a second later, and a ring over the picture moves with that.
        await expect.poll(() => unseen(page), `${href} at ${width} by ${height}`).toEqual([]);
      }
    }
  });
}

test('zoomed in, what opens out of a button stays in the window, and all of it can be reached', async ({ page }) => {
  const box = page.getByRole('dialog', { name: 'Edit color' });
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto('/tools/gradient');
    for (const name of [/^Moon white: drag/, /^Lapis: drag/, /^Peach pink: drag/, /^Ancient purple: drag/]) {
      const what = `${name} at ${width} by ${height}`;
      await page.getByRole('slider', { name }).press('Enter');
      await expect.poll(() => box.evaluate((d) => { const b = d.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight && d.scrollWidth <= d.clientWidth; }), what).toBe(true);
      await box.getByRole('slider', { name: 'Saturation and brightness' }).click({ trial: true });
      await box.getByRole('textbox').click({ trial: true });
      await page.keyboard.press('Escape');
      await expect(box).toHaveCount(0);
    }
  }
});
