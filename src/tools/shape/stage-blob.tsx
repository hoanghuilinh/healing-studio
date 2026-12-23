'use client';

import { useEffect, useRef } from 'react';
import { BlobShape, blobBox } from './blob-shape';
import type { Photo } from './drawn';
import type { BlobLook } from './settings';

export function BlobStage({ b, photo, plays, label }: { b: BlobLook; photo: Photo; plays: boolean; label: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => { if (plays) svgRef.current?.unpauseAnimations(); else svgRef.current?.pauseAnimations(); }, [plays, b.moves]);
  return (
    <div className="keep-colours relative min-h-0 flex-1 rounded-2xl bg-card shadow-[inset_0_0_0_1px_var(--border)]">
      <svg ref={svgRef} role="img" aria-label={label} viewBox={blobBox(b)} className="absolute inset-0 size-full p-5 lg:p-12"><BlobShape b={b} name="stage" photo={photo} turns={b.moves ? 4 : 1} /></svg>
    </div>
  );
}
