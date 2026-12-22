'use client';

import { useEffect, useState } from 'react';
import { btn, btnPrimary } from '@/lib/ui';
import { playSounds, stopSounds } from '@/tools/ui-sounds/play';
import { soundOf, wav, type SoundId, type SoundSettings } from '@/tools/ui-sounds/sounds';
import { Icon } from './icon';

/** Plays one sound, and gives it as a WAV when `file` names it. */
export function SoundPlayer({ set, id, label, file }: { set: SoundSettings; id: SoundId; label: string; file?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setOn(false), 600);
    return () => clearTimeout(t);
  }, [on]);
  useEffect(() => stopSounds, []);
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([wav(soundOf(set, id))], { type: 'audio/wav' }));
    a.download = `${file}.wav`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <div className="flex gap-2">
      <button type="button" className={file ? btnPrimary : btn} onClick={() => { playSounds(set, [[id, 0]]); setOn(true); }} aria-label={`Play ${label}`}><span className={on ? 'motion-safe:animate-pulse' : ''}><Icon name="media-play" /></span>Play</button>
      {file && <button type="button" className={btn} onClick={download}><Icon name="download" />WAV</button>}
    </div>
  );
}
