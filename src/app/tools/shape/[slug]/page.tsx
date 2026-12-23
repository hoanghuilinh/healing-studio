import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShapePageView, shapeMetadata } from '@/components/shape-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { SHAPE_PAGES, shapePageBySlug } from '@/data/shape-pages';

export function generateStaticParams() {
  return SHAPE_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = shapePageBySlug((await params).slug);
  return p ? shapeMetadata(p) : {};
}

export default async function ShapeUsePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = shapePageBySlug((await params).slug);
  if (!p) notFound();
  return <ShapePageView page={p} />;
}
