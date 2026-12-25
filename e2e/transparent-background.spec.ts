import { expect, test, type Page } from '@playwright/test';
import { pageErrors, refusals } from './errors';
import { live } from './live';
import { give } from './paste';
import { unzip } from './unzip';

const HREF = '/tools/transparent-background', stage = '[role=application]';
/** A picture drawn in the page: `draw` is code that has a 2D context `g`, on white unless it is to be see-through. */
async function drawn(page: Page, name: string, width: number, height: number, draw: string, { type = 'image/png', clear = false } = {}) {
  const b64 = await page.evaluate(async ([width, height, draw, type, clear]) => {
    const c = Object.assign(document.createElement('canvas'), { width, height }), g = c.getContext('2d')!;
    if (!clear) { g.fillStyle = '#fff'; g.fillRect(0, 0, width, height); }
    new Function('g', draw)(g);
    return c.toDataURL(type, 0.92).split(',')[1];
  }, [width, height, draw, type, clear] as const);
  return { name, mimeType: type, buffer: Buffer.from(b64, 'base64') };
}
/** What is on the stage is what was asked for. */
const ready = (page: Page) => expect(page.locator(`${stage}[aria-busy=false]`)).toBeVisible({ timeout: 20_000 });
async function open(page: Page, width = 1280, height = 860) {
  await page.setViewportSize({ width, height });
  await page.goto(HREF);
  await live(page, stage);
  await ready(page);
}
async function bring(page: Page, file: Awaited<ReturnType<typeof drawn>>) {
  await give(page, 'drop', [file]);
  await expect(page.getByText(`${file.name.replace(/\.\w+$/, '')}, `)).toBeAttached();
  await ready(page);
}
async function save(page: Page, name: string | RegExp = 'Download') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name, exact: true }).first().click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** The pixels of a PNG. */
async function pixels(page: Page, png: Buffer) {
  expect(png.toString('hex', 0, 8)).toBe('89504e470d0a1a0a');
  const { width, height, b64 } = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const { naturalWidth: width, naturalHeight: height } = img, g = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, width, height); let s = ''; for (let i = 0; i < data.length; i += 32768) s += String.fromCharCode(...data.subarray(i, i + 32768));
    return { width, height, b64: btoa(s) };
  }, png.toString('base64'));
  const data = Buffer.from(b64, 'base64');
  return { width, height, data, at: (x: number, y: number) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)] };
}
const chip = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true });

// A blue ring, and a green badge with a white star, whose middle is the middle of all there is.
const RING = "g.strokeStyle='#143CC8';g.lineWidth=30;g.beginPath();g.arc(200,150,80,0,7);g.stroke()";
const STAR = "g.fillStyle='#0F7A4A';g.beginPath();g.arc(200,150,100,0,7);g.fill();g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const r=i%2?26:62,a=i*Math.PI/5-Math.PI/2;g.lineTo(200+r*Math.cos(a),150+r*Math.sin(a))}g.fill()";

test('transparent background: a JPG of a logo is dropped, and comes out without its white', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Transparent background');
  await bring(page, await drawn(page, 'My brand.jpg', 400, 300, RING, { type: 'image/jpeg' }));
  await expect(page.getByText('1 part looks like the background, as in an “o”. Taken out.')).toBeVisible();
  const { name, data } = await save(page), out = await pixels(page, data);
  expect(name).toBe('my-brand-transparent.png');
  // Without the room around it: the ring is 190 pixels wide.
  for (const side of [out.width, out.height]) { expect(side).toBeGreaterThan(187); expect(side).toBeLessThan(196); }
  const mid = Math.floor(out.width / 2);
  expect([out.at(1, 1)[3], out.at(mid, mid)[3]], 'the corner and the hole').toEqual([0, 0]);
  const blue = out.at(16, mid);
  expect(blue[3]).toBe(255); [20, 60, 200].forEach((v, k) => expect(Math.abs(blue[k] - v)).toBeLessThan(12));
  // On black no light rim is left.
  let light = 0; for (let o = 0; o < out.data.length; o += 4) light = Math.max(light, (Math.min(out.data[o], out.data[o + 1]) * out.data[o + 3]) / 255);
  expect(light).toBeLessThan(75);
  // With all the room it had.
  await page.getByRole('checkbox', { name: 'Trim' }).click();
  await expect(page.getByText('A PNG of 400×300 pixels.')).toBeVisible();
  const whole = await pixels(page, (await save(page)).data);
  expect([whole.width, whole.height, whole.at(200, 150)[3]]).toEqual([400, 300, 0]);
  expect(errors).toEqual([]); expect(refused).toEqual([]);
});

test('transparent background: in one color, square, smaller, and all versions in a ZIP', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'brand.png', 400, 300, `${RING};g.fillStyle='#C81E3C';g.fillRect(300,60,60,180)`));
  await chip(page, 'Color of the logo or the ink', 'White').click();
  await page.getByRole('checkbox', { name: 'Square' }).click();
  await chip(page, 'Room around it', '10%').click();
  await expect(page.getByText(/A PNG of (\d+)×\1 pixels\./)).toBeVisible();
  await ready(page);
  const out = await pixels(page, (await save(page)).data);
  expect(out.width).toBe(out.height);
  for (let o = 0; o < out.data.length; o += 4) if (out.data[o + 3] > 200 && (out.data[o] < 250 || out.data[o + 1] < 250 || out.data[o + 2] < 250)) throw new Error(`not white at ${o / 4}`);
  const files = unzip((await save(page, 'Download a ZIP')).data);
  expect([...files.keys()]).toEqual(['brand-color.png', 'brand-black.png', 'brand-white.png']);
  const colors = await Promise.all([...files.values()].map(async (png) => { const p = await pixels(page, png); return p.at(Math.round(p.width * 0.5 + p.width * 0.35), p.height >> 1); }));
  expect(colors.map((c) => c[3])).toEqual([255, 255, 255]);
  expect(colors[1].slice(0, 3)).toEqual([0, 0, 0]); expect(colors[2].slice(0, 3)).toEqual([255, 255, 255]); expect(colors[0][0]).toBeGreaterThan(190);
});

test('transparent background: a press takes a part out and brings it back, by mouse, by key, and undo knows it', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'star.png', 400, 300, STAR));
  const middle = async () => { await ready(page); const p = await pixels(page, (await save(page)).data); return p.at(p.width >> 1, p.height >> 1)[3]; }, app = page.locator(stage);
  expect(await middle(), 'the star is a shape, not a hole').toBe(255);
  const box = (await app.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  expect(await middle()).toBe(0);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  expect(await middle()).toBe(255);
  await page.getByRole('banner').getByRole('button', { name: /^Undo/ }).click();
  expect(await middle()).toBe(0);
  await page.getByRole('button', { name: 'Start over' }).click();
  expect(await middle()).toBe(255);
  // Enter shows the crosshair in the middle, or presses where it stands.
  await app.focus();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight');
  await expect(page.getByText(/A part of the picture, 50% from the left, 50% from the top/)).toBeAttached();
  await page.keyboard.press('Enter');
  expect(await middle()).toBe(0);
  // Nearer, and back.
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(page.getByRole('button', { name: 'Fit' })).toBeEnabled();
  await page.getByRole('button', { name: 'Fit' }).click();
  await expect(page.getByRole('button', { name: 'Fit' })).toBeDisabled();
});

test('transparent background: parts that are pressed one right after the other come back one by one', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'two.png', 400, 200, "g.fillStyle='#C81E3C';g.fillRect(20,20,170,160);g.fillStyle='#143CC8';g.fillRect(210,20,170,160)"));
  const { x, y, width, height } = (await page.locator(stage).boundingBox())!, undo = page.getByRole('banner').getByRole('button', { name: /^Undo/ });
  for (const side of [-60, 60]) await page.mouse.click(x + width / 2 + side, y + height / 2);
  await undo.click();
  await expect(page.getByText('A PNG of 170×160 pixels.')).toBeVisible();
  await undo.click();
  await expect(page.getByText('A PNG of 360×160 pixels.')).toBeVisible();
  await expect(undo).toBeDisabled();
});

test('transparent background: only a part of the picture is used', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'two.png', 400, 200, "g.fillStyle='#C81E3C';g.fillRect(40,60,80,80);g.fillStyle='#143CC8';g.fillRect(260,50,100,100)"));
  await expect(page.getByText('A PNG of 320×100 pixels.')).toBeVisible();
  await page.getByRole('button', { name: 'Choose a part' }).click();
  const frame = page.getByRole('group', { name: /^The part to use/ }), all = (await frame.boundingBox())!;
  // Around the blue one.
  await page.mouse.move(all.x + all.width * 0.55, all.y + all.height * 0.15); await page.mouse.down(); await page.mouse.move(all.x + all.width * 0.8, all.y + all.height / 2); await page.mouse.move(all.x + all.width - 1, all.y + all.height - 2); await page.mouse.up();
  await expect(frame).toHaveAccessibleName(/^The part to use: (54|55|56)% from the left/);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('A PNG of 100×100 pixels.')).toBeVisible();
  // By key.
  await page.getByRole('button', { name: 'Choose a part' }).click();
  await frame.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(frame).toHaveAccessibleName(/^The part to use: (53|54|55)% from the left/);
  await page.getByRole('button', { name: 'Whole picture' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('A PNG of 320×100 pixels.')).toBeVisible();
});

test('transparent background: a signature comes off its paper, in one color, without the line below', async ({ page }) => {
  await open(page);
  await chip(page, 'Samples', 'Signature').click();
  await ready(page);
  await expect(chip(page, 'What it is', 'Signature or ink on paper')).toHaveAttribute('aria-pressed', 'true');
  const { name, data } = await save(page), out = await pixels(page, data);
  expect(name).toBe('sample-signature-transparent.png');
  const inks = new Set<string>(); let much = 0; for (let o = 0; o < out.data.length; o += 4) if (out.data[o + 3] === 255) { inks.add(out.data.subarray(o, o + 3).join()); much++; }
  expect(inks.size, 'one ink').toBe(1);
  expect(much / (out.width * out.height)).toBeLessThan(0.2);
  const lines = page.getByRole('checkbox', { name: 'Keep straight lines' });
  await lines.click();
  await ready(page);
  const wider = await pixels(page, (await save(page)).data);
  expect(wider.width).toBeGreaterThan(out.width);
});

test('transparent background: a soft shadow is kept as one, or goes', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'button.png', 300, 200, "g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=24;g.shadowOffsetY=10;g.fillStyle='#143CC8';g.beginPath();g.arc(150,90,60,0,7);g.fill()"));
  const box = page.getByRole('checkbox', { name: 'Keep the shadow' }), disc = 120;
  await expect(box).toBeChecked();
  const soft = await pixels(page, (await save(page)).data);
  expect(soft.height).toBeGreaterThan(disc + 14);
  const under = soft.at(soft.width >> 1, soft.height - 14);
  expect(under[3]).toBeGreaterThan(3); expect(under[3]).toBeLessThan(120); expect(Math.max(...under.slice(0, 3))).toBeLessThan(70);
  await box.click();
  await ready(page);
  const bare = await pixels(page, (await save(page)).data);
  expect(Math.abs(bare.height - disc)).toBeLessThan(4);
});

test('transparent background: says so when there is little it can do', async ({ page }) => {
  await open(page);
  const says = page.getByRole('status').filter({ hasText: /\S/ }), download = page.getByRole('banner').getByRole('button', { name: 'Download' });
  // Leaves: no two places are alike.
  await bring(page, await drawn(page, 'garden.png', 360, 240, "for(let y=0;y<240;y+=4)for(let x=0;x<360;x+=4){const v=60+50*Math.sin(x/9)*Math.cos(y/11)+30*Math.sin(x*y/700);g.fillStyle=`rgb(${v+30},${v+80},${v})`;g.fillRect(x,y,4,4)}"));
  await expect(says.filter({ hasText: 'This looks like a photo.' })).toBeVisible();
  await bring(page, await drawn(page, 'empty.png', 100, 80, ''));
  await expect(says.filter({ hasText: 'Nothing is left of it.' })).toBeVisible();
  await expect(download).toBeDisabled();
  await bring(page, await drawn(page, 'clear.png', 400, 300, RING, { clear: true }));
  await expect(says.filter({ hasText: 'You can see through this one already.' })).toBeVisible();
  const out = await pixels(page, (await save(page)).data);
  expect(out.at(out.width >> 1, 15)).toEqual([20, 60, 200, 255]);
  // A color of one's own goes instead.
  await expect(download).toBeEnabled();
});

test('transparent background: works without workers, and on a large picture', async ({ page }) => {
  await page.route(/turbopack-worker/, (r) => r.abort());
  await open(page);
  await bring(page, await drawn(page, 'large.jpg', 2400, 1200, "g.fillStyle='#143CC8';g.fillRect(200,200,2000,800);g.fillStyle='#fff';g.beginPath();g.arc(1200,600,250,0,7);g.fill()", { type: 'image/jpeg' }));
  const { width, height, at } = await pixels(page, (await save(page)).data);
  expect(Math.abs(width - 2000)).toBeLessThan(3); expect(Math.abs(height - 800)).toBeLessThan(3);
  expect([at(1000, 400)[3], at(100, 400)[3]]).toEqual([0, 255]);
});

for (const [name, path, there] of [['Favicon and app icon', '/tools/app-icon', 'Remove star'], ['Logo grid', '/tools/logo-grid', 'Remove star'], ['Screenshot studio', '/tools/screenshot', 'Remove star']] as const) {
  test(`transparent background: goes on to ${name}`, async ({ page }) => {
    await open(page);
    await bring(page, await drawn(page, 'star.png', 400, 300, STAR));
    await page.getByRole('button', { name, exact: true }).click();
    await page.waitForURL(`**${path}**`);
    await expect(page.getByRole('main').getByRole('button', { name: there })).toBeAttached();
    expect(await page.evaluate(() => sessionStorage.getItem('gs-handoff-v1')), 'nothing of it is left behind').toBeNull();
  });
}

test('transparent background: a logo goes into a QR code', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'star.png', 400, 300, STAR));
  await page.getByRole('button', { name: 'QR code', exact: true }).click();
  await page.waitForURL('**/tools/qr-code**');
  await expect(page.getByText('star, 200×200.')).toBeAttached();
});

test('transparent background: how it is to look stays for the next time, the picture does not', async ({ page }) => {
  await open(page);
  await bring(page, await drawn(page, 'star.png', 400, 300, STAR));
  await chip(page, 'Color of the logo or the ink', 'Black').click();
  await page.getByRole('checkbox', { name: 'Square' }).click();
  await chip(page, 'Inside the logo', 'Keep').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gs-transparent-background-draft-v1'))).toContain('"stays"');
  await page.reload();
  await live(page, stage);
  await ready(page);
  await expect(chip(page, 'Color of the logo or the ink', 'Black')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox', { name: 'Square' })).toBeChecked();
  await expect(page.getByText('Showing a sample.')).toBeVisible();
  await expect(chip(page, 'Inside the logo', 'Automatic'), 'what was done to one picture is not done to the next').toHaveAttribute('aria-pressed', 'true');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 760 }, hasTouch: true });
  test('transparent background: a tap takes a part out, and the file is one tap away', async ({ page }) => {
    await open(page, 375, 760);
    await bring(page, await drawn(page, 'star.png', 400, 300, STAR));
    const box = (await page.locator(stage).boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await ready(page);
    const out = await pixels(page, (await save(page)).data);
    expect(out.at(out.width >> 1, out.height >> 1)[3]).toBe(0);
    await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Color' }).click();
    await chip(page, 'See it on', 'Black').click();
    await expect(chip(page, 'See it on', 'Black')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
