import type { Page } from '@playwright/test';

/**
 * The errors a page throws, as they come. WebKit also reports the requests that are cut off when
 * a test moves on to another page; those are left out.
 */
export function pageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => { if (!/due to access control checks|^Load failed$/.test(e.message)) errors.push(`${page.url()}: ${e.message}`); });
  return errors;
}
