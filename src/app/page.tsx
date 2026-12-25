import type { Metadata } from 'next';
import { Link } from '@/components/link';
import { COLLECTIONS } from '@/data/collections';
import { ALL_EXAMPLES } from '@/data/examples';
import { TOOLS, TOOL_GROUPS } from '@/data/tools';
import { ToolCards } from '@/components/tool-cards';
import { ToolSearch } from '@/components/tool-search';
import { Facts } from '@/components/page-parts';
import { HOME_TITLE, listFacts, SITE_CARD, siteFacts } from '@/lib/seo';
import { GRADIENT_TOOL, SiteFooter, SiteHeader } from '@/components/site-header';

// Its description is the one of the whole site (layout.tsx).
export const metadata: Metadata = {
  title: HOME_TITLE,
  alternates: { canonical: '/' },
  openGraph: { ...SITE_CARD, url: '/' },
};

// The gradient tool used to live here. Its share links (/#d=...) and views (#gallery, #palettes,
// #saved, #news) only exist after the #, which the server never sees, so they move on here,
// before the page paints. /?style= links move on the server (next.config.ts).
// The links to the groups on this page stay here.
const forwardOldLinks = `if(location.hash.length>1&&!${JSON.stringify(TOOL_GROUPS.map((g) => `#${g.id}`))}.includes(location.hash))location.replace('${GRADIENT_TOOL}'+location.hash)`;

const pill = 'inline-flex h-10 items-center rounded-full bg-muted px-4 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: forwardOldLinks }} />
      <SiteHeader current="tools" />
      <main className="mx-auto w-full max-w-[85rem] px-4 pt-8 sm:px-6 lg:pt-12">
        <h1 translate="no" className="text-4xl font-semibold tracking-tight sm:text-5xl">Healing Studio</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
          Free design tools that run in your browser. No sign-up, nothing to install, and{' '}
          <Link href="/privacy" className="rounded-sm underline decoration-1 underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">your files never leave your device</Link>.
        </p>

        <ToolSearch examples={ALL_EXAMPLES}>
        <nav aria-label="Kinds of tools" className="mt-6">
          <ul className="flex flex-wrap gap-2">
            {TOOL_GROUPS.map((g) => <li key={g.id}><a href={`#${g.id}`} className={pill}>{g.title}</a></li>)}
          </ul>
        </nav>

        {TOOL_GROUPS.map((g, i) => (
          <section key={g.id} aria-labelledby={g.id} className="mt-12">
            <h2 id={g.id} className="mb-4 scroll-mt-20 text-2xl font-semibold tracking-tight">{g.title}</h2>
            <ToolCards tools={TOOLS.filter((t) => t.group === g.id)} priority={i === 0} />
          </section>
        ))}
        </ToolSearch>

        <section aria-labelledby="for" className="mt-14">
          <h2 id="for" className="text-2xl font-semibold tracking-tight">Tools for your job</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {COLLECTIONS.map((c) => (
              <li key={c.slug}><Link href={`/for/${c.slug}`} className={pill}>{c.title}</Link></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="next" className="mt-14">
          <h2 id="next" className="text-2xl font-semibold tracking-tight">What should we make next?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Missing a tool? Tell us with Report an issue at the bottom of this page.</p>
        </section>
      </main>
      <SiteFooter />
      <Facts of={[siteFacts, listFacts('Healing Studio tools', TOOLS.map((t) => ({ name: t.name, path: t.href })))]} />
    </>
  );
}
