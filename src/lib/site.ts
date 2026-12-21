// Absolute address of the site, for social cards, canonical links and the sitemap.
// Vercel knows the production domain at build time; elsewhere set SITE_URL.
export const siteUrl = process.env.SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

/** Where people report a problem or suggest an idea (GitHub issue templates). */
export const REPORT_URL = 'https://github.com/hoanghuilinh/healing-studio/issues/new/choose';
