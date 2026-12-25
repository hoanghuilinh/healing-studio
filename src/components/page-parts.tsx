// Parts that the pages with words share: where the page is, sections, tables, questions, and facts for search engines.
import type { CSSProperties, ReactNode } from 'react';
import { HOME, type Crumb, type Question } from '@/lib/seo';
import { Link } from './link';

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

/** A link among words. */
export const link = 'rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
/** A link to another site: the source of a fact. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className={link}>{children}</a>;

/** Something short to copy, such as a class or a value: one press selects all of it. */
export const V = ({ children }: { children: ReactNode }) => <span translate="no" className="font-mono text-xs whitespace-nowrap select-all">{children}</span>;
export const ring = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';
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
