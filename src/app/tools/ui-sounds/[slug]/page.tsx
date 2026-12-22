import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SurfacePage, surfaceMetadata } from '@/components/surface-page';
import { SOUND_PAGES, soundPageBySlug } from '@/data/surface-pages';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

export function generateStaticParams() {
  return SOUND_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = soundPageBySlug((await params).slug);
  return p ? surfaceMetadata('ui-sounds', p) : {};
}

export default async function SoundExamplePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = soundPageBySlug((await params).slug);
  if (!p) notFound();
  return <SurfacePage tool="ui-sounds" page={p} />;
}
