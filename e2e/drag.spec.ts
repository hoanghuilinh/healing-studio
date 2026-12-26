import { expect, test, type Locator, type Page } from '@playwright/test';

// A right click opens the menu of the browser, to save the picture for one. On a Mac and on Linux it opens with the press,
// and the page never hears that the button is up: what lies under the mouse must not go along with it from then on.
const THINGS: [path: string, thing: string][] = [
  ['gradient?style=mesh', '.stage-ring'], ['gradient?style=aurora', '.ramp-handle:nth-child(2)'], ['gradient?style=rang', '.band-handle'], ['css-gradient', '.stage-ring'],
  ['css-gradient', '[data-stop="1"]'], ['image-palette', '.stage-ring'], ['easing', 'circle[data-handle]'], ['color-converter', '[role=slider][aria-label^="Lightness and"]'],
];

for (const [path, name] of THINGS) {
  test(`${path}, ${name}: only a drag moves it`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/tools/${path}`);
    const thing = page.locator(name).first();
    await thing.scrollIntoViewIfNeeded();
    const place = async () => { const b = (await thing.boundingBox())!; return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; };
    // It stands where it belongs once two looks agree.
    let from = await place();
    await expect(async () => { const before = from; from = await place(); expect(from).toEqual(before); }).toPass();
    // To the left and down: there is room that way for each of them.
    const go = (x: number, y: number) => page.mouse.move(from.x + x, from.y + y, { steps: 8 });

    await go(0, 0);
    await page.mouse.down({ button: 'right' });
    await go(-32, 14);
    await page.mouse.up({ button: 'right' });
    await page.keyboard.press('Escape');
    expect(await place()).toEqual(from);

    // The press of a Mac with Control: a first button, and no word of its end.
    await go(0, 0);
    await page.evaluate(() => { for (const type of ['pointerup', 'mouseup', 'click']) addEventListener(type, (e) => e.stopImmediatePropagation(), { capture: true, once: true }); });
    await page.mouse.down();
    await page.mouse.up();
    await go(-32, 14);
    expect(await place()).toEqual(from);

    await go(0, 0);
    await page.mouse.down();
    await go(-32, 14);
    await page.mouse.up();
    await expect.poll(async () => { const to = await place(); return Math.hypot(to.x - from.x, to.y - from.y); }).toBeGreaterThan(10);
  });
}

// WCAG 2.5.7: whoever cannot hold and pull, with a tremor or a pointer on the head, gets there with single presses.
const percent = (page: Page, thing: string, side: 'left' | 'top' = 'left') => page.locator(thing).first().evaluate((el, s) => Math.round(parseFloat((el as HTMLElement).style[s])), side);
/** A press on the line of a slider, `at` of the way along it. */
const slide = async (where: Locator, label: string, at: number) => {
  const line = where.locator('[data-slot=slider]', { has: where.page().getByRole('slider', { name: label, exact: true }) });
  await line.scrollIntoViewIfNeeded();
  const b = (await line.boundingBox())!;
  await where.page().mouse.click(b.x + b.width * at, b.y + b.height / 2);
};

test('without dragging: the place of a color, and the center, on sliders', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/gradient?style=mesh');
  await page.locator('.stage-ring').first().click();
  const dialog = page.getByRole('dialog', { name: 'Edit color' });
  await expect(dialog).toBeVisible();
  await expect.poll(async () => { const a = await dialog.boundingBox(); await page.waitForTimeout(80); return JSON.stringify(a) === JSON.stringify(await dialog.boundingBox()); }).toBe(true);
  const stands = await dialog.boundingBox();
  await slide(dialog, 'Across', 0.75);
  await slide(dialog, 'Down', 0.25);
  await expect.poll(async () => Math.abs((await percent(page, '.stage-ring')) - 75)).toBeLessThan(8);
  await expect.poll(async () => Math.abs((await percent(page, '.stage-ring', 'top')) - 25)).toBeLessThan(8);
  // The ring goes, the sliders stay under the pointer.
  expect(await dialog.boundingBox()).toEqual(stands);

  await page.goto('/tools/gradient?style=radial');
  const adjust = page.locator('section', { has: page.getByRole('heading', { name: 'Adjust' }) }).last();
  await slide(adjust, 'Center, across', 0.25);
  await expect.poll(async () => Math.abs((await percent(page, '.stage-ring.is-center')) - 25)).toBeLessThan(8);
  await page.getByRole('button', { name: 'Reset sliders' }).click();
  await expect.poll(() => percent(page, '.stage-ring.is-center')).toBe(50);
  await page.getByRole('button', { name: /^Edit / }).nth(1).click();
  await slide(dialog, 'Position', 0.5);
  await expect.poll(async () => Math.abs((await percent(page, '.ramp-handle:nth-child(2)')) - 50)).toBeLessThan(8);

  await page.goto('/tools/gradient?style=rang');
  const line = await percent(page, '.band-handle');
  await page.getByRole('button', { name: /^Edit / }).first().click();
  // Never past the line after it.
  await slide(dialog, 'Reaches to', 0.02);
  await expect.poll(() => percent(page, '.band-handle')).toBeLessThan(line);
});

test('without dragging: a ring on a picture goes where the next press is', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/image-palette');
  const ring = page.locator('.stage-ring').first(), picture = page.getByRole('img', { name: 'Your picture' }), all = (await picture.boundingBox())!;
  const at = (x: number, y: number) => page.mouse.click(all.x + all.width * x, all.y + all.height * y), stands = () => ring.getAttribute('style');
  const before = await stands();
  // Nothing was pressed yet.
  await at(0.03, 0.03);
  expect(await stands()).toBe(before);
  await ring.click();
  await at(0.03, 0.04);
  await expect.poll(async () => [await percent(page, '.stage-ring'), await percent(page, '.stage-ring', 'top')].join()).toBe('3,4');
  // Once: the press after it is not for the ring any more, and neither is the one after a drag.
  const after = await stands();
  await at(0.03, 0.5);
  expect(await stands()).toBe(after);
  const b = (await ring.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 60, b.y + 40, { steps: 5 });
  await page.mouse.up();
  const dragged = await stands();
  expect(dragged).not.toBe(after);
  await at(0.03, 0.5);
  expect(await stands()).toBe(dragged);
});

test('without dragging: the rest of a picture that is seen from near', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/transparent-background');
  const more = (side: string) => page.getByRole('button', { name: `See more ${side}` }), nearer = page.getByRole('button', { name: 'Zoom in' });
  await expect(page.locator('[data-stage]')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByRole('button', { name: /^See more/ })).toHaveCount(0);
  for (let i = 0; i < 4; i++) await nearer.click();
  await expect(more('on the left')).toBeVisible();
  // A press at a time, until its edge is there. None of them is for the picture under the button.
  for (const side of ['on the right', 'below']) {
    for (let i = 0; i < 9 && await more(side).count(); i++) await more(side).click();
    await expect(more(side)).toHaveCount(0);
  }
  await expect(more('on the left')).toBeVisible();
  await expect(page.getByRole('banner').getByRole('button', { name: /^Undo/ })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: 'Fit', exact: true }).click();
  await expect(page.getByRole('button', { name: /^See more/ })).toHaveCount(0);
});

test('without dragging: words on a picture, and the corners of a frame', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/contrast-checker#picture');
  const words = page.getByRole('slider', { name: /Drag or use the arrow keys/ }), picture = (await page.getByRole('img', { name: 'A lake between hills, as a sample' }).boundingBox())!;
  const middle = async () => { const b = (await words.boundingBox())!; return Math.round(((b.x + b.width / 2 - picture.x) / picture.width) * 100); };
  const before = await middle();
  await page.mouse.click(picture.x + picture.width * 0.6, picture.y + 8);
  expect(await middle()).toBe(before);
  await words.click();
  await page.mouse.click(picture.x + picture.width * 0.6, picture.y + picture.height * 0.8);
  await expect.poll(async () => Math.abs((await middle()) - 60)).toBeLessThan(2);

  await page.goto('/tools/transparent-background');
  await page.getByRole('button', { name: 'Choose a part' }).click();
  const frame = page.getByRole('slider', { name: /^The part to use/ }), whole = (await frame.boundingBox())!;
  const at = (x: number, y: number) => page.mouse.click(whole.x + whole.width * x, whole.y + whole.height * y), says = (text: RegExp) => expect(frame).toHaveAttribute('aria-valuetext', text);
  // Both in the same quarter of the picture.
  await at(0.1, 0.1);
  await says(/^10% from the left, (9|10|11)% from the top, 90% wide/);
  await at(0.4, 0.4);
  await says(/^10% from the left, (9|10|11)% from the top, 30% wide, (29|30|31)% high/);
  // Then only the corner that is nearest.
  await at(0.6, 0.5);
  await says(/^10% from the left, (9|10|11)% from the top, 50% wide, (39|40|41)% high/);
});
