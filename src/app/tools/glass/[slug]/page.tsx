import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SurfacePage, surfaceMetadata } from '@/components/surface-page';
import { GLASS_PAGES, glassPageBySlug } from '@/data/surface-pages';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

export function generateStaticParams() {
  return GLASS_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = glassPageBySlug((await params).slug);
  return p ? surfaceMetadata('glass', p) : {};
}

export default async function GlassExamplePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = glassPageBySlug((await params).slug);
  if (!p) notFound();
  return <SurfacePage tool="glass" page={p} />;
}
