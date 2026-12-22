import { Icon } from '@/components/icon';
import { contrast } from '@/engine/color';
import { focusRing } from '@/lib/ui';
import { ratioText, type Shade, type Step } from './scale';

export interface Scale { name: string; shades: Shade[] }

/** White where it passes 4.5:1, else black, which then always does. */
export const inkOn = (hex: string) => (contrast(hex, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#000000');

/** What each part of an interface takes from the scales, in light and in dark. */
function rolesOf(main: Scale, grey: Scale, dark: boolean) {
  const m = (s: Step) => main.shades.find((x) => x.step === s)!.hex, g = (s: Step) => grey.shades.find((x) => x.step === s)!.hex;
  return dark
    ? { page: g(950), card: g(900), line: g(700), text: g(50), quiet: g(300), solid: m(400), onSolid: '#000000', soft: m(900), onSoft: m(100), link: m(300), track: g(700) }
    : { page: g(50), card: '#FFFFFF', line: g(200), text: g(900), quiet: g(600), solid: m(600), onSolid: '#FFFFFF', soft: m(100), onSoft: m(700), link: m(700), track: g(200) };
}
type Roles = ReturnType<typeof rolesOf>;

/** Every text and background that meet in the sample. */
const pairsOf = (r: Roles): { what: string; ratio: number }[] => [
  { what: 'text on the page', ratio: contrast(r.text, r.page) },
  { what: 'text on a card', ratio: contrast(r.text, r.card) },
  { what: 'quiet text on the page', ratio: contrast(r.quiet, r.page) },
  { what: 'quiet text on a card', ratio: contrast(r.quiet, r.card) },
  { what: 'button label', ratio: contrast(r.onSolid, r.solid) },
  { what: 'badge label', ratio: contrast(r.onSoft, r.soft) },
  { what: 'link', ratio: contrast(r.link, r.card) },
];

function Sample({ r, badges, title }: { r: Roles; badges: { name: string; back: string; ink: string }[]; title: string }) {
  const card = { background: r.card, borderColor: r.line };
  return (
    <div role="img" aria-label={`Sample interface, ${title.toLowerCase()}`} className="flex min-w-0 flex-col gap-3 rounded-xl p-4 text-[13px]" style={{ background: r.page, color: r.text }}>
      <div className="flex items-center gap-2">
        <span className="size-5 rounded-md" style={{ background: r.solid }} />
        <span className="font-semibold">Overview</span>
        <span className="ml-auto" style={{ color: r.quiet }}>{title}</span>
      </div>
      <div className="flex flex-col gap-2 rounded-lg border p-3" style={card}>
        <span style={{ color: r.quiet }}>Storage used</span>
        <span className="text-xl font-semibold tabular-nums">68%</span>
        <span className="h-2 overflow-hidden rounded-full" style={{ background: r.track }}><span className="block h-full w-[68%] rounded-full" style={{ background: r.solid }} /></span>
        <span className="font-medium underline underline-offset-2" style={{ color: r.link }}>Manage storage</span>
      </div>
      <div className="flex flex-col gap-2.5 rounded-lg border p-3" style={card}>
        <span className="font-semibold">Invite a teammate</span>
        <span className="flex h-9 items-center rounded-md border-2 px-2.5" style={{ borderColor: r.solid, color: r.quiet }}>name@example.com</span>
        <span className="flex items-center gap-2">
          <span className="grid size-4 place-items-center rounded-sm [&_svg]:size-3" style={{ background: r.solid, color: r.onSolid }}><Icon name="check" /></span>
          Can edit
          <span className="ml-auto flex h-5 w-9 justify-end rounded-full p-0.5" style={{ background: r.solid }}><span className="size-4 rounded-full bg-white" /></span>
        </span>
        <span className="flex flex-wrap gap-2 pt-1">
          <span className="rounded-md px-3 py-1.5 font-semibold" style={{ background: r.solid, color: r.onSolid }}>Send invite</span>
          <span className="rounded-md border px-3 py-1.5 font-medium" style={{ borderColor: r.line }}>Cancel</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {badges.map((b) => <span key={b.name} className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: b.back, color: b.ink }}>{b.name}</span>)}
      </div>
    </div>
  );
}

/** The scales at work in a small interface, light and dark, and whether all of its text can be read. */
export function UiPreview({ scales, current, hasGrey }: { scales: Scale[]; current: Scale; hasGrey: boolean }) {
  // The matching grey is always last; without one the colour's own scale stands in.
  const grey = hasGrey ? scales[scales.length - 1] : current;
  const light = rolesOf(current, grey, false), dark = rolesOf(current, grey, true);
  const all = [...pairsOf(light).map((p) => ({ ...p, where: 'light' })), ...pairsOf(dark).map((p) => ({ ...p, where: 'dark' }))];
  const low = all.filter((p) => p.ratio < 4.5);
  const badges = (d: boolean) => scales.map((s) => { const r = rolesOf(s, grey, d); return { name: s.name, back: r.soft, ink: r.onSoft }; });
  return (
    <div tabIndex={0} role="region" aria-label="Colours in an interface" className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto ${focusRing} focus-visible:-outline-offset-2`}>
      <p className="text-sm" role="status">
        {low.length
          ? <><strong className="font-semibold">Hard to read:</strong> {low.map((p) => `${p.what}, ${p.where} (${ratioText(p.ratio)})`).join('; ')}. Turn off Keep my colour to fix it.</>
          : <><strong className="font-semibold">All text here can be read.</strong> The {all.length} pairs of text and background pass 4.5:1.</>}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Sample r={light} badges={badges(false)} title="Light" />
        <Sample r={dark} badges={badges(true)} title="Dark" />
      </div>
    </div>
  );
}
