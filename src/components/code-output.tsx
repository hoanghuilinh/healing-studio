'use client';

// The code that a maker on the pages of a tool gives, to copy or to download.
import { useState } from 'react';
import { Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { saveBlob } from '@/lib/save';
import { btn, focusRing } from '@/lib/ui';

export interface Piece {
  id: string;
  label: string;
  code: string;
  note?: string;
  /** Classes: one long line. */
  wrap?: boolean;
  /** Its name as a file, where somebody may want one. */
  file?: string;
}
/** The code, in each language it comes in. */
export function Output({ pieces, start }: { pieces: Piece[]; start?: string }) {
  const [at, setAt] = useState(start ?? pieces[0].id), piece = pieces.find((p) => p.id === at) ?? pieces[0];
  const [said, setSaid] = useState<{ of: string; text: string } | null>(null);
  const copy = () => navigator.clipboard.writeText(piece.code).then(() => setSaid({ of: piece.code, text: 'Copied' }), () => setSaid({ of: piece.code, text: 'Copy failed. Your browser blocked the clipboard.' }));
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {pieces.length > 1 && <Chips label="Language of the code" value={piece.id} options={pieces} onChange={setAt} />}
        <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
          <span role="status" className="text-xs text-muted-foreground">{said?.of === piece.code && said.text}</span>
          <button type="button" className={btn} onClick={copy}><Icon name="copy" />Copy</button>
          {piece.file && <button type="button" className={btn} onClick={() => saveBlob(new Blob([piece.code], { type: 'text/plain' }), piece.file!)}><Icon name="download" />Download</button>}
        </span>
      </div>
      <pre translate="no" tabIndex={0} role="region" aria-label={`${piece.label} code`} data-code className={`max-h-72 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed ${piece.wrap ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : ''} ${focusRing}`}>{piece.code}</pre>
      {piece.note && <p className="text-xs text-muted-foreground">{piece.note}</p>}
    </div>
  );
}
