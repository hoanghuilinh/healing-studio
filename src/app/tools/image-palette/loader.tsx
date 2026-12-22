'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ImagePaletteTool } from '@/tools/image-palette/image-palette-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ImagePaletteLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ImagePaletteTool /> : <ToolPoster name="Image palette" image="/tools/image-palette.webp" />;
}
