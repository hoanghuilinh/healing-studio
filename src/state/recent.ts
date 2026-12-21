import { normaliseHex } from '../engine/color';

// Colours picked recently, newest first, shown in the colour picker.
const KEY = 'gs-recent-v1';
const MAX = 10;

export function loadRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(v)) return [];
    return v.map((x) => (typeof x === 'string' ? normaliseHex(x) : null)).filter((x): x is string => !!x).slice(0, MAX);
  } catch {
    return [];
  }
}

export function addRecent(list: string[], hex: string): string[] {
  const next = [hex, ...list.filter((h) => h !== hex)].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  return next;
}
