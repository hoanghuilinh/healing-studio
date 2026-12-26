import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** One control of a tool that changes its settings: how to read it, and how to change it. */
function control(page: Page, tool: string) {
  const main = page.getByRole('main');
  if (tool === 'color-scale') {
    const box = main.getByRole('checkbox', { name: 'Keep my color' });
    return { read: async () => String(await box.isChecked()), change: () => box.click() };
  }
  if (tool === 'image-palette' || tool === 'image-compressor') {
    const chips = main.locator('button[aria-pressed]');
    // evaluateAll does not wait for the tool to be there, the way a click does.
    return { read: async () => { await chips.first().waitFor({ state: 'attached' }); return (await chips.evaluateAll((all) => all.map((b) => b.getAttribute('aria-pressed')))).join(); }, change: () => main.locator('button[aria-pressed=false]:visible').first().click() };
  }
  // The first slider of the video tools is the time, and that of the type scale the width on show: neither is a setting.
  const name = tool === 'showcase-video' || tool === 'logo-intro' ? 'Length' : tool === 'type-scale' ? 'Ratio' : undefined, slider = main.getByRole('slider', { name }).and(page.locator('input')).first();
  return { read: () => slider.inputValue(), change: async () => { await slider.focus(); await page.keyboard.press(Number(await slider.inputValue()) > 0.5 ? 'Home' : 'End'); } };
}

const TOOLS = ['app-icon', 'color-converter', 'color-scale', 'contrast-checker', 'css-gradient', 'design-kit', 'easing', 'glass', 'image-compressor', 'image-effects', 'image-palette', 'loader', 'logo-grid', 'logo-intro', 'mockup', 'pattern', 'qr-code', 'screenshot', 'shadow', 'shape', 'shimmer', 'showcase-video', 'transparent-background', 'type-scale', 'ui-sounds', 'wallpaper'];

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

for (const [tool, group, names] of [['css-gradient', 'Shape', ['Radial', 'Conic']], ['mockup', 'Device color', ['Silver', 'White']], ['qr-code', 'Corner marks', ['Square', 'Round']], ['screenshot', 'Frame', ['None', 'Phone']]] as const) {
  test(`undo: ${tool}, two buttons pressed one right after the other are two steps`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    const undo = page.getByRole('banner').getByRole('button', { name: /^Undo/ }), chips = page.getByRole('main').getByRole('group', { name: group, exact: true }).getByRole('button');
    const pressed = () => chips.evaluateAll((all) => all.filter((b) => b.ariaPressed === 'true').map((b) => b.ariaLabel ?? b.textContent)[0]);
    await chips.first().waitFor();
    const start = await pressed();
    await chips.evaluateAll(async (all, names) => { for (const name of names) { (all.find((b) => (b.ariaLabel ?? b.textContent) === name) as HTMLElement).click(); await new Promise((r) => setTimeout(r, 60)); } }, names);
    await expect.poll(pressed).toBe(names[1]);
    await undo.click();
    await expect.poll(pressed).toBe(names[0]);
    await undo.click();
    await expect.poll(pressed).toBe(start);
    await expect(undo).toBeDisabled();
  });
}

for (const tool of ['color-converter', 'color-scale', 'contrast-checker', 'css-gradient', 'easing', 'glass', 'image-compressor', 'loader', 'pattern', 'qr-code', 'shadow', 'shape', 'shimmer', 'type-scale', 'ui-sounds']) {
  test(`share link: ${tool} opens as it was sent; a broken link does no harm`, async ({ page, browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Reading the clipboard is for Chromium only');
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
      // The knob stays hidden until it is measured, up to 0.2 s after the tool appears in Safari, and focus() on something hidden does nothing.
      await expect(s).toBeVisible();
      await s.focus();
      await expect(s, `${name} keeps the focus`).toBeFocused();
      const start = await value(), [away, back] = Number(start) > 0.5 ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
      await page.keyboard.press(away);
      await expect.poll(value, `${name} ${away}`).not.toBe(start);
      const next = await value();
      await page.keyboard.press(back);
      await expect.poll(value, `${name} ${back}`).not.toBe(next);
    }
    // Firefox calls a value wrong that it does not find on a step, and screen readers then say so after every value.
    expect(await page.locator('input:invalid').evaluateAll((all) => all.map((e) => e.ariaLabel ?? e.outerHTML))).toEqual([]);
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
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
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

test('links: a hostile one opens your own work and says so; a good one says how to go back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const code = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
  // An array of one colour looks like that colour once it is made a string.
  for (const [tool, key, bad] of [['shadow', 'tint', ['#101828']], ['loader', 'colour', ['#3A5BFF']], ['color-scale', 'colours', [{ hex: ['#3A5BFF'] }]]] as const) {
    await page.goto(`/tools/${tool}`);
    await page.getByRole('button', { name: 'Save and share' }).waitFor();
    const draft = await page.evaluate((t) => JSON.parse(localStorage.getItem(`gs-${t}-draft-v1`)!), tool);
    await page.goto('about:blank');
    await page.goto(`/tools/${tool}#s=${code({ ...draft, [key]: bad })}`);
    await expect(page.getByText('That link could not be read')).toBeVisible();
    await page.goto('about:blank');
    await page.goto(`/tools/${tool}#s=${code(draft)}`);
    await expect(page.getByText('Opened from a link')).toBeVisible();
  }
});

test('drafts: coming Back does not write over what another tab saved', async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/glass');
  await page.getByRole('banner').getByRole('link', { name: /Healing Studio/ }).click();
  await expect(page).toHaveURL(/\/$/);
  const other = await context.newPage();
  await other.goto('/tools/glass');
  await other.getByRole('button', { name: 'Clear', exact: true }).click();
  const fill = () => other.evaluate(() => JSON.parse(localStorage.getItem('gs-glass-draft-v1')!).fill);
  await expect.poll(fill).toBe(16);
  await page.goBack();
  await page.getByRole('button', { name: 'Save and share' }).waitFor();
  await page.waitForTimeout(300);
  expect(await fill()).toBe(16);
});

test('storage: tools open where the browser blocks it, and saving says it did not work', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  for (const tool of ['gradient', ...TOOLS]) {
    await page.goto(`/tools/${tool}`);
    await expect(page.getByRole('button', { name: /^Undo/ }).first(), tool).toBeVisible();
  }
  await page.getByRole('button', { name: 'Save and share' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('This could not be saved')).toBeVisible();
});

test('versions: Ctrl+S, by habit, keeps the work and not the web page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Called last: whether the browser may still do its own thing with the key.
  await page.addInitScript(() => addEventListener('keydown', (e) => { document.documentElement.dataset.left = String(!e.defaultPrevented); }));
  const press = async () => { await page.keyboard.press('ControlOrMeta+s'); expect(await page.locator('html').getAttribute('data-left')).toBe('false'); };
  await page.goto('/tools/color-converter');
  await page.getByRole('button', { name: 'Save and share' }).waitFor();
  const menu = page.getByRole('dialog', { name: 'Save and share' });
  await page.getByRole('main').getByRole('textbox').first().focus(); // from a text field too
  await press();
  await expect(menu.getByRole('textbox', { name: 'Name of this version' })).toBeFocused();
  await press(); // and it does not close again
  await expect(menu).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Version 1 saved on this device')).toBeVisible();

  await page.goto('/tools/gradient');
  await page.getByRole('button', { name: 'Save', exact: true }).waitFor();
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('gs-saved-v1') ?? '[]').length);
  const slider = page.locator('input[type=range]').filter({ visible: true }).first();
  await slider.focus();
  await press();
  await expect.poll(kept).toBe(1);
  await expect(slider).toBeFocused();
  await press(); // nothing has changed since
  await expect(page.getByRole('button', { name: 'Open Saved' })).toHaveCount(2); // both presses are answered
  expect(await kept()).toBe(1);
  await page.keyboard.press('ArrowRight');
  await press();
  await expect.poll(kept).toBe(2);
});

test('versions: names do not repeat, and a full list never drops one', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/shadow');
  await page.getByRole('button', { name: 'Save and share' }).click();
  const save = page.getByRole('button', { name: 'Save', exact: true });
  for (const n of [1, 2]) { await save.click(); await expect(page.getByRole('button', { name: `Delete Version ${n}` })).toBeVisible(); }
  await page.getByRole('button', { name: 'Delete Version 1' }).click();
  await save.click();
  await expect(page.getByRole('button', { name: 'Delete Version 3' })).toBeVisible();
  // Another tab fills the list while this menu is open.
  const names = () => page.evaluate(() => JSON.parse(localStorage.getItem('gs-shadow-saved-v1')!).map((s: { name: string }) => s.name));
  await page.evaluate(() => { const k = 'gs-shadow-saved-v1', [s] = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify(Array.from({ length: 30 }, (_, i) => ({ ...s, id: `x${i}`, name: `Full ${i}` })))); });
  await save.click();
  await expect(page.getByText('That is all 30')).toBeVisible();
  expect(await names()).toHaveLength(30);
  expect(await names()).toContain('Full 29');
});

test('undo: a double click on a slider at its default is no step; the scene panel follows an undo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/shadow');
  await page.getByText('Softness', { exact: true }).waitFor();
  const box = (await page.getByRole('slider', { name: 'Softness' }).boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
  const undo = page.getByRole('banner').getByRole('button', { name: /^Undo/ });
  const draft = () => page.evaluate(() => localStorage.getItem('gs-shadow-draft-v1'));
  if (await undo.isEnabled()) { const before = await draft(); await undo.click(); await expect.poll(draft).not.toBe(before); }

  await page.goto('/tools/showcase-video');
  await page.getByRole('button', { name: 'Add a scene after this one' }).click();
  await undo.click();
  const title = page.getByRole('textbox', { name: 'Title', exact: true });
  await title.fill('HELLO');
  await expect(title).toHaveValue('HELLO');
});

test('drafts: examples and links put your own work in Save and share; untouched ones leave nothing there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const open = async (url: string) => { await page.goto(url); await page.getByRole('button', { name: 'Save and share' }).waitFor(); };
  const saved = () => page.evaluate(() => (JSON.parse(localStorage.getItem('gs-glass-saved-v1') ?? '[]') as { name: string; value: { fill: number } }[]).map((s) => `${s.name.slice(0, 6)} ${s.value.fill}`));
  await open('/tools/glass');
  await open('/tools/glass?template=glass-card&look=1');
  await page.waitForTimeout(300);
  expect(await saved()).toEqual([]);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await open('/tools/glass?template=glass-card&look=0');
  await expect(page.getByText('What you had is under Save and share.')).toBeVisible();
  await open('/tools/glass?template=dark-glass-panel&look=1');
  await page.waitForTimeout(300);
  expect(await saved()).toEqual(['Before 16']);
  // Once more, after a reload: it is still there to open.
  await page.reload();
  await page.getByRole('button', { name: 'Save and share' }).click();
  await page.getByRole('button', { name: /^Before / }).click();
  await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('drafts: with no room to keep your work, a link leaves the draft alone until you change something', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const open = async (url: string) => { await page.goto(url); await page.getByRole('button', { name: 'Save and share' }).waitFor(); };
  const draft = () => page.evaluate(() => localStorage.getItem('gs-glass-draft-v1'));
  await open('/tools/glass');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect.poll(draft).toContain('"fill":16');
  const own = await draft();
  // Thirty versions, all different from what is on screen.
  await page.evaluate(() => {
    const value = JSON.parse(localStorage.getItem('gs-glass-draft-v1')!);
    localStorage.setItem('gs-glass-saved-v1', JSON.stringify(Array.from({ length: 30 }, (_, i) => ({ id: `v${i}`, name: `Version ${i}`, at: i + 1, value: { ...value, fill: 30 + i } }))));
  });
  await open('/tools/glass?template=glass-card&look=1');
  await expect(page.getByText(/There is no room to keep what you had/)).toBeVisible();
  expect(await draft()).toBe(own);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('drafts: what another tab made is kept when this one writes over it, once however often they take turns', async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const other = await context.newPage();
  const at = async (p: typeof page) => { await p.goto('/tools/glass'); await p.getByRole('button', { name: 'Save and share' }).waitFor(); };
  const pick = (p: typeof page, name: string) => p.getByRole('button', { name, exact: true }).click();
  const names = () => page.evaluate(() => (JSON.parse(localStorage.getItem('gs-glass-saved-v1') ?? '[]') as { name: string; value: { fill: number } }[]).map((s) => `${s.name.slice(0, 9)} ${s.value.fill}`));
  await at(page);
  await at(other);
  await pick(other, 'Clear');
  await other.waitForTimeout(100);
  await pick(page, 'Vivid');
  await expect(page.getByText(/^Another tab had changed this too/)).toBeVisible();
  expect(await names()).toEqual(['Other tab 16']);
  await pick(page, 'Clear');
  await pick(page, 'Vivid');
  expect(await names()).toEqual(['Other tab 16']);
});
