import { expect, test, type APIRequestContext } from '@playwright/test';
import { TOOLS } from '../src/data/tools';

/** The scripts a page asks for before it can be used, those it names to be loaded ahead too, in KB as the browser reads them (a third of that comes over the network). */
async function scriptsOf(request: APIRequestContext, path: string, known: Map<string, number>): Promise<number> {
  const html = await (await request.get(path)).text();
  let sum = 0;
  const ahead = [...html.matchAll(/<link(?=[^>]*\sas="script")[^>]*\shref="([^"]+)"/g)];
  for (const src of new Set([...html.matchAll(/<script(?![^>]*nomodule)[^>]*\ssrc="([^"]+)"/gi), ...ahead].map((m) => m[1]))) {
    if (!known.has(src)) known.set(src, (await (await request.get(src)).body()).length / 1024);
    sum += known.get(src)!;
  }
  return sum;
}

/** What a tool may add to a page. Those that draw gradients bring what draws them, two others half of the interface tools. */
const MOST: Partial<Record<(typeof TOOLS)[number]['slug'], number>> = {
  gradient: 410, 'showcase-video': 285, 'logo-intro': 285, wallpaper: 265, screenshot: 265, mockup: 265, 'app-icon': 265, 'contrast-checker': 225, 'design-kit': 220,
};

// One small import once brought all the palettes of the gradient tool into six tools that never use them.
test('a tool loads its own code, and not that of the others', async ({ request, browserName }) => {
  test.skip(browserName !== 'chromium', 'The files are the same for every browser');
  const known = new Map<string, number>(), page = await scriptsOf(request, '/privacy', known), heavy: string[] = [];
  expect(page).toBeGreaterThan(300); // the scripts were found
  for (const { slug, href } of TOOLS) {
    if (!href.startsWith('/tools/')) continue;
    const own = (await scriptsOf(request, href, known)) - page, most = MOST[slug] ?? 190;
    expect(own, href).toBeGreaterThan(80);
    if (own > most) heavy.push(`${href}: ${own.toFixed(0)} KB more than a page without a tool, not ${most}`);
  }
  expect(heavy).toEqual([]);
});

// People come to these from a search, often on a phone. A calculator there once brought the colour picker, the sliders and the messages of the tools.
test('a page about one question brings little more than its words', async ({ request, browserName }) => {
  test.skip(browserName !== 'chromium', 'The files are the same for every browser');
  const known = new Map<string, number>(), page = await scriptsOf(request, '/privacy', known), heavy: string[] = [];
  const paths = [...(await (await request.get('/sitemap.xml')).text()).matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || '/').filter((p) => p === '/gradients' || !TOOLS.some((t) => t.href === p));
  expect(paths.length).toBeGreaterThan(150);
  for (const path of paths) {
    const own = (await scriptsOf(request, path, known)) - page;
    if (own > 65) heavy.push(`${path}: ${own.toFixed(0)} KB more than a page without a calculator, not 65`);
  }
  expect(heavy).toEqual([]);
});
