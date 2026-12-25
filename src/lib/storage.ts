// Every tool keeps its own localStorage keys: gs-<tool>-<what>-v<n>. The gradient tool keeps the
// keys it had before tools existed (gs-draft-v1, gs-saved-v1...), so nobody loses their work.
// Data read back always goes through a check, since it may be old, edited or from another version.

export type ToolId = 'screenshot' | 'logo-grid' | 'app-icon' | 'image-effects' | 'image-compressor' | 'transparent-background' | 'image-palette' | 'color-scale' | 'color-converter' | 'contrast-checker' | 'type-scale' | 'wallpaper' | 'pattern' | 'css-gradient' | 'shape' | 'qr-code' | 'shadow' | 'easing' | 'shimmer' | 'glass' | 'ui-sounds' | 'loader' | 'design-kit' | 'showcase' | 'logo-intro' | 'mockup';

/** The key a tool stores one kind of data under, e.g. toolKey('screenshot', 'draft') is gs-screenshot-draft-v1. */
export const toolKey = (tool: ToolId, what: string, version = 1) => `gs-${tool}-${what}-v${version}`;

/** Reads JSON stored under key; null when missing, unreadable or refused by the check. */
export function readStored<T>(key: string, check: (v: unknown) => v is T): T | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return check(v) ? v : null;
  } catch {
    return null;
  }
}

/** False when the storage is full or blocked. */
export function writeStored(key: string, value: unknown): boolean {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
