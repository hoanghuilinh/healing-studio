'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ImageEffectsTool } from '@/tools/image-effects/image-effects-tool';

// Reads localStorage and the clipboard as soon as it renders: browser only.
const noop = () => () => {};

export function ImageEffectsLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ImageEffectsTool /> : <ToolPoster name="Image effects" image="/tools/image-effects.webp" />;
}
