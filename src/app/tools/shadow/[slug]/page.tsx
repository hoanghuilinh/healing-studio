import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SurfacePage, surfaceMetadata } from '@/components/surface-page';
import { SHADOW_PAGES, shadowPageBySlug } from '@/data/surface-pages';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

export function generateStaticParams() {
  return SHADOW_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = shadowPageBySlug((await params).slug);
  return p ? surfaceMetadata('shadow', p) : {};
}

export default async function ShadowExamplePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = shadowPageBySlug((await params).slug);
  if (!p) notFound();
  return <SurfacePage tool="shadow" page={p} />;
}
