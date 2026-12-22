'use client';

import { useEffect, useState } from 'react';
import { useKept } from '@/state/kept';

export type Theme = 'light' | 'dark';

const stored = (): Theme => { try { return localStorage.getItem('gs-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } };
const keep = (theme: Theme) => { try { localStorage.setItem('gs-theme', theme); } catch { /* blocked */ } };

/** Light or dark, shared by every tool (gs-theme). The first paint is set by the script in layout.tsx. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(stored);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useKept(theme, keep);
  return [theme, setTheme] as const;
}
