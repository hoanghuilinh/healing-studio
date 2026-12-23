'use client';

import { useRef, useState } from 'react';
import { Chips } from '@/components/choices';
import { useEarlyText } from '@/lib/fields';
import { focusRing } from '@/lib/ui';
import { whyFailed } from '@/lib/not-loaded';
import { classesOf, cssOf, imageAsWritten, imagesOf, utilityOf } from './code';
import type { Converted } from './convert-class';
import { agreed, inOrder } from './gradient';
import { Output, Row, card, ring, useMaking } from './maker-parts';

/** Whether a text is classes, in which case somebody wants CSS. */
const isClasses = (text: string) => /(?:^|[\s"'`:])-?bg-(?:gradient|linear|radial|conic|\[)|(?:^|[\s"'`])from-/.test(text) || !/gradient\(/i.test(text);
/** Corners, as Tailwind and as CSS name them. */
const CORNERS: Record<number, [string, string]> = { 45: ['tr', 'top right'], 135: ['br', 'bottom right'], 225: ['bl', 'bottom left'], 315: ['tl', 'top left'] };
const american = (text: string) => text.replaceAll('olour', 'olor').replaceAll('entre', 'enter').replaceAll('grey', 'gray');

/** CSS in, Tailwind out, and the other way round. `first` is what the text it starts with becomes. */
export function ClassConverter({ text: start, first }: { text: string; first: Converted }) {
  const { set, update } = useMaking(), turnRef = useRef(0), fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(start), [made, setMade] = useState({ ...first, of: start }), [problem, setProblem] = useState(''), [colours, setColours] = useState<'exact' | 'names' | null>(null);
  const take = async (value: string) => {
    const turn = ++turnRef.current;
    setText(value);
    setProblem('');
    if (!value.trim()) return;
    try {
      const got = (await import('./convert-class')).converted(value);
      if (turn !== turnRef.current) return;
      if ('problem' in got) return setProblem(got.problem);
      setMade({ ...got, of: value });
      update({ main: got.gradient, use: /bg-clip-text|background-clip:\s*text/.test(value) ? 'text' : 'background' });
    } catch (e) { if (turn === turnRef.current) setProblem(whyFailed(e, 'This could not be read. Reload the page.')); }
  };
  useEarlyText(fieldRef, (value) => void take(value));
  const g = made.gradient, use = set.use === 'text' ? 'text' : 'background', back = isClasses(made.of);
  // Where every color is one of Tailwind, its name is what somebody wants.
  const by = colours ?? (g.stops.every(({ hex }) => made.names[hex]?.how === 'The same') ? 'names' : 'exact'), nameOf = (hex: string) => (by === 'names' ? made.names[hex.toUpperCase()]?.name : undefined);
  const named = (list: string) => list.replace(/\[(#[\da-f]{6})\]/g, (all, hex: string) => nameOf(hex) ?? all), themed = (css: string) => css.replace(/#[\da-f]{6}\b/g, (hex) => (nameOf(hex) ? `var(--color-${nameOf(hex)})` : hex));
  const [short, words] = (made.corner && CORNERS[g.angle]) || [], cornered = (code: string) => (short ? code.replaceAll(`bg-linear-${g.angle}`, `bg-linear-to-${short}`).replaceAll(`(${g.angle}deg`, `(to ${words}`) : code);
  const classes = classesOf(g, use, true), alike = g.blend === 'srgb' || agreed(g), one = `bg-[${cornered(imageAsWritten(g)).replaceAll(', ', ',').replaceAll(' ', '_')}]${use === 'text' ? ' bg-clip-text text-transparent' : ''}`;
  return (
    <div className={card}>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        CSS or Tailwind classes
        <textarea ref={fieldRef} className={`h-28 w-full resize-y rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed font-normal pointer-coarse:text-base ${focusRing}`} spellCheck={false} autoCapitalize="none" autoCorrect="off" autoComplete="off" value={text} aria-describedby="converted-notes" onChange={(e) => void take(e.target.value)} />
      </label>
      <div id="converted-notes" role="status" className="-mt-2 flex flex-col gap-1 text-xs text-muted-foreground empty:hidden">{(problem ? [problem] : made.notes).map((n) => <span key={n}>{american(n)}</span>)}</div>
      <div role="img" aria-label="The gradient that was read" data-gradient className={`h-20 rounded-xl ${ring}`} style={{ background: cornered(imagesOf(g).now) }} />
      <ul className="flex flex-col gap-1.5 text-xs" aria-label="Its colors">
        {inOrder(g.stops).filter((s, i, all) => all.findIndex((x) => x.hex === s.hex) === i).map(({ hex }) => (
          <li key={hex} className="flex items-center gap-2"><span aria-hidden="true" className={`size-4 flex-none rounded-full ${ring}`} style={{ background: hex }} /><span className="font-mono">{hex}</span><span className="text-muted-foreground">{made.names[hex] && `${made.names[hex].how}: ${made.names[hex].name}`}</span></li>
        ))}
      </ul>
      <Row label="Colors in the classes"><Chips label="Colors in the classes" value={by} options={[{ id: 'exact', label: 'Exactly these' }, { id: 'names', label: 'Names of Tailwind' }]} onChange={setColours} /></Row>
      {/* What somebody did not bring comes first. */}
      <Output key={back ? 'css' : 'classes'} start={back ? 'css' : 'classes'} pieces={[
        classes ? { id: 'classes', label: 'Tailwind', code: named(cornered(classes)), wrap: true, note: `Classes of version 4.${alike ? '' : ' Browsers do not blend these colors alike. The CSS looks the same in all of them.'}` } : { id: 'classes', label: 'Tailwind', code: themed(cornered(utilityOf(g, { ...set, use }))), note: 'From, via and to have room for three colors. This one goes into your CSS file, as a class of its own.' },
        { id: 'one', label: 'One class', code: one, wrap: true, note: 'All of it in one class, which works in version 3 as well.' },
        { id: 'css', label: 'CSS', code: cornered(cssOf(g, { ...set, use })) },
      ]} />
    </div>
  );
}
