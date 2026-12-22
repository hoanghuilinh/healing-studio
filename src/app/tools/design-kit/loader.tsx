'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { DesignKitTool } from '@/tools/design-kit/design-kit-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function DesignKitLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <DesignKitTool /> : <ToolPoster name="Design kit" image="/tools/design-kit.webp" />;
}
