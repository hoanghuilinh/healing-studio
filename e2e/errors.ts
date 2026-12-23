import type { Page } from '@playwright/test';

/** Not thrown by the page: requests cut off when a test moves on to another page (WebKit, Firefox), and what Firefox has to say about a broken font file. */
const OTHER = /due to access control checks|^Load failed$|NS_BINDING_ABORTED|rejected by sanitizer|font load failed/;
/** The errors a page throws, as they come. */
export function pageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => { const said = e.message || e.name; if (!OTHER.test(said)) errors.push(`${page.url()}: ${said}`); });
  return errors;
}

/** What the browser refused because of the policy in next.config.ts, as its console says it. */
export function refusals(page: Page): string[] {
  const refused: string[] = [];
  page.on('console', (m) => { if (/Content[ -]Security[ -]Policy/.test(m.text())) refused.push(`${page.url()}: ${m.text()}`); });
  return refused;
}
