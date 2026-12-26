'use client';

import { useCallback, useEffect, useState } from 'react';
import { BAR } from './theme-script';

export type Theme = 'light' | 'dark';

const DARK = '(prefers-color-scheme: dark)';

/** What the person chose; until they do, what their device is set to. Or dark for those with Dark Reader (THEME_SCRIPT). */
const wanted = (): Theme => {
  try {
    const chosen = localStorage.getItem('gs-theme');
    if (chosen === 'dark' || chosen === 'light') return chosen;
  } catch { /* blocked */ }
  return typeof matchMedia !== 'undefined' && (matchMedia(DARK).matches || document.getElementById('dark-reader')) ? 'dark' : 'light';
};

/** Light or dark, shared by every tool (gs-theme). The first paint is set by THEME_SCRIPT, with the same rule. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(wanted);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    const bar = document.getElementById('bar') ?? document.head.appendChild(Object.assign(document.createElement('meta'), { id: 'bar', name: 'theme-color' }));
    bar.setAttribute('content', BAR[theme]);
  }, [theme]);
  // It changes while the page is open: the device at sunset, or a choice made in another tab, or on
  // a page the person comes back from.
  useEffect(() => {
    const media = matchMedia(DARK), follow = () => setTheme(wanted());
    media.addEventListener('change', follow);
    window.addEventListener('storage', follow);
    window.addEventListener('pageshow', follow);
    queueMicrotask(follow); // It may have changed since the first render.
    return () => {
      media.removeEventListener('change', follow);
      window.removeEventListener('storage', follow);
      window.removeEventListener('pageshow', follow);
    };
  }, []);
  const choose = useCallback((next: Theme) => {
    setTheme(next);
    try { localStorage.setItem('gs-theme', next); } catch { /* blocked */ }
  }, []);
  return [theme, choose] as const;
}

/**
 * On every page, for those without a tool: they follow the device too. And when a page was changed before React came to it (translated, on a
 * slow connection), React makes all of it anew, and what THEME_SCRIPT did is gone.
 */
export function Themed() {
  useTheme();
  return null;
}
