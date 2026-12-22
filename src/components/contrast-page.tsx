import type { ReactNode } from 'react';
import { TemplatePage } from '@/components/template-page';
import { CONTRAST_PAGES, type ContrastPage } from '@/data/contrast-pages';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { readColour, toHex } from '@/tools/color-converter/convert';
import { TAILWIND } from '@/tools/color-converter/nearest';
import { LC_USES, LEVELS, SIGHTS, changesFor, digits, hexOf, lcOf, lightOf, ratioOf, scoreOf, scoreText, seen, type Goal, type Rgb } from '@/tools/contrast-checker/contrast';
import { PairChecker } from '@/tools/contrast-checker/pair-checker';
import { asMarkdown, pairsOf, tonesOf } from '@/tools/contrast-checker/palette';
import { Drawn, EDGE, Sample } from '@/tools/contrast-checker/parts';
import { justEnough, type Layer } from '@/tools/contrast-checker/picture';
import { DEFAULTS } from '@/tools/contrast-checker/settings';

const TOOL = '/tools/contrast-checker', PICTURE = 'url(/tools/sample-landscape.svg)';
const ogOf = (p: ContrastPage) => `/og/contrast-${p.slug}.jpg`;

export const contrastMetadata = (p: ContrastPage) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pieces ---------- */

const Part = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section className="mt-14">
    <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
    {note && <p className="mt-2 max-w-3xl text-[0.9375rem] text-muted-foreground">{note}</p>}
    <div className="mt-5">{children}</div>
  </section>
);
const Code = ({ label, children }: { label: string; children: string }) => (
  <pre tabIndex={0} role="region" aria-label={label} className="max-h-96 overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{children}</pre>
);
/** A table that scrolls by itself where a phone is too narrow for it. */
function Table({ label, heads, rows }: { label: string; heads: string[]; rows: ReactNode[][] }) {
  return (
    <div tabIndex={0} role="region" aria-label={label} className="overflow-x-auto rounded-2xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <table className="w-full text-left text-sm [&_:is(td,th)]:px-2 [&_:is(td,th)]:py-2.5 [&_:is(td,th)]:sm:px-3 [&_:is(td,th):first-child]:sm:pl-4">
        <thead className="bg-muted text-xs text-muted-foreground"><tr>{heads.map((h) => <th key={h} scope="col" className="font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, i) => <tr key={i}>{row.map((cell, k) => (k ? <td key={k}>{cell}</td> : <th key={k} scope="row" className="font-medium">{cell}</th>))}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
/** Something to see and what to call it, one under the other on a phone, so that a table fits. */
const BESIDE = 'flex gap-x-2.5 gap-y-1 max-sm:flex-col sm:items-center';
const Shown = ({ text, on, children }: { text: string; on: string; children: ReactNode }) => <span className={BESIDE}><Sample text={text} on={on} className="size-8 text-xs" /><span className="flex flex-col">{children}</span></span>;
/** The code can be selected with one press. */
const Hex = ({ children }: { children: string }) => <span className="font-mono text-xs select-all max-sm:text-[0.6875rem]">{children}</span>;
const Small = ({ children }: { children: ReactNode }) => <span className="text-xs text-muted-foreground tabular-nums">{children}</span>;
const Dot = ({ hex }: { hex: string }) => <span aria-hidden="true" className={`size-6 flex-none rounded-md ${EDGE}`} style={{ background: hex }} />;

/* ---------- what the tables are worked out from ---------- */

const rgb = (hex: string) => seen(readColour(hex)!);
const wcag = (a: string, b: string) => ratioOf(rgb(a), rgb(b));
const tailwind = (name: string) => toHex(TAILWIND.find((t) => t.name === name)!.colour);
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The gray nearest to a background that still reaches a number on it: the lightest on a light one, the darkest on a dark one. */
function grayOn(on: string, need: number, rule: Goal['rule']): string | null {
  const back = rgb(on), light = lightOf(back, 'wcag') > 0.18, grays = Array.from({ length: 256 }, (_, i) => { const v = (light ? 255 - i : i) / 255; return [v, v, v] as Rgb; });
  const found = grays.find((g) => (lightOf(g, 'wcag') < lightOf(back, 'wcag')) === light && scoreOf(g, back, rule) >= need);
  return found ? hexOf(found) : null;
}
const GrayCell = ({ on, need, rule }: { on: string; need: number; rule: Goal['rule'] }) => { const hex = grayOn(on, need, rule); return hex ? <Shown text={hex} on={on}><Hex>{hex}</Hex></Shown> : <Small>None</Small>; };

const STANDARD = 'https://www.w3.org/WAI/WCAG22/Understanding/';
const Rule = ({ to, children }: { to: string; children: string }) => <a href={`${STANDARD}${to}.html`} className="underline underline-offset-2">{children}</a>;

const NAMED = ['red', 'orange', 'amber', 'yellow', 'green', 'teal', 'sky', 'blue', 'violet', 'pink', 'gray'];
const FAMILIES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];
const RISKY: [string, string, string][] = [['Red and green', '#DC2626', '#16A34A'], ['Green and brown', '#16A34A', '#A16207'], ['Blue and violet', '#2563EB', '#7C3AED'], ['Pink and gray', '#F472B6', '#9CA3AF'], ['Sky and teal', '#0EA5E9', '#14B8A6']];
const SAFE: [string, string, string][] = [['Navy and yellow', '#1E3A8A', '#FACC15'], ['Purple and pink', '#581C87', '#F9A8D4'], ['Dark red and light green', '#B91C1C', '#86EFAC'], ['Brown and orange', '#7C2D12', '#FB923C'], ['Teal and yellow', '#0F766E', '#FDE047']];
const DARK: [string, string][] = [['Black', '#000000'], ['Material dark', '#121212'], ['Editor gray', '#1E1E1E'], ['Tailwind zinc 950', tailwind('zinc-950')], ['Tailwind zinc 900', tailwind('zinc-900')], ['Tailwind gray 900', tailwind('gray-900')], ['Tailwind slate 900', tailwind('slate-900')], ['Tailwind slate 800', tailwind('slate-800')]];
const PLAIN: [string, string][] = [['White', '#FFFFFF'], ['Off white', '#FAFAFA'], ['Light gray', '#F5F5F5'], ['Gray', '#E5E5E5'], ['Cream', tailwind('orange-50')], ['Pale blue', tailwind('blue-50')], ['Dark gray', '#1E1E1E'], ['Black', '#000000']];

/** How strong a layer has to be to carry a text over any picture: the worst is all in the colour of the text. */
const layerFor = (dark: boolean, level: Goal['level']) => {
  const v = dark ? 1 : 0, layer: Layer = { kind: 'even', dark, strength: 1 };
  return Math.round(justEnough({ w: 1, h: 1, data: new Uint8ClampedArray([v * 255, v * 255, v * 255, 255]) }, [{ x: 0, y: 0, w: 1, h: 1 }], [v, v, v], { rule: 'wcag', level }, layer)! * 100);
};
const GRADIENT = (strength: number, side = '') => `linear-gradient(${side}rgb(0 0 0 / ${strength}), ${side ? 'transparent 70%' : `rgb(0 0 0 / ${strength})`})`;

const TONES = tonesOf(DEFAULTS.palette), ROWS = pairsOf(TONES, DEFAULTS.goal);

/* ---------- tables ---------- */

const pairCells = (sets: [string, string, string][]) => sets.map(([name, a, b]) => [
  <span key="n">{name}</span>,
  ...[(x: Rgb) => x, ...SIGHTS.slice(0, 3).map((s) => s.as)].map((as, i) => {
    const x = as(rgb(a)), y = as(rgb(b));
    return <span key={i} className={BESIDE}><span aria-hidden="true" className={`grid h-8 w-11 flex-none sm:w-14 grid-cols-2 overflow-hidden rounded-md ${EDGE}`}><span style={{ background: hexOf(x) }} /><span style={{ background: hexOf(y) }} /></span><Small>{scoreText(ratioOf(x, y), 'wcag')}</Small></span>;
  }),
]);

/** What a page has besides its checker, its steps and its questions. */
const MORE: Record<string, () => ReactNode> = {
  'wcag-contrast-checker': () => (
    <Part title="What WCAG 2.2 asks for" note="Every rule with a number in it. The links lead to the explanation at the W3C.">
      <Table label="What WCAG 2.2 asks for" heads={['What', 'At least', 'Level', 'Rule']} rows={[
        ['Text', '4.5:1', 'AA', <Rule key="r" to="contrast-minimum">1.4.3</Rule>],
        ['Large text, from 24px or 18.66px bold', '3:1', 'AA', <Rule key="r" to="contrast-minimum">1.4.3</Rule>],
        ['Icons, charts, and the borders of fields and buttons', '3:1', 'AA', <Rule key="r" to="non-text-contrast">1.4.11</Rule>],
        ['The ring around what has the focus', '3:1', 'AA', <Rule key="r" to="non-text-contrast">1.4.11</Rule>],
        ['Links told from the text around them by color alone', '3:1 against that text', 'A', <Rule key="r" to="use-of-color">1.4.1</Rule>],
        ['Text, strictest', '7:1', 'AAA', <Rule key="r" to="contrast-enhanced">1.4.6</Rule>],
        ['Large text, strictest', '4.5:1', 'AAA', <Rule key="r" to="contrast-enhanced">1.4.6</Rule>],
      ]} />
    </Part>
  ),
  'apca-contrast-checker': () => (
    <Part title="What each Lc is good for" note="With the gray that just reaches it, on white and on black. Both ways round it is another gray: that is the point of APCA.">
      <Table label="What each Lc is good for" heads={['Lc', 'Good for', 'On white', 'On black']} rows={LC_USES.filter((u) => u.from).map((u) => [
        <span key="l" className="tabular-nums">{u.from}</span>, u.text, <GrayCell key="w" on="#FFFFFF" need={u.from} rule="apca" />, <GrayCell key="b" on="#000000" need={u.from} rule="apca" />,
      ])} />
    </Part>
  ),
  'color-palette-contrast-checker': () => (
    <>
      <Part title="What it reads" note="Paste any of these, or a whole file: the colors are found in it, and the names of your variables stay with them.">
        <Code label="What it reads">{`#3B5BFF, #FFC83D, navy, rgb(240 124 124)

:root {
  --brand: #3B5BFF;
  --brand-soft: oklch(0.93 0.03 270);
}

@theme { --color-sun: #FFC83D; }

https://coolors.co/3b5bff-ffc83d-0f172a`}</Code>
      </Part>
      <Part title="The table for your documentation" note="This is what Copy table gives for the palette above: Markdown, which GitHub and most wikis show as a table.">
        <Code label="The palette above as Markdown">{asMarkdown(TONES, ROWS, DEFAULTS.goal)}</Code>
      </Part>
    </>
  ),
  'text-on-image-contrast-checker': () => (
    <>
      <Part title="Enough on any photo" note="When you do not know the photo, take the layer that is enough on the worst one: all white under white text, all black under black text.">
        <Table label="How strong a layer has to be on any photo" heads={['Text and layer', ...LEVELS.map((l) => `${l.label}, ${l.wcag}:1`)]} rows={[true, false].map((dark) => [
          dark ? 'White text, black layer' : 'Black text, white layer', ...LEVELS.map((l) => <span key={l.id} className="tabular-nums">{layerFor(dark, l.id)}%</span>),
        ])} />
      </Part>
      <Part title="In CSS" note="The layer goes above the picture in the same background, so it needs no element of its own.">
        <Code label="A layer over a picture, in CSS">{`/* The same all over: 4.5:1 for white text on any photo */
.hero {
  color: #FFFFFF;
  background: ${GRADIENT(layerFor(true, 'text') / 100)},
    url("photo.jpg") center / cover;
}

/* Only where the words are, here at the bottom */
.card {
  color: #FFFFFF;
  background: ${GRADIENT(layerFor(true, 'text') / 100, 'to top, ')},
    url("photo.jpg") center / cover;
}`}</Code>
      </Part>
    </>
  ),
  'dark-mode-contrast-checker': () => (
    <Part title="Grays on dark backgrounds" note="The darkest gray that still works on each. Lc 60 is for short text such as captions, Lc 75 for body text.">
      <Table label="Grays on dark backgrounds" heads={['Background', 'WCAG 2, 4.5:1', 'APCA, Lc 60', 'APCA, Lc 75']} rows={DARK.map(([name, on]) => [
        <span key="n" className={BESIDE}><Dot hex={on} /><span className="flex flex-col">{name}<Hex>{on}</Hex></span></span>,
        <GrayCell key="a" on={on} need={4.5} rule="wcag" />, <GrayCell key="b" on={on} need={60} rule="apca" />, <GrayCell key="c" on={on} need={75} rule="apca" />,
      ])} />
    </Part>
  ),
  'button-contrast-checker': () => (
    <Part title="White text on every Tailwind color" note="The filled ones reach 4.5:1 with a white label. The others need a black one, or a darker step.">
      <Table label="White text on every Tailwind color" heads={['Color', '400', '500', '600', '700', '800']} rows={FAMILIES.map((family) => [
        capital(family), ...['400', '500', '600', '700', '800'].map((step) => {
          const hex = tailwind(`${family}-${step}`), ratio = wcag('#FFFFFF', hex), text = digits(ratio, 'wcag');
          return ratio >= 4.5 ? <span key={step} className="inline-grid h-8 w-10 place-items-center rounded-full sm:w-14 text-xs font-semibold text-white tabular-nums" style={{ background: hex }}>{text}</span>
            : <span key={step} className="inline-flex h-8 items-center gap-2 text-xs text-muted-foreground tabular-nums"><span aria-hidden="true" className="size-4 rounded-full" style={{ background: hex }} />{text}</span>;
        }),
      ])} />
    </Part>
  ),
  'black-or-white-text': () => (
    <>
      <Part title="Common colors" note="By WCAG 2, black wins on most bright colors. APCA prefers white on the strong ones.">
        <Table label="Black or white text on common colors" heads={['Background', 'Black', 'White', 'WCAG 2 says', 'APCA says']} rows={NAMED.map((name) => {
          const hex = tailwind(`${name}-500`), [black, white] = ['#000000', '#FFFFFF'].map((ink) => ({ ratio: wcag(ink, hex), lc: Math.abs(lcOf(rgb(ink), rgb(hex))) }));
          return [
            <span key="n" className={BESIDE}><Dot hex={hex} /><span className="flex flex-col">{capital(name)}<Hex>{hex}</Hex></span></span>,
            <Small key="b">{scoreText(black.ratio, 'wcag')}, {scoreText(black.lc, 'apca')}</Small>, <Small key="w">{scoreText(white.ratio, 'wcag')}, {scoreText(white.lc, 'apca')}</Small>,
            black.ratio >= white.ratio ? 'Black' : 'White', black.lc >= white.lc ? 'Black' : 'White',
          ];
        })} />
      </Part>
      <Part title="Let the code decide" note="By WCAG 2. In CSS, @supports keeps a fixed color for browsers that do not know contrast-color() yet: without it, they would drop the line.">
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Code label="In JavaScript">{`/** Black or white, whichever reads better on "#EF4444". */
function inkOn(hex) {
  const light = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  return light > 0.1791 ? '#000000' : '#FFFFFF';
}`}</Code>
          <Code label="In CSS">{`.tag {
  background: var(--tag);
  color: #FFFFFF;
}

@supports (color: contrast-color(red)) {
  .tag { color: contrast-color(var(--tag)); }
}`}</Code>
        </div>
      </Part>
    </>
  ),
  'color-blind-contrast-checker': () => (
    <>
      <Part title="Pairs that go wrong" note="As people see them, with the contrast that is left. Near 1:1, one cannot be told from the other by how light it is.">
        <Table label="Pairs that go wrong" heads={['Colors', 'Everyone else', ...SIGHTS.slice(0, 3).map((s) => s.label)]} rows={pairCells(RISKY)} />
      </Part>
      <Part title="Pairs that hold" note="One light, one dark: these keep more than 3:1 however they are seen.">
        <Table label="Pairs that hold" heads={['Colors', 'Everyone else', ...SIGHTS.slice(0, 3).map((s) => s.label)]} rows={pairCells(SAFE)} />
      </Part>
    </>
  ),
  'accessible-color-finder': () => (
    <Part title="Common colors that pass on white" note="Step 500 of Tailwind, and the nearest color of the same hue for each goal.">
      <Table label="Common colors that pass on white" heads={['Color', ...LEVELS.map((l) => `${l.label}, ${l.wcag}:1`)]} rows={NAMED.map((name) => {
        const hex = tailwind(`${name}-500`), pair = { text: readColour(hex)!, on: readColour('#FFFFFF')! };
        return [
          <Shown key="n" text={hex} on="#FFFFFF">{capital(name)}<Small>{hex}, {scoreText(wcag(hex, '#FFFFFF'), 'wcag')}</Small></Shown>,
          ...LEVELS.map((l) => {
            if (wcag(hex, '#FFFFFF') >= l.wcag) return <Small key={l.id}>As it is</Small>;
            const next = toHex(changesFor(pair, { rule: 'wcag', level: l.id }).find((c) => c.part === 'text')!.colour);
            return <Shown key={l.id} text={next} on="#FFFFFF"><Hex>{next}</Hex></Shown>;
          }),
        ];
      })} />
    </Part>
  ),
  'lightest-accessible-gray': () => (
    <Part title="The limit on every background" note="The lightest gray on a light background, the darkest on a dark one. Anything stronger passes too.">
      <Table label="The limit on every background" heads={['Background', ...LEVELS.map((l) => `${l.label}, ${l.wcag}:1`)]} rows={PLAIN.map(([name, on]) => [
        <span key="n" className={BESIDE}><Dot hex={on} /><span className="flex flex-col">{name}<Hex>{on}</Hex></span></span>,
        ...LEVELS.map((l) => <GrayCell key={l.id} on={on} need={l.wcag} rule="wcag" />),
      ])} />
    </Part>
  ),
};

/* ---------- pictures ---------- */

/** The palette of the example, as the tool shows it. */
function Matrix() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card p-3">
      <table data-stage className="w-full table-fixed border-separate border-spacing-1 text-xs">
        <caption className="sr-only">The contrast of every pair of a palette: a row for each text, a column for each background</caption>
        <thead><tr className="h-8"><th scope="col" className="text-left font-normal text-muted-foreground">Text, on:</th>{TONES.map((t) => <th key={t.hex} scope="col" className="truncate px-1 text-left font-medium">{t.name}</th>)}</tr></thead>
        <tbody>
          {ROWS.map((row, i) => (
            <tr key={TONES[i].hex}>
              <th scope="row" className="truncate text-left font-medium">{TONES[i].name}</th>
              {row.map((c, k) => (
                <td key={k} className={`h-11 rounded-md text-center tabular-nums ${c?.ok ? `font-semibold ${EDGE}` : 'text-muted-foreground'}`} style={c?.ok ? { color: TONES[i].hex, background: TONES[k].hex } : undefined}>
                  {c && digits(c.score, 'wcag')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The same words on the same picture, without a layer and with one. */
function Before({ className = '' }: { className?: string }) {
  return (
    <div data-stage role="img" aria-label="White words on a bright sky, hard to read, and the same with a dark layer behind them" className={`grid grid-rows-2 gap-3 ${className}`}>
      {[null, GRADIENT(0.66, '270deg, ')].map((layer) => (
        <span key={String(layer)} aria-hidden="true" className="flex aspect-[5/2] items-center justify-end overflow-hidden rounded-2xl bg-cover bg-top px-5" style={{ backgroundImage: layer ? `${layer}, ${PICTURE}` : PICTURE }}>
          <span className="w-[8.5em] text-2xl leading-tight font-semibold tracking-tight text-white sm:text-3xl">A quiet morning by the lake</span>
        </span>
      ))}
    </div>
  );
}

/** For the links between the pages. */
function Thumb({ page: p }: { page: ContrastPage }) {
  const frame = 'grid size-full place-items-center text-3xl font-semibold';
  if (!p.check) return p.start === '#picture' ? <span aria-hidden="true" className={`${frame} bg-cover text-white`} style={{ backgroundImage: `${GRADIENT(0.5)}, ${PICTURE}` }}><Drawn say="Aa" /></span>
    : <span aria-hidden="true" className="grid size-full grid-cols-6">{TONES.map((t) => <span key={t.hex} style={{ background: t.hex }} />)}</span>;
  const { text, on, shows } = p.check;
  if (shows === 'sight') return <span aria-hidden="true" className="grid size-full grid-cols-2"><span style={{ background: text }} /><span style={{ background: on }} /></span>;
  return <span aria-hidden="true" className={frame} style={{ background: on, color: text }}><span className="flex gap-2">{shows === 'ink' && <Drawn say="Aa" className="text-black" />}<Drawn say="Aa" /></span></span>;
}

/** Two rows of them, beginning after this one, so that each is linked from as many. */
const others = (p: ContrastPage) => { const at = CONTRAST_PAGES.indexOf(p); return [...CONTRAST_PAGES.slice(at + 1), ...CONTRAST_PAGES.slice(0, at)].slice(0, 8); };

export function ContrastPageView({ page: p }: { page: ContrastPage }) {
  return (
    <TemplatePage
      tool={{ name: 'Contrast checker', href: TOOL }} words={{ use: 'Open the contrast checker', more: 'More checks', how: 'How to check it' }}
      start={p.start ?? `#text=${p.check!.text.slice(1)}&on=${p.check!.on.slice(1)}${p.check!.shows === 'apca' ? '&goal=apca-text' : ''}`}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
      media={p.check ? <PairChecker {...p.check} /> : p.start === '#picture' ? <Before /> : <Matrix />}
      others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <Thumb page={o} /> }))}
    >
      {MORE[p.slug]?.()}
    </TemplatePage>
  );
}
