// Tests that were red in the CI, also those that were green when they ran a second time: GitHub shows such a run as green, and now and
// then a real fault is behind one. Needs gh, signed in.
//   npm run check:flaky -- 50      the last 50 runs (the default); a test that is listed again and again comes first
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const most = Number(process.argv[2] ?? 50), actions = 'repos/hoanghuilinh/healing-studio/actions', AT_ONCE = 10;
const gh = async (path, jq) => (await promisify(execFile)('gh', ['api', path, ...(jq ? ['--jq', jq] : [])], { maxBuffer: 1e9 })).stdout;
/** Does the same with each of a list, a few at a time. */
async function each(list, work) { const left = [...list], out = []; await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let x; (x = left.shift());) out.push(...await work(x)); })); return out; }

const runs = (await each(Array.from({ length: Math.ceil(most / 100) }, (_, i) => i + 1), async (page) => JSON.parse(await gh(`${actions}/workflows/ci.yml/runs?status=completed&per_page=100&page=${page}`, '[.workflow_runs[] | {id, at: .created_at, branch: .head_branch}]'))))
  .sort((a, b) => b.at.localeCompare(a.at)).slice(0, most);
const jobs = await each(runs, async (run) => JSON.parse(await gh(`${actions}/runs/${run.id}/jobs?per_page=100&filter=all`, '[.jobs[] | select(.name | startswith("e2e ")) | {id, url: .html_url}]')).map((job) => ({ ...job, at: run.at })));
const red = await each(jobs, async (job) => {
  // The last part of the log names them: "1 flaky", "2 failed", with one line for each. A log is kept for 90 days.
  const log = (await gh(`${actions}/jobs/${job.id}/logs`).catch(() => '')).replace(/\x1b\[[0-9;]*m/g, '').replace(/^\S+Z ?/gm, '');
  return [...log.matchAll(/^ {2}\d+ (flaky|failed)\n((?: {4}\[.*\n)+)/gm)].flatMap(([, how, lines]) => lines.trimEnd().split('\n').map((line) => {
    const test = line.replace(/[\s─]+$/, '').trim(), about = log.slice(log.indexOf(test.split(' › ').at(-1)));
    return { test: test.replace(/:\d+:\d+/, ''), how, why: /^\s*((?:\w*Error|Test timeout)[: ].*)$/m.exec(about)?.[1] ?? '', at: job.at, url: job.url };
  }));
});
const tests = new Map();
for (const r of red.sort((a, b) => b.at.localeCompare(a.at))) tests.set(r.test, [...(tests.get(r.test) ?? []), r]);
for (const [test, all] of [...tests].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`\n${all.length} × ${test}`);
  for (const { how, why, at, url } of all.slice(0, 3)) console.log(`    ${at.slice(0, 16).replace('T', ' ')}  ${how.padEnd(6)}  ${why.slice(0, 110)}\n    ${url}`);
}
console.log(`\n${red.length ? `${tests.size} tests` : 'No test'} red at least once in ${runs.length} runs, ${jobs.length} jobs.`);
