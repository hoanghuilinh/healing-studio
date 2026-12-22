import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContrastPageView, contrastMetadata } from '@/components/contrast-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { CONTRAST_PAGES, contrastPageBySlug } from '@/data/contrast-pages';

export function generateStaticParams() {
  return CONTRAST_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = contrastPageBySlug((await params).slug);
  return p ? contrastMetadata(p) : {};
}

export default async function ContrastQuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = contrastPageBySlug((await params).slug);
  if (!p) notFound();
  return <ContrastPageView page={p} />;
}
