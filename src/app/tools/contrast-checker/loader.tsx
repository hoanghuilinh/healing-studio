'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ContrastCheckerTool } from '@/tools/contrast-checker/contrast-checker-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ContrastCheckerLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ContrastCheckerTool /> : <ToolPoster name="Contrast checker" image="/tools/contrast-checker.webp" />;
}
