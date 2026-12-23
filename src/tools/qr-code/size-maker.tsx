'use client';

// The maker on the page about sizes: how wide a code has to be for the place it is read from, and what a phone sees of it there.
import { useMemo, useState } from 'react';
import { Chips } from '@/components/choices';
import { Range, Row, card } from '@/components/maker';
import { btn } from '@/lib/ui';
import { printed } from './check';
import { drawingOf, sideOf } from './drawing';
import { TextField } from './field';
import { Take, useMaking } from './maker-parts';
import { PhoneView, besideAt } from './phone-view';
import { FAR, SOME, WELL, WIDE, dotsFor, pixelsEach, reachOf, sayFar, sayPixels, sayWide, stepOf, untagged } from './sizes';
import { useCode } from './use-code';
import { said } from './words';

const PLACES = [{ id: '0.2', label: 'Business card' }, { id: '0.4', label: 'On a table' }, { id: '1', label: 'Poster' }, { id: '2', label: 'Shop window' }, { id: '6', label: 'Slide' }, { id: '20', label: 'Billboard' }];

export function SizeMaker() {
  const { set, update } = useMaking(), code = useCode(set, '', null, undefined), { shown, look, wrong } = code, [metres, setMetres] = useState(0.4), [own, setOwn] = useState<number | null>(null);
  const least = printed(shown, look, metres), cm = own ?? least, side = sideOf(shown, look), each = pixelsEach(shown, look, cm, metres), { well, near } = reachOf(shown, look, cm), beside = besideAt(metres).name, dots = dotsFor(side, cm);
  // The same page, without what a campaign has put behind its address.
  const link = set.words.link ?? '', bare = untagged(link), less = useMemo(() => (bare === link ? null : drawingOf(said({ ...set, words: { link: bare } }, '').text, look)), [bare, link, set, look]);
  const [title, text] = own === null ? [`At least ${sayWide(cm)} wide`, `With the white room around it, to be read from ${sayFar(metres)} away.`]
    : metres < near ? [`${sayWide(cm)} is too much`, `A phone sees all of it from ${sayFar(near)} on.`]
      : each >= WELL ? [`${sayWide(cm)} is enough`, `It can be read from up to ${sayFar(well)} away.`]
        : each >= SOME ? [`${sayWide(cm)} is a little small`, `Good phones may read it. For all of them people come as near as ${sayFar(well)}.`]
          : [`${sayWide(cm)} is too small`, `People have to come as near as ${sayFar(well)}.`];
  return (
    <div className={`@container ${card}`}>
      <div className="contents @md:grid @md:grid-cols-[minmax(0,13fr)_minmax(0,15fr)] @md:gap-4">
        <div className="flex min-w-0 gap-3 @max-md:z-10 @max-md:-mx-3 @max-md:-mt-3 @max-md:items-center @max-md:rounded-t-2xl @max-md:border-b @max-md:border-border @max-md:bg-card @max-md:p-3 @md:flex-col @max-md:[@media(min-height:32rem)]:sticky @max-md:[@media(min-height:32rem)]:top-0">
          <PhoneView drawing={shown} set={look} cm={cm} metres={metres} name="view" className={`w-full max-w-64 forced-color-adjust-none @max-md:w-2/5 @max-md:flex-none @md:mx-auto ${wrong ? 'opacity-30' : ''}`}
            label={`What a phone sees from ${sayFar(metres)} away: the code and ${beside}. A glass shows the corner of the code, with ${sayPixels(each)} pixels of the camera for each square.`} />
          <div className="flex min-w-0 flex-col gap-2 text-sm text-muted-foreground @max-md:items-start @md:items-center @md:text-center">
            <div role="status" className="flex flex-col gap-1">
              <p className="text-lg leading-tight font-semibold tracking-tight text-balance text-foreground">{wrong ?? title}</p>
              {!wrong && <p className="text-balance">{text}</p>}
            </div>
            {own !== null && !wrong && <button type="button" className={`${btn} h-8 px-3 text-xs`} onClick={() => setOwn(null)}>Make it {sayWide(least)}</button>}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <TextField label="Link in the code" example="example.com" value={link} most={2000} type="url" whole onChange={(link) => update((now) => ({ words: { ...now.words, link } }))} />
          {!wrong && less && less.code.size < shown.code.size && (
            <p className="-mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
              <span className="min-w-0 flex-1 basis-48">Its tags for statistics make it larger. Without them {sayWide(printed(less, look, metres))} would do.</span>
              <button type="button" className={`${btn} h-8 px-3 text-xs`} onClick={() => update((now) => ({ words: { ...now.words, link: bare } }))}>Leave them out</button>
            </p>
          )}
          <Row label="Where people scan it"><Chips label="Where people scan it" value={String(metres)} options={PLACES} onChange={(id) => { setMetres(Number(id)); setOwn(null); }} /></Row>
          <Range label="How far away they are" value={stepOf(FAR, metres)} within={[0, FAR.length - 1]} words={sayFar(metres)} onChange={(i) => setMetres(FAR[i])} />
          <Range label="How wide the code is" value={stepOf(WIDE, cm)} within={[0, WIDE.length - 1]} words={sayWide(cm)} onChange={(i) => setOwn(WIDE[i])} />
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs text-muted-foreground [&_dd]:text-right [&_dd]:text-foreground">
            <dt>Squares</dt><dd>{shown.code.size} across, {+((cm / side) * 10).toFixed(1)} mm each</dd>
            <dt>In print</dt><dd>{dots.toLocaleString('en-US')} pixels{dots * 2.54 > cm * 299 && ' at 300 dpi'}</dd>
            <dt>In the camera</dt><dd>{sayPixels(each)} pixels for each square</dd>
          </dl>
        </div>
      </div>
      <Take code={code} password="" px={dots} cm={cm} />
      <p className="text-xs text-muted-foreground">Both files say how wide they are, and Word, Pages and InDesign go by that. Measure the first print all the same. In the picture: the code beside {beside}.</p>
    </div>
  );
}
