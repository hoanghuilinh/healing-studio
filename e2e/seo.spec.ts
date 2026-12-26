import { ALSO } from '../src/data/also';
import { CHANGELOG } from '../src/data/changelog';
import { ALL_EXAMPLES } from '../src/data/examples';
import { axe } from './axe';
import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { STYLES, styleSlug } from '../src/data/styles';
import { TOOLS } from '../src/data/tools';
import { maxColours } from '../src/state/design';

test('every style has a page with its own title, picture, share card and FAQ data', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>[^<]*?(\/gradients\/[a-z0-9-]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toHaveLength(STYLES.length);

  for (const path of urls) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    expect(html, path).toMatch(/<h1[^>]*>[^<]+ gradient generator<\/h1>/);
    expect(html, path).toContain('"@type":"FAQPage"');
    const slug = path.split('/').pop();
    expect(html, path).toContain(`/og/${slug}.jpg`);
    expect(html, path).toContain(`rel="canonical" href="`);
    expect((await request.get(`/gradients/${slug}.webp`)).status(), slug).toBe(200);
    expect((await request.get(`/og/${slug}.jpg`)).status(), slug).toBe(200);
  }
  expect((await request.get('/gradients/not-a-style')).status(), 'unknown style').toBe(404);
  // From the first time on: a name nobody asked for before.
  for (const kind of ['webp', 'php']) expect((await request.get(`/gradients/not-a-picture-${Date.now()}.${kind}`)).status(), kind).toBe(404);
  expect((await request.get('/capture')).status(), 'capture is dev only').toBe(404);
  expect(await (await request.get('/robots.txt')).text()).toContain('sitemap.xml');
});

test('How to make it: four steps true to each style, and every example picture exists', async ({ page, request }) => {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const pro = ['rang', 'melt', 'kasane'];
  for (const s of STYLES) {
    const slug = styleSlug(s);
    await page.goto(`/gradients/${slug}`);
    const steps = await page.getByRole('heading', { name: 'How to make it' }).locator('xpath=following-sibling::ol[1]/li').allTextContents();
    expect(steps, slug).toHaveLength(4);
    for (const step of steps) {
      // No gaps left by an empty list (the old "Fine-tune  and grain").
      expect(step, slug).not.toMatch(/ {2}|Fine-tune (and|on)\b| and [a-z]+ and /);
    }
    expect(steps[1], slug).toContain(`up to ${words[maxColours({ style: s.id })]} colors`);
    if (pro.includes(s.id)) {
      expect(steps[2], slug).toContain('Finish: Soften');
      expect(steps[3], slug).toContain('16-bit');
    }
    const files = await page.locator('main img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src') ?? ''));
    const examples = [...new Set(files.filter((f) => new RegExp(`^/gradients/${slug}[a-z0-9-]*\\.webp$`).test(f)))];
    expect(examples.length, slug).toBe(4);
    for (const e of examples) expect((await request.get(e)).status(), e).toBe(200);
  }
});

test('home page groups: every tool is in one, and a link to a group stays on the page', async ({ page }) => {
  await page.goto('/#colour');
  await expect(page.getByRole('heading', { level: 2, name: 'Color', exact: true })).toBeInViewport();
  await expect(page).toHaveURL(/\/#colour$/);
  for (const name of ['Gradients and backgrounds', 'Screenshots and pictures', 'Interface and motion', 'Logo, icons and QR codes', 'Video']) {
    await expect(page.getByRole('region', { name }).getByRole('listitem').first()).toBeVisible();
  }
  await expect(page.locator('main section[aria-labelledby] li a[href^="/tools/"], main section[aria-labelledby] li a[href="/gradients"]')).toHaveCount(TOOLS.length);
});

test('home page search: finds the examples too, and every one is a page', async ({ page, request }) => {
  await page.goto('/');
  const box = page.getByRole('searchbox', { name: 'Find a tool' }), examples = page.getByRole('list', { name: 'Examples' });
  await box.fill('honeycomb');
  await expect(examples.getByRole('link')).toHaveText(['Honeycomb pattern']);
  // Either spelling, and words that are not in the title.
  await box.fill('grey palette');
  await expect(examples.getByRole('link', { name: 'Gray color palette' })).toBeVisible();
  await box.fill('navbar');
  await expect(examples.getByRole('link', { name: /navigation bar/i }).first()).toBeVisible();
  // A long list says how long it is.
  await box.fill('gradient');
  await expect(examples.getByRole('link')).toHaveCount(18);
  await examples.getByRole('button', { name: /^Show all/ }).click();
  await expect(examples.getByRole('link').nth(30)).toBeVisible();
  await box.fill('ring spin');
  await expect(page.getByRole('heading', { name: 'Examples found' })).toBeVisible();
  await box.fill('notification sound');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/tools\/ui-sounds\/notification-sound$/);
  expect(new Set(ALL_EXAMPLES.map((e) => e.href)).size).toBe(ALL_EXAMPLES.length);
  await Promise.all(ALL_EXAMPLES.map(async (e) => expect((await request.get(e.href)).status(), e.href).toBe(200)));
});

test('home page search: finds by other words, says when there is nothing, opens the first on Enter', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const box = page.getByRole('searchbox', { name: 'Find a tool' });
  const cards = page.locator('main section[aria-labelledby="results"] li:has(img)');
  await box.fill('spinner');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Loaders');
  await box.fill('color palette');
  await expect(cards.first()).toContainText('Image palette');
  await box.fill('zzz');
  await expect(page.getByRole('heading', { name: 'No tool for that yet' })).toBeVisible();
  await expect(page.getByRole('status').first()).toHaveText('0 tools found');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await box.fill('');
  await expect(page.getByRole('heading', { name: 'Interface and motion' })).toBeVisible();
  // The whole title of an example page finds it.
  await box.fill('duotone image maker');
  await expect(page.getByRole('list', { name: 'Examples' }).getByRole('link', { name: 'Duotone image' })).toBeVisible();
  await box.fill('favicon');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/tools\/app-icon$/);
});

test('home page lists the tools and is in the sitemap', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Healing Studio' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Gradient generator/ })).toHaveAttribute('href', '/tools/gradient');
  await expect(page.getByRole('link', { name: 'Tools', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'What should we make next?' })).toBeVisible();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/gradient<\/loc>/);
  const tool = await (await request.get('/tools/gradient')).text();
  expect(tool).toMatch(/rel="canonical" href="[^"]*\/tools\/gradient"/);
  // The studio renders in the browser only, so the page carries plain text and FAQ data for search engines.
  expect(tool).toContain('About the gradient generator');
  expect(tool).toContain('"@type":"FAQPage"');
  await expect(page.getByRole('link', { name: /Screenshot studio/ })).toHaveAttribute('href', '/tools/screenshot');
  await expect(page.getByRole('link', { name: /Logo grid/ })).toHaveAttribute('href', '/tools/logo-grid');
  await expect(page.getByRole('link', { name: /Image effects/ })).toHaveAttribute('href', '/tools/image-effects');
  await expect(page.getByRole('link', { name: /Image palette/ })).toHaveAttribute('href', '/tools/image-palette');
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/image-palette<\/loc>/);
  await expect(page.getByRole('link', { name: /Color scales/ })).toHaveAttribute('href', '/tools/color-scale');
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/color-scale<\/loc>/);
  await expect(page.getByRole('link', { name: /Wallpapers/ })).toHaveAttribute('href', '/tools/wallpaper');
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/wallpaper<\/loc>/);
  await expect(page.getByRole('link', { name: /Open patterns/ })).toHaveAttribute('href', '/tools/pattern');
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/pattern<\/loc>/);
  for (const [name, path] of [[/Open shadows/, '/tools/shadow'], [/Open easing/, '/tools/easing'], [/Open shimmer/, '/tools/shimmer'], [/Open frosted glass/, '/tools/glass'], [/Open UI sounds/, '/tools/ui-sounds'], [/Open loaders/, '/tools/loader'], [/Open the design kit/, '/tools/design-kit']] as const) {
    await expect(page.getByRole('link', { name })).toHaveAttribute('href', path);
    expect(sitemap).toContain(`${path}</loc>`);
  }
  await expect(page.getByRole('link', { name: /Showcase video/ })).toHaveAttribute('href', '/tools/showcase-video');
  await expect(page.getByRole('link', { name: /Logo intro/ })).toHaveAttribute('href', '/tools/logo-intro');
  await expect(page.getByRole('link', { name: /Mockup studio/ })).toHaveAttribute('href', '/tools/mockup');
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/mockup<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/logo-intro<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/showcase-video<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/image-effects<\/loc>/);
  await expect(page.getByRole('link', { name: /Favicon and app icon/ })).toHaveAttribute('href', '/tools/app-icon');
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/app-icon<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/logo-grid<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/screenshot<\/loc>/);
  const shots = await (await request.get('/tools/screenshot')).text();
  expect(shots).toMatch(/rel="canonical" href="[^"]*\/tools\/screenshot"/);
  expect(shots).toContain('About the screenshot studio');
  const home = await (await request.get('/')).text();
  expect(home).toContain('"@type":"ItemList"');
});

test('old links to the gradient tool still work', async ({ page, request, context, browserName }) => {
  // ?style= links move on the server, keeping the query.
  const res = await request.get('/?style=conic&palette=lagoon', { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers().location).toBe('/tools/gradient?style=conic&palette=lagoon');
  await page.goto('/?style=conic&palette=lagoon');
  await expect(page.locator('.bar-title')).toContainText('Lagoon', { timeout: 20_000 });

  // # views move on in the browser.
  await page.goto('/#gallery');
  await expect(page).toHaveURL(/\/tools\/gradient#gallery$/);
  await expect(page.getByRole('heading', { name: 'Gallery' })).toBeVisible();

  // Share links made before the move (/#d=...) open the shared design.
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/gradient?style=conic&palette=lagoon');
    await expect(page.locator('.bar-title')).toContainText('Lagoon', { timeout: 20_000 });
    await page.getByRole('button', { name: 'Share' }).click();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).toContain('/tools/gradient#d=');
    const other = await context.newPage();
    await other.goto(link.replace('/tools/gradient#d=', '/#d='));
    await expect(other).toHaveURL(/\/tools\/gradient/);
    await expect(other.locator('.bar-title')).toContainText('Lagoon', { timeout: 20_000 });
    await expect(other.locator('.bar-title')).toContainText('Conic');
  }
});

test('a style page opens that style and palette in the Studio', async ({ page }) => {
  await page.goto('/gradients/conic-gradient');
  const link = page.getByRole('link', { name: 'Conic in Lagoon' });
  await expect(link).toHaveAttribute('href', '/tools/gradient?style=conic&palette=lagoon');
  // Open the address the way a visitor would land on it: a full page load.
  await page.goto((await link.getAttribute('href'))!);
  // A cold load of the Studio (WebGL, 34 thumbnails) can take a while on CI.
  await expect(page.locator('.bar-title')).toContainText('Conic', { timeout: 20_000 });
  await expect(page.locator('.bar-title')).toContainText('Lagoon');
  await expect(page).toHaveURL(/\/tools\/gradient$/);
});

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 375]) {
    test(`style pages: no axe violations, ${theme}, ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      for (const path of ['/', '/privacy', '/whats-new', '/gradients', '/gradients/aurora-gradient']) {
        await page.goto(path);
        const { violations } = await axe(page);
        expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      }
    });
  }
}

// Four tools once shared the icon maker's card, copied along with its page.
test('every page about tools shares its own address and picture', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+(\/(?:tools|for)\/[^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(paths.length).toBeGreaterThan(150);
  const pictures = new Set<string>();
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const og = (name: string) => html.match(new RegExp(`<meta property="og:${name}" content="([^"]*)"`))?.[1] ?? '';
    expect(new URL(og('url')).pathname, path).toBe(path);
    const picture = new URL(og('image')).pathname;
    expect(pictures.has(picture), `${path} shares ${picture} with another page`).toBe(false);
    pictures.add(picture);
    expect((await request.get(picture)).status(), picture).toBe(200);
  }
});

test('every page under a tool leads on to three pages of other tools', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
  const pages = [...paths].filter((p) => /^\/tools\/[^/]+\/[^/]+$/.test(p)), toolOf = (p: string) => p.split('/')[2];
  expect(Object.keys(ALSO).sort()).toEqual(pages.sort());
  const wrong: Record<string, unknown> = {}, ledTo = new Set<string>();
  await Promise.all([0, 1, 2, 3].map(async (n) => {
    for (const path of pages.filter((_, i) => i % 4 === n)) {
      const to = ALSO[path].map((w) => w.href);
      for (const h of to) ledTo.add(toolOf(h));
      const shown = (await (await request.get(path)).text()).match(/>Goes well with<\/h2>[\s\S]*?<\/section>/)?.[0] ?? '';
      const links = [...shown.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
      if (new Set(to).size !== 3 || to.some((h) => !paths.has(h) || toolOf(h) === toolOf(path)) || links.join() !== to.join()) wrong[path] = { to, links };
    }
  }));
  expect(wrong).toEqual({});
  // And every tool with pages is found from another one.
  expect([...new Set(pages.map(toolOf))].filter((t) => !ledTo.has(t))).toEqual([]);
});

// A result on Google shows about 60 characters of a title and 160 of a description.
test('every page fits a search result, and says where it is', async ({ request }) => {
  const read = (t: string) => t.replace(/&(amp|quot|#x27|lt|gt);/g, (_, e: string) => ({ amp: '&', quot: '"', '#x27': "'", lt: '<', gt: '>' })[e]!);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const pathOf = (url: string) => new URL(url).pathname;
  const paths = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => pathOf(m[1])));
  expect(paths.size).toBeGreaterThan(150);
  const seen = new Set<string>();
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const title = read(html.match(/<title>([^<]+)/)![1]), words = read(html.match(/<meta name="description" content="([^"]*)"/)![1]);
    expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(60);
    expect(words.length, `${path}: ${words}`).toBeLessThanOrEqual(160);
    expect(words.length, `${path}: ${words}`).toBeGreaterThan(80);
    expect(seen.has(title) || seen.has(words), `${path} says the same as another page`).toBe(false);
    seen.add(title).add(words);
    // Search engines and shared links are told the same address.
    for (const said of [/rel="canonical" href="([^"]+)"/, /property="og:url" content="([^"]+)"/]) expect(pathOf(html.match(said)?.[1] ?? 'none:'), `${path}: ${said}`).toBe(path);
    if (path === '/') continue;
    // The way to the page, for search engines: from the home page, through pages that exist, to this one.
    const facts = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]) as { '@type': string; itemListElement: { position: number; name: string; item: string }[] }[];
    const way = facts.find((f) => f['@type'] === 'BreadcrumbList')!.itemListElement;
    expect(way.map((w) => w.position), path).toEqual(way.map((_, i) => i + 1));
    expect(pathOf(way[0].item), path).toBe('/');
    expect(pathOf(way.at(-1)!.item), path).toBe(path);
    for (const w of way) expect(paths.has(pathOf(w.item)), `${path} by way of ${w.item}`).toBe(true);
    // The same words stand above the title of a page, but not on a tool, which fills the screen.
    const shown = html.match(/<nav aria-label="Breadcrumb".*?<\/nav>/)?.[0];
    if (shown) expect([...shown.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => read(m[1].replace(/<[^>]+>/g, '')).replace(/^\//, '')), path).toEqual(way.map((w) => w.name));
    else expect(path === '/gradients' || path.split('/').length === 3, path).toBe(true);
  }
});

test('the pictures in the sitemap exist and are on their page; the icons of the site too', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  let pictures = 0;
  for (const [, entry] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const path = new URL(entry.match(/<loc>([^<]+)/)![1]).pathname, html = await (await request.get(path)).text();
    for (const [, url] of entry.matchAll(/<image:loc>([^<]+)/g)) {
      const picture = new URL(url).pathname;
      expect(html.includes(picture) || html.includes(encodeURIComponent(picture)), `${picture} on ${path}`).toBe(true);
      expect((await request.head(picture)).status(), picture).toBe(200);
      pictures++;
    }
  }
  expect(pictures).toBeGreaterThan(300);
  // One type, two names: Next's own server says the old one, Vercel the registered one.
  for (const [icon, type] of [['/favicon.ico', /^image\/(x-icon|vnd\.microsoft\.icon)$/], ['/favicon.svg', /^image\/svg\+xml$/], ['/apple-touch-icon.png', /^image\/png$/]] as const) {
    const res = await request.get(icon);
    expect(res.status(), icon).toBe(200);
    expect(res.headers()['content-type'], icon).toMatch(type);
  }
});

test("what's new: every release, by tool, one step from every footer", async ({ page }) => {
  const tools = new Map(TOOLS.map((t) => [t.slug as string, t]));
  await page.goto('/for/app-makers');
  await page.getByRole('contentinfo').getByRole('link', { name: "What's new" }).click();
  await expect(page.getByRole('heading', { name: "What's new", level: 1 })).toBeVisible();
  for (const r of CHANGELOG) {
    const part = page.getByRole('region', { name: r.title });
    await expect(part.getByRole('listitem')).toHaveCount(r.items.length);
    for (const about of new Set(r.items.map((i) => i.about))) {
      if (!about || about === 'site') continue;
      expect(tools.has(about), `${r.version}: ${about}`).toBe(true);
      await expect(part.getByRole('link', { name: tools.get(about)!.name, exact: true })).toHaveAttribute('href', tools.get(about)!.href);
    }
    // Its news first, as the list tells it, and what is around the tools last.
    const names = await part.getByRole('heading', { level: 3 }).allTextContents(), first = r.items[0].about;
    if (first) expect(names[0], r.version).toBe(tools.get(first)?.name);
    if (names.includes('Around the tools')) expect(names.at(-1), r.version).toBe('Around the tools');
  }
  expect(CHANGELOG.map((r) => r.date)).toEqual(CHANGELOG.map((r) => r.date).sort().reverse());
});

test('what others have made comes with its license, one step from every footer', async ({ page, request }) => {
  await page.goto('/tools/easing');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'MIT license' })).toHaveAttribute('href', '/licenses.txt');
  const r = await request.get('/licenses.txt'), text = await r.text();
  expect([r.status(), r.headers()['content-type']]).toEqual([200, expect.stringContaining('text/plain')]);
  // Of the versions that are installed. After a library is added or updated: npm run licenses
  expect(text).toBe(execFileSync(process.execPath, ['scripts/licenses.mjs', '--print'], { encoding: 'utf8' }));
  const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(dependencies).filter((name) => !text.includes(`\n  ${name} `))).toEqual([]);
});

test('collection pages list the tools for one job; unknown ones are 404', async ({ page, request }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Free design tools for app makers' }).click();
  await expect(page).toHaveURL(/\/for\/app-makers$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Free design tools for app makers' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Favicon and app icon/ })).toHaveAttribute('href', '/tools/app-icon');
  expect((await request.get('/for/nobody')).status()).toBe(404);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(/<loc>[^<]*\/for\/brand-designers<\/loc>/);
});

for (const theme of ['light', 'dark'] as const) {
  test(`collection page: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/for/brand-designers');
      const { violations } = await axe(page);
      expect(violations.map((v) => `${width} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
