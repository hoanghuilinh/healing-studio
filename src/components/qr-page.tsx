import type { ReactNode } from 'react';
import { QrFrame } from '@/components/qr-frame';
import { KIND_PARTS } from '@/components/qr-kinds';
import { LastingParts } from '@/components/qr-lasting';
import { STYLE_PARTS } from '@/components/qr-styles';
import type { PageCopy } from '@/data/page-copy';
import { SAMPLE_PASSWORD, STARTS } from '@/data/qr-starts';
import { Maker, ToolLink } from '@/tools/qr-code/maker-parts';

const PARTS: Record<string, () => ReactNode> = { ...KIND_PARTS, ...STYLE_PARTS, 'qr-code-no-expiration': LastingParts };

/** `media`: what makes the code on it. It comes from the route, so that no page loads the one of another. */
export function QrPageView({ page: p, media }: { page: PageCopy; media: ReactNode }) {
  const Parts = PARTS[p.slug];
  return (
    <Maker start={STARTS[p.slug]} password={p.slug === 'wifi-qr-code' ? SAMPLE_PASSWORD : undefined}>
      <QrFrame page={p} open={(className, words) => <ToolLink className={className}>{words}</ToolLink>} media={media}><Parts /></QrFrame>
    </Maker>
  );
}
