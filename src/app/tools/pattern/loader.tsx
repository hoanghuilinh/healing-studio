'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-shell';
import { PatternTool } from '@/tools/pattern/pattern-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function PatternLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <PatternTool /> : <ToolPoster name="Patterns" image="/tools/pattern.webp" />;
}
