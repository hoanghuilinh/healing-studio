import { expect, test } from '@playwright/test';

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
