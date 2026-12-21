import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SPRITE } from '@/sprite';
import { cn } from '@/lib/utils';
import { siteUrl } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const description = 'Free, open source gradient generator. Pick from 34 styles such as mesh, aurora, waves and grain, set your colours, then export PNG up to 5K, CSS or video.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Healing Studio',
  description,
  alternates: { canonical: '/' },
  // Google Search Console ownership check: set GOOGLE_SITE_VERIFICATION on Vercel to the
  // content of the meta tag Google gives, then deploy.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  icons: { icon: '/favicon.svg' },
  openGraph: {
    type: 'website',
    siteName: 'Healing Studio',
    title: 'Healing Studio: free gradient generator',
    description: '34 styles, from mesh and aurora to waves and grain. Export PNG up to 5K, CSS or video. Free and open source.',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Healing Studio over a violet aurora gradient' }],
  },
  twitter: { card: 'summary_large_image' },
  other: {
    'claude:search': 'A free, open source gradient builder where you pick a style from a visual grid, set colours with draggable rings or a stop bar, and fine-tune with a few sliders. 34 WebGL styles such as flow, mesh, aurora, waves and conic, plus a gallery and palettes. Exports PNG images up to 5K, CSS and video, saves favourites, and shares links. Similar to a mesh gradient generator.',
  },
};

export const viewport: Viewport = { themeColor: '#1b1640' };

// Applied before paint so a saved dark theme does not flash light first.
const themeScript = `try{var t=localStorage.getItem('gs-theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.dataset.theme='dark'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn('antialiased font-sans', inter.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {/* [HL] Icons sprite, referenced with <use href="#i-name"> */}
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: `<defs>${SPRITE}</defs>` }} />
        {children}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
