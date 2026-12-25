import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Picture } from '@/components/picture';
import { STYLE_PAGES } from '@/data/style-pages';
import { WALLPAPER_PAGES, wallpaperImage, wallpaperPageBySlug } from '@/data/wallpaper-pages';
import { PicturePage } from '@/components/picture-page';
import { SIZES } from '@/tools/wallpaper/wallpaper';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { SiteFooter, SiteHeader } from '@/components/site-header';

const TOOL = '/tools/wallpaper';

export function generateStaticParams() {
  return WALLPAPER_PAGES.map((p) => ({ slug: p.slug }));
}

// Every wallpaper page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = wallpaperPageBySlug((await params).slug);
  return p ? pageMetadata({
    path: `${TOOL}/${p.slug}`,
    title: `${p.title}, free`,
    description: p.description,
    image: `/og/wallpaper-${p.slug}.jpg`,
    alt: p.title,
  }) : {};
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
    <PicturePage
      tool={{ name: 'Wallpapers', href: TOOL }} words={{ use: 'Make this wallpaper', more: 'For other screens' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={p.faq} steps={steps}
      image={wallpaperImage(p)} og={`/og/wallpaper-${p.slug}.jpg`}
      others={WALLPAPER_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), image: wallpaperImage(o) }))}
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
                  <Picture src={pic.src} width={pic.width} height={pic.height} sizes={p.kind === 'desktop' ? '(min-width: 640px) 320px, 100vw' : '(min-width: 640px) 210px, 33vw'} className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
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
    </PicturePage>
  );
}
