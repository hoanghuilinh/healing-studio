import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { WALLPAPER_PAGES } from '@/data/wallpaper-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { WallpaperLoader } from './loader';

const description = 'Free gradient wallpaper maker: pick a gradient and download it for iPhone, Android, iPad, MacBook, 4K and ultrawide at once, each drawn at its exact size.';

export const metadata: Metadata = {
  title: 'Gradient wallpaper maker for phone, tablet and desktop · Healing Studio',
  description,
  alternates: { canonical: '/tools/wallpaper' },
  openGraph: {
    title: 'Gradient wallpaper maker for every screen · Healing Studio',
    description: 'One gradient as a matching wallpaper for your phone, tablet and computer, each at its exact size. Free, in your browser.',
    url: '/tools/wallpaper',
    images: [{ url: '/og/wallpaper-tool.jpg', width: 1200, height: 630, alt: 'The same gradient as wallpaper on a computer, a tablet and a phone' }],
  },
};

const STEPS = [
  'Pick one of 34 gradients or a pattern, press Shuffle, or use the one you made in the gradient or Patterns tool.',
  'Drag Moment to choose a moment of a gradient that moves, and Darken if your icons need more contrast.',
  'Tick the screens you have. This device is already on the list at its own size.',
  'Download one picture, or all of them in a ZIP. On a phone, the share button also sends them to Photos or another app.',
];

const FAQ = [
  { q: 'Are the wallpapers cropped?', a: 'No. The gradient is drawn again at each screen\u2019s own shape and size, so a phone gets a tall composition and an ultrawide a wide one.' },
  { q: 'Which sizes are included?', a: 'iPhone, Android phones in Full HD+ and Quad HD+, iPad 11 and 13 inch, Android tablets, MacBook Pro 14 inch, Full HD, Quad HD, 4K and 3440×1440 ultrawide, plus the screen you are on.' },
  { q: 'JPG or PNG?', a: 'JPG looks the same on a screen and is much smaller. Choose PNG to edit the picture further.' },
  { q: 'How do I get it into Photos on my iPhone?', a: 'Open this page on the iPhone, press the share button beside Download and choose Save Image. A download goes to the Files app.' },
  { q: 'Can I use my own colours?', a: 'Yes. Make the gradient in the gradient tool, then open this page: it is first in the list as Your gradient.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: wallpapers',
    url: `${siteUrl}/tools/wallpaper`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/wallpaper-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function WallpaperPage() {
  preload('/tools/wallpaper.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <WallpaperLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the wallpapers</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          One gradient for your phone, tablet and computer, so they look like a set. Each picture is drawn at the exact
          size of its screen, so nothing is stretched or cut off.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to use it</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Questions</h3>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {FAQ.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[0.9375rem] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
        <h3 className="mt-10 text-lg font-semibold tracking-tight">By screen</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {WALLPAPER_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/wallpaper/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ maker$/, '')}</Link></li>
          ))}
        </ul>
      </section>
      <SiteFooter />
      {/* On phones the tool's action bar stays fixed at the bottom: keep the footer clear of it. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
