import { expect, test, type Page } from '@playwright/test';
import { TOOLS } from '../src/data/tools';

// Found by using every tool on a phone as somebody new: what was just done is on the screen.

const PHONE = { width: 375, height: 760 };
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const panel = (page: Page, name: string) => page.getByRole('group', { name: 'Panels' }).getByRole('button', { name, exact: true });
const at = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
/** Words for those who cannot see what has changed; nothing covers the picture for it. */
const said = (page: Page) => page.locator('body > .sr-only[role=status]');
const messages = (page: Page) => page.locator('[data-sonner-toast]');

/** Pictures of one colour, by name and size. */
const pictures = (page: Page, list: [name: string, w: number, h: number, colour: string][]) => Promise.all(list.map(async ([name, w, h, colour]) => ({
  name, mimeType: 'image/png',
  buffer: Buffer.from(await page.evaluate(([ww, hh, fill]) => {
    const c = document.createElement('canvas'); c.width = ww as number; c.height = hh as number;
    const g = c.getContext('2d')!; g.fillStyle = fill as string; g.fillRect(0, 0, c.width, c.height);
    return c.toDataURL('image/png').split(',')[1];
  }, [w, h, colour]), 'base64'),
})));
const chooser = (page: Page) => page.waitForEvent('filechooser', { timeout: 15_000 });

test('on a phone, a tab opens at the start of its panel, and one opened before where it was left', async ({ page }) => {
  await page.setViewportSize(PHONE);
  for (const [tool, long, other] of [['gradient', 'Style', 'Colours'], ['app-icon', 'Background', 'Export']]) {
    await page.goto(`/tools/${tool}`);
    const tabs = page.getByRole('group', { name: 'Panels' }), title = page.getByRole('main').getByRole('heading', { name: other, exact: true });
    await expect(panel(page, long)).toBeVisible();
    // The tabs are still further down than they stick: nothing moves.
    await panel(page, other).click();
    expect(await at(page), tool).toBe(0);
    await panel(page, long).click();
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect.poll(() => at(page), tool).toBe(900);
    await panel(page, other).click();
    const under = async () => (await title.boundingBox())!.y - (await tabs.boundingBox())!.y - (await tabs.boundingBox())!.height;
    expect(await under(), `${tool}: right under the tabs`).toBeGreaterThanOrEqual(0);
    expect(await under(), `${tool}: right under the tabs`).toBeLessThan(60);
    await panel(page, long).click();
    expect(await at(page), `${tool}: where it was left`).toBe(900);
  }
});

for (const [name, size] of [['a phone', PHONE], ['a computer', { width: 1280, height: 800 }]] as const) {
  test(`on ${name}, the views of the gradient tool open at their top, and Back finds the place in the gallery`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/tools/gradient');
    // The page scrolls on a phone, <main> on a computer.
    const place = () => page.evaluate(() => Math.round(window.scrollY + document.querySelector('main')!.scrollTop));
    const down = (by: number) => page.evaluate((y) => { const main = document.querySelector('main')!; (main.scrollHeight > main.clientHeight ? main : window).scrollTo(0, y); }, by);
    await button(page, 'Gallery').click();
    const picks = page.getByRole('button', { name: /^Open .* in Studio$/ });
    await expect(picks.first()).toBeVisible();
    await down(600);
    await expect.poll(place).toBe(600);
    // One that is in sight now: pressing it does not scroll.
    await picks.nth(await picks.evaluateAll((all) => all.findIndex((e) => e.getBoundingClientRect().top > 100))).click();
    await expect(page.getByRole('region', { name: 'Canvas', exact: true })).toBeVisible();
    await expect.poll(place).toBe(0);
    await page.goBack();
    await expect(picks.first()).toBeAttached();
    await expect.poll(place).toBe(600);
    await page.goForward();
    await expect.poll(place).toBe(0);
    // A view that has not been open yet starts at its top, wherever the last one was.
    await page.goBack();
    await expect.poll(place).toBe(600);
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('nav button')].find((b) => b.textContent === 'Palettes')!.click());
    await expect(picks).toHaveCount(0);
    await expect.poll(place).toBe(0);
  });
}

test('gradient: on a phone every ring can be reached, none is behind the bar', async ({ page }) => {
  for (const size of [PHONE, { width: 320, height: 640 }, { width: 740, height: 360 }]) {
    await page.setViewportSize(size);
    await page.goto('/tools/gradient#s=mesh');
    const rings = page.locator('.stage-ring');
    await expect(rings.first()).toBeVisible();
    expect(await rings.count()).toBeGreaterThan(2);
    const covered = await rings.evaluateAll((all) => all.filter((r) => {
      const b = r.getBoundingClientRect();
      return !r.contains(document.elementFromPoint(b.left + b.width / 2, b.bottom - 3));
    }).length);
    expect(covered, `${size.width}`).toBe(0);
    const stage = (await page.locator('.stage').boundingBox())!, bar = (await page.getByRole('toolbar', { name: 'Canvas' }).boundingBox())!;
    expect(bar.y, `${size.width}`).toBeGreaterThanOrEqual(stage.y + stage.height);
  }
});

test('gradient: on a computer the list of styles goes to the one that is chosen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const inView = () => page.locator('.style-card[aria-pressed=true]').evaluate((c) => {
    const card = c.getBoundingClientRect(), list = c.closest('aside')!.getBoundingClientRect();
    return card.top >= list.top && card.bottom <= list.bottom;
  });
  await page.goto('/tools/gradient?style=glint');
  await expect(page.locator('.style-card[aria-pressed=true]')).toHaveText('Glint');
  await expect.poll(inView).toBe(true);
  expect(await at(page)).toBe(0);
  // One in sight is chosen: the list stays as it is.
  const top = () => page.getByRole('complementary', { name: 'Styles' }).evaluate((a) => a.scrollTop), before = await top();
  await page.locator('.style-card').filter({ hasText: 'Skyline' }).click();
  expect(await top()).toBe(before);
  // Chosen somewhere else, and out of sight.
  await page.getByRole('complementary', { name: 'Styles' }).evaluate((a) => { a.scrollTop = 0; });
  await button(page, /^Undo/).first().click();
  await expect(page.locator('.style-card[aria-pressed=true]')).toHaveText('Glint');
  await expect.poll(inView).toBe(true);
});

test('mockup studio: each picture goes to the device of its shape, and they can change places', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/tools/mockup');
  await panel(page, 'Scene').click();
  await page.getByRole('main').getByRole('button', { name: /^Laptop and phone/ }).click();
  await panel(page, 'Pictures').click();
  // The tall one first: the laptop would have had it.
  const input = page.locator('input[type=file]'), list = page.getByRole('main').getByRole('listitem');
  const [tall, wide, wider] = await pictures(page, [['app.png', 390, 844, '#E01010'], ['site.png', 1280, 800, '#10B010'], ['shop.png', 1440, 900, '#1010E0']]);
  await input.setInputFiles(tall);
  await expect(list).toHaveText(['app, 390×844On both devices']);
  await expect(said(page)).toHaveText('Picture added');
  await expect(messages(page)).toHaveCount(0);
  await input.setInputFiles(wide);
  await expect(list).toHaveText(['site, 1280×800On the laptop', 'app, 390×844On the phone']);
  // A third: the one of its own shape goes.
  await input.setInputFiles(wider);
  await expect(list).toHaveText(['shop, 1440×900On the laptop', 'app, 390×844On the phone']);
  await button(page, 'Swap them').click();
  await expect(list).toHaveText(['app, 390×844On the laptop', 'shop, 1440×900On the phone']);
  // A scene with one device shows the picture that suits it, and the other at a press.
  await panel(page, 'Scene').click();
  await page.getByRole('main').getByRole('button', { name: /^Browser window/ }).click();
  await panel(page, 'Pictures').click();
  await expect(list).toHaveText(['shop, 1440×900On the browser', 'app, 390×844Not in this scene']);
  await button(page, 'Show the other one').click();
  await expect(list).toHaveText(['app, 390×844On the browser', 'shop, 1440×900Not in this scene']);
});

test('mockup studio: no device runs out of a square or a tall picture', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/mockup');
  const scenes = page.getByRole('complementary', { name: 'Scene' }).getByRole('button'), shape = page.getByRole('group', { name: 'Picture shape' });
  await expect(scenes).toHaveCount(10);
  /** A narrow strip down each side of the picture, for each scene with something wide in it. */
  const sides = async () => {
    const all: Record<string, string> = {};
    for (const name of ['1:1', '4:5']) {
      await shape.getByRole('button', { name }).click();
      for (const scene of ['Laptop', 'Laptop, tilted', 'Laptop and phone', 'Business cards', 'Browser window']) {
        await scenes.filter({ hasText: scene }).first().click();
        await page.waitForTimeout(400);
        all[`${scene}, ${name}`] = await page.evaluate(() => {
          const c = document.querySelector<HTMLCanvasElement>('canvas[aria-label="Mockup preview"]')!, g = c.getContext('2d')!, w = Math.round(c.width * 0.015);
          return [0, c.width - w].map((x) => g.getImageData(x, 0, w, c.height).data.reduce((a, v, i) => (a * 31 + v * (i % 7 + 1)) >>> 0, 0)).join(' ');
        });
      }
    }
    return all;
  };
  const before = await sides();
  // Another colour and other screens: where nothing changes, there is no device.
  await page.getByRole('group', { name: 'Device colour' }).getByRole('button').nth(1).click();
  await page.locator('input[type=file]').setInputFiles(await pictures(page, [['app.png', 800, 800, '#E01010']]));
  await expect(page.getByText('app, 800×800')).toBeVisible();
  expect(await sides()).toEqual(before);
});

test('screenshot studio: a new picture gets the frame of its kind of screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/screenshot');
  const frame = (name: string) => page.getByRole('group', { name: 'Frame' }).getByRole('button', { name, exact: true }), input = page.locator('input[type=file]');
  const [tall, wide] = await pictures(page, [['app.png', 390, 844, '#E01010'], ['site.png', 1280, 800, '#10B010']]);
  await expect(frame('Browser')).toHaveAttribute('aria-pressed', 'true');
  await input.setInputFiles(tall);
  await expect(frame('Phone')).toHaveAttribute('aria-pressed', 'true');
  await input.setInputFiles(wide);
  await expect(frame('Browser')).toHaveAttribute('aria-pressed', 'true');
  // No frame is a choice, and it stays.
  await frame('None').click();
  await input.setInputFiles(tall);
  await expect(page.getByText('app, 390×844.')).toBeVisible();
  await expect(frame('None')).toHaveAttribute('aria-pressed', 'true');
});

test('showcase video: a picture shows as soon as it is added, each in a scene, and none is left empty', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/showcase-video');
  const scenes = page.getByRole('complementary', { name: 'Scenes' }).getByRole('listitem'), open = page.getByRole('complementary', { name: 'Scenes' }).locator('[aria-pressed=true]');
  const shows = page.getByRole('group', { name: 'Picture', exact: true }).locator('[aria-pressed=true]'), frame = (name: string) => page.getByRole('group', { name: 'Frame' }).getByRole('button', { name });
  const time = page.getByRole('slider', { name: 'Time' }), input = page.locator('input[type=file]');
  await expect(scenes).toHaveCount(3);
  const [app, site, card, extra] = await pictures(page, [['app.png', 390, 844, '#E01010'], ['site.png', 1280, 800, '#10B010'], ['card.png', 800, 800, '#1010E0'], ['extra.png', 1280, 720, '#808080']]);

  // The first goes to scene 2 (scene 1 has words), which opens; scene 3 has it too until there is another.
  await input.setInputFiles(app);
  await expect(open).toHaveText(/^2\. /);
  await expect(shows).toHaveAccessibleName('app');
  await expect(frame('Phone')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => Number(await time.inputValue())).toBeCloseTo(4.6, 1);
  await expect(messages(page)).toHaveCount(0);
  await scenes.nth(2).getByRole('button').first().click();
  await expect(shows).toHaveAccessibleName('app');
  await input.setInputFiles(site);
  await expect(open).toHaveText(/^3\. .*site/);
  await expect(frame('Browser')).toHaveAttribute('aria-pressed', 'true');

  // Two more at once: a scene for each.
  await input.setInputFiles([card, extra]);
  await expect(scenes).toHaveCount(5);
  await expect(open).toHaveText(/^4\. .*card/);
  await expect(scenes.nth(4)).toContainText('extra');

  // The scene under the time is the one to edit.
  await time.fill('0.5');
  await expect(open).toHaveText(/^1\. /);
  await time.fill('7');
  await expect(open).toHaveText(/^3\. /);

  // Another picture for the open scene brings the frame that suits it; without it, the scene shows the next.
  await page.getByRole('group', { name: 'Picture', exact: true }).getByRole('button', { name: 'app' }).click();
  await expect(frame('Phone')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Remove app').click();
  await expect(shows).toHaveAccessibleName('site');
  await expect(scenes).toHaveCount(5);

  // From the panel of a scene, a picture is for that scene.
  await scenes.nth(1).getByRole('button').first().click();
  const [file] = await Promise.all([chooser(page), button(page, 'Add picture').click()]);
  expect(file.isMultiple()).toBe(true);
  await file.setFiles(app);
  await expect(open).toHaveText(/^2\. /);
  await expect(shows).toHaveAccessibleName('app');
  await expect(scenes).toHaveCount(5);
});

test('logo intro: a new logo takes the place of the one before in every scene', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/logo-intro');
  const scenes = page.getByRole('complementary', { name: 'Scenes' }).getByRole('listitem'), shows = page.getByRole('group', { name: 'Logo', exact: true }).locator('[aria-pressed=true]');
  await expect(shows).toHaveAccessibleName('Sample logo');
  const [one, two] = await pictures(page, [['one.png', 400, 400, '#E01010'], ['two.png', 400, 400, '#10B010']]);
  for (const [file, name] of [[one, 'one'], [two, 'two']] as const) {
    await page.locator('input[type=file]').setInputFiles(file);
    for (const i of [0, 1]) {
      await scenes.nth(i).getByRole('button').first().click();
      await expect(shows).toHaveAccessibleName(name);
    }
  }
});

test('type scale: on a phone, what is found in your CSS is on the screen', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/tools/type-scale');
  await button(page, 'Your CSS').click();
  await page.getByRole('textbox', { name: 'Your CSS' }).fill('body { font-size: 15px } h1 { font-size: 44px } small { font-size: 12px }');
  const found = page.getByText('3 sizes in your file'), canvas = (await page.getByRole('region', { name: 'Canvas', exact: true }).boundingBox())!;
  await expect(found).toBeVisible();
  const box = (await found.boundingBox())!;
  expect(box.y + box.height).toBeLessThan(canvas.y + canvas.height);
});

test('a message on a phone is as wide as its words, in the middle', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/tools/shadow');
  await page.getByRole('button', { name: 'Download' }).filter({ visible: true }).click();
  await expect(messages(page)).toBeVisible();
  const box = (await messages(page).boundingBox())!;
  expect(box.width).toBeLessThan(300);
  expect(Math.abs(box.x - (PHONE.width - box.x - box.width))).toBeLessThanOrEqual(1);
});

test('a file is added, or opened, right where its picture or its text is', async ({ page }) => {
  await page.setViewportSize(PHONE);
  const [picture] = await pictures(page, [['sea.png', 640, 400, '#2060C0']]);
  await page.goto('/tools/contrast-checker');
  await button(page, 'On a picture').click();
  const [first] = await Promise.all([chooser(page), page.getByRole('button', { name: 'Add a picture' }).filter({ visible: true }).click()]);
  await first.setFiles(picture);
  await expect(said(page)).toHaveText('Picture added');
  await expect(messages(page)).toHaveCount(0);

  const css = { name: 'site.css', mimeType: 'text/css', buffer: Buffer.from('a { color: #2060C0; font-size: 17px }') };
  for (const [path, view] of [['/tools/color-converter', 'A whole file'], ['/tools/type-scale', 'Your CSS']]) {
    await page.goto(path);
    await button(page, view).click();
    const [file] = await Promise.all([chooser(page), page.getByRole('region', { name: 'Canvas', exact: true }).getByRole('button', { name: 'Open a file' }).click()]);
    await file.setFiles(css);
    await expect(page.getByRole('textbox', { name: 'site.css' })).toHaveValue(/#2060C0/);
  }
});

test.describe('with a finger', () => {
  // Before the page is made: Playwright's Firefox refuses to be a phone.
  test.skip(({ browserName }) => browserName !== 'chromium', 'WebKit on Linux says that there is no finger');
  test.use({ hasTouch: true, isMobile: true, viewport: PHONE });

  test('no tool speaks of dropping a file, which a finger cannot do', async ({ page }) => {
    test.slow();
    const words = () => page.getByRole('main').first().evaluate((m: HTMLElement) => m.innerText.split('\n').filter((l) => /\bdrop(ped)?\b|Ctrl/i.test(l)));
    for (const href of TOOLS.map((t) => t.href).filter((h) => h.startsWith('/tools/'))) {
      await page.goto(href);
      const tabs = page.getByRole('group', { name: 'Panels' }).getByRole('button'), views = page.getByRole('group', { name: /^(Show|Check|Convert|View|Kind)$/ }).getByRole('button');
      await expect(tabs.first()).toBeVisible();
      for (let v = 0; v < Math.max(1, await views.count()); v++) {
        if (await views.count()) await views.nth(v).click();
        for (let i = 0; i < await tabs.count(); i++) {
          await tabs.nth(i).click();
          expect(await words(), `${href}, ${v + 1}, tab ${i + 1}`).toEqual([]);
        }
      }
    }
  });
});
