import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { STYLES } from '@/data/styles';
import { siteUrl } from '@/lib/site';
import { APP_ICON_TOOL, GRADIENT_TOOL, LOGO_GRID_TOOL, SCREENSHOT_TOOL, SiteFooter, SiteHeader } from './gradients/site-header';

export const metadata: Metadata = {
  title: 'Healing Studio: free design tools in your browser',
  description: 'Free, open source design tools that run in your browser: a gradient generator with 34 styles, and a screenshot studio for posts, share cards and banners. No sign-up, your files never leave your device.',
  alternates: { canonical: '/' },
};

// The gradient tool used to live here. Its share links (/#d=...) and views (#gallery, #palettes,
// #saved, #news) only exist after the #, which the server never sees, so they move on here,
// before the page paints. /?style= links move on the server (next.config.ts).
const forwardOldLinks = `if(location.hash.length>1)location.replace('${GRADIENT_TOOL}'+location.hash)`;

/** Tools on the way, in the order of docs/ke-hoach-v3.md. */
const NEXT = [
  { name: 'Image effects', text: 'Grain, duotone, halftone and more on your own pictures.' },
  { name: 'Showcase videos', text: 'Your designs moving in a short video or GIF, from a template.' },
  { name: 'Brand intros', text: 'Your SVG logo animated into an intro or outro.' },
  { name: 'Mockups', text: 'Your design placed in a scene: phone, laptop, poster.' },
];

// Tells search engines this is a set of tools, and which ones are ready.
const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Healing Studio',
    url: `${siteUrl}/`,
    description: 'Free, open source design tools that run in your browser.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Healing Studio tools',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Gradient generator', url: `${siteUrl}${GRADIENT_TOOL}` },
      { '@type': 'ListItem', position: 2, name: 'Screenshot studio', url: `${siteUrl}${SCREENSHOT_TOOL}` },
      { '@type': 'ListItem', position: 3, name: 'Logo grid', url: `${siteUrl}${LOGO_GRID_TOOL}` },
      { '@type': 'ListItem', position: 4, name: 'Favicon and app icon', url: `${siteUrl}${APP_ICON_TOOL}` },
      { '@type': 'ListItem', position: 5, name: 'Gradient styles', url: `${siteUrl}/gradients` },
    ],
  },
];

const card = 'group flex flex-col overflow-hidden rounded-2xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring';

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: forwardOldLinks }} />
      <SiteHeader current="tools" />
      <main className="mx-auto w-full max-w-[1360px] px-4 pt-8 sm:px-6 lg:pt-12">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Healing Studio</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
          Free design tools that run in your browser. No sign-up, nothing to install, and your files never leave your device.
        </p>

        <section aria-labelledby="tools" className="mt-10">
          <h2 id="tools" className="sr-only">Tools</h2>
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <li>
              <a href={GRADIENT_TOOL} className={card}>
                <Image src="/gradients/aurora-gradient.webp" alt="" width={1600} height={900} priority sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
                <span className="flex flex-col gap-1 p-5">
                  <span className="text-xl font-semibold tracking-tight">Gradient generator</span>
                  <span className="text-[15px] text-muted-foreground">
                    {STYLES.length} styles, from mesh and aurora to Rang and Melt. Export PNG up to 5K (true 16-bit for Pro styles), SVG, CSS, HTML, React or video.
                  </span>
                  <span className="mt-2 text-sm font-semibold underline-offset-4 group-hover:underline">Open the gradient generator</span>
                </span>
              </a>
            </li>
            <li>
              <a href={SCREENSHOT_TOOL} className={card}>
                <Image src="/tools/screenshot.webp" alt="" width={1600} height={900} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
                <span className="flex flex-col gap-1 p-5">
                  <span className="text-xl font-semibold tracking-tight">Screenshot studio</span>
                  <span className="text-[15px] text-muted-foreground">
                    Your screenshot on a gradient with a browser or phone frame, or a share card and banner from your logo and a title.
                  </span>
                  <span className="mt-2 text-sm font-semibold underline-offset-4 group-hover:underline">Open the screenshot studio</span>
                </span>
              </a>
            </li>
            <li>
              <a href={LOGO_GRID_TOOL} className={card}>
                <Image src="/tools/logo-grid.webp" alt="" width={1600} height={900} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
                <span className="flex flex-col gap-1 p-5">
                  <span className="text-xl font-semibold tracking-tight">Logo grid</span>
                  <span className="text-[15px] text-muted-foreground">
                    Golden circles, a golden spiral, grids and icon keylines over your logo. Export a vector SVG or a PNG.
                  </span>
                  <span className="mt-2 text-sm font-semibold underline-offset-4 group-hover:underline">Open the logo grid</span>
                </span>
              </a>
            </li>
            <li>
              <a href={APP_ICON_TOOL} className={card}>
                <Image src="/tools/app-icon.webp" alt="" width={1600} height={900} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
                <span className="flex flex-col gap-1 p-5">
                  <span className="text-xl font-semibold tracking-tight">Favicon and app icon</span>
                  <span className="text-[15px] text-muted-foreground">
                    Your logo on a gradient, as favicon.ico and every web, iOS, Android and macOS icon size, in one ZIP.
                  </span>
                  <span className="mt-2 text-sm font-semibold underline-offset-4 group-hover:underline">Open the icon maker</span>
                </span>
              </a>
            </li>
            <li>
              <Link href="/gradients" className={card}>
                <Image src="/gradients/rang-gradient.webp" alt="" width={1600} height={900} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none" />
                <span className="flex flex-col gap-1 p-5">
                  <span className="text-xl font-semibold tracking-tight">Gradient styles</span>
                  <span className="text-[15px] text-muted-foreground">Every style with examples and tips. Pick one and open it ready to edit.</span>
                  <span className="mt-2 text-sm font-semibold underline-offset-4 group-hover:underline">Browse {STYLES.length} styles</span>
                </span>
              </Link>
            </li>
          </ul>
        </section>

        <section aria-labelledby="next" className="mt-14">
          <h2 id="next" className="text-2xl font-semibold tracking-tight">On the way</h2>
          <p className="mt-1 text-sm text-muted-foreground">More tools for designers, built the same way: free, in your browser, ready to export.</p>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {NEXT.map((t) => (
              <li key={t.name} className="flex flex-col gap-1 rounded-2xl bg-muted p-4">
                <span className="text-[15px] font-semibold">{t.name}</span>
                <span className="text-sm text-muted-foreground">{t.text}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
