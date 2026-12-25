// A text file as other programs write it. Excel saves a CSV in the letters of the computer it runs on and not in UTF-8,
// and its "Unicode text" is UTF-16: read as a page reads files, every é in a list of names would be a �.

/** The letters Windows writes in, by language. In every other one they are those of the West. */
const PAGES = {
  shift_jis: 'ja', 'euc-kr': 'ko', gb18030: 'zh', 'windows-874': 'th', 'windows-1250': 'pl cs sk hu ro hr sl bs sq', 'windows-1251': 'ru uk be bg mk sr kk ky mn',
  'windows-1253': 'el', 'windows-1254': 'tr az', 'windows-1255': 'he', 'windows-1256': 'ar fa ur', 'windows-1257': 'lt lv et', 'windows-1258': 'vi',
}, WEST = 'windows-1252';
const pageOf = (language: string) => (/^zh-(tw|hk|mo|hant)/i.test(language) ? 'big5' : Object.entries(PAGES).find(([, of]) => of.split(' ').includes(language.slice(0, 2).toLowerCase()))?.[0] ?? WEST);

/** How much it reads like words. Letters beside others of their kind count for it. What belongs in no word counts against it: signs, a capital after a small letter, two scripts in one. */
function worthOf(text: string): number {
  const count = (r: RegExp) => text.match(r)?.length ?? 0;
  return count(/(?<=[\p{L}\p{M}])(?![\x00-\x7f])[\p{Ll}\p{Lo}\p{M}]|(?![\x00-\x7f])\p{L}(?=[\p{Ll}\p{Lo}\p{M}])/gu) - 2 * (
    count(/[\ufffd\x80-\x9f]/g) + count(/(?<=\p{L})(?![\p{L}\p{M}\u2010-\u2019])[^\x00-\x7f](?=\p{L})/gu)
    + count(/(?<=\p{Ll})(?![\x00-\x7f])\p{Lu}|(?![\x00-\x7f])\p{Ll}(?=\p{Lu})/gu)
    + count(/(?<=\p{Script=Latin})(?![\p{Script=Latin}\u0300-\u036f])[\p{L}\p{M}]|(?!\p{Script=Latin})\p{L}(?=\p{Script=Latin})/gu));
}

/** What a file says, whatever letters it is written in. `languages`: those of the person, the likeliest for a file of theirs. */
export function textIn(bytes: Uint8Array, languages: readonly string[]): string {
  const as = (page: string, some = bytes) => new TextDecoder(page).decode(some), [a, b] = bytes;
  if (a === 0xff && b === 0xfe) return as('utf-16le');
  if (a === 0xfe && b === 0xff) return as('utf-16be');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { if (bytes.includes(0)) return as('utf-8'); } // no text at all
  // In a language that has letters of its own, those come first, also when the browser is an English one. Excel on a Mac has yet others.
  const own = languages.map(pageOf).filter((p) => p !== WEST), pages = ['utf-8', ...new Set(own), ...(own.includes('windows-1251') ? ['x-mac-cyrillic'] : []), WEST, 'macintosh'], first = Math.max(0, bytes.findIndex((v) => v > 127) - 99);
  const worth = pages.map((page) => {
    const text = as(page, bytes.subarray(first, first + 2e5)), count = (r: RegExp) => text.match(r)?.length ?? 0;
    // Rare in the West, and where a Mac has ö, é and ü. And two signs that do stand at the end of a word there.
    return worthOf(text) + (page === WEST ? count(/(?<=\p{L})[™…](?!\p{L})/gu) - count(/[ŠšŽžŸ]/g) : 0);
  });
  return as(pages[worth.indexOf(Math.max(...worth))]).normalize('NFC');
}

export const readText = async (file: Blob) => textIn(new Uint8Array(await file.arrayBuffer()), navigator.languages);
