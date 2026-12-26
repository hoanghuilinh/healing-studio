'use client';

// The files of a code that was drawn anew: as shapes for a printer, or as a picture.
import { Icon } from '@/components/icon';
import { Row } from '@/components/maker';
import { off } from '@/lib/off';
import { btn } from '@/lib/ui';
import { useRun } from '@/state/run';
import type { Drawn } from './drawing';
import type { Format } from './make-file';
import type { Settings } from './settings';
import { dotsFor } from './sizes';

/** `cm`: as wide as it is on paper. `says`: what the code does, for the name of the file. */
export function DrawnFiles({ label = 'Download', files = ['svg', 'pdf', 'eps', 'png'], drawing, set, cm, says }: { label?: string; files?: Format[]; drawing: Drawn; set: Settings; cm: number; says: string }) {
  const { busy, says: failed, run } = useRun();
  const save = (format: Format) => run(async () => (await import('./make-file')).saveFile({ set, password: '', drawing, own: null, says }, format, dotsFor(drawing.code.size + set.margin * 2, cm), cm), 'The file could not be made. Try again.');
  return (
    <Row label={label}>
      <div className="grid grid-cols-2 gap-2 @sm:grid-cols-4">
        {files.map((format) => <button key={format} type="button" aria-label={`Download ${format.toUpperCase()}`} className={`${btn} justify-center`} {...off(busy)} onClick={() => save(format)}><Icon name="download" />{format.toUpperCase()}</button>)}
      </div>
      <span role="status" className="text-xs text-muted-foreground empty:hidden">{failed}</span>
    </Row>
  );
}
