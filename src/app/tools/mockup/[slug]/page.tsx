import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MOCKUP_TEMPLATES, mockupTemplateBySlug } from '@/data/mockup-templates';
import { TemplatePage } from '@/components/template-page';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/mockup';
const image = (slug: string) => ({ src: `/tools/mockup-${slug}.webp`, width: 1200, height: 900 });

export function generateStaticParams() {
  return MOCKUP_TEMPLATES.map((t) => ({ slug: t.slug }));
}

// Every scene page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = mockupTemplateBySlug((await params).slug);
  if (!t) return {};
  return {
    title: `${t.title} · Healing Studio`,
    description: t.description,
    alternates: { canonical: `${TOOL}/${t.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title: `${t.title} · Healing Studio`, description: t.description, url: `${TOOL}/${t.slug}`, images: [{ url: `/og/mockup-${t.slug}.jpg`, width: 1200, height: 630, alt: t.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function MockupTemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <TemplateContent params={params} />
      <SiteFooter />
    </>
  );
}

async function TemplateContent({ params }: { params: Promise<{ slug: string }> }) {
  const t = mockupTemplateBySlug((await params).slug);
  if (!t) notFound();
  const steps = [
    'Open the scene. It shows sample screenshots until you add yours.',
    'Add your screenshots or designs: drop them on the page, paste them, or press Add picture.',
    'Turn, tilt and spin the device, set the depth, the shadow, the device colour and the gradient behind.',
    'Download PNG, JPG or WebP, or copy it straight into a post.',
  ];
  return (
    <TemplatePage
      tool={{ name: 'Mockup studio', href: TOOL }}
      slug={t.slug} title={t.title} description={t.description} intro={t.intro} uses={t.uses} faq={t.faq} steps={steps}
      image={image(t.slug)} og={`/og/mockup-${t.slug}.jpg`}
      others={MOCKUP_TEMPLATES.filter((o) => o.slug !== t.slug).slice(0, 4).map((o) => ({ slug: o.slug, title: o.title, image: image(o.slug) }))}
    />
  );
}
