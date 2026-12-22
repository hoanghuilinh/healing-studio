// A text on its way from a page to a tool, in this tab only. It is not kept: the tool takes it out as soon as it has read it.
const KEY = 'gs-pass-text-v1';
/** Returns false if the browser refused: too long, or storage is off. */
export function passText(text: string): boolean {
  try { sessionStorage.setItem(KEY, text); return true; } catch { return false; }
}
export function passedText(): string | null {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
export function dropPassedText() {
  try { sessionStorage.removeItem(KEY); } catch { /* nothing was kept */ }
}
