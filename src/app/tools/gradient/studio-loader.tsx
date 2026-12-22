'use client';

import { useSyncExternalStore } from 'react';
import { App } from '@/components/app';
import { ToolPoster } from '@/components/tool-poster';

// The studio reads window, localStorage and WebGL as soon as it renders, so it only renders in the
// browser. It is imported directly (not with next/dynamic) so its code downloads together with the
// page's own scripts instead of after them, which shows the studio about one round trip sooner.
const noop = () => () => {};

export function StudioLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <App /> : <ToolPoster name="Gradient generator" image="/gradients/flow-gradient.webp" />;
}
