import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

async function save(page: Page, button = 'Download') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: button }).click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
const format = (page: Page, name: string) => page.getByRole('group', { name: 'Format' }).getByRole('button', { name, exact: true }).click();

test('loaders: all twelve export an SVG that moves and a component without leftovers', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/loader');
  await expect(page.getByRole('heading', { level: 1, name: 'Loaders' })).toBeVisible();
  const list = page.getByRole('group', { name: 'Loader', exact: true }).getByRole('button');
  await expect(list).toHaveCount(12);
  const other = await page.context().newPage();
  for (let i = 0; i < 12; i++) {
    await list.nth(i).click();
    await format(page, 'SVG');
    const svg = await page.getByRole('region', { name: 'SVG code' }).textContent();
    expect(svg).not.toMatch(/NaN|undefined|pathLength/); // the last one is known to browsers alone: a ring would be a dotted line elsewhere
    // Valid XML on its own, and something in it is animated.
    const seen = await other.evaluate((x) => {
      const doc = new DOMParser().parseFromString(x!, 'image/svg+xml');
      document.body.replaceChildren(document.importNode(doc.documentElement, true));
      return { bad: !!doc.querySelector('parsererror'), moving: document.body.getAnimations({ subtree: true }).length };
    }, svg);
    expect(seen.bad).toBe(false);
    expect(seen.moving, `loader ${i}`).toBeGreaterThan(0);
    await format(page, 'React');
    expect(await page.getByRole('region', { name: 'React code' }).textContent()).not.toMatch(/ stroke-width=| style="|NaN|undefined/);
  }
  await format(page, 'HTML');
  await expect(page.getByRole('region', { name: 'HTML code' })).toContainText('role="status" aria-label="Loading"');
});

test('loaders: the GIF has every frame, loops, keeps the exact color; the draft comes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/loader');
  await page.getByRole('button', { name: 'Hop' }).click();
  await page.getByRole('slider', { name: 'Parts' }).focus();
  await page.keyboard.press('Home');
  await format(page, 'GIF');
  for (const ground of ['See-through', 'Black']) {
    await page.getByRole('button', { name: ground }).click();
    const gif = await save(page);
    expect(gif.name).toBe('hop-loader.gif');
    expect(gif.data.subarray(0, 6).toString()).toBe('GIF89a');
    expect(gif.data.readUInt16LE(6)).toBe(96);
    expect(gif.data.includes(Buffer.from('NETSCAPE2.0'))).toBe(true);
    expect(gif.data.includes(Buffer.from([0x3a, 0x5b, 0xff]))).toBe(true);
    // One control block a frame: 1000 ms at 40 ms each. Its first flag bit says see-through.
    const blocks = [...gif.data.toString('latin1').matchAll(/\x21\xf9\x04([\s\S])\x04\x00/g)];
    expect(blocks).toHaveLength(25);
    expect(blocks.every((b) => (b[1].charCodeAt(0) & 1) === (ground === 'Black' ? 0 : 1))).toBe(true);
  }
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(() => page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Hop' })).toHaveAttribute('aria-pressed', 'true');
});

test('sounds: the WAV files and the script hold the same samples, never too loud', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/ui-sounds');
  await expect(page.getByRole('heading', { level: 1, name: 'UI sounds' })).toBeVisible();
  await page.getByRole('button', { name: 'Arcade' }).click();
  await page.getByRole('slider', { name: 'Volume' }).focus();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('checkbox', { name: /In the export/ }).uncheck();

  const { name, data } = await save(page, 'Download all');
  expect(name).toBe('ui-sounds.zip');
  // Files are stored as they are in the ZIP: read them from its local headers.
  const files = new Map<string, Buffer>();
  for (let at = 0; data.readUInt32LE(at) === 0x04034b50;) {
    const size = data.readUInt32LE(at + 18), n = data.readUInt16LE(at + 26), from = at + 30 + n + data.readUInt16LE(at + 28);
    files.set(data.subarray(at + 30, at + 30 + n).toString(), data.subarray(from, from + size));
    at = from + size;
  }
  expect([...files.keys()].filter((f) => f.endsWith('.wav'))).toHaveLength(10);
  expect(files.has('wav/delete.wav')).toBe(false);
  expect(files.get('SOUNDS.md')!.toString()).not.toContain("play('delete')");
  const script = files.get('ui-sounds.js')!.toString();
  // The script is for someone's own site. Ours runs no code but its own (next.config.ts), so not here.
  const own = await page.context().newPage();
  await own.route('http://own.test/', (r) => r.fulfill({ contentType: 'text/html', body: '' }));
  await own.goto('http://own.test/');
  for (const id of ['tap', 'success', 'notify']) {
    const made = await own.evaluate(async ([code, x]) => {
      const m = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      return [...(m.render(x) as Float32Array)].map((v) => Math.round(v * 32767));
    }, [script, id]);
    const file = files.get(`wav/${id}.wav`)!;
    expect(file.readUInt32LE(24)).toBe(44100);
    expect(file.length).toBe(44 + made.length * 2);
    let off = 0, peak = 0;
    made.forEach((v, i) => { off = Math.max(off, Math.abs(v - file.readInt16LE(44 + i * 2))); peak = Math.max(peak, Math.abs(v)); });
    expect(off, id).toBeLessThanOrEqual(1);
    expect(peak, id).toBeGreaterThan(2000);
    expect(peak, id).toBeLessThan(32767 * 0.95);
  }
  await page.reload();
  await expect(page.getByRole('button', { name: /^Delete/ })).toContainText('Left out');
});

test('sounds: a click plays, and says which sound is picked', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { started: number };
    w.started = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { w.started++; return start.apply(this, a); };
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/ui-sounds');
  const started = () => page.evaluate(() => (window as unknown as { started: number }).started);
  expect(await started()).toBe(0);
  await page.getByRole('button', { name: /^Success/ }).click();
  await expect(page.getByRole('button', { name: /^Success/ })).toHaveAttribute('aria-pressed', 'true');
  expect(await started()).toBe(1);
  await page.getByRole('button', { name: 'Send a form' }).click();
  expect(await started()).toBe(4);
  await page.getByRole('button', { name: 'Six in a row' }).click();
  expect(await started()).toBe(10);
});

for (const theme of ['light', 'dark'] as const) {
  for (const [path, first, panels] of [['loader', 'Loaders', ['Look', 'Export', 'Loaders']], ['ui-sounds', 'Character', ['Sound', 'Export', 'Character']]] as const) {
    test(`${path}: no axe violations, ${theme}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/tools/${path}`);
      await page.getByRole('heading', { name: first, level: 2, exact: true }).waitFor();
      const check = async (where: string) => {
        const { violations } = await axe(page);
        expect(violations.map((v) => `${where} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      };
      await check('1280');
      await page.setViewportSize({ width: 375, height: 812 });
      for (const name of panels) {
        await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name }).click();
        await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
        await check(`375 ${name}`);
      }
    });
  }
}
