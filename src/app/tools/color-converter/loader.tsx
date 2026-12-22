'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ColorConverterTool } from '@/tools/color-converter/color-converter-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function ColorConverterLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ColorConverterTool /> : <ToolPoster name="Colour converter" image="/tools/color-converter.webp" />;
}
