// The site's own icons, from public/favicon.svg: `node scripts/site-icons.mjs`. Writes:
//   public/favicon.ico            16, 32 and 48 px, for browsers and search results that ask for it by name
//   public/apple-touch-icon.png   180 px and square: phones round the corners themselves
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const svg = await readFile('public/favicon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

const draw = async (size, picture) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body { margin: 0 } svg { display: block; width: ${size}px; height: ${size}px }</style>${picture}`);
  return page.screenshot({ omitBackground: true });
};

const sizes = [16, 32, 48], pngs = [];
for (const size of sizes) pngs.push(await draw(size, svg));

// An ICO is a list of pictures: 6 bytes, then 16 for each, then the pictures as PNG.
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((size, i) => {
  const e = 6 + 16 * i;
  head[e] = size; head[e + 1] = size;
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(pngs[i].length, e + 8);
  head.writeUInt32LE(at, e + 12);
  at += pngs[i].length;
});
await writeFile('public/favicon.ico', Buffer.concat([head, ...pngs]));
await writeFile('public/apple-touch-icon.png', await draw(180, svg.replace(/ rx="9"/, '')));
await browser.close();
