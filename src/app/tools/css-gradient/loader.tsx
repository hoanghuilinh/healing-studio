'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { CssGradientTool } from '@/tools/css-gradient/css-gradient-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function CssGradientLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <CssGradientTool /> : <ToolPoster name="CSS gradient" image="/tools/css-gradient.webp" />;
}
