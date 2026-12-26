// The machine of the CI for a cloud session (Linux, as root): its own Ubuntu with Playwright's browsers, from Playwright's Docker image.
// WebKit is built anew for each Ubuntu, and some faults are only in one of them. Chromium is there too (--project=chromium). With the build on localhost:4173 (`npm run start -- -p 4173`):
//   node scripts/ci-machine.mjs --project=webkit downloads.spec --repeat-each 8
// What comes after the name goes to Playwright. The first time it fetches 1 GB and takes 2.5 GB of disk.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/** The Ubuntu behind `ubuntu-latest`: 26.04. */
const UBUNTU = 'resolute';
const { version } = createRequire(import.meta.url)('@playwright/test/package.json');
// Not inside the project: the project is a folder of that machine while a command runs.
const ROOT = `/var/tmp/ci-machine-${version}-${UBUNTU}`, url = (path) => `https://mcr.microsoft.com/v2/playwright/${path}`;
// curl knows the proxy and the certificates of this machine.
const json = (path) => JSON.parse(execFileSync('curl', ['-sSfL', '-H', 'Accept: application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json', url(path)], { maxBuffer: 1e8 }));

if (!existsSync(ROOT)) {
  const part = `${ROOT}.part`, image = json(`manifests/v${version}-${UBUNTU}`).manifests.find((m) => m.platform.architecture === (process.arch === 'x64' ? 'amd64' : process.arch));
  rmSync(part, { recursive: true, force: true });
  mkdirSync(part, { recursive: true });
  for (const { digest, size } of json(`manifests/${image.digest}`).layers) {
    console.log(`${Math.round(size / 1e6)} MB`);
    execFileSync('bash', ['-c', 'curl -sSfL "$1" -o "$2/layer" && echo "$3  $2/layer" | sha256sum -c --quiet && tar xzf "$2/layer" -C "$2" --exclude="dev/*" && rm "$2/layer"', 'bash', url(`blobs/${digest}`), part, digest.replace('sha256:', '')], { stdio: 'inherit' });
  }
  writeFileSync(`${part}/etc/hosts`, '127.0.0.1 localhost\n'); // Docker would write it
  renameSync(part, ROOT);
}

// The folders are only shared as long as the command runs, and only with it.
const run = 'mount -t proc proc "$0/proc" && mount --bind /dev "$0/dev" && mkdir -p "$0$1" && mount --bind "$1" "$0$1" && exec chroot "$0" /usr/bin/env -i HOME=/root LANG=C.UTF-8 PATH=/usr/local/bin:/usr/bin:/bin PLAYWRIGHT_BROWSERS_PATH=/ms-playwright BASE_URL="${BASE_URL:-http://localhost:4173}" bash -c \'cd "$0" && exec xvfb-run -a npx playwright test --trace off "$@"\' "$@"';
process.exit(spawnSync('unshare', ['--mount', 'bash', '-c', run, ROOT, process.cwd(), ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1);
