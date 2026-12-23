// The Firefox and WebKit that CI runs, for a Linux machine that cannot reach cdn.playwright.dev (a cloud session),
// taken from Playwright's own Docker image: `node scripts/ci-browsers.mjs`, once. After that:
//   PLAYWRIGHT_BROWSERS_PATH=node_modules/.cache/ci-browsers xvfb-run -a npm run test:e2e -- --project=webkit --project=firefox
// Without xvfb-run -a, Firefox has no WebGL here.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { version } = createRequire(import.meta.url)('@playwright/test/package.json');
const TO = 'node_modules/.cache/ci-browsers', url = (path) => `https://mcr.microsoft.com/v2/playwright/${path}`;
// curl knows the proxy and the certificates of the machine.
const json = (path) => JSON.parse(execFileSync('curl', ['-sSfL', '-H', 'Accept: application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json', url(path)], { maxBuffer: 1e8 }));

const image = json(`manifests/v${version}-noble`).manifests.find((m) => m.platform.architecture === (process.arch === 'x64' ? 'amd64' : process.arch));
const { layers, config } = json(`manifests/${image.digest}`);
const commands = json(`blobs/${config.digest}`).history.filter((h) => !h.empty_layer).map((h) => h.created_by);

mkdirSync(TO, { recursive: true });
const all = mkdtempSync(join(TO, 'image-'));
/** The files with such names, from the layer that this command made. */
const take = (command, names) => {
  const layer = layers[commands.findIndex((c) => c.includes(command))];
  console.log(`${command}: ${Math.round(layer.size / 1e6)} MB`);
  execFileSync('bash', ['-c', 'set -o pipefail; curl -sSfL "$1" | tar xz -C "$2" --wildcards "$3"', 'bash', url(`blobs/${layer.digest}`), all, names]);
};
take('install firefox', 'ms-playwright/firefox-*');
take('install webkit', 'ms-playwright/webkit-*');
take('install-deps', 'usr/lib/*-linux-gnu/*.so*');

// WebKit brings most of what it needs. The rest comes from the packages of the image, put next to its own.
const find = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? find(join(dir, f.name)) : [join(dir, f.name)]));
const browsers = join(all, 'ms-playwright'), webkit = join(browsers, readdirSync(browsers).find((n) => n.startsWith('webkit-')), 'minibrowser-wpe');
const own = [join(webkit, 'lib'), join(webkit, 'sys/lib')], system = join(all, 'usr/lib', readdirSync(join(all, 'usr/lib')).find((n) => n.endsWith('-linux-gnu')));
for (let missing = ['?']; missing.length;) {
  const said = spawnSync('ldd', find(webkit).filter((f) => /\.so|\/bin\//.test(f)), { env: { ...process.env, LD_LIBRARY_PATH: own.map((d) => join(process.cwd(), d)).join(':') }, encoding: 'utf8', maxBuffer: 1e8 }).stdout;
  missing = [...new Set([...said.matchAll(/(\S+) => not found/g)].map((m) => m[1]))];
  for (const n of missing) copyFileSync(join(system, n), join(own[1], n));
}
for (const n of readdirSync(browsers)) {
  writeFileSync(join(browsers, n, 'DEPENDENCIES_VALIDATED'), ''); // or Playwright asks for the libraries of the WebKit with a window too
  rmSync(join(TO, n), { recursive: true, force: true });
  renameSync(join(browsers, n), join(TO, n));
}
rmSync(all, { recursive: true });
console.log(`Ready. Now: PLAYWRIGHT_BROWSERS_PATH=${TO} xvfb-run -a npm run test:e2e -- --project=webkit --project=firefox`);
