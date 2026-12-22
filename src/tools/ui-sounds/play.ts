// Plays interface sounds. One audio context for the page, made on the first click: browsers keep it silent before.
import { RATE, soundOf, type SoundId, type SoundSettings } from './sounds';

let audio: AudioContext | null = null;
let playing: AudioBufferSourceNode[] = [];

/** Plays sounds at the times given, in milliseconds, and stops what was still playing. Returns how long each lasts, in ms. */
export function playSounds(set: SoundSettings, steps: [SoundId, number][]): number[] {
  const ctx = (audio ??= new AudioContext());
  void ctx.resume();
  stopSounds();
  const now = ctx.currentTime + 0.02;
  return steps.map(([id, at]) => {
    const samples = soundOf(set, id), buffer = ctx.createBuffer(1, samples.length, RATE);
    buffer.copyToChannel(samples, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(now + at / 1000);
    playing.push(source);
    return (samples.length / RATE) * 1000;
  });
}

export function stopSounds() {
  playing.forEach((s) => s.stop());
  playing = [];
}
