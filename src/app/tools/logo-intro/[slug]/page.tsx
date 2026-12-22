import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { LOGO_INTRO_PAGES, logoIntroPageBySlug, type LogoIntroPage } from '@/data/logo-intro-pages';
import { TemplatePage } from '@/components/template-page';
import { VIDEO_SIZES } from '@/lib/motion/model';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/logo-intro';

export function generateStaticParams() {
  return LOGO_INTRO_PAGES.map((t) => ({ slug: t.slug }));
}

// Every template is prerendered by generateStaticParams; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = logoIntroPageBySlug((await params).slug);
  if (!t) return {};
  return {
    title: `${t.title} · Healing Studio`,
    description: t.description,
    alternates: { canonical: `${TOOL}/${t.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title: `${t.title} · Healing Studio`, description: t.description, url: `${TOOL}/${t.slug}`, images: [{ url: `/og/logo-intro-${t.slug}.jpg`, width: 1200, height: 630, alt: t.title }] },
    twitter: { card: 'summary_large_image' },
  };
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

const imageOf = (t: LogoIntroPage) => {
  const z = VIDEO_SIZES[t.motion.size];
  return { src: `/tools/logo-intro-${t.slug}.webp`, width: z.w, height: z.h, at: { w: z.w / 3, h: z.h / 3 } };
};

async function TemplateContent({ params }: { params: Promise<{ slug: string }> }) {
  const t = logoIntroPageBySlug((await params).slug);
  if (!t) notFound();
  const m = t.motion;
  const size = VIDEO_SIZES[m.size];
  const seconds = m.scenes.reduce((n, x) => n + (x.duration ?? 3), 0), { w, h } = imageOf(t).at;
  const steps = [
    `Open the template: ${m.scenes.length === 1 ? 'one scene' : `${m.scenes.length} scenes`}, ${seconds} seconds, ${size.label} (${size.w}×${size.h}). It plays with a sample logo.`,
    'Add your own logo: drop it on the page, paste it, or press Add logo. An SVG works best.',
    'Type your name, choose another motion if you like, and pick the gradient behind it.',
    'Choose MP4, WebM or GIF and press Export video.',
  ];
  return (
    <TemplatePage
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
              <Image src={`/tools/logo-intro-${t.slug}-${i + 1}.webp`} alt="" width={w} height={h} sizes="(min-width: 1024px) 320px, 33vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
              <span className="text-sm text-muted-foreground tabular-nums">{at} s</span>
            </li>
          ))}
        </ol>
      </section>
    </TemplatePage>
  );
}
