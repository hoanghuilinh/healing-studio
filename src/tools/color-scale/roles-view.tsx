import { copyText } from '@/components/tool-controls';
import { focusRing } from '@/lib/ui';
import { ratioText } from './scale';
import type { Mode, Palette } from './roles';

/** One role in one mode: its colour, the step it takes, and how well it reads. */
function Cell({ m, min }: { m: Mode; min?: number }) {
  const low = min !== undefined && m.ratio! < min;
  return (
    <td className="py-1.5 pr-3 align-top">
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className="size-7 flex-none rounded-md shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]" style={{ background: m.hex }} />
        <span className="flex min-w-0 flex-col text-xs">
          <span className="whitespace-nowrap">{m.from ? `${m.from.scale} ${m.from.step}` : m.hex === '#FFFFFF' ? 'white' : 'black'}</span>
          {m.ratio !== undefined && <span className={low ? 'font-semibold' : 'text-muted-foreground'}>{ratioText(m.ratio)}{low && ', too low'}</span>}
        </span>
      </span>
    </td>
  );
}

/** Every role with its colour in light and in dark. */
export function RolesView({ palette }: { palette: Palette }) {
  const groups = [...new Set(palette.roles.map((r) => r.group))];
  const low = palette.roles.flatMap((r) => (['light', 'dark'] as const).filter((m) => r.min !== undefined && r[m].ratio! < r.min).map((m) => `${r.id}, ${m} (${ratioText(r[m].ratio!)})`));
  return (
    <div tabIndex={0} role="region" aria-label="Colors by role" className={`min-h-0 flex-1 overflow-auto rounded-xl border border-border bg-card px-4 ${focusRing} focus-visible:-outline-offset-2`}>
      <p className="py-3 text-sm" role="status">
        <span className="block">{low.length
          ? <><strong className="font-semibold">Hard to read:</strong> {low.join('; ')}. Turn off Keep my color to fix it.</>
          : <><strong className="font-semibold">Every role can be read.</strong> The number is the lowest contrast with what the role sits on.</>}</span>
      </p>
      <table className="w-full text-sm">
        <caption className="sr-only">Colors by role, light and dark</caption>
        <thead><tr className="text-left text-xs text-muted-foreground"><th scope="col" className="pb-1 font-normal">Role</th><th scope="col" className="pb-1 font-normal">Light</th><th scope="col" className="pb-1 font-normal">Dark</th></tr></thead>
        {groups.map((g) => (
          <tbody key={g} className="border-t border-border">
            <tr><th scope="rowgroup" colSpan={3} className="pt-3 pb-1 text-left text-xs font-normal text-muted-foreground">{g}</th></tr>
            {palette.roles.filter((r) => r.group === g).map((r) => (
              <tr key={r.id}>
                <th scope="row" className="py-1.5 pr-3 text-left align-top font-normal">
                  <button className={`rounded text-left font-mono text-[0.8125rem] font-medium hover:underline ${focusRing}`} title="Copy the variable" onClick={() => copyText(`var(--${r.id})`, `var(--${r.id}) copied`)}><span translate="no">{r.id}</span></button>
                  <span className="block text-xs text-muted-foreground max-sm:hidden">{r.use}</span>
                </th>
                <Cell m={r.light} min={r.min} /><Cell m={r.dark} min={r.min} />
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
