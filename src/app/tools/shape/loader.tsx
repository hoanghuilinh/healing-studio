'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ShapeTool } from '@/tools/shape/shape-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ShapeLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ShapeTool /> : <ToolPoster name="Waves and blobs" image="/tools/shape.webp" />;
}
