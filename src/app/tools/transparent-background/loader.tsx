'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { TransparentBackgroundTool } from '@/tools/transparent-background/transparent-background-tool';

// Reads localStorage and the clipboard as soon as it renders: browser only.
const noop = () => () => {};

export function TransparentBackgroundLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <TransparentBackgroundTool /> : <ToolPoster name="Transparent background" image="/tools/transparent-background.webp" />;
}
