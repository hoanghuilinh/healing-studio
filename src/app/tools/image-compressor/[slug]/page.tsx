import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CompressorPageView, compressorMetadata } from '@/components/compressor-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { COMPRESSOR_PAGES, compressorPageBySlug } from '@/data/compressor-pages';

export function generateStaticParams() {
  return COMPRESSOR_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = compressorPageBySlug((await params).slug);
  return p ? compressorMetadata(p) : {};
}

export default async function CompressorUsePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = compressorPageBySlug((await params).slug);
  if (!p) notFound();
  return <CompressorPageView page={p} />;
}
