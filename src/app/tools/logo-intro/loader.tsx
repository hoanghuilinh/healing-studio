'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { ShowcaseTool } from '@/tools/showcase/showcase-tool';

// Reads localStorage and WebGL as soon as it renders: browser only.
const noop = () => () => {};

export function LogoIntroLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <ShowcaseTool variant="logo" /> : <ToolPoster name="Logo intro" image="/tools/logo-intro.webp" />;
}
