import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GRID_PAGES, gridPageBySlug } from '@/data/grid-pages';
import { TemplatePage } from '@/components/template-page';
import { GridPicture } from '@/tools/logo-grid/grid-picture';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/logo-grid';

export function generateStaticParams() {
  return GRID_PAGES.map((p) => ({ slug: p.slug }));
}

// Every one is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = gridPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}, free · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/grid-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function LogoGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <GridContent params={params} />
      <SiteFooter />
    </>
  );
}

async function GridContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = gridPageBySlug((await params).slug);
  if (!p) notFound();
  const faq = [...p.faq, { q: 'Is my logo uploaded?', a: 'No. The grid is drawn in your browser, and your logo never leaves your device.' }];
  return (
    <TemplatePage
      tool={{ name: 'Logo grid', href: TOOL }} words={{ crumb: 'Guides', use: 'Lay it over your logo', more: 'More guides' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      media={<div data-picture className="mx-auto w-full max-w-md"><GridPicture grid={p.looks[0].set} /></div>} og={`/og/grid-${p.slug}.jpg`}
      others={GRID_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: o.title, media: <span className="block h-full py-2 [&>svg]:h-full [&>svg]:w-auto"><GridPicture grid={o.looks[0].set} /></span> }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">In other looks</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <GridPicture grid={l.set} />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </TemplatePage>
  );
}
