'use client';

import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { btn } from '@/lib/ui';

/**
 * A sample that moves once somebody asks for it, so that nothing beside the words moves by itself. Its CSS
 * stands under `[data-playing]`. `once`: it runs one time and can be played again; else it goes on until it is stopped.
 */
export function PlaySample({ once, className = '', children }: { once?: boolean; className?: string; children: ReactNode }) {
  const [presses, setPresses] = useState(0), plays = once ? presses > 0 : presses % 2 === 1, stops = plays && !once;
  return (
    <div className={`relative ${className}`} data-playing={plays || undefined}>
      <div key={once ? presses : 0} aria-hidden="true" className="contents">{children}</div>
      <button type="button" className={`${btn} absolute right-3 bottom-3`} onClick={() => setPresses(presses + 1)}><Icon name={stops ? 'media-pause' : 'media-play'} />{stops ? 'Pause' : once && plays ? 'Play again' : 'Play'}</button>
    </div>
  );
}
