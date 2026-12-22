// Settings inside a link: /tools/<tool>#s=<code>. What follows the # never reaches a server.
// The code is the settings as JSON in URL-safe base64, and is always checked when read.

export function toCode(settings: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(settings));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromCode<T>(code: string, check: (v: unknown) => v is T): T | null {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const v: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return check(v) ? v : null;
  } catch {
    return null;
  }
}

/** The settings in the address, if there are any and they pass the check. */
export const linkedSettings = <T,>(check: (v: unknown) => v is T): T | null =>
  (location.hash.startsWith('#s=') ? fromCode(location.hash.slice(3), check) : null);

export const shareLink = (settings: unknown) => `${location.origin}${location.pathname}#s=${toCode(settings)}`;
