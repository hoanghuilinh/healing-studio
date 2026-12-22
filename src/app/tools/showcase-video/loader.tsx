'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ShowcaseTool } from '@/tools/showcase/showcase-tool';

// Reads localStorage and WebGL as soon as it renders: browser only.
const noop = () => () => {};

export function ShowcaseLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ShowcaseTool /> : <ToolPoster name="Showcase video" image="/tools/showcase-video.webp" />;
}
