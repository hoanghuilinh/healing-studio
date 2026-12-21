import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SCREENSHOT_TEMPLATES, templateBySlug, type ScreenshotTemplate } from '@/data/screenshot-templates';
import { TemplatePage } from '@/components/template-page';
import { sizeOf, defaultShot } from '@/tools/screenshot/compose';
import { SCREENSHOT_TOOL, SiteFooter, SiteHeader } from '../../../gradients/site-header';

// Every template is prerendered by generateStaticParams; unknown ones 404 in src/proxy.ts.
export const instant = false;

export function generateStaticParams() {
  return SCREENSHOT_TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = templateBySlug((await params).slug);
  if (!t) return {};
  return {
    title: `${t.title} · Healing Studio`,
    description: t.description,
    alternates: { canonical: `${SCREENSHOT_TOOL}/${t.slug}` },
    openGraph: {
      type: 'website',
      siteName: 'Healing Studio',
      title: `${t.title} · Healing Studio`,
      description: t.description,
      url: `${SCREENSHOT_TOOL}/${t.slug}`,
      images: [{ url: `/og/screenshot-${t.slug}.jpg`, width: 1200, height: 630, alt: t.title }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function ScreenshotTemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <TemplateContent params={params} />
      <SiteFooter />
    </>
  );
}

async function TemplateContent({ params }: { params: Promise<{ slug: string }> }) {
  const t = templateBySlug((await params).slug);
  if (!t) notFound();
  const size = sizeOf({ ...defaultShot(), ...t.shot });
  const imageOf = (x: ScreenshotTemplate) => { const z = sizeOf({ ...defaultShot(), ...x.shot }); return { src: `/tools/screenshot-${x.slug}.webp`, width: z.w, height: z.h }; };
  const steps = [
    `Open the template. It is set to ${size.label} (${size.w}×${size.h})${t.shot.mode === 'screenshot' ? `${t.shot.frame === 'phone' ? ' with a phone frame' : t.shot.frame === 'browser' ? ' with a browser frame' : ''}` : ''}.`,
    t.sample === 'screenshot'
      ? 'Drop your screenshot on the page, paste it with Cmd/Ctrl+V, or press Choose screenshot.'
      : 'Type your title and the line under it, then add your logo if you like (SVG, PNG, JPG or WebP).',
    'Pick a gradient on the left, or the one you made in the gradient generator.',
    'Press Download for PNG, JPG or WebP, or Copy to paste it straight into a post.',
  ];
  return (
    <TemplatePage
      tool={{ name: 'Screenshot studio', href: SCREENSHOT_TOOL }}
      slug={t.slug} title={t.title} description={t.description} intro={t.intro} uses={t.uses} faq={t.faq} steps={steps}
      image={imageOf(t)} og={`/og/screenshot-${t.slug}.jpg`}
      others={SCREENSHOT_TEMPLATES.filter((o) => o.slug !== t.slug).map((o) => ({ slug: o.slug, title: o.title, image: imageOf(o) }))}
    />
  );
}
