'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { UiSoundsTool } from '@/tools/ui-sounds/ui-sounds-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function UiSoundsLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <UiSoundsTool /> : <ToolPoster name="UI sounds" image="/tools/ui-sounds.webp" />;
}
