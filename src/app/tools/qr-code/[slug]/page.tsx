import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { QrPageView, qrMetadata } from '@/components/qr-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { QR_PAGES, qrPageBySlug } from '@/data/qr-pages';

export function generateStaticParams() {
  return QR_PAGES.map((p) => ({ slug: p.slug }));
}

// Every page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = qrPageBySlug((await params).slug);
  return p ? qrMetadata(p) : {};
}

export default async function QrUsePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <Content params={params} />
      <SiteFooter />
    </>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const p = qrPageBySlug((await params).slug);
  if (!p) notFound();
  return <QrPageView page={p} />;
}
