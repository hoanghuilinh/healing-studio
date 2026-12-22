import { axe } from './axe';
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
    // evaluateAll does not wait for the tool to be there, the way a click does.
    return { read: async () => { await chips.first().waitFor({ state: 'attached' }); return (await chips.evaluateAll((all) => all.map((b) => b.getAttribute('aria-pressed')))).join(); }, change: () => main.locator('button[aria-pressed=false]:visible').first().click() };
  }
  // The first slider of the video tools is the time.
  const slider = tool === 'showcase-video' || tool === 'logo-intro' ? main.getByRole('slider', { name: 'Length' }) : main.getByRole('slider').first();
  return { read: () => slider.inputValue(), change: async () => { await slider.focus(); await page.keyboard.press(Number(await slider.inputValue()) > 0.5 ? 'Home' : 'End'); } };
}

const TOOLS = ['app-icon', 'color-scale', 'design-kit', 'easing', 'glass', 'image-effects', 'image-palette', 'loader', 'logo-grid', 'logo-intro', 'mockup', 'pattern', 'screenshot', 'shadow', 'shimmer', 'showcase-video', 'ui-sounds', 'wallpaper'];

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

for (const tool of ['color-scale', 'easing', 'glass', 'loader', 'pattern', 'shadow', 'shimmer', 'ui-sounds']) {
  test(`share link: ${tool} opens as it was sent; a broken link does no harm`, async ({ page, browser, browserName }) => {
    test.skip(browserName === 'webkit', 'Reading the clipboard is for Chromium only');
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    const { read, change } = control(page, tool), start = await read();
    await change();
    await expect.poll(read).not.toBe(start);
    const sent = await read();
    await page.getByRole('button', { name: 'Save and share' }).click();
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

for (const tool of TOOLS) {
  test(`sliders: ${tool}, one arrow key press moves each by one step, both ways`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    await page.getByRole('banner').getByRole('button', { name: /^Undo/ }).waitFor();
    // The time in the video tools is not a setting.
    const sliders = page.getByRole('main').locator('input[type=range][aria-valuetext]');
    for (let i = 0; i < await sliders.count(); i++) {
      const s = sliders.nth(i), value = () => s.inputValue(), name = await s.getAttribute('aria-label');
      await s.focus();
      const start = await value(), [away, back] = Number(start) > 0.5 ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
      await page.keyboard.press(away);
      await expect.poll(value, `${name} ${away}`).not.toBe(start);
      const next = await value();
      await page.keyboard.press(back);
      await expect.poll(value, `${name} ${back}`).not.toBe(next);
    }
  });
}

test('a link never costs you your own work: undo brings it back; a change to the same value is no step', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/loader');
  await page.getByRole('button', { name: 'Hop' }).click();
  await page.goto('/tools/loader?template=ring-spinner&look=1');
  await expect(page.getByRole('button', { name: 'Ring', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Undo/ }).click();
  await expect(page.getByRole('button', { name: 'Hop' })).toHaveAttribute('aria-pressed', 'true');
  const redo = page.getByRole('button', { name: /^Redo/ });
  await page.getByRole('button', { name: 'Hop' }).click();
  await expect(redo).toBeEnabled();
  await redo.click();
  await page.reload();
  await expect(page.getByRole('region', { name: 'SVG code' })).toContainText('#F4C95D');
});

for (const tool of TOOLS) {
  test(`versions: ${tool} keeps, opens, deletes and brings back`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    const { read, change } = control(page, tool), start = await read(), menu = page.getByRole('button', { name: 'Save and share' });
    await menu.click();
    await page.getByRole('textbox', { name: 'Name of this version' }).fill('First idea');
    await page.keyboard.press('Enter');
    const saved = page.getByRole('list', { name: 'Saved versions' }).getByRole('listitem');
    await expect(saved).toHaveCount(1);
    await page.keyboard.press('Escape');
    await change();
    await expect.poll(read).not.toBe(start);
    await page.reload();
    await menu.click();
    await saved.getByRole('button', { name: /^First idea/ }).click();
    await expect.poll(read).toBe(start);
    await page.getByRole('banner').getByRole('button', { name: /^Undo/ }).click();
    await expect.poll(read).not.toBe(start);
    await menu.click();
    await page.getByRole('button', { name: 'Delete First idea' }).click();
    await expect(saved).toHaveCount(0);
    await page.locator('[data-sonner-toast]').getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => /-saved-v1$/.test(k)).map((k) => JSON.parse(localStorage.getItem(k)!).length).join())).toBe('1');
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`versions: the menu fits a phone and passes axe, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/tools/shadow');
    await page.getByRole('button', { name: 'Save and share' }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Delete Version 1' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
  });
}
