import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { qrMetadata } from '@/components/qr-frame';
import { makerOf } from '@/components/qr-makers';
import { QrPageView } from '@/components/qr-page';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { BULK, QR_PAGES, SCANNER, qrPageBySlug } from '@/data/qr-pages';

export function generateStaticParams() {
  // These two have a route of their own, next to this one.
  return QR_PAGES.filter((p) => p !== SCANNER && p !== BULK).map((p) => ({ slug: p.slug }));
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
  return <QrPageView page={p} media={makerOf(p.slug)} />;
}
