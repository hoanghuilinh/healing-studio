// Layers and photos as SVG. Nothing here, in blob-shape.tsx and in thumbs.tsx needs a browser: the tool draws
// them there, and a page about them brings them in its HTML.
import type { Layer } from './layers';

export const Paths = ({ layers }: { layers: Layer[] }) => layers.map((l, i) => <path key={i} d={l.d} fill={l.colour} fillOpacity={l.opacity} />);

/** A photo with the size it has by itself. */
export interface Photo { url: string; w: number; h: number }
/** It fills the box; what sticks out is for something else to cut or cover. (An image element does not heed `slice` for an SVG.) */
export function Cover({ photo: { url, w, h }, x = 0, y = 0, wide, tall, clip }: { photo: Photo; x?: number; y?: number; wide: number; tall: number; clip?: string }) {
  const k = Math.max(wide / w, tall / h);
  return <image href={url} x={x + (wide - w * k) / 2} y={y + (tall - h * k) / 2} width={w * k} height={h * k} preserveAspectRatio="none" clipPath={clip} />;
}
