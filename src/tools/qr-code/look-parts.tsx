'use client';

// What the makers on the pages about the looks of a code share: the link, the code itself, ready looks and ready colors.
import { Looks } from '@/components/maker';
import { TextField } from './field';
import { COLOURINGS, LOOKS } from './looks';
import { Stripe, Verdict, useMaking } from './maker-parts';
import type { Paint, Shape } from './settings';
import { LookThumb } from './thumbs';
import type { useCode } from './use-code';

export const has = (now: object, ready: object) => Object.entries(ready).every(([k, v]) => now[k as keyof typeof now] === v);

export function LinkField() {
  const { set, update } = useMaking();
  return <TextField label="Link" example="example.com" value={set.words.link ?? ''} most={2000} type="url" whole onChange={(link) => update((now) => ({ words: { ...now.words, link } }))} />;
}
/** The code, or how one would look while there is nothing in it. */
export const Shown = ({ code: { said, svg, wrong }, label = 'QR code', className }: { code: ReturnType<typeof useCode>; label?: string; className: string }) => (
  <div role="img" aria-label={wrong ? 'No QR code yet' : `${label}. ${said.says}`} className={`overflow-clip forced-color-adjust-none [&>svg]:block [&>svg]:w-full ${className} ${wrong ? '[&>svg]:opacity-10' : ''}`} dangerouslySetInnerHTML={{ __html: svg }} />
);

/** Two columns, with the picture in the first. On a phone there is one, and all of it stands in the card itself. */
export const columns = 'contents @md:grid @md:grid-cols-[minmax(0,13fr)_minmax(0,15fr)] @md:gap-4';
/** What stays in view on a phone while somebody goes through what is below it. Not on its side: there is no room for that. */
export const stays = '@max-md:z-10 @max-md:-mx-3 @max-md:-mt-3 @max-md:rounded-t-2xl @max-md:border-b @max-md:border-border @max-md:bg-card @max-md:p-3 @max-md:[@media(min-height:32rem)]:sticky @max-md:[@media(min-height:32rem)]:top-0';
/** The code, and what a scanner makes of it. */
export const Preview = ({ code, label }: { code: ReturnType<typeof useCode>; label?: string }) => (
  <div className={`flex min-w-0 gap-3 @max-md:items-center @md:flex-col ${stays}`}>
    <Shown code={code} label={label} className="w-full max-w-80 rounded-lg shadow-[0_0_0_1px_var(--border)] @max-md:w-2/5 @max-md:flex-none @md:mx-auto" />
    <Verdict code={code} beside />
  </div>
);

/** The ready colors. What a page asks for besides (corner marks, a plate) goes with them. */
export function ReadyColours() {
  const { set, update } = useMaking();
  return <Looks<Paint> label="Ready colors" looks={COLOURINGS} on={(c) => has(set, c) && !set.marks} columns="grid-cols-4 min-[30rem]:grid-cols-6" shape="h-7" onPick={(c) => update({ ...c, marks: undefined })} draw={(c) => <Stripe {...c} />} />;
}
/** The ready looks, in the colors there are by now. */
export function ReadyLooks() {
  const { set, update } = useMaking();
  return <Looks<Shape> label="Looks" looks={LOOKS} on={(l) => has(set, l)} columns="grid-cols-4 min-[30rem]:grid-cols-6" shape="h-14" onPick={(l) => update(l)} draw={(l, i) => <LookThumb look={l} name={`look-${i}`} ink={set.ink} second={set.second} ground={set.ground} />} />;
}
