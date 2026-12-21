'use client';

import { useSyncExternalStore } from 'react';
import { LogoGridTool } from '@/tools/logo-grid/logo-grid-tool';

// Reads localStorage and the clipboard as soon as it renders: browser only.
const noop = () => () => {};

export function LogoGridLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <LogoGridTool /> : null;
}
