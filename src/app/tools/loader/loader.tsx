'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { LoaderTool } from '@/tools/loader/loader-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function LoaderLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <LoaderTool /> : <ToolPoster name="Loaders" image="/tools/loader.webp" />;
}
