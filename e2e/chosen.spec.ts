import { expect, test, type Page } from '@playwright/test';
import { pageErrors } from './errors';

// The kind of file somebody picked is there the next time they come, in every tool that asks for one.

const PICKS: Record<string, string> = {
  'css-gradient': 'Tailwind', 'design-kit': 'shadcn/ui', easing: 'Tailwind', glass: 'Tailwind', shadow: 'Tailwind', shimmer: 'Tailwind', 'type-scale': 'Tailwind', shape: 'Tailwind', loader: 'React', 'ui-sounds': 'AI guide',
  screenshot: 'JPG', mockup: 'JPG', 'image-effects': 'JPG', 'logo-grid': 'PNG', 'qr-code': 'SVG', pattern: 'PNG tile', 'showcase-video': 'WebM', 'logo-intro': 'GIF',
};
const kind = (page: Page, name: string) => page.getByRole('group', { name: /^(Format|Export format|Download as)$/ }).getByRole('button', { name, exact: true });

for (const [tool, name] of Object.entries(PICKS)) {
  test(`${tool}: the kind of file is remembered`, async ({ page }) => {
    const errors = pageErrors(page);
    await page.goto(`/tools/${tool}`);
    await expect(kind(page, name)).toHaveAttribute('aria-pressed', 'false');
    await kind(page, name).click();
    await expect(kind(page, name)).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(kind(page, name)).toHaveAttribute('aria-pressed', 'true');
    // Something else under that name: the tool begins as it does for everybody.
    await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.includes('-format-')) localStorage.setItem(key, '"constructor"'); });
    await page.reload();
    await expect(kind(page, name)).toHaveAttribute('aria-pressed', 'false');
    expect(errors).toEqual([]);
  });
}

test('shape: each kind of shape has its own', async ({ page }) => {
  await page.goto('/tools/shape');
  const shape = (name: string) => page.getByRole('group', { name: 'Make a' }).getByRole('button', { name, exact: true });
  await kind(page, 'React').click();
  await page.reload();
  await expect(kind(page, 'React')).toHaveAttribute('aria-pressed', 'true');
  await shape('Blob').click();
  await expect(kind(page, 'SVG')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => localStorage.setItem('gs-shape-format-v1', '{"wave":"constructor","blob":"toString"}'));
  await page.reload();
  await expect(kind(page, 'SVG')).toHaveAttribute('aria-pressed', 'true');
});

test('gradient: the kinds of picture and of code', async ({ page }) => {
  await page.goto('/tools/gradient');
  const open = () => page.getByRole('button', { name: /^Export/ }).first().click(), dialog = page.getByRole('dialog');
  await open();
  await dialog.getByText('JPG', { exact: true }).click();
  await dialog.getByRole('tab', { name: 'Code' }).click();
  await dialog.getByText('React', { exact: true }).click();
  await page.reload();
  await open();
  await expect(dialog.getByRole('radio', { name: 'JPG' })).toBeChecked();
  await expect(dialog.getByRole('button', { name: 'Download JPG' })).toBeVisible();
  await dialog.getByRole('tab', { name: 'Code' }).click();
  await expect(dialog.getByRole('radio', { name: 'React' })).toBeChecked();
});

test('app icon: the platforms; what a page asks for is no choice of the person', async ({ page }) => {
  const platform = (name: string) => page.getByRole('checkbox', { name: new RegExp(`^${name}`) }), all = ['Web', 'iOS', 'Android', 'macOS'];
  await page.goto('/tools/app-icon?template=favicon-generator');
  await expect(platform('Web')).toBeChecked();
  await expect(platform('iOS')).not.toBeChecked();
  await page.goto('/tools/app-icon');
  for (const name of all) await expect(platform(name), name).toBeChecked();
  await platform('Android').click();
  await page.reload();
  for (const name of all) await expect(platform(name), name).toBeChecked({ checked: name !== 'Android' });
  // Without any there is nothing to download: it begins with all of them again.
  for (const name of all) if (name !== 'Android') await platform(name).click();
  await page.reload();
  for (const name of all) await expect(platform(name), name).toBeChecked();
});
