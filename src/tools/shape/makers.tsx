'use client';

// The makers of the pages under /tools/shape. A page needs one of them, so each is a file of its own
// that comes with its page. The words and samples in it are in the HTML from the start.
import dynamic from 'next/dynamic';

export const DividerMaker = dynamic(() => import('./divider-maker').then((m) => m.DividerMaker));
export const LayersMaker = dynamic(() => import('./layers-maker').then((m) => m.LayersMaker));
export const BlobMaker = dynamic(() => import('./blob-maker').then((m) => m.BlobMaker));
export const SlantMaker = dynamic(() => import('./slant-maker').then((m) => m.SlantMaker));
export const RadiusMaker = dynamic(() => import('./radius-maker').then((m) => m.RadiusMaker));
