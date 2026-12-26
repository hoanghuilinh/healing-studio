'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { LazyPopover } from '@/components/lazy-popover';
import { Icon } from '@/components/icon';
import { Check, Chips, CodeBlock, Group, copyText, downloadText, picker } from '@/components/tool-controls';
import { InKit } from '@/components/tool-notes';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { contrast, normaliseHex, randomHex } from '@/engine/color';
import { off } from '@/lib/off';
import { toastWith } from '@/lib/toast-with';
import { useTheme } from '@/lib/theme';
import { useDraft } from '@/state/draft';
import { colourText } from '@/lib/tokens';
import { btn, btnPrimary, focusRing, iconBtn } from '@/lib/ui';
import { barIcon, barWords } from '@/lib/ui-tool';
import { scalePageBySlug } from '@/data/scale-pages';
import { addRecent, loadRecent } from '@/state/recent';
import { ColourInput } from '@/tools/color-converter/colour-input';
import { readColour, toHex, type Colour } from '@/tools/color-converter/convert';
import { paletteLink } from '@/tools/contrast-checker/link';
import { RolesView } from './roles-view';
import { colourCode, paletteOf } from './roles';
import { MAX_SCALES, grade, ratioText } from './scale';
import { DRAFT_KEY, FORMATS, isSettings, loadSettings, scalesOf, type Settings } from './settings';
import { UiPreview, inkOn } from './ui-preview';

/** Colours handed over in the address, from the image palette: #c=3A5BFF-F07C7C. */
function fromLink(): Settings['colours'] | null {
  const m = location.hash.match(/^#c=([0-9a-f-]+)$/i);
  const hexes = m ? m[1].split('-').map(normaliseHex).filter((h): h is string => !!h) : [];
  return hexes.length ? hexes.slice(0, MAX_SCALES).map((hex) => ({ hex })) : null;
}

/** A colour as a scale keeps it. */
const solid = (c: Colour) => toHex({ ...c, a: 1 });
/** A code that ended up in the field for the name: #FF5500 or rgb(255 85 0), but not "tomato". */
const codeIn = (text: string) => (/^#[0-9a-f]{6}$|^[a-z]+\(.+\)$/i.test(text.trim()) ? readColour(text) : null);

/** The code of a colour, in any notation. What was typed stays for as long as it comes to the code that is kept. */
function CodeField({ label, hex, onHex, onDone }: { label: string; hex: string; onHex: (hex: string) => void; onDone: (hex: string) => void }) {
  const [typed, setTyped] = useState<Colour | null>(null);
  return <ColourInput label={label} value={typed && solid(typed) === hex ? typed : readColour(hex)!} pick={false} onColour={(c) => { setTyped(c); onHex(solid(c)); }} onDone={(c) => onDone(solid(c))} />;
}

type Ground = 'white' | 'black' | '50' | '950';
const GROUNDS: { id: Ground; label: string }[] = [{ id: 'white', label: 'White' }, { id: 'black', label: 'Black' }, { id: '50', label: 'Step 50' }, { id: '950', label: 'Step 950' }];

export function ColorScaleTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet, hist] = useDraft<Settings>(DRAFT_KEY, () => {
    const saved = loadSettings();
    // An example page opens the tool with ?template=<slug>&look=<n>: its colour, in the format last used.
    const q = new URLSearchParams(location.search), page = scalePageBySlug(q.get('template'));
    if (page) return { ...saved, colours: (page.looks[Number(q.get('look'))] ?? page.looks[0]).set.colours };
    const linked = fromLink();
    return linked ? { ...saved, colours: linked } : saved;
  }, isSettings, true);
  useEffect(() => { if (location.search) history.replaceState(null, '', location.pathname); }, []);
  const [picked, setPicked] = useState(0);
  const [view, setView] = useState<'scales' | 'roles' | 'ui'>('scales');
  const [ground, setGround] = useState<Ground>('white');
  const [editing, setEditing] = useState<number | null>(null); // whose picker is open
  const [recent, setRecent] = useState<string[]>(loadRecent);

  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));
  useEffect(() => { if (location.hash) history.replaceState(null, '', location.pathname); }, []);

  const setColour = (i: number, patch: Partial<Settings['colours'][number]>) => update({ colours: set.colours.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  const scales = useMemo(() => scalesOf(set), [set]);
  const palette = useMemo(() => paletteOf(set), [set]);
  const current = scales[Math.min(picked, scales.length - 1)];

  const format = FORMATS.find((f) => f.id === set.format)!;
  const code = useMemo(() => colourCode(set, set.format), [set]);

  const download = () => {
    downloadText(code, `color-scales.${format.file}`, format.mime);
    toast(`Downloaded ${set.roles && set.format !== 'svg' ? 'scales and roles' : `${scales.length} ${scales.length === 1 ? 'scale' : 'scales'}`} as ${format.label}`);
  };

  const addColour = () => {
    setPicked(set.colours.length);
    update({ colours: [...set.colours, { hex: randomHex() }] });
  };
  const addButton = (short: boolean) => (
    <button className={short ? barWords : `${btn} self-start`} onClick={addColour} {...off(set.colours.length >= MAX_SCALES)}><Icon name="plus" /><span>{short ? 'Add' : 'Add color'}</span></button>
  );
  const copyButton = (
    <button className={barIcon} onClick={() => copyText(code, `${format.label} copied`)} aria-label={`Copy ${format.label}`} title={`Copy ${format.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={download}><Icon name="download" />Download</button>;

  const coloursPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Colors</h2>
      <ul className="flex flex-col gap-4" aria-label="Your colors">
        {set.colours.map((c, i) => (
          <li key={i} className="flex items-start gap-2">
            <LazyPopover
              bring={picker} open={editing === i} onOpenChange={(o) => { setEditing(o ? i : null); if (!o) setRecent((r) => addRecent(r, c.hex)); }}
              trigger={{ className: `size-11 flex-none rounded-xl shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] ${focusRing}`, style: { background: c.hex }, 'aria-label': `Change ${scales[i].name}, ${c.hex}`, title: 'Change color' }}
              side="bottom" align="start" className="w-auto rounded-2xl p-3.5" aria-label="Edit color"
            >
              {({ ColorPicker }) => <ColorPicker name={scales[i].name} hex={c.hex} recent={recent} onChange={(hex) => { setPicked(i); setColour(i, { hex }); }} />}
            </LazyPopover>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <CodeField label={`Code of color ${i + 1}, in any format`} hex={c.hex} onHex={(hex) => { setPicked(i); setColour(i, { hex }); }} onDone={(hex) => setRecent((r) => addRecent(r, hex))} />
              <label className="flex h-9 items-center gap-3 rounded-full bg-muted px-4 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
                <span className="flex-none text-xs text-muted-foreground">Name<span className="sr-only"> of color {i + 1}</span></span>
                <input className="w-full min-w-0 bg-transparent outline-none placeholder:text-foreground" value={c.name ?? ''} placeholder={scales[i].name} maxLength={24} spellCheck={false}
                  onChange={(e) => { const code = codeIn(e.target.value); setColour(i, code ? { hex: solid(code), name: undefined } : { name: e.target.value || undefined }); }} />
              </label>
            </div>
            {set.colours.length > 1 && (
              <button className={`${iconBtn} mt-1`} aria-label={`Remove ${scales[i].name}`} title="Remove" onClick={() => {
                const before = set.colours;
                setPicked(0);
                update({ colours: before.filter((_, j) => j !== i) });
                toastWith('Color removed', 'Undo', () => update({ colours: before }));
              }}><Icon name="xmark" /></button>
            )}
          </li>
        ))}
      </ul>
      {addButton(false)}
      <Check checked={set.keep} onChange={(keep) => update({ keep })} title="Keep my color">Your exact color takes the step nearest to it. Off: every step meets its ratio.</Check>
      <Check checked={set.grey} onChange={(grey) => update({ grey })} title="Matching gray">A neutral scale with a hint of the first color.</Check>
      <Check checked={!!set.roles} onChange={(roles) => update({ roles })} title="Export roles">Adds names such as page, ink and primary, for light and dark, and four status colors.</Check>
    </div>
  );

  const under = ground === 'white' ? '#FFFFFF' : ground === 'black' ? '#000000' : current.shades[ground === '50' ? 0 : 10].hex;
  const contrastPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Contrast</h2>
      <Group title="Scale"><Chips label="Scale" value={current.name} options={scales.map((s) => ({ id: s.name, label: s.name }))} onChange={(n) => setPicked(scales.findIndex((s) => s.name === n))} /></Group>
      <Group title="Text on"><Chips label="Text on" value={ground} options={GROUNDS} onChange={setGround} /></Group>
      <table className="w-full text-sm">
        <caption className="sr-only">Contrast of each step of {current.name} as text</caption>
        <thead className="sr-only"><tr><th scope="col">Step</th><th scope="col">Sample</th><th scope="col">Ratio</th><th scope="col">Good for</th></tr></thead>
        <tbody>
          {current.shades.map((s) => {
            const r = contrast(s.hex, under), g = grade(r);
            return (
              <tr key={s.step}>
                <th scope="row" className="py-1 pr-2 text-left font-medium tabular-nums">{s.step}</th>
                {/* The sample shows the colours as they are, passing or not; the ratio beside it says which. */}
                <td className="py-1 pr-3"><span aria-hidden="true" className="block size-7 rounded-md shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]" style={{ background: `radial-gradient(circle, ${s.hex} 38%, ${under} 42%)` }} /></td>
                <td className="py-1 pr-2 tabular-nums">{ratioText(r)}</td>
                <td className={`py-1 text-right text-xs ${g.pass ? 'font-medium' : 'text-muted-foreground'}`}>{g.label}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">WCAG 2: text needs 4.5:1 (AA) or 7:1 (AAA). Large text and icons need 3:1.</p>
      <a className={`${btn} self-start`} href={paletteLink([{ name: 'White', hex: '#FFFFFF' }, ...current.shades.map((s) => ({ name: String(s.step), hex: s.hex }))])}><Icon name="check" />Check every pair</a>
      <p className="text-xs text-muted-foreground">Which steps can carry text on which others, by WCAG 2 or APCA.</p>
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={set.format} onChange={(f) => update({ format: f })} options={FORMATS} />
        <p className="text-xs text-muted-foreground">{format.note}</p>
      </Group>
      {(set.format === 'css' || set.format === 'tailwind' || set.format === 'guide') && (
        <Group title="Color values">
          <Chips label="Color values" value={set.notation} onChange={(notation) => update({ notation })} options={[{ id: 'hex', label: 'Hex' }, { id: 'oklch', label: 'OKLCH' }]} />
        </Group>
      )}
      <CodeBlock label={format.label} code={code} />
      <InKit part="colour" what="these colors" rest="type, shadows and motion" />
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Color scales" history={hist} theme={<ThemeButton theme={theme} onTheme={setTheme} />}>
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Chips label="View" value={view} onChange={setView} options={[{ id: 'scales', label: 'Scales' }, { id: 'roles', label: 'Roles' }, { id: 'ui', label: 'In an interface' }]} />
              {view === 'ui' && scales.length > 1 && <Chips label="Main color" value={current.name} options={scales.map((s) => ({ id: s.name, label: s.name }))} onChange={(n) => setPicked(scales.findIndex((s) => s.name === n))} />}
            </div>
            {view === 'roles' ? <RolesView palette={palette} /> : view === 'ui' ? <UiPreview scales={scales} current={current} hasGrey={set.grey} /> : <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:gap-4">
              {scales.map((s, i) => (
                <div key={s.name} role="group" aria-label={`${s.name} scale`} className="flex min-h-14 max-h-32 flex-1 flex-col gap-1.5">
                  <p className="flex items-baseline gap-2 text-sm">
                    <strong className="font-semibold">{s.name}</strong>
                    {s.shades.some((x) => x.own) && <span className="text-xs text-muted-foreground">your color is {s.shades.find((x) => x.own)!.step}</span>}
                  </p>
                  <div className="grid min-h-0 flex-1 grid-cols-11 overflow-hidden rounded-lg">
                    {s.shades.map((x) => (
                      <button key={x.step} className="flex min-w-0 flex-col items-center justify-end gap-0.5 pb-1.5 text-[length:min(0.6875rem,max(11px,3vw))] font-medium focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current sm:text-xs"
                        style={{ background: x.hex, color: inkOn(x.hex) }} title={`Copy ${colourText(x.hex, set.notation)}`}
                        onClick={() => { setPicked(i); copyText(colourText(x.hex, set.notation), `${s.name} ${x.step} copied: ${colourText(x.hex, set.notation)}`); }}>
                        <span className="sr-only">Copy {s.name}</span>
                        <span className={x.own ? 'underline decoration-2 underline-offset-2' : ''}>{x.step}</span>
                        <span translate="no" className="text-[0.625rem] font-normal max-xl:sr-only">{x.hex.slice(1)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>}
          </>
        }
        left={{ id: 'colours', label: 'Colors', node: coloursPanel }}
        right={[
          { id: 'contrast', label: 'Contrast', node: contrastPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{addButton(true)}<div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} />
    </div>
  );
}
