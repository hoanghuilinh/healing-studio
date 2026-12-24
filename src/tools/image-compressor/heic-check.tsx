'use client';

// Under the button of a page about the photos of an iPhone: whether this browser opens them. It is found out right away by opening one, and not
// only when somebody has picked two hundred.
import { useEffect, useState } from 'react';
import { Icon } from '@/components/icon';

const link = 'rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
/** What helps, for each browser that cannot. Its last words go on with the phone. */
const instead = () => (/Firefox/.test(navigator.userAgent) ? 'Firefox cannot open HEIC photos yet. Use Chrome or Safari'
  : /Windows.*Edg/.test(navigator.userAgent) ? 'Edge opens HEIC photos only with the HEVC Video Extensions from the Microsoft Store. Use Chrome'
    : 'This browser found nothing on this device to open HEIC photos with. Try another one');

/** `phone`: where the page says how a phone hands out JPG by itself. */
export function HeicCheck({ phone }: { phone: string }) {
  const [says, setSays] = useState<{ can: boolean; words: string } | null>(null);
  useEffect(() => {
    let here = true;
    import('@/lib/heic/check').then(({ opensHeic }) => opensHeic()).then((can) => { if (here && can !== null) setSays({ can, words: can ? 'Tried just now: this browser opens HEIC photos.' : instead() }); }, () => {});
    return () => { here = false; };
  }, []);
  return (
    <p role="status" className="flex min-h-15 w-full items-start gap-2 text-sm sm:min-h-10 [&>svg]:mt-0.5">
      <Icon name={!says ? 'circle-info' : says.can ? 'check' : 'triangle-warning'} />
      <span>{says?.words ?? 'HEIC photos open here in Safari, and in Chrome on most devices.'}{says && !says.can && <>, or <a href={phone} className={link}>let your phone hand out JPG</a>.</>}</span>
    </p>
  );
}
