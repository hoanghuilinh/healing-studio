import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import { Link } from './link';
import { SiteFooter } from './site-header';
import { examplesOf } from '@/data/examples';
import { toolBySlug, type ToolSlug } from '@/data/tools';
import { appFacts, faqFacts, wayFacts, type Question } from '@/lib/seo';
import { WATCH_SCRIPT } from '@/lib/watch-script';
import { Facts, Questions } from './page-parts';

interface ToolPageProps {
  slug: ToolSlug;
  /** What it is, for search engines: "gradient generator". */
  name: string;
  description: string;
  /** The picture shown until the tool loads. */
  poster?: string;
  about: { title: string; text: ReactNode; how?: string; more?: ReactNode };
  steps: string[];
  faq: Question[];
  /** The title above the links to its pages: templates, single patterns, loaders... */
  examples?: string;
  /** The tool. It renders in the browser only. */
  children: ReactNode;
}

const chip = 'inline-flex min-h-9 items-center rounded-full bg-muted px-3.5 py-1.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** The page of a tool (/tools/<tool>): the tool on the first screen, and words about it below, for people who scroll and for search engines. */
export function ToolPage({ slug, name, description, poster = `/tools/${slug}.webp`, about, steps, faq, examples, children }: ToolPageProps) {
  const path = `/tools/${slug}`, tool = toolBySlug(slug);
  preload(poster, { as: 'image', fetchPriority: 'high' });
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="tool min-h-svh">{children}</div>
      <script dangerouslySetInnerHTML={{ __html: WATCH_SCRIPT }} />
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">{about.title}</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">{about.text}</p>
        <div className="mt-10 grid grid-cols-1 gap-10 wrap-break-word lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">{about.how ?? 'How to use it'}</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
            {about.more}
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Questions</h3>
            <Questions faq={faq} />
          </div>
        </div>
        {examples && (
          <>
            <h3 className="mt-10 text-lg font-semibold tracking-tight">{examples}</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {examplesOf(slug, Infinity).map((e) => <li key={e.href}><Link href={e.href} className={chip}>{e.title}</Link></li>)}
            </ul>
          </>
        )}
      </section>
      <SiteFooter />
      {/* On phones the tool's action bar stays fixed at the bottom: keep the footer clear of it. */}
      <div aria-hidden="true" className="h-20 lg:hidden tiny:hidden" />
      <Facts of={[
        appFacts({ name, path, description, image: `/og/${slug}-tool.jpg` }),
        wayFacts([{ name: tool.name, path }]),
        faqFacts(faq),
      ]} />
    </>
  );
}
