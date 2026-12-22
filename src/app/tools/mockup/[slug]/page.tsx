import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MOCKUP_TEMPLATES, mockupTemplateBySlug } from '@/data/mockup-templates';
import { TemplatePage } from '@/components/template-page';
import { pageMetadata } from '@/lib/seo';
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
  return t ? pageMetadata({
    path: `${TOOL}/${t.slug}`,
    title: t.title,
    description: t.description,
    image: `/og/mockup-${t.slug}.jpg`,
    alt: t.title,
  }) : {};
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
      // The next four in the list, so that together the pages link to all of them.
      others={[1, 2, 3, 4].map((k) => MOCKUP_TEMPLATES[(MOCKUP_TEMPLATES.indexOf(t) + k) % MOCKUP_TEMPLATES.length]).map((o) => ({ slug: o.slug, title: o.title, image: image(o.slug) }))}
    />
  );
}
