import { useEffect, useState } from 'react';
import { isDrawing } from './draw-picture';
import { keepTrying } from './not-loaded';

export async function openPicture(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (src.endsWith('.svg')) isDrawing(img);
  return img;
}

/** One of our own pictures, shown until the person adds theirs. Asked for again when it did not arrive. */
export function useSample(src: string): HTMLImageElement | null {
  const [sample, setSample] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let live = true;
    keepTrying(() => openPicture(src), () => live).then((img) => { if (live && img) setSample(img); });
    return () => { live = false; };
  }, [src]);
  return sample;
}
