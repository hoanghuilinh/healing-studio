// Writes public/licenses.txt: the licenses of everything that others have made and that a browser gets from this site. The scripts
// of a build carry none of them, and each asks to be passed on. After adding, removing or updating a library:
//   npm run licenses
// Which libraries reach the browser was read from the source maps of a build (`productionBrowserSourceMaps` in next.config.ts).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const LIBRARIES = [
  '@base-ui/react', '@base-ui/utils', '@floating-ui/core', '@floating-ui/dom', '@floating-ui/react-dom', '@floating-ui/utils', '@swc/helpers', '@vercel/analytics', 'class-variance-authority', 'clsx', 'cn',
  'fix-webm-duration', 'gifenc', 'mediabunny', 'next', 'react', 'react-dom', 'scheduler', 'shadcn', 'sonner', 'tailwindcss', 'tw-animate-css', 'use-sync-external-store',
];
/** What Next has in it, and the typefaces: name, license, address, and where its text is. */
const OTHERS = [
  ['core-js', 'MIT', 'https://github.com/zloirock/core-js', 'scripts/licenses/core-js.txt'],
  ['process', 'MIT', 'https://github.com/shtylman/node-process', 'node_modules/next/dist/compiled/process/LICENSE'],
  ['Inter (typeface)', 'OFL-1.1', 'https://github.com/rsms/inter', 'scripts/licenses/ofl.txt', '2020 The Inter Project Authors'],
  ['Instrument Serif (typeface)', 'OFL-1.1', 'https://github.com/Instrument/instrument-serif', 'scripts/licenses/ofl.txt', '2022 The Instrument Serif Project Authors'],
];

const at = (path) => new URL(`../${path}`, import.meta.url), read = (path) => readFileSync(at(path), 'utf8').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/^\n+/, '').trimEnd();
/** "github:a/b", "a/b", "git+https://github.com/a/b.git" or { url }, as an address to open. */
const address = (repository) => {
  const path = /(?:github\.com[/:]|^github:|^)([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(repository?.url ?? repository)?.[1];
  if (!path) throw new Error(`No address in ${JSON.stringify(repository)}`);
  return `https://github.com/${path}`;
};

const all = [
  ...LIBRARIES.map((name) => {
    const { license, repository } = JSON.parse(read(`node_modules/${name}/package.json`)), file = readdirSync(at(`node_modules/${name}/`)).find((f) => /^licen[sc]e(\.\w+)?$/i.test(f));
    return { name, license, from: address(repository), text: read(`node_modules/${name}/${file}`) };
  }),
  ...OTHERS.map(([name, license, from, file, by]) => ({ name, license, from, text: by ? `Copyright ${by} (${from})\n\n${read(file)}` : read(file) })),
];

const wide = Math.max(...all.map(({ name }) => name.length)) + 2, line = '-'.repeat(78);
/** Several come from the same people, with the same text: once. */
const texts = [];
for (const { name, text } of all) {
  const same = texts.find((t) => t.text.replace(/\s+/g, ' ') === text.replace(/\s+/g, ' '));
  if (same) same.names.push(name); else texts.push({ names: [name], text });
}

const page = `Healing Studio is free and open source under the MIT license, which comes first below.
Its source code: https://github.com/hoanghuilinh/healing-studio

Your browser also gets the work of others with it, used as they publish it. Each of
these keeps its own license, and its source code is at the address beside it:

${all.map(({ name, license, from }) => `  ${name.padEnd(wide)}${license.padEnd(12)}${from}`).join('\n')}

${[{ names: ['Healing Studio'], text: read('LICENSE') }, ...texts].map(({ names, text }) => `\n${line}\n${names.join(', ')}\n${line}\n\n${text}\n`).join('\n')}`;

if (process.argv.includes('--print')) process.stdout.write(page);
else { writeFileSync(at('public/licenses.txt'), page); console.log(`public/licenses.txt: ${all.length} works of others, ${Math.round(page.length / 1024)} KB`); }
