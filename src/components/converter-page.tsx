import type { ReactNode } from 'react';
import { TemplatePage } from '@/components/template-page';
import { CONVERTER_PAGES, type ConverterPage, type FilePage, type ListPage, type PairPage } from '@/data/converter-pages';
import { contrast } from '@/engine/color';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { labelOf, readColour, toHex, write } from '@/tools/color-converter/convert';
import { TAILWIND } from '@/tools/color-converter/nearest';
import { PairConverter } from '@/tools/color-converter/pair-converter';
import { convertFile } from '@/tools/color-converter/stylesheet';

const TOOL = '/tools/color-converter';
const ogOf = (p: ConverterPage) => `/og/color-converter-${p.slug}.jpg`;

export const converterMetadata = (p: ConverterPage) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

const COMMON: [string, string][] = [
  ['White', '#FFFFFF'], ['Black', '#000000'], ['Red', '#EF4444'], ['Orange', '#F97316'], ['Yellow', '#EAB308'], ['Green', '#22C55E'],
  ['Teal', '#14B8A6'], ['Blue', '#3B82F6'], ['Violet', '#8B5CF6'], ['Pink', '#EC4899'], ['Gray', '#6B7280'],
];
const edge = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]';
const code = 'overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const Code = ({ label, children, className = 'max-h-96' }: { label: string; children: string; className?: string }) => <pre tabIndex={0} role="region" aria-label={label} className={`${code} ${className}`}>{children}</pre>;
const Part = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section className="mt-14">
    <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
    {note && <p className="mt-2 max-w-3xl text-[0.9375rem] text-muted-foreground">{note}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

/** The families of Tailwind, colours first and greys after: that is what people come for. */
const FAMILIES = (() => {
  const greys = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'mauve', 'olive', 'mist', 'taupe'], groups = new Map<string, typeof TAILWIND>();
  for (const t of TAILWIND) if (t.name.includes('-')) { const family = t.name.split('-')[0]; groups.set(family, [...(groups.get(family) ?? []), t]); }
  return [...groups].sort(([a], [b]) => Number(greys.includes(a)) - Number(greys.includes(b)));
})();

/** The same colour twice, for the links between the pages. */
function Thumb({ page: p }: { page: ConverterPage }) {
  if ('list' in p) return <span aria-hidden="true" className="grid size-full grid-cols-11">{FAMILIES.slice(0, 6).flatMap(([, shades]) => shades).map((t) => <span key={t.name} style={{ background: toHex(t.colour) }} />)}</span>;
  const [from, to] = 'file' in p ? ['hsl', p.file] as const : [p.from, p.to], hex = 'file' in p ? '#C2410C' : p.sample, colour = readColour(hex)!;
  return (
    <span aria-hidden="true" className="flex size-full flex-col justify-center gap-1 p-3 font-mono text-[0.6875rem] leading-tight break-words" style={{ background: hex, color: contrast(hex, '#FFFFFF') >= contrast(hex, '#000000') ? '#FFFFFF' : '#000000' }}>
      <span>{write(colour, from)}</span><span>{write(colour, to)}</span>
    </span>
  );
}

function Pair({ page: p }: { page: PairPage }) {
  const from = labelOf(p.from), to = labelOf(p.to);
  return (
    <>
      <Part title={`Common colors in ${from} and ${to}`} note="Press a value to select all of it.">
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted text-xs text-muted-foreground"><tr><th scope="col" className="px-4 py-2.5 font-medium">Color</th><th scope="col" className="py-2.5 pr-4 font-medium">{from}</th><th scope="col" className="py-2.5 pr-4 font-medium">{to}</th></tr></thead>
            <tbody className="divide-y divide-border">
              {COMMON.map(([name, hex]) => {
                const colour = readColour(hex)!;
                return (
                  <tr key={hex}>
                    <th scope="row" className="px-4 py-2.5 font-medium"><span className="flex items-center gap-3"><span aria-hidden="true" className={`size-6 flex-none rounded-md ${edge}`} style={{ background: hex }} />{name}</span></th>
                    <td className="py-2.5 pr-4 font-mono text-xs select-all">{write(colour, p.from)}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs select-all">{write(colour, p.to)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Part>
      <Part title="In code" note={p.code.note}><Code label={p.code.label}>{p.code.text}</Code></Part>
    </>
  );
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
// Said once for the table: 242 rows of it make a page of their own.
const shadeTable = 'mt-3 w-full text-left font-mono text-xs [&_:is(td,th)]:py-1 [&_:is(td,th)]:pr-3 [&_td]:select-all [&_td:nth-child(3)]:max-sm:hidden [&_th]:font-medium [&_th>span]:mr-2.5 [&_th>span]:inline-block [&_th>span]:size-6 [&_th>span]:rounded-md [&_th>span]:align-middle [&_th>span]:shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]';

function Tailwind() {
  return (
    <>
      <nav aria-label="Colors" className="mt-14">
        <ul className="flex flex-wrap gap-2">
          {FAMILIES.map(([family]) => <li key={family}><a href={`#${family}`} className="inline-flex min-h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{capital(family)}</a></li>)}
        </ul>
      </nav>
      <div className="mt-8 grid gap-x-8 gap-y-10 lg:grid-cols-2">
        {FAMILIES.map(([family, shades]) => (
          <section key={family} id={family} aria-labelledby={`${family}-title`} className="scroll-mt-6">
            <h2 id={`${family}-title`} className="text-lg font-semibold tracking-tight">{capital(family)}</h2>
            <table className={shadeTable}>
              <thead className="sr-only"><tr><th scope="col">Step</th><th scope="col">HEX</th><th scope="col">RGB</th><th scope="col">OKLCH</th></tr></thead>
              <tbody>
                {shades.map((t) => (
                  <tr key={t.name}>
                    <th scope="row"><span aria-hidden="true" style={{ background: toHex(t.colour) }} />{t.name.split('-')[1]}</th>
                    <td>{toHex(t.colour)}</td>
                    <td>{write(t.colour, 'rgb')}</td>
                    <td>{t.css}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
      <Part title="The whole theme in HEX" note="Paste it into the CSS file that imports Tailwind. Every class keeps its name, and the colors are hex codes.">
        <Code label="Tailwind theme in HEX" className="max-h-72">{`@theme {\n${FAMILIES.flatMap(([, shades]) => shades).map((t) => `  --color-${t.name}: ${toHex(t.colour)};`).join('\n')}\n}\n`}</Code>
      </Part>
    </>
  );
}

const pictureOf = (p: FilePage | ListPage) => 'list' in p ? (
  <div role="img" aria-label="Every color of Tailwind CSS, from light to dark" data-stage className={`grid aspect-video w-full grid-flow-col grid-rows-11 overflow-hidden rounded-2xl ${edge}`}>
    {FAMILIES.flatMap(([, shades]) => shades).map((t) => <span key={t.name} style={{ background: toHex(t.colour) }} />)}
  </div>
) : (
  <div className="grid grid-cols-1 gap-3">
    {[['Before', p.before], ['After', convertFile(p.before, p.file).text]].map(([title, text]) => (
      <div key={title}><p className="mb-1.5 text-sm font-medium">{title}</p><Code label={title} className="max-h-72">{text}</Code></div>
    ))}
  </div>
);

export function ConverterPageView({ page: p }: { page: ConverterPage }) {
  return (
    <TemplatePage
      tool={{ name: 'Colour converter', href: TOOL }} words={{ use: 'Open it in the tool', more: 'More conversions', how: 'How to convert it' }}
      start={'file' in p ? `#file=${p.file}` : `#c=${encodeURIComponent(p.sample)}&to=${p.to}`}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
      media={'from' in p ? <PairConverter from={p.from} to={p.to} hex={p.sample} /> : pictureOf(p)}
      others={CONVERTER_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <Thumb page={o} /> }))}
    >
      {'from' in p ? <Pair page={p} /> : 'list' in p ? <Tailwind /> : null}
    </TemplatePage>
  );
}
