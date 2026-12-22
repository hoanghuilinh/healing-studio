import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { focusRing } from '@/lib/ui';
import { easingCss, lengthOf, type MotionSet, type RoleId } from './easing';

interface Play { set: MotionSet; open: boolean; speed: number }

/**
 * Moves its child between two states with the very easing the tool exports, handed to the
 * browser as CSS text through the Web Animations API, which takes the same strings.
 */
function Mover({ play, from, to, roles, delay = 0, className, style, children }: {
  play: Play; from: Keyframe; to: Keyframe; roles: [RoleId, RoleId]; delay?: number; className?: string; style?: CSSProperties; children?: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(play.open);
  const { open, set, speed } = play;
  useEffect(() => {
    if (last.current === open || !ref.current) return;
    last.current = open;
    const m = set[roles[open ? 0 : 1]];
    ref.current.animate(open ? [from, to] : [to, from], { duration: lengthOf(m) / speed, delay: (open ? delay : 0) / speed, easing: easingCss(m), fill: 'both' });
    // Runs when the state flips; a change of curve shows on the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return <span ref={ref} className={className} style={{ ...style, ...(to as CSSProperties) }}>{children}</span>;
}

const surface = 'rounded-lg border border-border bg-card';
const line = 'block h-1.5 rounded-full bg-foreground/15';
const InOut: [RoleId, RoleId] = ['enter', 'exit'];
const Both: [RoleId, RoleId] = ['move', 'move'];

function Tile({ name, uses, children }: { name: string; uses: string; children: ReactNode }) {
  return (
    <figure className="keep-colours flex min-h-36 min-w-0 flex-col overflow-hidden rounded-xl bg-muted lg:min-h-0">
      <div aria-hidden="true" className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 lg:[zoom:1.4]">{children}</div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-2 px-3 pb-2.5 text-xs"><span className="font-medium">{name}</span><span className="text-muted-foreground">{uses}</span></figcaption>
    </figure>
  );
}

/** Parts of an interface, moving with the set. */
export function Samples(play: Play) {
  return (
    <div tabIndex={0} role="region" aria-label="Samples" className={`grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto rounded-xl lg:auto-rows-fr xl:grid-cols-3 ${focusRing}`}>
      <Tile name="Menu" uses="Enter, exit">
        <span className="flex w-32 flex-col items-start gap-1.5">
          <span className={`${surface} px-2.5 py-1 text-xs`}>Options</span>
          <Mover play={play} roles={InOut} from={{ opacity: 0, transform: 'translateY(-8px) scale(0.92)' }} to={{ opacity: 1, transform: 'none' }} className={`${surface} flex w-full origin-top-left flex-col gap-2 p-2.5`}>
            <span className={`${line} w-3/4`} /><span className={`${line} w-full`} /><span className={`${line} w-1/2`} />
          </Mover>
        </span>
      </Tile>
      <Tile name="Dialog" uses="Enter, exit">
        <Mover play={play} roles={InOut} from={{ opacity: 0 }} to={{ opacity: 1 }} className="absolute inset-0 bg-foreground/15" />
        <Mover play={play} roles={InOut} from={{ opacity: 0, transform: 'translateY(16px) scale(0.94)' }} to={{ opacity: 1, transform: 'none' }} className={`${surface} relative flex w-36 flex-col gap-2 p-3`}>
          <span className={`${line} w-2/3`} /><span className={`${line} w-full`} />
          <span className="flex justify-end gap-1.5 pt-1"><span className="h-4 w-8 rounded bg-foreground/15" /><span className="h-4 w-8 rounded bg-foreground" /></span>
        </Mover>
      </Tile>
      <Tile name="Toast" uses="Enter, exit">
        <Mover play={play} roles={InOut} from={{ transform: 'translateY(72px)' }} to={{ transform: 'none' }} className={`${surface} absolute bottom-3 flex w-36 items-center gap-2 p-2.5`}>
          <span className="size-3 rounded-full bg-foreground" /><span className={`${line} flex-1`} />
        </Mover>
      </Tile>
      <Tile name="Switch" uses="Move">
        <span className="relative h-8 w-14 overflow-hidden rounded-full bg-foreground/20 p-1">
          <Mover play={play} roles={Both} from={{ opacity: 0 }} to={{ opacity: 1 }} className="absolute inset-0 bg-foreground" />
          <Mover play={play} roles={Both} from={{ transform: 'none' }} to={{ transform: 'translateX(24px)' }} className="relative block size-6 rounded-full bg-background" />
        </span>
      </Tile>
      <Tile name="Tabs" uses="Move">
        <span className="relative grid w-40 grid-cols-2 rounded-full bg-foreground/10 p-1 text-center text-xs">
          <Mover play={play} roles={Both} from={{ transform: 'none' }} to={{ transform: 'translateX(100%)' }} className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-card shadow-sm`} />
          <span className="relative py-1">Day</span><span className="relative py-1">Week</span>
        </span>
      </Tile>
      <Tile name="List" uses="Enter, exit">
        <span className="flex w-32 flex-col gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <Mover key={i} play={play} roles={InOut} delay={i * 40} from={{ opacity: 0, transform: 'translateY(12px)' }} to={{ opacity: 1, transform: 'none' }} className={`${surface} flex h-5 items-center px-2`}><span className={`${line} w-2/3`} /></Mover>
          ))}
        </span>
      </Tile>
    </div>
  );
}
