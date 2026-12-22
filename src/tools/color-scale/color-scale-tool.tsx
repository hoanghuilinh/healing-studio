'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ColorPicker } from '@/components/color-picker';
import { Icon } from '@/components/icon';
import { ThemeButton, ToolHeader, ToolLayout } from '@/components/tool-shell';
import { contrast, normaliseHex, randomHex } from '@/engine/color';
import { hueWord } from '@/lib/colour-names';
import { readStored, toolKey, writeStored } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { FORMATS as ALL_FORMATS, colourText, slug, toCode, tokenOf, type Format, type Notation } from '@/lib/tokens';
import { btn, btnPrimary, chip, focusRing, iconBtn } from '@/lib/ui';
import { addRecent, loadRecent } from '@/state/recent';
import { MAX_SCALES, STEPS, grade, greyFor, makeScale, ratioText, type Shade } from './scale';

const DRAFT_KEY = toolKey('color-scale', 'draft');
const FORMATS = ALL_FORMATS.filter((f) => f.id !== 'png');

interface Settings {
  /** Each colour, with the person's own name for it if they gave one. */
  colours: { hex: string; name?: string }[];
  grey: boolean;
  keep: boolean;
  format: Exclude<Format, 'png'>;
  notation: Notation;
}
const DEFAULTS: Settings = { colours: [{ hex: '#3A5BFF' }, { hex: '#F07C7C' }], grey: true, keep: true, format: 'css', notation: 'hex' };
function isSettings(v: unknown): v is Settings {
  if (typeof v !== 'object' || !v) return false;
  const s = v as Record<string, unknown>;
  return Array.isArray(s.colours) && s.colours.length > 0 && s.colours.length <= MAX_SCALES
    && s.colours.every((c) => c && typeof c === 'object' && /^#[0-9A-F]{6}$/.test(String(c.hex)) && (c.name === undefined || typeof c.name === 'string'))
    && typeof s.grey === 'boolean' && typeof s.keep === 'boolean' && FORMATS.some((f) => f.id === s.format) && (s.notation === 'hex' || s.notation === 'oklch');
}

/** Colours handed over in the address, from the image palette: #c=3A5BFF-F07C7C. */
function fromLink(): Settings['colours'] | null {
  const m = location.hash.match(/^#c=([0-9a-f-]+)$/i);
  const hexes = m ? m[1].split('-').map(normaliseHex).filter((h): h is string => !!h) : [];
  return hexes.length ? hexes.slice(0, MAX_SCALES).map((hex) => ({ hex })) : null;
}

type Ground = 'white' | 'black' | '50' | '950';
const GROUNDS: { id: Ground; label: string }[] = [{ id: 'white', label: 'White' }, { id: 'black', label: 'Black' }, { id: '50', label: 'Step 50' }, { id: '950', label: 'Step 950' }];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[13px] text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} className={chip(value === o.id)} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

function Check({ checked, onChange, title, children }: { checked: boolean; onChange: (v: boolean) => void; title: string; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
      <input type="checkbox" className="mt-0.5 accent-foreground" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{children}</span>
      </span>
    </label>
  );
}

/** White where it passes 4.5:1, else black, which then always does. */
const inkOn = (hex: string) => (contrast(hex, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#000000');

interface Scale { name: string; shades: Shade[] }

/** The scale at work: the pairs of steps an interface uses most. */
function InUse({ scale }: { scale: Scale }) {
  const at = (step: number) => scale.shades.find((s) => s.step === step)!.hex;
  const card = 'flex min-w-0 flex-1 flex-col items-start gap-2 rounded-xl p-4';
  return (
    <div className="flex flex-none gap-3 max-lg:hidden" role="img" aria-label={`Sample cards in ${scale.name}, light and dark`}>
      <div className={card} style={{ background: at(50), color: at(900) }}>
        <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: at(100), color: at(700) }}>700 on 100</span>
        <span className="text-sm font-semibold">Text in 900 on 50</span>
        <span className="rounded-full px-3 py-1.5 text-xs font-semibold text-white" style={{ background: at(600) }}>White on 600</span>
      </div>
      <div className={card} style={{ background: at(950), color: at(100) }}>
        <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: at(800), color: at(100) }}>100 on 800</span>
        <span className="text-sm font-semibold">Text in 100 on 950</span>
        <span className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: at(300), color: at(950) }}>950 on 300</span>
      </div>
    </div>
  );
}

export function ColorScaleTool() {
  const [theme, setTheme] = useTheme();
  const [set, setSet] = useState<Settings>(() => {
    const saved = readStored(DRAFT_KEY, isSettings) ?? DEFAULTS;
    const linked = fromLink();
    return linked ? { ...saved, colours: linked } : saved;
  });
  const [picked, setPicked] = useState(0);
  const [ground, setGround] = useState<Ground>('white');
  const [recent, setRecent] = useState<string[]>(loadRecent);

  const update = (patch: Partial<Settings>) => setSet((s) => ({ ...s, ...patch }));
  useEffect(() => { writeStored(DRAFT_KEY, set); }, [set]);
  useEffect(() => { if (location.hash) history.replaceState(null, '', location.pathname); }, []);

  const setColour = (i: number, patch: Partial<Settings['colours'][number]>) => update({ colours: set.colours.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  const scales = useMemo<Scale[]>(() => {
    // Names become tokens, so each is a slug and none repeats.
    const seen = new Set<string>();
    const unique = (name: string) => {
      let free = name;
      for (let n = 2; seen.has(free); n++) free = `${name}-${n}`;
      seen.add(free);
      return free;
    };
    const out = set.colours.map((c) => ({
      name: unique(slug(c.name ?? '').replace(/^-|-$/g, '') || hueWord(c.hex)),
      shades: makeScale(c.hex, set.keep),
    }));
    return set.grey ? [...out, { name: unique('neutral'), shades: makeScale(greyFor(set.colours[0].hex), false) }] : out;
  }, [set.colours, set.grey, set.keep]);
  const current = scales[Math.min(picked, scales.length - 1)];

  const format = FORMATS.find((f) => f.id === set.format)!;
  const code = useMemo(() => {
    if (set.format === 'tokens') {
      return `${JSON.stringify(Object.fromEntries(scales.map((s) => [s.name, { $type: 'color', ...Object.fromEntries(s.shades.map((x) => [x.step, tokenOf(x.hex)])) }])), null, 2)}\n`;
    }
    return toCode(scales.flatMap((s) => s.shades.map((x) => ({ name: `${s.name}-${x.step}`, hex: x.hex }))), set.format, set.notation, STEPS.length);
  }, [scales, set.format, set.notation]);

  const copyText = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      toast('Copy failed. Your browser blocked the clipboard.');
    }
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code], { type: format.mime }));
    a.download = `colour-scales.${format.file}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Downloaded ${scales.length} ${scales.length === 1 ? 'scale' : 'scales'} as ${format.label}`);
  };

  const addColour = () => {
    setPicked(set.colours.length);
    update({ colours: [...set.colours, { hex: randomHex() }] });
  };
  const addButton = (short: boolean) => (
    <button className={`${btn} self-start whitespace-nowrap`} onClick={addColour} disabled={set.colours.length >= MAX_SCALES}><Icon name="plus" />{short ? 'Add' : 'Add colour'}</button>
  );
  const copyButton = (
    <button className={`${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0`} onClick={() => copyText(code, `${format.label} copied`)} aria-label={`Copy ${format.label}`} title={`Copy ${format.label}`}>
      <Icon name="copy" /><span className="max-sm:sr-only">Copy</span>
    </button>
  );
  const downloadButton = <button className={btnPrimary} onClick={download}><Icon name="download" />Download</button>;

  const coloursPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Colours</h2>
      <ul className="flex flex-col gap-2" aria-label="Your colours">
        {set.colours.map((c, i) => (
          <li key={i} className="flex items-center gap-2">
            <Popover onOpenChange={(open) => { if (!open) setRecent((r) => addRecent(r, c.hex)); }}>
              <PopoverTrigger className={`size-9 flex-none rounded-lg shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] ${focusRing}`} style={{ background: c.hex }} aria-label={`Change ${scales[i].name}, ${c.hex}`} title="Change colour" />
              <PopoverContent side="bottom" align="start" className="w-auto rounded-2xl p-3.5" aria-label="Edit colour">
                <ColorPicker name={scales[i].name} hex={c.hex} recent={recent} onChange={(hex) => { setPicked(i); setColour(i, { hex }); }} />
              </PopoverContent>
            </Popover>
            <label className="flex h-9 min-w-0 flex-1 items-center rounded-full bg-muted px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
              <span className="sr-only">Name of colour {i + 1}</span>
              <input className="w-full min-w-0 bg-transparent outline-none placeholder:text-foreground" value={c.name ?? ''} placeholder={scales[i].name} maxLength={24} spellCheck={false}
                onChange={(e) => setColour(i, { name: e.target.value || undefined })} />
            </label>
            {set.colours.length > 1 && (
              <button className={iconBtn} aria-label={`Remove ${scales[i].name}`} title="Remove" onClick={() => {
                const before = set.colours;
                setPicked(0);
                update({ colours: before.filter((_, j) => j !== i) });
                toast('Colour removed', { action: { label: 'Undo', onClick: () => update({ colours: before }) } });
              }}><Icon name="xmark" /></button>
            )}
          </li>
        ))}
      </ul>
      {addButton(false)}
      <Check checked={set.keep} onChange={(keep) => update({ keep })} title="Keep my colour">Your exact colour takes the step nearest to it. Off: every step meets its ratio.</Check>
      <Check checked={set.grey} onChange={(grey) => update({ grey })} title="Matching grey">A neutral scale with a hint of the first colour.</Check>
    </div>
  );

  const under = ground === 'white' ? '#FFFFFF' : ground === 'black' ? '#000000' : current.shades[ground === '50' ? 0 : 10].hex;
  const contrastPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Contrast</h2>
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
    </div>
  );

  const exportPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-[13px] font-semibold tracking-[0.02em]">Export</h2>
      <Group title="Format">
        <Chips label="Format" value={set.format} onChange={(f) => update({ format: f as Settings['format'] })} options={FORMATS} />
        <p className="text-xs text-muted-foreground">{format.note}</p>
      </Group>
      {(set.format === 'css' || set.format === 'tailwind') && (
        <Group title="Colour values">
          <Chips label="Colour values" value={set.notation} onChange={(notation) => update({ notation })} options={[{ id: 'hex', label: 'Hex' }, { id: 'oklch', label: 'OKLCH' }]} />
        </Group>
      )}
      <pre tabIndex={0} role="region" aria-label={`${format.label} code`} className={`max-h-64 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed ${focusRing}`}>{code}</pre>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <ToolHeader name="Colour scales">
        <ThemeButton theme={theme} onTheme={setTheme} />
        <div className="flex gap-2 max-lg:hidden">{copyButton}{downloadButton}</div>
      </ToolHeader>
      <ToolLayout
        canvas={
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:gap-4">
              {scales.map((s, i) => (
                <div key={s.name} role="group" aria-label={`${s.name} scale`} className="flex min-h-14 max-h-32 flex-1 flex-col gap-1.5">
                  <p className="flex items-baseline gap-2 text-sm">
                    <strong className="font-semibold">{s.name}</strong>
                    {s.shades.some((x) => x.own) && <span className="text-xs text-muted-foreground">your colour is {s.shades.find((x) => x.own)!.step}</span>}
                  </p>
                  <div className="grid min-h-0 flex-1 grid-cols-11 overflow-hidden rounded-lg">
                    {s.shades.map((x) => (
                      <button key={x.step} className="flex min-w-0 flex-col items-center justify-end gap-0.5 pb-1.5 text-[11px] font-medium focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current sm:text-xs"
                        style={{ background: x.hex, color: inkOn(x.hex) }} title={`Copy ${colourText(x.hex, set.notation)}`}
                        onClick={() => { setPicked(i); copyText(colourText(x.hex, set.notation), `${s.name} ${x.step} copied: ${colourText(x.hex, set.notation)}`); }}>
                        <span className="sr-only">Copy {s.name}</span>
                        <span className={x.own ? 'underline decoration-2 underline-offset-2' : ''}>{x.step}</span>
                        <span className="text-[10px] font-normal max-xl:sr-only">{x.hex.slice(1)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <InUse scale={current} />
          </>
        }
        left={{ id: 'colours', label: 'Colours', node: coloursPanel }}
        right={[
          { id: 'contrast', label: 'Contrast', node: contrastPanel },
          { id: 'export', label: 'Export', node: exportPanel },
        ]}
        actions={<>{addButton(true)}<div className="flex-1" />{copyButton}{downloadButton}</>}
      />
      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
