import type { Page } from '@playwright/test';

/**
 * Pastes text into what is focused, or into the page. Firefox gives an event made by a script no data (a real Ctrl+V
 * has it), so there it is put on by hand.
 */
export const paste = (page: Page, text: string) => page.evaluate((t) => {
  const data = new DataTransfer();
  data.setData('text', t);
  const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true });
  if (!event.clipboardData?.getData('text')) Object.defineProperty(event, 'clipboardData', { value: data });
  (document.activeElement ?? document.body).dispatchEvent(event);
}, text);
