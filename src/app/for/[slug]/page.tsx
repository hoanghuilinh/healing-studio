import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { COLLECTIONS, collectionBySlug } from '@/data/collections';
import { examplesOf } from '@/data/examples';
import { toolBySlug } from '@/data/tools';
import { ToolCards } from '@/components/tool-cards';
import { siteUrl } from '@/lib/site';
import { SiteFooter, SiteHeader } from '../../gradients/site-header';

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

// Every collection is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = collectionBySlug((await params).slug);
  if (!c) return {};
  return {
    title: `${c.title} · Healing Studio`,
    description: c.description,
    alternates: { canonical: `/for/${c.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title: c.title, description: c.description, url: `/for/${c.slug}`, images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Healing Studio' }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <CollectionContent params={params} />
      <SiteFooter />
    </>
  );
}

async function CollectionContent({ params }: { params: Promise<{ slug: string }> }) {
  const c = collectionBySlug((await params).slug);
  if (!c) notFound();
  const tools = c.steps.map((s) => toolBySlug(s.tool));
  const others = COLLECTIONS.filter((o) => o.slug !== c.slug);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: c.title,
      itemListElement: tools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${siteUrl}${t.href}` })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];
  return (
    <>
      <main className="mx-auto w-full max-w-[85rem] px-4 pt-8 sm:px-6 lg:pt-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
          <Link href="/" className="underline-offset-2 hover:text-foreground hover:underline">Tools</Link>
          <span aria-hidden="true"> / </span>
          <span>{c.name}</span>
        </nav>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{c.title}</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{c.intro}</p>

        <section aria-labelledby="tools" className="mt-10">
          <h2 id="tools" className="sr-only">The tools</h2>
          <ToolCards tools={tools} priority note={(t) => c.steps.find((s) => s.tool === t.slug)?.why} />
        </section>

        <section className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">In this order</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {c.steps.map((s) => <li key={s.tool}><strong className="font-semibold">{toolBySlug(s.tool).name}:</strong> {s.why}</li>)}
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {c.faq.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[0.9375rem] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Start from an example</h2>
          <dl className="mt-5 grid gap-x-10 gap-y-7 md:grid-cols-2">
            {tools.map((t) => ({ t, pages: examplesOf(t.slug) })).filter((x) => x.pages.length > 0).map(({ t, pages }) => (
              <div key={t.slug}>
                <dt className="text-[0.9375rem] font-semibold">{t.name}</dt>
                <dd className="mt-2.5 flex flex-wrap gap-2">
                  {pages.map((e) => <Link key={e.href} href={e.href} className="inline-flex min-h-9 items-center rounded-full bg-muted px-3.5 py-1.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{e.title}</Link>)}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">Tools for others</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.slug}><Link href={`/for/${o.slug}`} className="inline-flex h-10 items-center rounded-full bg-muted px-4 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{o.title}</Link></li>
            ))}
          </ul>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
