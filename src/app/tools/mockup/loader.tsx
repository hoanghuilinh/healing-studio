'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { MockupTool } from '@/tools/mockup/mockup-tool';

// Reads localStorage and WebGL as soon as it renders: browser only.
const noop = () => () => {};

export function MockupLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <MockupTool /> : <ToolPoster name="Mockup studio" image="/tools/mockup.webp" />;
}
