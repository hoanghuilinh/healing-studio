'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Check, Chips, CodeBlock, Group, copyText, downloadText } from '@/components/tool-controls';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { zip } from '@/lib/files';
import { readStored, toolKey, writeStored } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { btn, btnPrimary, focusRing } from '@/lib/ui';
import { BASE, CHARACTERS, DEFAULTS, LENGTH, RATE, SHIFT, SOUNDS, SOUND_FORMATS, included, isSounds, soundCode, soundOf, wav, type SoundFormat, type SoundId, type SoundSettings } from './sounds';

const DRAFT_KEY = toolKey('ui-sounds', 'draft');
const LONGEST = 0.75; // seconds across a tile, so lengths can be compared
/** Sounds in a row, as a person would hear them. */
const STORIES: { id: string; label: string; steps: [SoundId, number][] }[] = [
  { id: 'form', label: 'Send a form', steps: [['tap', 0], ['send', 250], ['success', 1100]] },
  { id: 'menu', label: 'Pick from a menu', steps: [['open', 0], ['tap', 700], ['close', 850]] },
  { id: 'wrong', label: 'Something fails', steps: [['tap', 0], ['error', 700]] },
];

/** The outline of a sound: how loud it is over time. */
function outline(samples: Float32Array): string {
  const bars = 56, per = (LONGEST * RATE) / bars;
  return Array.from({ length: bars }, (_, b) => {
    let peak = 0;
    for (let i = Math.floor(b * per); i < (b + 1) * per && i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    const h = Math.min(38, Math.max(0.6, Math.sqrt(peak) * 52));
    return `M${b * 2 + 1} ${(20 - h / 2).toFixed(1)}v${h.toFixed(1)}`;
  }).join('');
}

export function UiSoundsTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet] = useState<SoundSettings>(() => readStored(DRAFT_KEY, isSounds) ?? DEFAULTS);
  const [picked, setPicked] = useState<SoundId>('tap');
  const [playing, setPlaying] = useState<SoundId | null>(null);
  const [format, setFormat] = useState<SoundFormat>('script');
  const audio = useRef<AudioContext | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => { writeStored(DRAFT_KEY, set); }, [set]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); audio.current?.close(); }, []);

  const update = (patch: Partial<SoundSettings>) => setSet((s) => ({ ...s, ...patch }));
  const tweak = (patch: NonNullable<SoundSettings['tweaks'][SoundId]>) => update({ tweaks: { ...set.tweaks, [picked]: { ...set.tweaks[picked], ...patch } } });
  const lines = useMemo(() => Object.fromEntries(SOUNDS.map((x) => [x.id, outline(soundOf(set, x.id))])), [set]);

  /** Plays sounds at the times given, in milliseconds, cutting off anything still waiting. */
  const play = (steps: [SoundId, number][], s = set) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const ctx = (audio.current ??= new AudioContext());
    void ctx.resume();
    const now = ctx.currentTime + 0.02;
    for (const [id, at] of steps) {
      const samples = soundOf(s, id), buffer = ctx.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(now + at / 1000);
      timers.current.push(setTimeout(() => setPlaying(id), at), setTimeout(() => setPlaying((p) => (p === id ? null : p)), at + (samples.length / RATE) * 1000));
    }
  };

  const sound = SOUNDS.find((x) => x.id === picked)!, change = set.tweaks[picked] ?? {}, kept = included(set);
  const f = SOUND_FORMATS.find((x) => x.id === format)!;
  const code = useMemo(() => soundCode(set, format), [set, format]);

  const downloadAll = () => {
    const enc = new TextEncoder();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zip([
      ...kept.map((x) => ({ path: `wav/${x.id}.wav`, data: wav(soundOf(set, x.id)) })),
      ...SOUND_FORMATS.map((x) => ({ path: x.file, data: enc.encode(soundCode(set, x.id)) })),
    ]));
    a.download = 'ui-sounds.zip';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Downloaded ${kept.length} sounds, the script and the AI guide`);
  };
  const copyButton = (
    <button className={`${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0`} onClick={() => copyText(code, `${f.label} copied`)} aria-label={`Copy ${f.label}`} title={`Copy ${f.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={downloadAll} disabled={!kept.length}><Icon name="download" />Download all</button>;

  const span = (v: number, [a, b]: readonly [number, number]) => (v - a) / (b - a);
  const characterPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Character</h2>
      <Group title="Made of">
        <Chips label="Made of" value={set.character} options={CHARACTERS.map((c) => ({ id: c.id, label: c.name }))} onChange={(character) => { update({ character }); play([[picked, 0]], { ...set, character }); }} />
        <p className="text-xs text-muted-foreground">{CHARACTERS.find((c) => c.id === set.character)!.hint}.</p>
      </Group>
      <Slider label="Pitch" value={span(set.base, BASE)} format={() => `${set.base} Hz`} defaultValue={span(DEFAULTS.base, BASE)} onChange={(v) => update({ base: Math.round((BASE[0] + v * (BASE[1] - BASE[0])) / 10) * 10 })} />
      <Slider label="Length" value={span(set.length, LENGTH)} format={() => `${set.length.toFixed(2)}×`} defaultValue={span(DEFAULTS.length, LENGTH)} onChange={(v) => update({ length: +(LENGTH[0] + v * (LENGTH[1] - LENGTH[0])).toFixed(2) })} />
      <Slider label="Volume" value={set.volume} defaultValue={DEFAULTS.volume} onChange={(volume) => update({ volume: +volume.toFixed(2) })} />
      <Group title="Hear them together">
        <div className="flex flex-col items-start gap-2">
          {STORIES.map((s) => <button key={s.id} className={btn} onClick={() => play(s.steps)}><Icon name="media-play" />{s.label}</button>)}
        </div>
      </Group>
    </div>
  );
  const soundPanel = (
    <div className="flex flex-col gap-5">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Sound</h2>
      <p className="text-sm"><strong className="font-semibold">{sound.name}</strong><span className="block text-xs text-muted-foreground">{sound.use}. {Math.round((soundOf(set, picked).length / RATE) * 1000)} ms.</span></p>
      <Slider label="Higher or lower" value={((change.shift ?? 0) + SHIFT) / (SHIFT * 2)} format={() => `${(change.shift ?? 0) > 0 ? '+' : ''}${change.shift ?? 0} semitones`} defaultValue={0.5} onChange={(v) => tweak({ shift: Math.round(v * SHIFT * 2) - SHIFT })} />
      <Check checked={!change.off} onChange={(on) => tweak({ off: !on })} title="In the export">Leave out sounds your interface does not need. Fewer is better.</Check>
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={() => play(Array.from({ length: 6 }, (_, i): [SoundId, number] => [picked, i * 160]))} title="A sound that annoys here will annoy in your app"><Icon name="media-play" />Six in a row</button>
        <button className={btn} onClick={() => { downloadText(wav(soundOf(set, picked)), `${picked}.wav`, 'audio/wav'); toast(`Downloaded ${picked}.wav`); }}><Icon name="download" />WAV</button>
      </div>
    </div>
  );
  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={format} options={SOUND_FORMATS} onChange={setFormat} />
        <p className="text-xs text-muted-foreground">{f.note}</p>
      </Group>
      <CodeBlock label={f.label} code={code} />
      <p className="text-xs text-muted-foreground">Download all adds a WAV file for each sound.</p>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="UI sounds">
        <ThemeButton theme={theme} onTheme={setTheme} />
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <div className="-m-1 grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto p-1 lg:auto-rows-fr xl:grid-cols-3">
            {SOUNDS.map((x) => (
              <button key={x.id} aria-pressed={picked === x.id} onClick={() => { setPicked(x.id); play([[x.id, 0]]); }}
                className={`flex min-h-24 min-w-0 flex-col justify-between gap-1 rounded-xl border bg-card p-3 text-left ${picked === x.id ? 'border-foreground' : 'border-border hover:bg-muted'} ${focusRing}`}>
                <span className="flex items-center gap-1.5 text-sm font-medium"><Icon name="media-play" size={14} />{x.name}{set.tweaks[x.id]?.off && <span className="ml-auto text-xs font-normal text-muted-foreground">Left out</span>}</span>
                <svg viewBox="0 0 112 40" aria-hidden="true" className={`max-h-16 w-full ${playing === x.id ? 'text-foreground' : 'text-foreground/40'}`} preserveAspectRatio="xMinYMid meet"><path d={lines[x.id]} stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" /></svg>
                <span className="text-xs text-muted-foreground max-sm:sr-only">{x.use}</span>
              </button>
            ))}
          </div>
        }
        left={{ id: 'character', label: 'Character', node: characterPanel }}
        right={[{ id: 'sound', label: 'Sound', node: soundPanel }, { id: 'export', label: 'Export', node: exportPanel }]}
        actions={<><div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
