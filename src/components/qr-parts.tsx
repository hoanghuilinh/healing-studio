// What the pages under /tools/qr-code draw with: a code, a card, tips.
import type { ReactNode } from 'react';
import { link } from '@/components/page-parts';
import { PAGE, cardOf, codeOn, pageCard } from '@/tools/qr-code/card';
import { readsFrom } from '@/tools/qr-code/check';
import { drawingOf, sideOf } from '@/tools/qr-code/drawing';
import { LOOKS } from '@/tools/qr-code/looks';
import { CARDS, DEFAULTS, paperOf, type Card, type Settings } from '@/tools/qr-code/settings';
import { signOf } from '@/tools/qr-code/signs';
import { svgOf, type Own } from '@/tools/qr-code/svg';
import { ROOM, type Traced } from '@/tools/qr-code/traced';
import { said } from '@/tools/qr-code/words';
import { Link } from './link';

export const INK = '#17141F', PINK = '#D6246C';
/** With plain squares, which take the fewest letters in the page: for every code but the one of the maker. */
export const flat = (set: Settings): Settings => ({ ...set, ...LOOKS[0].set });
export const plain = (set: Partial<Settings>): Settings => flat({ ...DEFAULTS, ...set });

/** To another page about them, among words. */
export const page = (slug: string, words: string) => <Link href={`/tools/qr-code/${slug}`} className={link}>{words}</Link>;

/** A code. `name` keeps it apart from the others on the page. */
export function Qr({ set, own, name, className = 'size-full' }: { set: Settings; own?: Own; name: string; className?: string }) {
  return <span className={`block [&>svg]:block [&>svg]:size-full ${className}`} dangerouslySetInnerHTML={{ __html: svgOf(drawingOf(said(set, '').text, set, own?.ratio)!, set, { own, sign: signOf(set.sign), name }) }} />;
}
/** A card with its code, as high as `className` or `height` says. */
export function Print({ set, password = '', name, className = '', height }: { set: Settings; password?: string; name: string; className?: string; height?: string }) {
  const card = set.card!, { w, h } = paperOf(card);
  return (
    <span className={`block flex-none overflow-clip [&>svg]:block [&>svg]:size-full ${card.size === 'label' ? 'rounded-[9.6%/7.68%]' : 'rounded-[1%]'} ${className}`} style={{ aspectRatio: `${w} / ${h}`, height }} dangerouslySetInnerHTML={{ __html: pageCard(set, card, password, drawingOf(said(set, password).text, set)!, signOf(set.sign), name) }} />
  );
}
type Shapes = Pick<Traced, 'body' | 'marks'>;
/** A code that was read in a picture and drawn anew, with the room around it. */
export const Anew = ({ size, shapes: { body, marks }, className }: { size: number; shapes: Shapes; className: string }) => <svg viewBox={`${-ROOM} ${-ROOM} ${size + ROOM * 2} ${size + ROOM * 2}`} aria-hidden="true" className={className}><path d={`M${-ROOM} ${-ROOM}h${size + ROOM * 2}v${size + ROOM * 2}h${-size - ROOM * 2}z`} fill="#FFFFFF" /><path d={body + marks} fill="#000000" /></svg>;
/** On the left as it was in its picture, on the right anew. */
export const Halves = ({ src, name, ...anew }: { src: string; size: number; shapes: Shapes; name: string }) => (
  <span className="relative block aspect-square h-[88%] overflow-clip rounded-[2%] bg-white shadow-lg" data-code={name}>
    <img src={src} alt="" className="absolute inset-0 size-full" />
    <Anew {...anew} className="absolute inset-0 size-full [clip-path:inset(0_0_0_50%)]" />
    <span className="absolute inset-y-0 left-1/2 w-[0.8%] -translate-x-1/2 bg-[#2F5BFF]" />
  </span>
);
/** Things to know, each in a few words. */
export const Tips = ({ tips }: { tips: { title: string; text: ReactNode }[] }) => (
  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
    {tips.map(({ title, text }) => <li key={title} className="flex flex-col gap-1 rounded-2xl border border-border p-4"><h3 className="font-semibold tracking-tight">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></li>)}
  </ul>
);

/** One card in its sizes, to scale, with the numbers that the maker says. */
export function Sizes({ set, password = '', sizes }: { set: Settings; password?: string; sizes: { id: Card['size']; where: string }[] }) {
  const drawing = drawingOf(said(set, password).text, set)!;
  return (
    <div className="@container">
    {/* The widest of them fits its column, however large the text of the browser is. */}
    <ul className="grid grid-cols-2 gap-x-4 [--mm:min(0.044rem,(100cqw_-_1rem)/420)] sm:grid-cols-4 sm:[--mm:min(0.05rem,(100cqw_-_3rem)/840)]">
      {sizes.map(({ id, where }) => {
        const paper = CARDS.find((c) => c.id === id)!, wide = codeOn(cardOf(set, { ...set.card!, size: id }, password, sideOf(drawing, set), PAGE), paper.w);
        return (
          <li key={id} data-size={id} className="row-span-2 mb-8 grid min-w-0 grid-rows-subgrid gap-y-3 sm:mb-0">
            <span aria-hidden="true" className="flex self-end"><Print set={{ ...flat(set), card: { ...set.card!, size: id } }} password={password} name={`size-${id}`} height={`calc(${paper.h} * var(--mm))`} className="shadow-[0_0_0_1px_rgb(127_127_127/0.25)]" /></span>
            <span className="flex flex-col gap-0.5 text-sm">
              <strong className="font-semibold">{paper.label}, {paper.w} × {paper.h} mm</strong>
              <span className="text-muted-foreground">{`${where}. The code is ${wide.toFixed(1)} cm wide, for phones up to ${readsFrom(drawing, set, wide)} m away.`}</span>
            </span>
          </li>
        );
      })}
    </ul>
    </div>
  );
}
/** A picture as high as the frame of a `Case`, in its middle. */
export const Square = ({ children }: { children: ReactNode }) => <span className="absolute inset-y-1 left-1/2 block aspect-square -translate-x-1/2">{children}</span>;
