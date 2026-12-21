import type { Metadata } from 'next';
import Link from 'next/link';
import { COLLECTIONS } from '@/data/collections';
import { TOOLS } from '@/data/tools';
import { ToolCards } from '@/components/tool-cards';
import { siteUrl } from '@/lib/site';
import { GRADIENT_TOOL, SiteFooter, SiteHeader } from './gradients/site-header';

export const metadata: Metadata = {
  title: 'Healing Studio: free design tools in your browser',
  description: 'Free, open source design tools that run in your browser: a gradient generator, a screenshot studio, a logo grid, an app icon maker, image effects, a showcase video maker, a logo intro maker and a mockup studio. No sign-up, your files never leave your device.',
  alternates: { canonical: '/' },
};

// The gradient tool used to live here. Its share links (/#d=...) and views (#gallery, #palettes,
// #saved, #news) only exist after the #, which the server never sees, so they move on here,
// before the page paints. /?style= links move on the server (next.config.ts).
const forwardOldLinks = `if(location.hash.length>1)location.replace('${GRADIENT_TOOL}'+location.hash)`;

/** Ideas kept for later in docs/ke-hoach-v3.md: shown as ideas, not promises. */
const NEXT = [
  { name: 'Palette from a picture', text: 'The colours of any picture, as a palette and design tokens.' },
  { name: 'Accessible colour scales', text: 'Even steps of a colour in OKLCH, with contrast checked.' },
  { name: 'Wallpapers', text: 'A gradient sized for every phone, tablet and desktop at once.' },
  { name: 'Patterns and textures', text: 'Grain, noise and repeating patterns to download as tiles.' },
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
    itemListElement: TOOLS.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${siteUrl}${t.href}` })),
  },
];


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
          <ToolCards tools={TOOLS} priority />
        </section>

        <section aria-labelledby="for" className="mt-14">
          <h2 id="for" className="text-2xl font-semibold tracking-tight">Tools for your job</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {COLLECTIONS.map((c) => (
              <li key={c.slug}><Link href={`/for/${c.slug}`} className="inline-flex h-10 items-center rounded-full bg-muted px-4 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{c.title}</Link></li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="next" className="mt-14">
          <h2 id="next" className="text-2xl font-semibold tracking-tight">Ideas we are exploring</h2>
          <p className="mt-1 text-sm text-muted-foreground">Tools we may build next, the same way: free and in your browser. Tell us which one you want with Report an issue.</p>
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
