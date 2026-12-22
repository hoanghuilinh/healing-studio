import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { STYLE_PAGES } from '@/data/style-pages';
import { WALLPAPER_PAGES, wallpaperImage, wallpaperPageBySlug } from '@/data/wallpaper-pages';
import { TemplatePage } from '@/components/template-page';
import { SIZES } from '@/tools/wallpaper/wallpaper';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/wallpaper';

export function generateStaticParams() {
  return WALLPAPER_PAGES.map((p) => ({ slug: p.slug }));
}

// Every wallpaper page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = wallpaperPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}, free · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/wallpaper-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function WallpaperScreenPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <WallpaperContent params={params} />
      <SiteFooter />
    </>
  );
}

const short = (title: string) => title.replace(/ maker$/, '');

async function WallpaperContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = wallpaperPageBySlug((await params).slug);
  if (!p) notFound();
  const sizes = p.sizes.map((id) => SIZES.find((s) => s.id === id)!);
  const styleOf = (bg: string) => STYLE_PAGES.find((s) => s.slug === bg)!.style.name;
  const steps = [
    `Open the ${styleOf(p.looks[0].bg)} gradient in the tool, or start from one of the others above.`,
    'Drag Moment until you like the shape, and turn up Darken if icons or labels need it.',
    `Check the sizes: ${sizes.map((s) => s.label).join(', ')} ${sizes.length > 1 ? 'are' : 'is'} ticked for you.`,
    p.kind === 'desktop' ? 'Download the picture, or all of them in one ZIP.' : `Download the picture. On the ${p.kind} itself, only its own screen is ticked, and the share button sends it to Photos or another app.`,
  ];
  return (
    <TemplatePage
      tool={{ name: 'Wallpapers', href: TOOL }} words={{ crumb: 'By screen', use: 'Make this wallpaper', more: 'For other screens' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={p.faq} steps={steps}
      image={wallpaperImage(p)} og={`/og/wallpaper-${p.slug}.jpg`}
      others={WALLPAPER_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: short(o.title), image: wallpaperImage(o) }))}
    >
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">In other gradients</h2>
        <ul className={`mt-5 grid gap-4 ${p.kind === 'desktop' ? 'sm:grid-cols-3' : 'max-w-2xl grid-cols-3'}`}>
          {p.looks.slice(1).map((l, i) => {
            const pic = wallpaperImage(p, i + 1);
            return (
              <li key={l.bg}>
                {/* A plain link: the tool starts in the browser and reads the address then. */}
                <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <Image src={pic.src} alt="" width={pic.width} height={pic.height} sizes={p.kind === 'desktop' ? '(min-width: 640px) 320px, 100vw' : '(min-width: 640px) 210px, 33vw'} className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                  <span className="text-sm font-medium underline-offset-2 group-hover:underline">{styleOf(l.bg)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">{sizes.length > 1 ? 'Sizes' : 'Size'}</h2>
        <ul className="mt-4 flex max-w-md flex-col divide-y divide-border text-[0.9375rem]">
          {sizes.map((s) => <li key={s.id} className="flex justify-between gap-4 py-2.5"><span>{s.label}</span><span className="text-muted-foreground tabular-nums">{s.w}×{s.h}</span></li>)}
        </ul>
      </section>
    </TemplatePage>
  );
}
