// Whether this browser opens the photos of an iPhone (HEIC). Asking it is not enough, as some say they can and then do not: it has to open one.
import { askWorker } from './ask';

/** The smallest one there is, but coded as an iPhone does it: one square of 512 by 512 pixels, all in one color. Made with heif-enc. */
const ONE = 'AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAVdtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAA5waXRtAAAAAAABAAAAImlsb2MAAAAAREAAAQABAAAAAAF7AAEAAAAAAAAAbQAAACNpaW5mAAAAAAABAAAAFWluZmUCAAAAAAEAAGh2YzEAAAAA12lwcnAAAAC4aXBjbwAAAHlodmNDAQNwAAAAAAAAAAAAWvAA/P34+AAADwMgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAWroCQCEAAQAsQgEBA3AAAAMAkAAAAwAAAwBaoAQCAIBZbqSSmubgIaDAgAAAAwCAAAADAIQiAAEAB0QBwXKwYkAAAAAUaXNwZQAAAAAAAAIAAAACAAAAABNjb2xybmNseAABAA0ABoAAAAAQcGl4aQAAAAADCAgIAAAAF2lwbWEAAAAAAAAAAQABBIECAwQAAAB1bWRhdAAAAGkoAa8EkQW6lKShEPzM5vZ/b599flgJ1rxHYzoP8IAO9QAEZKig/wghPGGAAAF5kw9U8AAAAwAA0ICHAAADAAADAADggAAAAwAAAwAAJiAAAAMAAAMAAckAAAMAAAMAB8QAAAMAAAMAEFA=';

/** Nothing when it cannot be told, as without a connection. */
export async function opensHeic(): Promise<boolean | null> {
  const file = new Blob([Uint8Array.from(atob(ONE), (c) => c.charCodeAt(0))], { type: 'image/heic' }), url = URL.createObjectURL(file), picture = new Image();
  picture.src = url;
  // Safari shows them by itself.
  const shown = await picture.decode().then(() => true, () => false);
  URL.revokeObjectURL(url);
  if (shown) return true;
  const answer = await askWorker(file, 15_000);
  return 'png' in answer || (answer.why === 'code' || answer.why === 'long' ? null : false);
}
