import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TypePageView, typeMetadata } from '@/components/type-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { TYPE_PAGES, typePageBySlug } from '@/data/type-pages';

export function generateStaticParams() {
  return TYPE_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = typePageBySlug((await params).slug);
  return p ? typeMetadata(p) : {};
}

export default async function TypeQuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = typePageBySlug((await params).slug);
  if (!p) notFound();
  return <TypePageView page={p} />;
}
