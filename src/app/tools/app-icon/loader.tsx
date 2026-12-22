'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { AppIconTool } from '@/tools/app-icon/app-icon-tool';

// Reads localStorage and WebGL as soon as it renders: browser only.
const noop = () => () => {};

export function AppIconLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <AppIconTool /> : <ToolPoster name="App icon" image="/tools/app-icon.webp" />;
}
