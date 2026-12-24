import { expect, test, type Page } from '@playwright/test';

const pick = (page: Page, name: string, mimeType: string, text: string) => page.locator('input[type=file]').first().setInputFiles({ name, mimeType, buffer: Buffer.from(text) });
/** Drops a file on the page, with the type the system gave it. */
const drop = (page: Page, name: string, type: string) => page.evaluate(([n, t]) => {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(new File(['not a picture'], n, { type: t }));
  window.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
}, [name, type]);

test('adding pictures: SVG icons open large, also without a namespace or a size', async ({ page }) => {
  await page.goto('/tools/image-effects');
  const disc = (as: string, dark: boolean) => `<${as} cx="12" cy="12" r="9" fill="${dark ? '#111111' : '#EEEEEE'}"/>`;
  /** What is a quarter of the way in, where every disc is: it grows with the picture. One is dark, the next one light, so that the one before will not do. */
  const drawn = (name: string, dark: boolean) => expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('canvas[aria-label="Preview with effects"]') as HTMLCanvasElement;
    const [r, , , a] = c.getContext('2d')!.getImageData(Math.floor(c.width / 4), Math.floor(c.height / 2), 1, 1).data;
    return a < 200 ? 'nothing' : r < 128 ? 'dark' : 'light';
  }), name).toBe(dark ? 'dark' : 'light');
  let dark = false;
  for (const [name, open, size] of [
    ['copied', '<svg viewBox="0 0 24 24">', '1024×1024'],
    ['linked', '<svg viewBox="0 0 24 24"><defs><path id="a" d="M0 0h1"/></defs><use xlink:href="#a"/>', '1024×1024'],
    // As a page may write it, though no file may.
    ['loose', '<svg viewBox="0 0 24 24" width=24 height=24 class=icon hidden :class="big" @click="go" x-on:click.once="go"><title>Ring &nbsp; & more</title><sketch:page/>', '1024×1024'],
    ['late', '\n  <?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">', '1024×1024'],
    ['em', '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 48 24">', '1024×512'],
    ['small', '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">', '1024×1024'],
    ['large', '<svg xmlns="http://www.w3.org/2000/svg" width="800px" height="600px" viewBox="0 0 24 18">', '800×600'],
  ]) {
    dark = !dark;
    await pick(page, `${name}.svg`, 'image/svg+xml', `${open}${disc('circle', dark)}</svg>`);
    await expect(page.getByText(`${name}, ${size}.`)).toBeVisible();
    await drawn(name, dark);
  }
  // With a prefix before the name of every part.
  await pick(page, 'prefixed.svg', 'image/svg+xml', `<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${disc('s:circle', !dark)}</s:svg>`);
  await expect(page.getByText('prefixed, 1024×1024.')).toBeVisible();
  await drawn('prefixed', !dark);
});

test('adding pictures: a file that cannot be used says why', async ({ page }) => {
  for (const [name, type, message] of [
    ['notes.pdf', 'application/pdf', /Use a PNG, JPG/],
    ['IMG_0001.HEIC', '', /could not be opened/], // by its name alone
    ['broken.png', 'image/png', /could not be opened/],
  ] as const) {
    await page.goto('/tools/screenshot');
    await page.locator('input[type=file]').waitFor({ state: 'attached' });
    await drop(page, name, type);
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: message }), name).toBeVisible();
  }
});
