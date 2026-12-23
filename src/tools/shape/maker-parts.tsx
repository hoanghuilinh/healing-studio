'use client';

// What the makers of the pages under /tools/shape share besides src/components/maker.tsx.
import { useState } from 'react';
import type { Piece } from '@/components/code-output';
import { Icon } from '@/components/icon';
import { makingOf } from '@/components/maker';
import { saveBlob } from '@/lib/save';
import { btn } from '@/lib/ui';
import { LABELS, type Format, type Output } from './markup';
import type { Settings } from './settings';

const making = makingOf<Settings>('/tools/shape');
export const Maker = making.Maker, ToolLink = making.ToolLink, useMaking = making.useMaking;

export const newSeed = () => Math.floor(Math.random() * 1e6);
/** Squares behind what can be seen through. */
export const seeThrough = 'repeating-conic-gradient(rgb(127 127 127 / 0.16) 0 25%, transparent 0 50%) 0 0 / 18px 18px';

/** Its code in the languages a page has. */
export const piecesOf = (output: (format: Format) => Output, formats: Format[]): Piece[] => formats.map((f) => { const { code, note, file } = output(f); return { id: f, label: LABELS[f], code: code!, note, file }; });

/** The shape as a picture. What draws it comes with the first press. `name`: of the file. */
export function SavePng({ set, name, photo = '', words = 'Download PNG' }: { set: Settings; name: string; photo?: string; words?: string }) {
  const [state, setState] = useState<'' | 'busy' | 'failed'>('');
  const save = async () => {
    setState('busy');
    try {
      saveBlob(await (await import('./draw')).pngOf(set, 1, photo), `${name}.png`);
      setState('');
    } catch { setState('failed'); }
  };
  return (
    <>
      <button type="button" className={btn} disabled={state === 'busy'} onClick={() => void save()}><Icon name="download" />{words}</button>
      <span role="status" className="text-xs text-muted-foreground empty:hidden">{state === 'failed' && 'The picture could not be made. Check your connection and try again.'}</span>
    </>
  );
}
