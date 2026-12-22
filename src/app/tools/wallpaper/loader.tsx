'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { WallpaperTool } from '@/tools/wallpaper/wallpaper-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function WallpaperLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <WallpaperTool /> : <ToolPoster name="Wallpapers" image="/tools/wallpaper.webp" />;
}
