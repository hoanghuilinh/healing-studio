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
  const ring = '<circle cx="12" cy="12" r="9" fill="#2F6BFF"/></svg>';
  for (const [name, open, size] of [
    ['copied', '<svg viewBox="0 0 24 24">', '1024×1024'],
    ['linked', '<svg viewBox="0 0 24 24"><defs><path id="a" d="M0 0h1"/></defs><use xlink:href="#a"/>', '1024×1024'],
    ['em', '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 48 24">', '1024×512'],
    ['small', '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">', '1024×1024'],
    ['large', '<svg xmlns="http://www.w3.org/2000/svg" width="800px" height="600px" viewBox="0 0 24 18">', '800×600'],
  ]) {
    await pick(page, `${name}.svg`, 'image/svg+xml', open + ring);
    await expect(page.getByText(`${name}, ${size}.`)).toBeVisible();
  }
  // The drawing grows with the picture: the blue ring's middle is in the middle.
  await pick(page, 'middle.svg', 'image/svg+xml', `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">${ring}`);
  await expect(page.getByText('middle, 1024×1024.')).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('canvas[aria-label="Preview with effects"]') as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(Math.floor(c.width * 0.75), Math.floor(c.height / 2), 1, 1).data;
    return d[3];
  })).toBeGreaterThan(200);
});

test('adding pictures: a file that cannot be used says why', async ({ page }) => {
  for (const [name, type, message] of [
    ['notes.pdf', 'application/pdf', /Use a PNG, JPG/],
    ['IMG_0001.HEIC', '', /Only Safari opens HEIC/],
    ['broken.png', 'image/png', /could not be opened/],
  ] as const) {
    await page.goto('/tools/screenshot');
    await page.locator('input[type=file]').waitFor({ state: 'attached' });
    await drop(page, name, type);
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: message }), name).toBeVisible();
  }
});
