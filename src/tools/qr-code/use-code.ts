'use client';

// What the settings come to, for the tool and for the makers on the pages under it: the text, the code, and what may keep a scanner from reading it.
import { useMemo } from 'react';
import type { LoadedImage } from '@/lib/upload';
import { findingsOf } from './check';
import { drawingOf } from './drawing';
import type { Settings } from './settings';
import { imageTag, svgOf } from './svg';
import { said as saidOf } from './words';

/** `own`: a picture for the middle, which is not among the settings, as it is not kept. Neither is the password. `sign`: the shapes of the one that the settings name. */
export function useCode(set: Settings, password: string, own: LoadedImage | null, sign: string[] | undefined) {
  const said = useMemo(() => saidOf(set, password), [set, password]), ratio = set.sign === 'own' && own ? own.width / own.height : 1;
  // Without its picture the middle is like the rest: a hole would be there for nothing. On a card the code always stands on a plate.
  const look = useMemo<Settings>(() => ({ ...set, ...(set.sign === 'own' && !own && { sign: 'none' }), ...(set.card && { clear: false, veil: undefined }) }), [set, own]), photo = set.sign === 'own' ? own : null;
  const drawing = useMemo(() => (said.text ? drawingOf(said.text, look, ratio) : null), [said.text, look, ratio]);
  const wrong = drawing ? null : said.text ? 'That is too long for one code. Shorten it, or put it on a page and link to that.' : said.says;
  // Something to look at while there is nothing in it: the same look, too faint to scan.
  const shown = useMemo(() => drawing ?? drawingOf('HEALING STUDIO', look, ratio)!, [drawing, look, ratio]);
  const svg = useMemo(() => svgOf(shown, look, { own: photo ? { ratio, tag: imageTag(photo.url) } : undefined, sign, name: 'page' }), [shown, look, photo, ratio, sign]);
  const found = useMemo(() => (drawing ? findingsOf(drawing, look) : []), [drawing, look]);
  return { said, look, photo, drawing, wrong, shown, svg, found };
}
