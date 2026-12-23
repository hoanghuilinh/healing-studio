'use client';

// The maker on the page about codes with a look of their own: the ready ones, and each thing that makes one.
import { Icon } from '@/components/icon';
import { Hex } from '@/components/hex-field';
import { Range, Row, card } from '@/components/maker';
import { btn, focusRing } from '@/lib/ui';
import { LinkField, Preview, ReadyColours, ReadyLooks, columns, has } from './look-parts';
import { COLOURINGS, LOOKS } from './looks';
import { Take, useMaking } from './maker-parts';
import { CORNERS, FRAMES, SIZE } from './settings';
import { MarkThumb } from './thumbs';
import { useCode } from './use-code';

const percent = (v: number) => Math.round(v * 100);
/** Another one of them, whichever it is now. */
const other = <T,>(list: T[], now: number) => list[(Math.max(0, now) + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length];

export function ShapeMaker() {
  const { set, update } = useMaking(), code = useCode(set, '', null, undefined), spaced = ['single', 'rows', 'columns'].includes(set.body), pointed = ['diamond', 'star'].includes(set.body);
  const corner = (part: 'frame' | 'middle', name: string) => (
    <Row label={name}>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label={name}>
        {FRAMES.map((id) => (
          <button key={id} type="button" aria-pressed={set[part] === id} aria-label={CORNERS[id].label} title={CORNERS[id].label} onClick={() => update({ [part]: id })} className={`inline-flex h-9 min-w-0 items-center justify-center rounded-lg ${set[part] === id ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`}>
            <MarkThumb part={part} frame={part === 'frame' ? id : set.frame} middle={part === 'middle' ? id : set.middle} />
          </button>
        ))}
      </div>
    </Row>
  );
  return (
    <div className={`@container ${card}`}>
      <div className={columns}>
        <Preview code={code} />
        <div className="flex min-w-0 flex-col gap-3">
          <LinkField />
          {corner('frame', 'Corner marks')}
          {corner('middle', 'Middle of the marks')}
          {!pointed && <Range label="Roundness" value={percent(set.round)} within={[0, 100]} step={5} unit="%" onChange={(v) => update({ round: v / 100 })} />}
          {(spaced || pointed) && <Range label="Size of the squares" value={percent(set.size)} within={[percent(SIZE[0]), spaced ? 100 : percent(SIZE[1])]} step={2} unit="%" onChange={(v) => update({ size: v / 100 })} />}
        </div>
      </div>
      <ReadyLooks />
      <ReadyColours />
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2">
        <Row label={set.second ? 'Squares, where they begin' : 'Squares'}><Hex label="color of the squares" hex={set.ink} onHex={(ink) => update({ ink })} /></Row>
        <Row label="Background"><Hex label="background" hex={set.ground} onHex={(ground) => update({ ground })} /></Row>
      </div>
      <Take code={code} password="">
        {() => <button type="button" className={btn} onClick={() => update((now) => ({ ...other(LOOKS, LOOKS.findIndex((l) => has(now, l.set))).set, ...other(COLOURINGS, COLOURINGS.findIndex((c) => has(now, c.set))).set, marks: undefined }))}><Icon name="shuffle" />Shuffle</button>}
      </Take>
    </div>
  );
}
