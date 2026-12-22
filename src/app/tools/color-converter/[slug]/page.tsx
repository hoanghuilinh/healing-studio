import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ConverterPageView, converterMetadata } from '@/components/converter-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { CONVERTER_PAGES, converterPageBySlug } from '@/data/converter-pages';

export function generateStaticParams() {
  return CONVERTER_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = converterPageBySlug((await params).slug);
  return p ? converterMetadata(p) : {};
}

export default async function ConversionPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = converterPageBySlug((await params).slug);
  if (!p) notFound();
  return <ConverterPageView page={p} />;
}
