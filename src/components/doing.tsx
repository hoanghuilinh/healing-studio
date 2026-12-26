import { useEffect } from 'react';
import { say } from '@/lib/say';

/**
 * What a button says while it is at something: "Exporting 12%". The number is no part of its name: a screen reader
 * would read the name again at every change. It hears of every quarter instead.
 */
export function Doing({ text }: { text: string }) {
  const [, words, number] = /^(.*?)( \d.*)?$/.exec(text)!, quarter = number?.endsWith('%') ? Math.floor(parseInt(number) / 25) : 0;
  useEffect(() => { if (quarter && quarter < 4) say(`${quarter * 25}%`); }, [quarter]);
  return <span>{words}{number && <span aria-hidden="true" className="tabular-nums">{number}</span>}</span>;
}
