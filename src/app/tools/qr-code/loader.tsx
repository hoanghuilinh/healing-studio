'use client';

import { useSyncExternalStore } from 'react';
import { ToolPoster } from '@/components/tool-poster';
import { QrCodeTool } from '@/tools/qr-code/qr-code-tool';

// Reads localStorage as soon as it renders: browser only.
const noop = () => () => {};

export function QrCodeLoader() {
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  return inBrowser ? <QrCodeTool /> : <ToolPoster name="QR codes" image="/tools/qr-code.webp" />;
}
