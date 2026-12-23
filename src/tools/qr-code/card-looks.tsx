'use client';

// Ready colors for the pages whose codes go on a card.
import { Looks } from '@/components/maker';
import { CARD_LOOKS, type CardLook } from '@/data/qr-looks';
import { paintOf } from './card-words';
import { Stripe } from './maker-parts';
import { CORNERS, DEFAULTS } from './settings';
import { markPaths } from './shapes';

const MARK = markPaths(7, 0, CORNERS.soft.r, CORNERS.soft.r);
/** Ready colors, each as a small card. For a code by itself only those that differ without one. */
export function CardLooks({ now, card, onPick }: { now: CardLook; card: boolean; onPick: (look: CardLook) => void }) {
  return (
    <Looks label="Ready colors" looks={card ? CARD_LOOKS : CARD_LOOKS.filter((l) => l.set.paint !== 'paper')} on={(l) => now.ink === l.ink && now.second === l.second && now.ground === l.ground && (!card || now.paint === l.paint)} columns={card ? 'grid-cols-4 min-[30rem]:grid-cols-8' : 'grid-cols-4 min-[30rem]:grid-cols-7'} onPick={onPick}
      draw={(l) => {
        if (!card) return <Stripe {...l} />;
        const { inks } = paintOf({ ...DEFAULTS, ...l }, { size: 'a6', paint: l.paint, plain: false });
        return <span className="grid size-full grid-rows-[100%] place-items-center" style={{ background: inks.length > 1 ? `linear-gradient(135deg, ${inks.join(', ')})` : inks[0] }}><svg viewBox="-1.5 -1.5 10 10" aria-hidden="true" className="h-[70%] rounded-[3px]" style={{ background: l.ground }} fill={l.ink}><path d={MARK.frame + MARK.middle} /></svg></span>;
      }}
    />
  );
}
