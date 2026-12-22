'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ShimmerTool } from '@/tools/shimmer/shimmer-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ShimmerLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ShimmerTool /> : <ToolPoster name="Shimmer" image="/tools/shimmer.webp" />;
}
