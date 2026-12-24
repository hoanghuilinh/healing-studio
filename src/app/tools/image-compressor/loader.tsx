'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ImageCompressorTool } from '@/tools/image-compressor/image-compressor-tool';

// Reads localStorage and what the browser can write as soon as it renders: browser only.
const noop = () => () => {};

export function ImageCompressorLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ImageCompressorTool /> : <ToolPoster name="Image compressor" image="/tools/image-compressor.webp" />;
}
