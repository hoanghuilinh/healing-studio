import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CutPageView, cutMetadata } from '@/components/cut-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { CUT_PAGES, cutPageBySlug } from '@/data/cut-pages';

export function generateStaticParams() {
  return CUT_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = cutPageBySlug((await params).slug);
  return p ? cutMetadata(p) : {};
}

export default async function CutUsePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = cutPageBySlug((await params).slug);
  if (!p) notFound();
  return <CutPageView page={p} />;
}
