// Absolute address of the site, for social cards, canonical links and the sitemap.
// Vercel knows the production domain at build time; elsewhere set SITE_URL.
export const siteUrl = process.env.SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
