// Parts that the pages with words share: where the page is, questions, and facts for search engines.
import Link from 'next/link';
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
