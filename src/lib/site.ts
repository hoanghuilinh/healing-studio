// Absolute address of the site, for social cards, canonical links and the sitemap.
// Vercel knows the production domain at build time; elsewhere set SITE_URL.
export const siteUrl = process.env.SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

/** The address of the page alone: a shared link carries the work itself after the #. */
export const pageAddress = (url: string) => url.split('#')[0];

/** Where people report a problem or suggest an idea (GitHub issue templates). */
export const REPORT_URL = 'https://github.com/hoanghuilinh/healing-studio/issues/new/choose';

/** The same for a page that stopped: the form with the page and the error filled in, for the person to read and send. */
export const reportUrl = (path: string, error: unknown) =>
  `https://github.com/hoanghuilinh/healing-studio/issues/new?${new URLSearchParams({ template: 'bug_report.yml', what: `${path} stopped with an error:\n${String(error).slice(0, 500)}\n\nWhat I did just before:\n`, device: typeof navigator === 'undefined' ? '' : navigator.userAgent })}`;
