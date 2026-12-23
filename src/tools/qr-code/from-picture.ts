// Takes over what stands in the code of a picture. It comes with the first picture, as reading one is a lot of code.
import { loadImageFile } from '@/lib/upload';
import { pixelsOf, scan } from './scan';
import type { Settings } from './settings';
import { FIELDS } from './words';

/** What goes into the fields, and what to say. Without `taken` they stay as they are. */
export async function fromPicture(file: File, now: Settings['words']): Promise<{ says: string; taken?: Partial<Settings>; password?: string }> {
  const { image, width, height, url } = await loadImageFile(file), codes = await scan(pixelsOf(image, width, height)).finally(() => URL.revokeObjectURL(url));
  if (!codes.length) return { says: 'No QR code found in this picture. Cut it to the code, or take a sharper one.' };
  const at = codes.findIndex((c) => c.meaning.again), found = codes[Math.max(0, at)].meaning;
  if (!found.again) return { says: `This code is a key, and those are not made again. ${found.says}.` };
  const { words: { kind, words, lock, hidden, moment }, password } = found.again;
  return {
    says: `${codes.length > 1 ? `The first of ${codes.length} codes` : 'Taken over'}: ${found.says}`,
    // Fields of this kind that the code leaves out are empty, and what was typed for the other kinds stays.
    taken: { kind, words: { ...now, ...Object.fromEntries(FIELDS[kind].map((f) => [f.id, ''])), ...words }, lock, hidden, moment },
    ...(kind === 'wifi' && { password }),
  };
}
