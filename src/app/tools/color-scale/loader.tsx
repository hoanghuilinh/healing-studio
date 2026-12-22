'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ColorScaleTool } from '@/tools/color-scale/color-scale-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ColorScaleLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ColorScaleTool /> : <ToolPoster name="Colour scales" image="/tools/color-scale.webp" />;
}
