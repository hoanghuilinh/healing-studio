'use client';

// What the makers of the pages under /tools/shape share besides src/components/maker.tsx.
import type { Piece } from '@/components/code-output';
import { Icon } from '@/components/icon';
import { makingOf } from '@/components/maker';
import { off } from '@/lib/off';
import { saveBlob } from '@/lib/save';
import { btn } from '@/lib/ui';
import { useRun } from '@/state/run';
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
  const { busy, says, run } = useRun();
  const save = async () => saveBlob(await (await import('./draw')).pngOf(set, 1, photo), `${name}.png`);
  return (
    <>
      <button type="button" className={btn} {...off(busy)} onClick={() => run(save, 'The picture could not be made. Check your connection and try again.')}><Icon name="download" />{words}</button>
      <span role="status" className="text-xs text-muted-foreground empty:hidden">{says}</span>
    </>
  );
}
