import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SHOWCASE_TEMPLATES, showcaseTemplateBySlug, type ShowcaseTemplate } from '@/data/showcase-templates';
import { PicturePage } from '@/components/picture-page';
import { VIDEO_SIZES } from '@/lib/motion/model';
import { pageMetadata } from '@/lib/seo';
import { SiteFooter, SiteHeader } from '@/components/site-header';

const TOOL = '/tools/showcase-video';

export function generateStaticParams() {
  return SHOWCASE_TEMPLATES.map((t) => ({ slug: t.slug }));
}

// Every template is prerendered by generateStaticParams; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = showcaseTemplateBySlug((await params).slug);
  return t ? pageMetadata({
    path: `${TOOL}/${t.slug}`,
    title: t.title,
    description: t.description,
    image: `/og/showcase-${t.slug}.jpg`,
    alt: t.title,
  }) : {};
}

export default async function ShowcaseTemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <TemplateContent params={params} />
      <SiteFooter />
    </>
  );
}

/** A picture of the video, 960 pixels long (scripts/capture-images.mjs). */
const imageOf = (t: ShowcaseTemplate) => {
  const { w, h } = VIDEO_SIZES[t.motion.size], by = 960 / Math.max(w, h);
  return { src: `/tools/showcase-${t.slug}.webp`, width: w * by, height: h * by };
};

async function TemplateContent({ params }: { params: Promise<{ slug: string }> }) {
  const t = showcaseTemplateBySlug((await params).slug);
  if (!t) notFound();
  const m = t.motion;
  const size = VIDEO_SIZES[m.size];
  const steps = [
    `Open the template: ${m.scenes.length} scenes, ${m.scenes.reduce((n, x) => n + (x.duration ?? 3), 0).toFixed(1)} seconds, ${size.label} (${size.w}×${size.h}). It plays with sample pictures.`,
    'Add your own screenshots or designs: drop them on the page, paste them, or press Add picture. Each scene shows one.',
    'Change the titles, the motion and the length of each scene, and the gradient behind it.',
    'Press Export video for MP4, WebM or a looping GIF.',
  ];
  return (
    <PicturePage
      tool={{ name: 'Showcase video', href: TOOL }}
      slug={t.slug} title={t.title} description={t.description} intro={t.intro} uses={t.uses} faq={t.faq} steps={steps}
      image={imageOf(t)} og={`/og/showcase-${t.slug}.jpg`}
      others={SHOWCASE_TEMPLATES.filter((o) => o.slug !== t.slug).map((o) => ({ slug: o.slug, title: o.title, image: imageOf(o) }))}
    />
  );
}
