'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { TypeScaleTool } from '@/tools/type-scale/type-scale-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function TypeScaleLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <TypeScaleTool /> : <ToolPoster name="Type scale" image="/tools/type-scale.webp" />;
}
