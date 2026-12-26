'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { ColourField, Group, copyText } from '@/components/tool-controls';
import { ShareButton } from '@/components/share-button';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { randomHex } from '@/engine/color';
import { patternPageBySlug } from '@/data/pattern-pages';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { readStored, toolKey } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { oneOf, useChosen } from '@/state/chosen';
import { useDraft } from '@/state/draft';
import { useHidden } from '@/state/hidden';
import { btn, btnPrimary, checkbox, chip, focusRing } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { canvasBlob, saveBlob } from '@/lib/save';
import { PATTERNS, SIZE_MAX, SIZE_MIN, defaultPattern, fillCanvas, isPattern, patternById, tileCanvas, tileFile, tileUrl, type PatternSettings } from './pattern';

const DRAFT_KEY = toolKey('pattern', 'draft');
const KINDS = [{ id: 'pattern', label: 'Patterns' }, { id: 'texture', label: 'Textures' }] as const;
type Output = 'svg' | 'tile' | 'full-hd' | '4k';
const OUTPUTS: { id: Output; label: string; note: string }[] = [
  { id: 'svg', label: 'SVG tile', note: 'One repeat as a vector, for Figma, Illustrator or CSS.' },
  { id: 'tile', label: 'PNG tile', note: 'One repeat as a picture, four times its size on screen.' },
  { id: 'full-hd', label: '1920×1080', note: 'A whole picture covered in the pattern.' },
  { id: '4k', label: '3840×2160', note: 'A whole picture covered in the pattern, sharp on large screens.' },
];
const CHECKER = { backgroundImage: 'conic-gradient(rgb(127 127 127 / 0.18) 25%, transparent 0 50%, rgb(127 127 127 / 0.18) 0 75%, transparent 0)', backgroundSize: '20px 20px' };

export function PatternTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<PatternSettings>(DRAFT_KEY, () => {
    // A pattern page opens the tool with ?template=<slug>&look=<n>: that pattern, in those colours.
    const q = new URLSearchParams(location.search), page = patternPageBySlug(q.get('template'));
    if (!page) return readStored(DRAFT_KEY, isPattern) ?? defaultPattern();
    const [ink, ground] = page.looks[Number(q.get('look'))] ?? page.looks[0], { size, weight } = patternById(page.id);
    return { id: page.id, ink, ground, clear: false, size, weight, seed: 1 };
  }, isPattern, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [output, setOutput] = useChosen(toolKey('pattern', 'format'), oneOf(OUTPUTS), 'svg');
  const [busy, setBusy] = useState(false);
  const def = patternById(set.id);
  const texture = def.kind === 'texture';
  // Textures are made of dots: there is no vector to give.
  const outputs = texture ? OUTPUTS.filter((o) => o.id !== 'svg') : OUTPUTS;
  const out = outputs.find((o) => o.id === output) ?? outputs[0];

  const update = (patch: Partial<PatternSettings>) => setSet((s) => ({ ...s, ...patch }));

  const hidden = useHidden(), tile = useMemo(() => tileUrl(set, hidden), [set, hidden]);
  const css = texture
    ? `background: url("${set.id}-tile.png") 0 0 / ${tile.w}px ${tile.h}px;`
    : `background: url("${tile.url}") 0 0 / ${tile.w}px ${tile.h}px;`;
  // Ink on ground, in the colours chosen, at a size that suits a small picture.
  const thumbs = useMemo(() => PATTERNS.map((p) => tileUrl({ ...set, id: p.id, size: p.kind === 'texture' ? 160 : p.id === 'confetti' ? 90 : Math.min(28, p.size), weight: p.weight, clear: false, seed: 1 }, hidden)),
    // Only the colours change the thumbnails.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [set.ink, set.ground, hidden]);

  const makeFile = async () => {
    if (out.id === 'svg') return { blob: new Blob([tileFile(set)], { type: 'image/svg+xml' }), name: `${set.id}-tile.svg` };
    const c = out.id === 'tile' ? await tileCanvas(set, 4) : out.id === '4k' ? await fillCanvas(set, 3840, 2160, 2) : await fillCanvas(set, 1920, 1080, 1);
    return { blob: await canvasBlob(c), name: out.id === 'tile' ? `${set.id}-tile.png` : `${set.id}-${c.width}x${c.height}.png` };
  };
  const download = async () => {
    setBusy(true);
    try {
      const { blob, name } = await makeFile();
      saveBlob(blob, name);
      toast(`${def.name} downloaded, ${out.label}`);
    } catch (e) {
      toast(whyFailed(e, 'Export failed. Try another browser.'));
    } finally {
      setBusy(false);
    }
  };
  const copyCss = () => copyText(css, texture ? 'CSS copied. It needs the PNG tile beside it.' : 'CSS copied, pattern included');
  const shuffle = () => {
    const p = PATTERNS[(PATTERNS.indexOf(def) + 1 + Math.floor(Math.random() * (PATTERNS.length - 1))) % PATTERNS.length];
    update({ id: p.id, size: p.size, weight: p.weight, ink: randomHex(), seed: Math.floor(Math.random() * 1e6) });
  };

  const shuffleButton = <button className={barWords} onClick={shuffle}><Icon name="shuffle" /><span>Shuffle</span></button>;
  const cssButton = <button className={barIcon} onClick={copyCss} aria-label="Copy CSS" title="Copy CSS"><Icon name="copy" /><span className="max-sm:sr-only">Copy CSS</span></button>;
  const shareButton = <ShareButton label="Share pattern" disabled={busy} make={async () => [await makeFile()]} />;
  const downloadButton = <button className={btnPrimary} onClick={download} {...off(busy)}><Icon name="download" />{busy ? 'Working…' : 'Download'}</button>;

  const listPanel = (
    <div className="flex flex-col gap-5">
      {KINDS.map((k) => (
        <div key={k.id} className="flex flex-col gap-3">
          <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">{k.label}</h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:max-lg:grid-cols-4 side:grid-cols-3">
            {PATTERNS.map((p, i) => p.kind === k.id && (
              <li key={p.id}>
                <button className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={set.id === p.id} onClick={() => update({ id: p.id, size: p.size, weight: p.weight })}>
                  <span className={`aspect-video w-full rounded-lg ${set.id === p.id ? 'outline-2 outline-offset-2 outline-foreground' : 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]'}`}
                    style={{ backgroundImage: `url("${thumbs[i].url}")`, backgroundSize: `${thumbs[i].w}px ${thumbs[i].h}px` }} />
                  <span className="truncate text-xs">{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  const lookPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Look</h2>
      <div className="flex flex-col gap-2">
        <ColourField label={texture ? 'Texture' : 'Pattern'} hex={set.ink} onChange={(ink) => update({ ink })} />
        <ColourField label="Background" hex={set.ground} onChange={(ground) => update({ ground })} disabled={set.clear} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={() => update({ ink: set.ground, ground: set.ink })} {...off(set.clear)}>Swap colors</button>
        {def.random && <button className={btn} onClick={() => update({ seed: (set.seed * 7 + 13) % 1_000_000 })}><Icon name="shuffle" />New arrangement</button>}
      </div>
      <label className="flex items-center gap-2.5 text-[0.8125rem]">
        <input type="checkbox" className={checkbox} checked={set.clear} onChange={(e) => update({ clear: e.target.checked })} />
        No background, to lay over something else
      </label>
      <Slider steps={SIZE_MAX - SIZE_MIN} label="Size" value={(set.size - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)} defaultValue={(def.size - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)} onChange={(v) => update({ size: Math.round(SIZE_MIN + v * (SIZE_MAX - SIZE_MIN)) })} />
      <Slider label={texture ? 'Strength' : 'Weight'} value={set.weight} defaultValue={def.weight} onChange={(weight) => update({ weight })} />
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Download as">
        {outputs.map((o) => <button key={o.id} className={chip(out.id === o.id)} aria-pressed={out.id === o.id} onClick={() => setOutput(o.id)}>{o.label}</button>)}
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">{texture && out.id === 'tile' ? 'One repeat as a 256×256 picture.' : out.note}</p>
      <pre translate="no" tabIndex={0} role="region" aria-label="CSS code" className={`max-h-40 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap ${focusRing}`}>{css}</pre>
      {texture && <p className="-mt-1 text-xs text-muted-foreground">Put the PNG tile beside your CSS file.</p>}
      <Group title="Use it behind">
        <div className="flex flex-wrap gap-2">
          {/* Plain links: the tool there reads this pattern as it opens. */}
          {[['Screenshot', 'screenshot'], ['Wallpapers', 'wallpaper'], ['App icon', 'app-icon']].map(([label, slug]) => <a key={slug} className={btn} href={`/tools/${slug}?bg=pattern`}>{label}</a>)}
        </div>
      </Group>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Patterns" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{shuffleButton}{shareButton}{cssButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <p className="flex items-baseline gap-2 max-lg:order-last">
              <strong className="text-base font-semibold tracking-tight lg:text-lg">{def.name}</strong>
              <span className="text-[0.8125rem] text-muted-foreground tabular-nums">repeats every {tile.w}×{tile.h}</span>
            </p>
            <div className="min-h-0 flex-1 overflow-hidden rounded-2xl" style={set.clear ? CHECKER : undefined}>
              <div role="img" aria-label={`${def.name} ${def.kind}`} className="h-full w-full" style={{ backgroundImage: `url("${tile.url}")`, backgroundSize: `${tile.w}px ${tile.h}px` }} />
            </div>
          </>
        }
        left={{ id: 'patterns', label: 'Patterns', node: listPanel }}
        right={[
          { id: 'look', label: 'Look', node: lookPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{shuffleButton}<div className="flex-1" />{shareButton}{cssButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
