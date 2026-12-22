import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/icon';
import { Chips, downloadText } from '@/components/tool-controls';
import { whyFailed } from '@/lib/not-loaded';
import { canvasBlob } from '@/lib/save';
import { canvasFamily } from '@/lib/text';
import { btn } from '@/lib/ui';
import type { Tone } from './picture';
import { FONTS, familyOf, fontOf, type Kind, type Settings } from './settings';

const TONES: { id: Tone; label: string }[] = [{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }];
type Families = Record<Kind, string>;
export const NOT_DRAWN = 'The picture could not be drawn.', SVG_FILE = 'type-scale.svg';

/** What a reader of the picture would call a font. */
const calledOf = (set: Settings, kind: Kind) => {
  const { id, name } = fontOf(set, kind);
  return id === 'inter' ? 'Inter' : id === 'own' && name ? name : `System ${id === 'system' || id === 'own' ? 'font' : id}`;
};

/** Draws the scale as a picture. What draws it comes when it is first asked for. */
export async function makePicture(set: Settings, families: Families, tone: Tone) {
  const { pictureOf } = await import('./picture');
  // The page has its own Inter under another name, which a canvas has to be told.
  const plain = canvasFamily(), shown = (kind: Kind) => (families[kind] === FONTS[0].show ? plain : families[kind]);
  const text = calledOf(set, 'text'), heading = calledOf(set, 'heading');
  return pictureOf({ ...set, about: text === heading ? text : `${heading} for headings, ${text} for text` },
    { shown: { text: shown('text'), heading: shown('heading') }, named: { text: familyOf(set, 'text'), heading: familyOf(set, 'heading') }, label: plain }, tone);
}

/** Under Export: the picture as it will be saved. */
export function PicturePanel({ set, families: { text, heading }, tone, onTone }: { set: Settings; families: Families; tone: Tone; onTone: (tone: Tone) => void }) {
  const [shown, setShown] = useState<{ url: string; w: number; h: number } | null>(null), [failed, setFailed] = useState(''), late = useDeferredValue(set);
  const make = useCallback(() => makePicture(late, { text, heading }, tone), [late, text, heading, tone]);
  useEffect(() => {
    let live = true;
    const draw = async () => {
      const { canvas } = await make();
      if (!live) return;
      const url = URL.createObjectURL(await canvasBlob(canvas)), next = new Image();
      next.src = url;
      await next.decode().catch(() => undefined); // it then takes the place of the last one without a blank moment
      if (live) { setShown({ url, w: canvas.width, h: canvas.height }); setFailed(''); } else URL.revokeObjectURL(url);
    };
    draw().catch((e) => { if (live) setFailed(whyFailed(e, NOT_DRAWN)); });
    return () => { live = false; };
  }, [make]);
  useEffect(() => () => { if (shown) URL.revokeObjectURL(shown.url); }, [shown]);

  const saveSvg = async () => {
    try {
      downloadText((await make()).svg, SVG_FILE, 'image/svg+xml');
      toast(`Downloaded ${SVG_FILE}`);
    } catch (e) {
      toast(whyFailed(e, NOT_DRAWN));
    }
  };
  return (
    <>
      <Chips label="Colours of the picture" value={tone} options={TONES} onChange={onTone} />
      {failed ? <p role="alert" className="text-xs">{failed}</p>
        /* A picture, not a canvas: it can be saved by holding it, and it is smooth at this size. */
        : <img src={shown?.url} width={shown?.w ?? 1600} height={shown?.h ?? 1200} alt={shown ? 'The scale as a picture: every size with its name and your words' : ''} className="h-auto w-full rounded-lg shadow-[0_0_0_1px_var(--border)]" />}
      <button className={`${btn} self-start`} onClick={saveSvg}><Icon name="download" />{SVG_FILE}</button>
      <p className="text-xs text-muted-foreground">In the SVG, text stays text: you can still change it in a drawing program that has the font.</p>
    </>
  );
}
