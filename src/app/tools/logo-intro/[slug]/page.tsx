import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Picture } from '@/components/picture';
import { LOGO_INTRO_PAGES, logoIntroPageBySlug, type LogoIntroPage } from '@/data/logo-intro-pages';
import { PicturePage } from '@/components/picture-page';
import { VIDEO_SIZES } from '@/lib/motion/model';
import { pageMetadata } from '@/lib/seo';
import { SiteFooter, SiteHeader } from '@/components/site-header';

const TOOL = '/tools/logo-intro';

export function generateStaticParams() {
  return LOGO_INTRO_PAGES.map((t) => ({ slug: t.slug }));
}

// Every template is prerendered by generateStaticParams; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = logoIntroPageBySlug((await params).slug);
  return t ? pageMetadata({
    path: `${TOOL}/${t.slug}`,
    title: t.title,
    description: t.description,
    image: `/og/logo-intro-${t.slug}.jpg`,
    alt: t.title,
  }) : {};
}

export default async function LogoIntroTemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <TemplateContent params={params} />
      <SiteFooter />
    </>
  );
}

/** The example is 960 pixels long, each frame 576 (scripts/capture-images.mjs). */
const sizeOf = (t: LogoIntroPage, long: number) => {
  const { w, h } = VIDEO_SIZES[t.motion.size], by = long / Math.max(w, h);
  return { width: w * by, height: h * by };
};
const imageOf = (t: LogoIntroPage) => ({ src: `/tools/logo-intro-${t.slug}.webp`, ...sizeOf(t, 960) });

async function TemplateContent({ params }: { params: Promise<{ slug: string }> }) {
  const t = logoIntroPageBySlug((await params).slug);
  if (!t) notFound();
  const m = t.motion;
  const size = VIDEO_SIZES[m.size];
  const seconds = m.scenes.reduce((n, x) => n + (x.duration ?? 3), 0);
  const steps = [
    `Open the template: ${m.scenes.length === 1 ? 'one scene' : `${m.scenes.length} scenes`}, ${seconds} seconds, ${size.label} (${size.w}×${size.h}). It plays with a sample logo.`,
    'Add your own logo: drop it on the page, paste it, or press Add logo. An SVG works best.',
    'Type your name, choose another motion if you like, and pick the gradient behind it.',
    'Choose MP4, WebM or GIF and press Export video.',
  ];
  return (
    <PicturePage
      tool={{ name: 'Logo intro', href: TOOL }}
      slug={t.slug} title={t.title} description={t.description} intro={t.intro} uses={t.uses} faq={t.faq} steps={steps}
      image={imageOf(t)} og={`/og/logo-intro-${t.slug}.jpg`}
      others={LOGO_INTRO_PAGES.filter((o) => o.slug !== t.slug).map((o) => ({ slug: o.slug, title: o.title, image: imageOf(o) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">How it moves</h2>
        <ol className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
          {t.frames.map((at, i) => (
            <li key={at} className="flex flex-col gap-2">
              <Picture src={`/tools/logo-intro-${t.slug}-${i + 1}.webp`} {...sizeOf(t, 576)} sizes="(min-width: 1024px) 320px, 33vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
              <span className="text-sm text-muted-foreground tabular-nums">{at} s</span>
            </li>
          ))}
        </ol>
      </section>
    </PicturePage>
  );
}
