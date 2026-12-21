import { notFound } from 'next/navigation';
import { CaptureLoader } from './capture-loader';

// Dev-only page used by scripts/capture-images.mjs to draw the pictures in
// public/gradients and public/og with the real renderer. Not part of the site.
export const metadata = { robots: { index: false } };

export default function CapturePage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <CaptureLoader />;
}
