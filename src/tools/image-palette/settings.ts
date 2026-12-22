import { FORMATS, type Format, type Notation } from '@/lib/tokens';
import { MAX_PICKS, MIN_PICKS, type Look } from './extract';

export interface Settings {
  count: number;
  look: Look;
  order: 'used' | 'light';
  format: Format;
  notation: Notation;
}
export const DEFAULTS: Settings = { count: 6, look: 'main', order: 'used', format: 'css', notation: 'hex' };
export const LOOKS: { id: Look; label: string }[] = [{ id: 'main', label: 'Main' }, { id: 'vivid', label: 'Vivid' }, { id: 'muted', label: 'Muted' }];
export const ORDERS: { id: Settings['order']; label: string }[] = [{ id: 'used', label: 'Most used' }, { id: 'light', label: 'Light to dark' }];
export const COUNTS = Array.from({ length: MAX_PICKS - MIN_PICKS + 1 }, (_, i) => ({ id: i + MIN_PICKS, label: String(i + MIN_PICKS) }));
const has = <T,>(list: { id: T }[], v: unknown) => list.some((x) => x.id === v);
export function isSettings(v: unknown): v is Settings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return has(COUNTS, s.count) && has(LOOKS, s.look) && has(ORDERS, s.order) && has(FORMATS, s.format) && (s.notation === 'hex' || s.notation === 'oklch');
}
