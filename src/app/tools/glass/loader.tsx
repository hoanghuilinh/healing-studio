'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { GlassTool } from '@/tools/glass/glass-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function GlassLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <GlassTool /> : <ToolPoster name="Frosted glass" image="/tools/glass.webp" />;
}
