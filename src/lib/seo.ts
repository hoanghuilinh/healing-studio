// What search engines and shared links read about a page: its title, its words, its picture, and facts as JSON-LD.
import type { Metadata } from 'next';
import { siteUrl } from './site';

const SITE = 'Healing Studio';

export const HOME_TITLE = `${SITE}: free design tools in your browser`, SITE_WORDS = 'Free design tools in your browser: gradients, screenshots, mockups, app icons, palettes, shadows, loaders and more. No sign-up. Your files stay on your device.';

/** The card of the whole site: for the home page, and for whatever has none of its own. */
export const SITE_CARD = {
  type: 'website', siteName: SITE, title: HOME_TITLE, description: SITE_WORDS,
  images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Healing Studio over a gradient' }],
} satisfies Metadata['openGraph'];

/** A search result shows about this much of a title and of a description, and cuts the rest. */
export const TITLE_MOST = 60, DESCRIPTION_MOST = 160;

/** The first that fits, or the last when none does: list them from the fullest to the shortest. */
export const fitting = (most: number, ...from: string[]) => from.find((t) => t.length <= most) ?? from[from.length - 1];

/** A title without the words that only help a search: "Honeycomb pattern generator" is "Honeycomb pattern", "QR code generator with logo" is "QR code with logo". */
export const shortTitle = (title: string) => title.replace(/ generator(?= with )|( generator| maker| converter| checker| calculator| in CSS|, 50 to 950|: h1 to h6 in px| and Dynamic Type| in px and rem| in sp and rem| for pictures and camera| without visible loss)$|(?<= checker): will it scan\?$/, '');

export interface PageInfo {
  /** From the root: /tools/shadow. */
  path: string;
  /** Without the name of the site. Of several, the first that fits a search result. */
  title: string | string[];
  description: string;
  /** The card of a shared link, 1200x630, and what it shows. */
  image: string;
  alt: string;
  /** Other words for that card, where the picture says half of it already. */
  shared?: { title?: string; description?: string };
}

export function pageMetadata({ path, title, description, image, alt, shared }: PageInfo): Metadata {
  const full = fitting(TITLE_MOST, ...[title].flat().map((t) => `${t} · ${SITE}`));
  return {
    title: full,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website', siteName: SITE, url: path,
      title: shared?.title ? `${shared.title} · ${SITE}` : full,
      description: shared?.description ?? description,
      images: [{ url: image, width: 1200, height: 630, alt }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export interface Question { q: string; a: string }
export interface Crumb { name: string; path: string }

/** Every way to a page starts here. */
export const HOME: Crumb = { name: 'Tools', path: '/' };

const about = (type: string, facts: object) => ({ '@context': 'https://schema.org', '@type': type, ...facts });

/** The name search results show for the whole site. */
export const siteFacts = about('WebSite', { name: SITE, url: `${siteUrl}/`, description: 'Free, open source design tools that run in your browser.' });

/** A free tool that runs in the browser. */
export const appFacts = (p: { name: string; path: string; description: string; image: string }) => about('WebApplication', {
  name: `${SITE}: ${p.name}`,
  url: `${siteUrl}${p.path}`,
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any (web browser)',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description: p.description,
  image: `${siteUrl}${p.image}`,
});

export const faqFacts = (faq: Question[]) => about('FAQPage', {
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

/** The way to a page from the home page. A search result shows it above the title, in place of the address. */
export const wayFacts = (way: Crumb[]) => about('BreadcrumbList', {
  itemListElement: [HOME, ...way].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${siteUrl}${c.path}` })),
});

export const listFacts = (name: string, items: Crumb[]) => about('ItemList', {
  name,
  itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `${siteUrl}${c.path}` })),
});
