import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Suspense } from 'react';
import { BrowserNote } from '@/components/browser-note';
import { Extras } from '@/components/extras';
import { VisitCount } from '@/components/visit-count';
import { SPRITE } from '@/sprite';
import { EARLY_SCRIPT } from '@/lib/early-script';
import { cn } from '@/lib/utils';
import { SITE_CARD, SITE_WORDS } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { Themed } from '@/lib/theme';
import { THEME_SCRIPT } from '@/lib/theme-script';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Healing Studio',
  description: SITE_WORDS,
  // Google Search Console ownership check: set GOOGLE_SITE_VERIFICATION on Vercel to the
  // content of the meta tag Google gives, then deploy.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  // Made by scripts/site-icons.mjs. The size keeps Chrome from taking the ICO over the SVG.
  icons: { icon: [{ url: '/favicon.ico', sizes: '32x32' }, { url: '/favicon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
  openGraph: SITE_CARD,
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn('antialiased font-sans', inter.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `${THEME_SCRIPT};${EARLY_SCRIPT}` }} />
      </head>
      <body>
        {/* [HL] Icons sprite, referenced with <use href="#i-name"> */}
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: `<defs>${SPRITE}</defs>` }} />
        <Extras>
          <Themed />
          <Suspense><BrowserNote /></Suspense>
        </Extras>
        {children}
        {process.env.VERCEL && <VisitCount />}
      </body>
    </html>
  );
}
