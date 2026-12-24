import type { Page } from '@playwright/test';

/** Waits until an element of a page listens: before that, what is done to it is lost. */
export const live = (page: Page, selector: string) => page.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__react')), selector);
