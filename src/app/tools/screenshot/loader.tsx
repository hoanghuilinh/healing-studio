'use client';

import { useSyncExternalStore } from 'react';
import { ScreenshotTool } from '@/tools/screenshot/screenshot-tool';

// Reads localStorage, WebGL and the clipboard as soon as it renders: browser only.
const noop = () => () => {};

export function ScreenshotLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ScreenshotTool /> : null;
}
