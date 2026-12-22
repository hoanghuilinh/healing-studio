import { expect, test, type Page } from '@playwright/test';

/** One control of a tool that changes its settings: how to read it, and how to change it. */
function control(page: Page, tool: string) {
  const main = page.getByRole('main');
  if (tool === 'color-scale') {
    const box = main.getByRole('checkbox', { name: 'Keep my colour' });
    return { read: async () => String(await box.isChecked()), change: () => box.click() };
  }
  if (tool === 'image-palette') {
    const chips = main.locator('button[aria-pressed]');
    return { read: async () => (await chips.evaluateAll((all) => all.map((b) => b.getAttribute('aria-pressed')))).join(), change: () => main.locator('button[aria-pressed=false]:visible').first().click() };
  }
  // The first slider of the video tools is the time.
  const slider = tool === 'showcase-video' || tool === 'logo-intro' ? main.getByRole('slider', { name: 'Length' }) : main.getByRole('slider').first();
  return { read: () => slider.inputValue(), change: async () => { await slider.focus(); await page.keyboard.press(Number(await slider.inputValue()) > 0.5 ? 'Home' : 'End'); } };
}

const TOOLS = ['app-icon', 'color-scale', 'design-kit', 'easing', 'image-effects', 'image-palette', 'loader', 'logo-grid', 'logo-intro', 'mockup', 'pattern', 'screenshot', 'shadow', 'showcase-video', 'ui-sounds', 'wallpaper'];

for (const tool of TOOLS) {
  test(`undo and redo: ${tool}, with the buttons and the keys`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    const bar = page.getByRole('banner'), undo = bar.getByRole('button', { name: /^Undo/ }), redo = bar.getByRole('button', { name: /^Redo/ });
    await expect(undo).toBeDisabled();
    const { read, change } = control(page, tool), start = await read();
    await change();
    await expect.poll(read).not.toBe(start);
    await undo.click();
    await expect.poll(read).toBe(start);
    await expect(undo).toBeDisabled();
    await redo.click();
    await expect.poll(read).not.toBe(start);
    await page.keyboard.press('ControlOrMeta+z');
    await expect.poll(read).toBe(start);
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await expect.poll(read).not.toBe(start);
  });
}

for (const tool of ['color-scale', 'easing', 'loader', 'pattern', 'shadow', 'ui-sounds']) {
  test(`share link: ${tool} opens as it was sent; a broken link does no harm`, async ({ page, browser, browserName }) => {
    test.skip(browserName === 'webkit', 'Reading the clipboard is for Chromium only');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    const { read, change } = control(page, tool), start = await read();
    await change();
    await expect.poll(read).not.toBe(start);
    const sent = await read();
    await page.getByRole('button', { name: 'Copy link' }).click();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).toContain(`/tools/${tool}#s=`);

    const other = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const there = control(other, tool).read;
    await other.goto(`/tools/${tool}#s=bm90IGpzb24`);
    await expect.poll(there).toBe(start);
    await expect(other).toHaveURL(new RegExp(`/tools/${tool}$`));
    // Pasted into the same tab: no reload, and it can be undone.
    await other.goto(link);
    await expect.poll(there).toBe(sent);
    await other.getByRole('button', { name: /^Undo/ }).click();
    await expect.poll(there).toBe(start);
    await other.close();
    const fresh = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await fresh.goto(link);
    await expect.poll(control(fresh, tool).read).toBe(sent);
    await fresh.close();
  });
}
