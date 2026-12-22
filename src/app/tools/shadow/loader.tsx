'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ShadowTool } from '@/tools/shadow/shadow-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ShadowLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ShadowTool /> : <ToolPoster name="Shadows" image="/tools/shadow.webp" />;
}
