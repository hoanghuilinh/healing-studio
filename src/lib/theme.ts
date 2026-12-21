'use client';

import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

/** Light or dark, shared by every tool (gs-theme). The first paint is set by the script in layout.tsx. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('gs-theme') === 'dark' ? 'dark' : 'light'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('gs-theme', theme); } catch { /* blocked */ }
  }, [theme]);
  return [theme, setTheme] as const;
}
