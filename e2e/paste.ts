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

export interface Given { name: string; mimeType: string; buffer: Buffer }
/**
 * Files dropped on the page, or pasted into it. A page listens a moment after it can be seen, and on a busy computer that moment can be long:
 * it is done again until the page takes them. Being held over the page (`dragenter`) nobody answers: it is sent once, as soon as the
 * page says that files may be dropped on it.
 */
export const give = (page: Page, how: 'drop' | 'paste' | 'dragenter', files: Given[]) => page.waitForFunction(([how, files]) => {
  const data = new DataTransfer(), on = { bubbles: true, cancelable: true };
  for (const { name, type, b64 } of files) data.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type }));
  if (how === 'dragenter' && document.body.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, ...on }))) return false;
  const event = how === 'paste' ? new ClipboardEvent('paste', { clipboardData: data, ...on }) : new DragEvent(how, { dataTransfer: data, ...on });
  if (event instanceof ClipboardEvent && !event.clipboardData?.files.length) Object.defineProperty(event, 'clipboardData', { value: data });
  return !document.body.dispatchEvent(event) || how === 'dragenter';
}, [how, files.map(({ name, mimeType, buffer }) => ({ name, type: mimeType, b64: buffer.toString('base64') }))] as const, { polling: 100, timeout: 15_000 });
