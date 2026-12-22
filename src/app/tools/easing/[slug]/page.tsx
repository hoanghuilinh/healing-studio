import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SurfacePage, surfaceMetadata } from '@/components/surface-page';
import { EASING_PAGES, easingPageBySlug } from '@/data/surface-pages';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

export function generateStaticParams() {
  return EASING_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = easingPageBySlug((await params).slug);
  return p ? surfaceMetadata('easing', p) : {};
}

export default async function EasingExamplePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = easingPageBySlug((await params).slug);
  if (!p) notFound();
  return <SurfacePage tool="easing" page={p} />;
}
