import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

test('color picker edits a color, and undo brings it back', async ({ page }) => {
  await page.goto('/tools/gradient');
  const swatch = page.getByRole('button', { name: /^Edit Lapis/ });
  await swatch.click();
  // The name follows the colour (Lapis becomes "Colour 2"), so find the field by its start.
  const hex = page.getByRole('textbox', { name: /^Hex code of/ });
  await expect(hex).toHaveValue('#1E50A2');
  await hex.fill('#FF0055');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Edit Color 2, #FF0055' })).toBeVisible();
  // Shortcuts are ignored while focus is still inside the closing popover.
  await expect(page.locator('[data-slot=popover-content]')).toHaveCount(0);
  await page.waitForTimeout(500);
  await page.locator('body').press('ControlOrMeta+z');
  await expect(page.getByRole('button', { name: /^Edit Lapis/ })).toBeVisible();
});

test('clicking a ring on the canvas opens the picker for that color, and so does Enter after a drag', async ({ page }) => {
  await page.goto('/tools/gradient');
  const ring = page.getByRole('slider', { name: /^Lapis: drag to move/ }), hex = page.getByRole('textbox', { name: 'Hex code of Lapis' });
  await ring.click();
  await expect(hex).toHaveValue('#1E50A2');
  await page.keyboard.press('Escape');
  await expect(hex).toHaveCount(0);
  const box = (await ring.boundingBox())!;
  await page.mouse.move(box.x + 13, box.y + 13); await page.mouse.down(); await page.mouse.move(box.x + 60, box.y + 45, { steps: 4 }); await page.mouse.up();
  await expect(hex).toHaveCount(0);
  await ring.focus();
  await page.keyboard.press('Enter');
  await expect(hex).toHaveValue('#1E50A2');
});

test('shuffle shows a toast whose Undo puts the rings back', async ({ page }) => {
  await page.goto('/tools/gradient');
  const ring = page.getByRole('slider', { name: /^Lapis: drag to move/ });
  const before = await ring.getAttribute('style');
  await page.getByRole('button', { name: 'Shuffle' }).click();
  await expect.poll(() => ring.getAttribute('style')).not.toBe(before);
  await page.locator('[data-sonner-toast]').getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => ring.getAttribute('style')).toBe(before);
});

test('canvas bar: shape, play and speed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/gradient');
  const bar = page.getByRole('toolbar', { name: 'Canvas' });
  await bar.getByRole('button', { name: '1:1' }).click();
  const canvas = page.locator('.stage');
  await expect.poll(async () => {
    const b = await canvas.boundingBox();
    return b ? Math.round(b.width - b.height) : 999;
  }).toBe(0);

  await bar.getByRole('button', { name: 'Play motion' }).click();
  await expect(bar.getByRole('button', { name: 'Pause motion' })).toBeVisible();
  await bar.getByRole('button', { name: /^Speed 1×/ }).click();
  await expect(bar.getByRole('button', { name: /^Speed 2×/ })).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
  test(`color picker and Export dialog: no axe violations, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.goto('/tools/gradient');
    await page.getByRole('button', { name: /^Edit Lapis/ }).click();
    await expect(page.getByRole('textbox', { name: 'Hex code of Lapis' })).toBeVisible();
    let { violations } = await axe(page);
    expect(violations.map((v) => `picker ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Export' });
    for (const tab of ['Image', 'Video', 'Code']) {
      await dialog.getByRole('tab', { name: tab }).click();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `${tab} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('gallery: card actions copy CSS and open the design in the Studio', async ({ page, context, browserName }) => {
  await page.goto('/tools/gradient#gallery');
  const card = page.locator('.g-card').first();
  await expect(card.locator('img')).toHaveCount(1, { timeout: 30_000 });
  await card.hover();
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await card.getByRole('button', { name: /^Copy CSS/ }).click();
    await expect(page.locator('[data-sonner-toast]').first()).toContainText('CSS of');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('gradient');
  }
  await card.getByRole('button', { name: /in Studio$/ }).click();
  await expect(page.locator('.bar-title')).toBeVisible();
});

test('saved drawer: save, open from the drawer, delete with undo; old #saved links open it', async ({ page }) => {
  await page.goto('/tools/gradient');
  await page.locator('.style-card', { hasText: 'Mist' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.locator('.style-card', { hasText: 'Aurora' }).click();

  await page.getByRole('button', { name: /^Saved/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Saved' });
  await drawer.getByRole('button', { name: /^Open .*Mist/ }).click();
  await expect(drawer).toHaveCount(0);
  await expect(page.locator('.bar-title')).toContainText('Mist');

  await page.goto('/tools/gradient#saved');
  await expect(drawer).toBeVisible();
  await drawer.getByRole('button', { name: /^Delete/ }).click();
  await expect(drawer).toContainText('Nothing saved yet');
  await page.locator('[data-sonner-toast]').getByRole('button', { name: 'Undo' }).click();
  await expect(drawer.getByRole('button', { name: /^Open .*Mist/ })).toBeVisible();
});

test('Export starts with the shape of the canvas, and with a phone picture on a phone', async ({ page, browser }) => {
  const shape = (name: string) => page.getByRole('group', { name: 'Canvas shape' }).getByRole('button', { name }).click();
  const dialog = page.getByRole('dialog', { name: 'Export' });
  const open = () => page.getByRole('button', { name: 'Export' }).filter({ visible: true }).click();
  await page.goto('/tools/gradient');
  await open();
  await expect(dialog.getByRole('radio', { name: /Desktop/ })).toBeChecked();
  await page.keyboard.press('Escape');
  await shape('1:1');
  await open();
  await expect(dialog.getByRole('radio', { name: /^Square 2048/ })).toBeChecked();
  await expect(dialog.getByLabel('File name')).toHaveValue(/-2048x2048$/);
  await dialog.getByRole('tab', { name: 'Video' }).click();
  await expect(dialog.getByRole('radio', { name: /^Square, 10 seconds/ })).toBeChecked();
  // A size picked by hand stays, until the canvas gets another shape.
  await dialog.getByRole('tab', { name: 'Image' }).click();
  await dialog.getByRole('radio', { name: /4K/ }).check();
  await page.keyboard.press('Escape');
  await open();
  await expect(dialog.getByRole('radio', { name: /4K/ })).toBeChecked();
  await page.keyboard.press('Escape');
  await shape('9:16');
  await open();
  await expect(dialog.getByRole('radio', { name: /Instagram story/ })).toBeChecked();

  const phone = await browser.newContext({ viewport: { width: 390, height: 700 }, screen: { width: 390, height: 844 }, hasTouch: true });
  const hand = await phone.newPage();
  // WebKit on Linux always says 0, also with touch on; an iPhone says 5.
  await hand.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
  await hand.goto(new URL('/tools/gradient', page.url()).href);
  await hand.getByRole('button', { name: 'Export' }).filter({ visible: true }).click();
  await expect(hand.getByRole('dialog').getByRole('radio', { name: /^Phone/ })).toBeChecked();
  await phone.close();
});

test("what's new: the dot goes once read", async ({ page }) => {
  await page.goto('/tools/gradient');
  await page.getByRole('button', { name: "What's new, unread" }).click();
  await expect(page.getByRole('heading', { name: "What's new" })).toBeVisible();
  // Only what the newest release added; the page has everything.
  await expect(page.getByRole('link', { name: 'Every change, by tool' })).toHaveAttribute('href', '/whats-new');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('button', { name: "What's new", exact: true })).toBeVisible();
  // It used to be a page: its old address opens the list.
  await page.goto('/tools/gradient?#news');
  await expect(page.getByRole('region', { name: 'Release notes' })).toContainText(/New/);
});

test('Cmd/Ctrl+K finds a style and opens it, on any page', async ({ page }) => {
  await page.goto('/tools/gradient#palettes');
  // The app renders in the browser; wait for it before pressing keys.
  await page.getByRole('button', { name: 'Search', exact: true }).waitFor();
  await page.locator('body').press('ControlOrMeta+k');
  const search = page.getByRole('combobox', { name: 'Search styles, palettes and actions' });
  await expect(search).toBeFocused();
  await search.fill('mist');
  await page.keyboard.press('Enter');
  await expect(page.locator('.bar-title')).toContainText('Mist');

  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await search.fill('lagoon');
  const { violations } = await axe(page);
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
  await page.getByRole('option', { name: 'Lagoon', exact: true }).click();
  await expect(page.locator('.bar-title')).toContainText('Lagoon');
});

/** Average difference per channel (0..255) between the frames of a video at two moments. */
const frameGap = (page: Page, data: Buffer, type: string) => page.evaluate(async ([b64, mime]) => {
  const v = document.createElement('video');
  v.muted = true;
  v.src = URL.createObjectURL(await (await fetch(`data:${mime};base64,${b64}`)).blob());
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('the video does not play')); });
  const at = async (t: number) => {
    // On a busy machine 'seeked' can come before the new frame does, and the old one is drawn again.
    // The callback tells when it is there. It stays silent when the frame is the one already shown.
    const shown = Promise.race([new Promise((res) => v.requestVideoFrameCallback(res)), new Promise((res) => setTimeout(res, 3000))]);
    await new Promise((res) => { v.onseeked = res; v.currentTime = t; });
    await shown;
    const c = document.createElement('canvas');
    c.width = 160; c.height = 90;
    const g = c.getContext('2d')!;
    g.drawImage(v, 0, 0, 160, 90);
    return g.getImageData(0, 0, 160, 90).data;
  };
  const gap = (a: Uint8ClampedArray, b: Uint8ClampedArray) => a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0) / a.length;
  const first = await at(0.001), middle = await at(v.duration / 2), last = await at(v.duration - 0.02);
  return { seconds: v.duration, w: v.videoWidth, h: v.videoHeight, ends: gap(first, last), middle: gap(first, middle) };
}, [data.toString('base64'), type] as const);

test('video export: MP4 and WebM frame by frame, a seamless loop by default; it can be stopped', async ({ page, browserName }) => {
  test.setTimeout(300_000); // 180 frames drawn twice and encoded without a GPU: 96 s on CI
  await page.goto('/tools/gradient');
  // At full speed the picture changes more than video compression does, so the loop can be measured.
  await page.getByRole('slider', { name: 'Motion speed' }).focus();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export' });
  await dialog.getByRole('tab', { name: 'Video' }).click();
  await expect(dialog.getByRole('checkbox', { name: /Seamless loop/ })).toBeChecked();
  await dialog.getByRole('radio', { name: /720p/ }).check();

  // Both formats share the drawing and the encoder's code: WebM is started and stopped, MP4 made in full.
  await dialog.getByText('WebM', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Download WebM' }).click();
  await dialog.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText('Video stopped')).toBeVisible({ timeout: 30_000 }); // after the frame in hand: seconds, without a GPU

  await dialog.getByText('MP4', { exact: true }).click();
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 240_000 }), dialog.getByRole('button', { name: 'Download MP4' }).click()]);
  const mp4 = Buffer.concat(await (await file.createReadStream()).toArray());
  expect(file.suggestedFilename()).toMatch(/-1280x720\.mp4$/);
  expect(mp4.subarray(4, 8).toString()).toBe('ftyp');

  // The end flows into the start, though the gradient has moved in between.
  if (browserName === 'chromium') {
    const v = await frameGap(page, mp4, 'video/mp4');
    expect([Math.round(v.seconds), v.w, v.h]).toEqual([6, 1280, 720]);
    expect(v.middle).toBeGreaterThan(2);
    expect(v.ends).toBeLessThan(v.middle / 2); // measured: 1.1 against 3.3; without the loop, 4.2
  }
});

test('video export: browsers without WebCodecs record instead, or say they cannot', async ({ page }) => {
  await page.addInitScript(() => { delete (window as { VideoEncoder?: unknown }).VideoEncoder; });
  await page.goto('/tools/gradient');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export' });
  await dialog.getByRole('tab', { name: 'Video' }).click();
  // Playwright's WebKit on Linux has no MediaRecorder either (Safari does).
  if (await page.evaluate(() => typeof MediaRecorder === 'undefined')) {
    await expect(dialog.getByText(/This browser cannot record video/)).toBeVisible();
    return;
  }
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), dialog.getByRole('button', { name: 'Record video' }).click()]);
  expect(file.suggestedFilename()).toMatch(/-1280x720\.(webm|mp4)$/);
  // On CI the software renderer nearly freezes the clip, so it is small; it must still be a real file.
  expect(Buffer.concat(await (await file.createReadStream()).toArray()).length).toBeGreaterThan(1_000);
});

test('people can report an issue from the app and the style pages', async ({ page }) => {
  const url = 'https://github.com/hoanghuilinh/healing-studio/issues/new/choose';
  await page.goto('/tools/gradient');
  await page.getByRole('button', { name: /^What's new/ }).click();
  await expect(page.locator('[data-slot=popover-content]').getByRole('link', { name: 'Report an issue' })).toHaveAttribute('href', url);
  await page.goto('/gradients/aurora-gradient');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Report an issue' })).toHaveAttribute('href', url);
});

test('Rang: the original forms, presets and color sets', async ({ page, context, browserName }) => {
  await page.goto('/tools/gradient?style=rang');
  await expect(page.locator('.bar-title')).toContainText('Ocaso');
  const form = page.getByRole('group', { name: 'Form' });
  await expect(form.getByRole('button', { name: 'Lens' })).toHaveAttribute('aria-pressed', 'true');

  // A form brings its own presets.
  await form.getByRole('button', { name: 'Drip' }).click();
  const presets = page.getByRole('group', { name: 'Presets for the drip' });
  await expect(presets.getByRole('button', { name: 'Night drip' })).toHaveAttribute('aria-pressed', 'true');
  await presets.getByRole('button', { name: 'Hanging' }).click();
  await expect(presets.getByRole('button', { name: 'Hanging' })).toHaveAttribute('aria-pressed', 'true');

  // Rang colour sets carry up to 10 colours.
  await page.getByRole('complementary', { name: 'Inspector' }).getByRole('button', { name: 'Palettes' }).click();
  await page.getByRole('group', { name: 'Color presets' }).getByRole('button', { name: 'Kai' }).click();
  await expect(page.locator('.bar-title')).toContainText('9 colors');
  await expect(page.locator('.band-handle')).toHaveCount(8);

  const { violations } = await axe(page);
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);

  // A share link keeps the form and dials.
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Share' }).click();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    const other = await context.newPage();
    await other.goto(link);
    await expect(other.getByRole('group', { name: 'Presets for the drip' }).getByRole('button', { name: 'Hanging' })).toHaveAttribute('aria-pressed', 'true');
  }
});

test('Melt: the original dials, direction and color sets', async ({ page }) => {
  await page.goto('/tools/gradient?style=melt');
  await expect(page.locator('.bar-title')).toContainText('Molten');
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  await expect(inspector.getByRole('slider', { name: /^Melt,/ })).toHaveAttribute('aria-valuetext', '52%');
  await expect(inspector.getByRole('slider', { name: /^Tilt,/ })).toHaveAttribute('aria-valuetext', '0');

  const dir = page.getByRole('group', { name: 'Which way the bands rise' });
  await dir.getByRole('button', { name: 'Left' }).click();
  await expect(dir.getByRole('button', { name: 'Left' })).toHaveAttribute('aria-pressed', 'true');

  // Melt colour sets carry up to 8 colours.
  await inspector.getByRole('button', { name: 'Palettes' }).click();
  await page.getByRole('group', { name: 'Color presets' }).getByRole('button', { name: 'Prism' }).click();
  await expect(page.locator('.bar-title')).toContainText('8 colors');
  await expect(inspector.getByRole('button', { name: 'Add color' })).toBeDisabled();

  const { violations } = await axe(page);
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
});

test('Kasane: the original Pro dials and color sets', async ({ page }) => {
  await page.goto('/tools/gradient?style=kasane');
  await expect(page.locator('.bar-title')).toContainText('January sunrise');
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  await expect(inspector.getByRole('slider', { name: /^Blend,/ })).toHaveAttribute('aria-valuetext', '85%');
  await expect(inspector.getByRole('slider', { name: /^Brush,/ })).toHaveAttribute('aria-valuetext', '20%');

  // A Kasane colour set brings its band ends and its dials.
  await inspector.getByRole('button', { name: 'Palettes' }).click();
  await page.getByRole('group', { name: 'Color presets' }).getByRole('button', { name: 'Cobalt bloom' }).click();
  await expect(page.locator('.bar-title')).toContainText('8 colors');
  await expect(inspector.getByRole('slider', { name: /^Brush,/ })).toHaveAttribute('aria-valuetext', '6%');
  await expect(page.locator('.band-handle')).toHaveCount(7);
  await expect(inspector.getByRole('button', { name: 'Add color' })).toBeDisabled();

  const { violations } = await axe(page);
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
});

test('Finish: Soften for every Pro style, Noise for Melt only', async ({ page }) => {
  await page.goto('/tools/gradient?style=melt');
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  const soften = inspector.getByRole('slider', { name: /^Soften,/ });
  await expect(soften).toHaveAttribute('aria-valuetext', '0px');
  await expect(inspector.getByRole('slider', { name: /^Noise,/ })).toHaveAttribute('aria-valuetext', '0%');
  await soften.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  await expect(soften).toHaveAttribute('aria-valuetext', '12px');
  // The Effects grain belongs to the other styles.
  await expect(inspector.getByRole('heading', { name: 'Effects' })).toHaveCount(0);

  await page.goto('/tools/gradient?style=kasane');
  await expect(inspector.getByRole('slider', { name: /^Soften,/ })).toBeVisible();
  await expect(inspector.getByRole('slider', { name: /^Noise,/ })).toHaveCount(0);
});

test('phone: Adjust sliders show their thumbs, and Export fits on screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/tools/gradient?style=melt');
  // The Adjust tab is hidden while the page loads; its sliders must still show a thumb once opened.
  await page.getByRole('button', { name: 'Adjust', exact: true }).click();
  const soften = page.getByRole('slider', { name: /^Soften,/ });
  await soften.scrollIntoViewIfNeeded();
  await expect(soften).toBeVisible();
  const hidden = await page.locator('[data-slot="slider-thumb"]').evaluateAll((ts) => ts.filter((t) => getComputedStyle(t).visibility === 'hidden').length);
  expect(hidden).toBe(0);

  // The Export dialog is taller than a small phone: it scrolls, so its button is reachable.
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export' });
  await dialog.getByRole('radio', { name: /Phone/ }).first().check();
  const button = dialog.getByRole('button', { name: 'Download 16-bit PNG' });
  await button.scrollIntoViewIfNeeded();
  await expect(button).toBeInViewport();
  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(667);
});
