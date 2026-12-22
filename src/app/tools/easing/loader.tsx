'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { EasingTool } from '@/tools/easing/easing-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function EasingLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <EasingTool /> : <ToolPoster name="Easing" image="/tools/easing.webp" />;
}
