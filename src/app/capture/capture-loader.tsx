'use client';

import dynamic from 'next/dynamic';

// Reads location and WebGL straight away, so it renders in the browser only.
const Capture = dynamic(() => import('./capture').then((m) => m.Capture), { ssr: false });

export function CaptureLoader() {
  return <Capture />;
}
