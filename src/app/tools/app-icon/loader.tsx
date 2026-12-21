'use client';

import { useSyncExternalStore } from 'react';
import { AppIconTool } from '@/tools/app-icon/app-icon-tool';

// Reads localStorage and WebGL as soon as it renders: browser only.
const noop = () => () => {};

export function AppIconLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <AppIconTool /> : null;
}
