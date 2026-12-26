// After a deploy: `npm run check:live`, or `npm run check:live -- http://localhost:3000` for a build on this machine.
// Asks for every page of the sitemap, then opens each tool in Chromium and listens: errors, other servers, what the counter is told.
// Says what is wrong and ends with 1; nothing is changed or uploaded.
import { chromium, devices } from '@playwright/test';

const SITE = 'https://healingstudio.vercel.app', base = (process.argv[2] ?? SITE).replace(/\/$/, ''), wrong = [];
const say = (ok, text) => { console.log(`${ok ? 'ok   ' : 'WRONG'} ${text}`); if (!ok) wrong.push(text); };
const list = (all) => all.slice(0, 5).join('; ') + (all.length > 5 ? `; and ${all.length - 5} more` : '');
/** What `work` says about each, a few at a time. */
async function each(all, many, work) {
  const out = new Array(all.length); let next = 0;
  await Promise.all(Array.from({ length: many }, async () => { while (next < all.length) { const i = next++; out[i] = await work(all[i]); } }));
  return out;
}
const get = async (path) => { try { return await fetch(base + path, { redirect: 'manual' }); } catch (e) { return { status: 0, headers: new Headers(), text: async () => '', why: e.message }; } };

// 1. Every page answers, says its own address, and may be found.
const map = await (await get('/sitemap.xml')).text(), paths = [...map.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const pages = await each(paths, 8, async (path) => {
  const r = await get(path), html = await r.text(), one = (what) => what.exec(html)?.[1] ?? '';
  return { path, status: r.status, headers: r.headers, title: one(/<title>([^<]*)/), canonical: one(/<link rel="canonical" href="([^"]*)/), hidden: /name="robots" content="noindex/.test(html), h1: (html.match(/<h1[\s>]/g) ?? []).length, data: html.includes('application/ld+json') };
});
const bad = (test) => pages.filter(test).map((p) => p.path), rule = (text, off) => say(!off.length, off.length ? `${text}: not ${list(off)}` : text);
say(paths.length > 200, `the sitemap has ${paths.length} pages`);
rule('all of them answer 200', bad((p) => p.status !== 200));
rule('each names itself as the canonical address', bad((p) => { try { return new URL(p.canonical).pathname !== p.path; } catch { return true; } }));
if (base === SITE) rule('and on this site', bad((p) => new URL(p.canonical, base).origin !== SITE));
rule('none is hidden from search engines', bad((p) => p.hidden));
rule('each has one h1 and data for search engines', bad((p) => p.h1 !== 1 || !p.data));
rule('no two have the same title', bad((p) => pages.some((q) => q !== p && q.title === p.title)));
// 2. Rules that keep files here, on every page; the camera only where codes are scanned.
rule('each has the content security policy', bad((p) => !p.headers.get('content-security-policy')?.includes("connect-src 'self'")));
const scans = '/tools/qr-code/qr-code-scanner', camera = (p) => /camera=\((.*?)\)/.exec(p.headers.get('permissions-policy') ?? '')?.[1];
rule('the camera is allowed on the scanner page only', bad((p) => camera(p) !== (p.path === scans ? 'self' : '')));
// 3. Names that are not there, and files that others ask for.
const missing = ['/nope', '/tools/nope', '/gradients/nope-gradient', '/gradients/nope-gradient.webp', '/tools/qr-code/nope', '/tools/shape/nope'], said = await each(missing, 6, async (p) => (await get(p)).status);
rule('wrong names answer 404', missing.filter((_, i) => said[i] !== 404));
const files = ['/robots.txt', '/favicon.ico', '/apple-touch-icon.png', '/og.jpg', '/licenses.txt', '/googlee20fee7ccd1d8107.html'], there = await each(files, 5, async (p) => (await get(p)).status);
rule('icons, the share picture, the licenses and the file for Google are there', files.filter((_, i) => there[i] !== 200));

// 4. The tools in a browser, with a page of each, and a link with something behind the #, which only the reader's own browser should see.
const tools = paths.filter((p) => /^\/tools\/[^/]+$/.test(p)), first = tools.map((t) => paths.find((p) => p.startsWith(`${t}/`))).filter(Boolean);
const visits = [...new Set(['/', '/gradients', '/gradients/aurora-gradient', '/whats-new', '/privacy', scans, ...tools, ...first])], secret = '#s=c2VjcmV0';
const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 1280, height: 900 } }), told = [], others = new Set();
// The counter leaves out browsers driven by a script, so these visits do not end up in the numbers. One of them passes for a reader's, to hear what is told.
const reader = await browser.newContext(devices['Desktop Chrome']);
await reader.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const opened = await each([...visits, `/tools/qr-code${secret}`], 4, async (path) => {
  const page = await (path.includes('#') ? reader : context).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { const u = r.url(); if (/^(data|blob):/.test(u)) return; if (new URL(u).origin !== base) others.add(new URL(u).origin); if (r.method() !== 'GET') told.push(r.postData() ?? ''); });
  try { await page.goto(base + path, { waitUntil: 'load', timeout: 60_000 }); await page.waitForTimeout(2000); if (!await page.locator('h1').count()) errors.push('no h1'); } catch (e) { errors.push(e.message.split('\n')[0]); }
  await page.close();
  return errors.map((e) => `${path}: ${e.slice(0, 200)}`);
});
await browser.close();
rule(`${opened.length} pages open without an error`, opened.flat());
rule('nothing is asked of another server', [...others]);
if (base === SITE) say(told.length === 1 && told[0].includes('/tools/qr-code"'), `the counter is told of a visit: ${told.join(' ') || 'nothing'}`);
rule('and not of what stands behind the #', told.filter((t) => t.includes('#') || t.includes(secret.slice(3))));

console.log(wrong.length ? `\n${wrong.length} wrong.` : '\nAll good.');
process.exitCode = wrong.length ? 1 : 0;
