'use client';

import type { Photo } from './drawn';
import type { Settings } from './settings';
import { BlobStage } from './stage-blob';
import { DividerStage } from './stage-divider';
import { PictureStage } from './stage-picture';

/** `photo`: what is behind a divider that lets it through, or in a blob. */
export function Stage({ set, photo, plays, label }: { set: Settings; photo: Photo; plays: boolean; label: string }) {
  if (set.kind === 'divider') return <DividerStage d={set.divider} photo={photo} plays={plays} label={label} />;
  if (set.kind === 'picture') return <PictureStage p={set.picture} label={label} />;
  return <BlobStage b={set.blob} photo={photo} plays={plays} label={label} />;
}
