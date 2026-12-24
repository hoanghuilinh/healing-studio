// Parts that the pages with words share: where the page is, sections, tables, questions, and facts for search engines.
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { HOME, type Crumb, type Question } from '@/lib/seo';

const crumb = 'rounded-sm underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Where a page is, from the home page down. Tools are plain links: they start in the browser. */
export function Breadcrumb({ way }: { way: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
      <ol className="flex flex-wrap gap-x-1.5">
        {[HOME, ...way].map((c, i) => (
          <li key={c.path} className="flex gap-x-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === way.length ? <span aria-current="page">{c.name}</span>
              : c.path.startsWith('/tools/') ? <a href={c.path} className={crumb}>{c.name}</a>
                : <Link href={c.path} className={crumb}>{c.name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export const Part = ({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) => (
  <section className="mt-14">
    <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
    {note && <p className="mt-2 max-w-3xl text-[0.9375rem] text-muted-foreground">{note}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

export const Code = ({ label, children, className = 'max-h-96' }: { label: string; children: string; className?: string }) => (
  <pre tabIndex={0} role="region" aria-label={label} className={`overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${className}`}>{children}</pre>
);

/** A link among words. */
export const link = 'rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
/** A link to another site: the source of a fact. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className={link}>{children}</a>;

/** Something short to copy, such as a class or a value: one press selects all of it. */
export const V = ({ children }: { children: ReactNode }) => <span className="font-mono text-xs whitespace-nowrap select-all">{children}</span>;
export const ring = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';
/** The same above what is in a frame, where it would cover the ring. */
const edge = 'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';
/** Picture, title, words and code: rows that cards beside each other share, so that each begins where the other's does. */
const box = 'grid min-w-0 grid-cols-1 grid-rows-subgrid gap-y-3 rounded-2xl border border-border bg-card p-3 sm:p-4';

/** One thing that goes wrong: how it looks, how it looks put right, and what to write, where that is code. Both are drawn by the reader's own browser. `bare`: they fill their frames. */
export function Case({ title, text, wrong, right, labels = ['Wrong', 'Right'], code, bare }: { title: string; text: ReactNode; wrong: ReactNode; right: ReactNode; labels?: [string, string]; code?: string; bare?: boolean }) {
  return (
    <li className={`${box} ${code ? 'row-span-4' : 'row-span-3'}`}>
      <div aria-hidden="true" className="grid grid-cols-2 gap-2">
        {[wrong, right].map((node, i) => (
          <div key={labels[i]} className="flex min-w-0 flex-col gap-1.5">
            <div className={`relative overflow-clip rounded-lg bg-white text-[#17141F] ${edge} ${bare ? 'h-36' : 'grid h-28 content-center px-3'}`}>{node}</div>
            <span className="text-xs text-muted-foreground">{labels[i]}</span>
          </div>
        ))}
      </div>
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{text}</p>
      {code && <Code label={`${title}: the code`} className="max-h-80">{code}</Code>}
    </li>
  );
}
/** One way to do something: how it looks, where there is something to see, a few words, and what to write. */
export function Sample({ title, text, code, className = 'h-40 bg-white text-[#17141F]', children }: { title: string; text: ReactNode; code: string; className?: string; children?: ReactNode }) {
  return (
    <li className={`${box} ${children ? 'row-span-4' : 'row-span-3'}`}>
      {children && <div aria-hidden="true" className={`relative overflow-clip rounded-lg ${edge} ${className}`}>{children}</div>}
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{text}</p>
      <Code label={`${title}: the code`} className="max-h-80">{code}</Code>
    </li>
  );
}
export const Cases = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</ul>;

/** A picture for the links between pages, measured by the width of its frame, so that a share card can show it large. */
export function Frame({ size, className = '', style, children }: { size: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return <span className="@container block size-full"><span className={`relative grid size-full place-items-center tracking-tight whitespace-nowrap ${className}`} style={{ ...style, fontSize: `${size}cqw`, lineHeight: 1.15 }}>{children}</span></span>;
}

/** A table that scrolls by itself where a phone is too narrow for it; its first column stays in view. */
export function Table({ label, heads, rows }: { label: string; heads: string[]; rows: ReactNode[][] }) {
  return (
    <div tabIndex={0} role="region" aria-label={label} className="overflow-x-auto rounded-2xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <table className="w-full text-left text-sm [&_:is(td,th)]:px-2 [&_:is(td,th)]:py-2.5 [&_:is(td,th)]:sm:px-3 [&_:is(td,th):first-child]:sm:pl-4">
        <thead className="bg-muted text-xs text-muted-foreground"><tr>{heads.map((h, i) => (h ? <th key={h} scope="col" className={`font-medium ${i ? '' : 'sticky left-0 bg-muted'}`}>{h}</th> : <td key={i} className="sticky left-0 bg-muted" />))}</tr></thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, i) => <tr key={i}>{row.map((cell, k) => (k ? <td key={k}>{cell}</td> : <th key={k} scope="row" className="sticky left-0 bg-background font-medium">{cell}</th>))}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function Questions({ faq }: { faq: Question[] }) {
  return (
    <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
      {faq.map((f) => (
        <details key={f.q} className="px-4 py-3">
          <summary className="cursor-pointer text-[0.9375rem] font-medium marker:text-muted-foreground">{f.q}</summary>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** Facts about the page for search engines, as JSON-LD (see lib/seo.ts). */
export function Facts({ of }: { of: object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(of).replace(/</g, '\\u003c') }} />;
}
