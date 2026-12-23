// Interface sounds made from sums of sine waves, so there are no audio files to host or license.
// `render` is plain arithmetic: what plays here, what is in the WAV and what the exported script
// plays are the same samples.

import { toolKey } from '@/lib/storage';

export const DRAFT_KEY = toolKey('ui-sounds', 'draft');
export const RATE = 44100;

/** One note: from one pitch to another, in semitones from the base. Times in milliseconds. */
interface Note { from: number; to?: number; at?: number; ms: number; gain?: number }
export const SOUNDS = [
  { id: 'tap', name: 'Tap', use: 'A button is pressed', gain: 0.6, notes: [{ from: 0, to: -2, ms: 70 }] },
  { id: 'toggle-on', name: 'Toggle on', use: 'A switch turns on', gain: 0.7, notes: [{ from: 0, ms: 60 }, { from: 7, at: 55, ms: 110 }] },
  { id: 'toggle-off', name: 'Toggle off', use: 'A switch turns off', gain: 0.65, notes: [{ from: 7, ms: 60 }, { from: 0, at: 55, ms: 110 }] },
  { id: 'open', name: 'Open', use: 'A menu, sheet or dialog opens', gain: 0.6, notes: [{ from: -5, to: 4, ms: 160 }] },
  { id: 'close', name: 'Close', use: 'It closes again', gain: 0.55, notes: [{ from: 4, to: -7, ms: 140 }] },
  { id: 'send', name: 'Send', use: 'A message or form goes out', gain: 0.7, notes: [{ from: -5, to: 7, ms: 130 }, { from: 12, at: 110, ms: 160, gain: 0.6 }] },
  { id: 'receive', name: 'Receive', use: 'Something arrives', gain: 0.75, notes: [{ from: 7, ms: 110 }, { from: 4, at: 95, ms: 220 }] },
  { id: 'success', name: 'Success', use: 'The job is done', gain: 0.9, notes: [{ from: 0, ms: 120 }, { from: 4, at: 90, ms: 140 }, { from: 7, at: 180, ms: 320 }] },
  { id: 'error', name: 'Error', use: 'It did not work', gain: 0.9, notes: [{ from: -5, ms: 130 }, { from: -11, at: 130, ms: 260 }] },
  { id: 'delete', name: 'Delete', use: 'Something is removed', gain: 0.7, notes: [{ from: -2, to: -14, ms: 220 }] },
  { id: 'notify', name: 'Notify', use: 'Look here, from the background', gain: 1, notes: [{ from: 7, ms: 260 }, { from: 12, at: 150, ms: 480 }] },
] as const satisfies readonly { id: string; name: string; use: string; gain: number; notes: Note[] }[];
export type SoundId = (typeof SOUNDS)[number]['id'];

/** What it is made of: partials as [times the pitch, loudness, how fast it fades]. */
export const CHARACTERS = [
  { id: 'soft', name: 'Soft', hint: 'Round and quiet', attack: 6, partials: [[1, 1, 1], [2, 0.12, 1.6]] },
  { id: 'glass', name: 'Glass', hint: 'Bright, with a ring', attack: 2, partials: [[1, 0.8, 0.8], [2.76, 0.35, 1.8], [5.4, 0.14, 3]] },
  { id: 'wood', name: 'Wood', hint: 'Dry and short', attack: 1, partials: [[1, 1, 2.2], [3.93, 0.3, 5], [9.4, 0.12, 9]] },
  { id: 'warm', name: 'Warm', hint: 'Slightly out of tune, like a chorus', attack: 12, partials: [[0.996, 0.5, 1], [1.004, 0.5, 1], [0.5, 0.35, 1.2]] },
  { id: 'arcade', name: 'Arcade', hint: 'Square, from an old console', attack: 1, partials: [[1, 0.7, 0.9], [3, 0.233, 0.9], [5, 0.14, 0.9], [7, 0.1, 0.9]] },
] as const;
export type CharacterId = (typeof CHARACTERS)[number]['id'];

export interface SoundSettings {
  character: CharacterId;
  /** The pitch of 0 semitones, in Hz. */
  base: number;
  /** Stretches every note. */
  length: number;
  volume: number;
  /** Changes to single sounds: semitones up or down, and left out of the export. */
  tweaks: Partial<Record<SoundId, { shift?: number; off?: boolean }>>;
}
export const BASE = [220, 1200] as const, LENGTH = [0.5, 2] as const, SHIFT = 12;
export const DEFAULTS: SoundSettings = { character: 'soft', base: 520, length: 1, volume: 0.6, tweaks: {} };

export function isSounds(v: unknown): v is SoundSettings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  const num = (x: unknown, a: number, b: number) => typeof x === 'number' && x >= a && x <= b;
  return CHARACTERS.some((c) => c.id === s.character) && num(s.base, ...BASE) && num(s.length, ...LENGTH) && num(s.volume, 0, 1)
    && typeof s.tweaks === 'object' && !!s.tweaks && Object.entries(s.tweaks).every(([k, t]) => SOUNDS.some((x) => x.id === k)
      && typeof t === 'object' && !!t && (t.shift === undefined || num(t.shift, -SHIFT, SHIFT)) && (t.off === undefined || typeof t.off === 'boolean'));
}

/** A note ready to play: [start ms, length ms, from Hz, to Hz, loudness]. */
export type Played = [number, number, number, number, number];
/** The notes of a sound with the settings worked in. This is the data the exported script carries. */
export function notesOf(s: SoundSettings, id: SoundId): Played[] {
  const sound = SOUNDS.find((x) => x.id === id)!, up = s.tweaks[id]?.shift ?? 0;
  const hz = (n: number) => +(s.base * 2 ** ((n + up) / 12)).toFixed(2);
  return sound.notes.map((n: Note) => [Math.round((n.at ?? 0) * s.length), Math.round(n.ms * s.length), hz(n.from), hz(n.to ?? n.from), +(sound.gain * (n.gain ?? 1) * s.volume * 0.5).toFixed(4)]);
}

/** How long a sound lasts, in milliseconds. */
export const lengthOf = (notes: Played[]) => Math.max(...notes.map((n) => n[0] + n[1]));

/** The samples of a sound, -1 to 1. */
export function render(notes: Played[], character: { attack: number; partials: readonly (readonly [number, number, number])[] }, rate = RATE): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.ceil((lengthOf(notes) / 1000) * rate));
  const top = character.partials.reduce((sum, p) => sum + p[1], 0);
  for (const [at, ms, from, to, gain] of notes) {
    const start = Math.round((at / 1000) * rate), size = Math.round((ms / 1000) * rate);
    let phase = 0;
    for (let i = 0; i < size && start + i < out.length; i++) {
      const t = i / size;
      phase += (2 * Math.PI * from * (to / from) ** t) / rate;
      // In quickly, out like something struck, and down to silence at the very end.
      const edge = Math.min(1, ((i / rate) * 1000) / character.attack) * Math.min(1, (1 - t) * 8);
      let v = 0;
      for (const [times, loud, fade] of character.partials) v += loud * Math.sin(phase * times) * Math.exp(-4 * t * fade);
      out[start + i] += (v / top) * gain * edge;
    }
  }
  return out;
}

export const soundOf = (s: SoundSettings, id: SoundId, rate?: number) => render(notesOf(s, id), CHARACTERS.find((c) => c.id === s.character)!, rate);
const LONGEST = 0.75; // seconds across a drawing, so lengths can be compared
/** All eleven are drawn at every step of a slider: few samples say as much about how loud they are. */
const DRAWN = RATE / 4;
/** The outline of a sound: how loud it is over time. */
export function outline(s: SoundSettings, id: SoundId): string {
  const samples = soundOf(s, id, DRAWN), bars = 56, per = (LONGEST * DRAWN) / bars;
  return Array.from({ length: bars }, (_, b) => {
    let peak = 0;
    for (let i = Math.floor(b * per); i < (b + 1) * per && i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    const h = Math.min(38, Math.max(0.6, Math.sqrt(peak) * 52));
    return `M${b * 2 + 1} ${(20 - h / 2).toFixed(1)}v${h.toFixed(1)}`;
  }).join('');
}

export const included = (s: SoundSettings) => SOUNDS.filter((x) => !s.tweaks[x.id]?.off);

/** A 16-bit mono WAV file. */
export function wav(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + samples.length * 2), v = new DataView(out.buffer);
  const text = (at: number, t: string) => { for (let i = 0; i < t.length; i++) out[at + i] = t.charCodeAt(i); };
  text(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.round(Math.min(1, Math.max(-1, x)) * 32767), true));
  return out;
}

export type SoundFormat = 'script' | 'guide';
export const SOUND_FORMATS: { id: SoundFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'script', label: 'Script', file: 'ui-sounds.js', mime: 'text/javascript', note: 'A small module that makes the sounds in the browser: play(\'tap\'). No audio files, no library.' },
  { id: 'guide', label: 'AI guide', file: 'SOUNDS.md', mime: 'text/markdown', note: 'When to play each sound and when to stay quiet, for Claude, Cursor or any coding assistant.' },
];

export function soundCode(s: SoundSettings, format: SoundFormat): string {
  const list = included(s);
  if (format === 'guide') {
    return `# Interface sounds

Import \`play\` from \`ui-sounds.js\` and call it with one of these names. Do not add other sounds.

| Call | When |
| --- | --- |
${list.map((x) => `| \`play('${x.id}')\` | ${x.use} |`).join('\n')}

- Play a sound only in answer to something the person did, or for news they asked to hear about. Never on page load.
- One sound for one action.${['send', 'success'].every((id) => list.some((x) => x.id === id)) ? ' When a form is sent and works, play \`success\` when the answer comes, not \`send\` and \`success\` together.' : ''}
- Nothing on hover, while typing or while scrolling.
- A sound never carries news alone: always show it on screen too.
- Offer a switch to turn sounds off, remember it, and call \`mute(true)\`. Browsers have no setting for this, so the site has to.
- Browsers stay silent until the first click or key press. That is expected; do not work around it.
`;
  }
  const c = CHARACTERS.find((x) => x.id === s.character)!;
  return `// Interface sounds, made in the browser. import { play, mute } from './ui-sounds.js'; play('tap');

// Each note: start and length in ms, from and to in Hz, loudness.
const SOUNDS = {
${list.map((x) => `  '${x.id}': ${JSON.stringify(notesOf(s, x.id))},`).join('\n')}
};
// Each partial: times the pitch, loudness, how fast it fades.
const PARTIALS = ${JSON.stringify(c.partials)};
const ATTACK = ${c.attack}, RATE = ${RATE};

export function render(name) {
  const notes = SOUNDS[name];
  const out = new Float32Array(Math.ceil((Math.max(...notes.map((n) => n[0] + n[1])) / 1000) * RATE));
  const top = PARTIALS.reduce((sum, p) => sum + p[1], 0);
  for (const [at, ms, from, to, gain] of notes) {
    const start = Math.round((at / 1000) * RATE), size = Math.round((ms / 1000) * RATE);
    let phase = 0;
    for (let i = 0; i < size && start + i < out.length; i++) {
      const t = i / size;
      phase += (2 * Math.PI * from * (to / from) ** t) / RATE;
      const edge = Math.min(1, ((i / RATE) * 1000) / ATTACK) * Math.min(1, (1 - t) * 8);
      let v = 0;
      for (const [times, loud, fade] of PARTIALS) v += loud * Math.sin(phase * times) * Math.exp(-4 * t * fade);
      out[start + i] += (v / top) * gain * edge;
    }
  }
  return out;
}

let audio, muted = false;
const ready = {};
export const mute = (on) => { muted = on; };

export function play(name) {
  if (muted || !SOUNDS[name]) return;
  audio ??= new AudioContext();
  audio.resume();
  if (!ready[name]) {
    const samples = render(name);
    ready[name] = audio.createBuffer(1, samples.length, RATE);
    ready[name].copyToChannel(samples, 0);
  }
  const source = audio.createBufferSource();
  source.buffer = ready[name];
  source.connect(audio.destination);
  source.start();
}
`;
}
