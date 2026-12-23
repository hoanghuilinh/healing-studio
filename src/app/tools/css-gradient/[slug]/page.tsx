import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GradientPageView, gradientMetadata } from '@/components/gradient-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { GRADIENT_PAGES, gradientPageBySlug } from '@/data/css-gradient-pages';

export function generateStaticParams() {
  return GRADIENT_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = gradientPageBySlug((await params).slug);
  return p ? gradientMetadata(p) : {};
}

export default async function GradientUsePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = gradientPageBySlug((await params).slug);
  if (!p) notFound();
  return <GradientPageView page={p} />;
}
