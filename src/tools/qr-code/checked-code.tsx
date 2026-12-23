'use client';

// One code that was checked: how a scanner sees it, whether others will read it, and what to change.
import { Icon } from '@/components/icon';
import { passText } from '@/lib/pass-text';
import { toCode } from '@/lib/share';
import { btn } from '@/lib/ui';
import { AsSeen } from './as-seen';
import type { Grade } from './points';
import type { Scanned } from './scan';
import { DEFAULTS } from './settings';

const VERDICT = ['Easy to scan', 'Some may miss it', 'Hard to scan'];

const MARK = { fine: <Icon name="check" />, unsure: <Icon name="circle-info" />, some: <Icon name="triangle-warning" />, most: <Icon name="triangle-warning" /> };
function Mark({ grade }: { grade: Grade }) {
  const how = grade === null ? 'unsure' : (['fine', 'some', 'most'] as const)[grade];
  return <span className={`mt-0.5 flex-none ${{ fine: 'text-muted-foreground', unsure: 'text-muted-foreground', some: '', most: 'text-destructive' }[how]}`}>{MARK[how]}<span className="sr-only">{{ fine: 'Fine: ', unsure: 'Not to be seen: ', some: 'Look at this: ', most: 'Change this: ' }[how]}</span></span>;
}

export function CheckedCode({ code: { meaning: { says, again }, check }, number }: { code: Scanned; number?: number }) {
  if (!check) return null;
  const { grade, points, colors, doubt, drawing } = check, red = drawing.off || drawing.room.some((r) => r < 2);
  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-xl border border-border p-3 sm:p-4">
      <div className="flex min-w-0 items-center gap-4">
        <AsSeen drawing={drawing} name={`The code as a scanner makes it out, ${drawing.size} by ${drawing.size} squares${drawing.off ? '. What it takes for something else is red' : ''}`} className="block w-2/5 max-w-36 flex-none rounded-lg shadow-[0_0_0_1px_var(--border)]" />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-xl leading-tight font-semibold tracking-tight text-balance">{number && <span className="sr-only">{`Code ${number}: `}</span>}{VERDICT[grade]}</h3>
          <p className="text-sm wrap-anywhere">{number && <span aria-hidden="true" className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-[#2F5BFF] align-text-bottom text-xs font-semibold text-white forced-color-adjust-none">{number}</span>}{says}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">{red ? 'Beside it is what a scanner makes of it. What gets in its way is red.' : 'Beside it is what a scanner makes of it.'}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-2.5 border-t border-border pt-3 text-sm">
        {points.map(({ id, title, grade: g, says: text }) => (
          <li key={id} className="flex min-w-0 items-start gap-2.5">
            <Mark grade={g} />
            <p className="min-w-0 leading-relaxed text-muted-foreground wrap-anywhere"><strong className="font-medium text-foreground">{title}</strong>{id === 'colors' && colors.map((c) => <span key={c} aria-hidden="true" className="ml-1.5 inline-block size-3.5 rounded-full align-[-0.15em] shadow-[0_0_0_1px_var(--border)] forced-color-adjust-none" style={{ background: c }} />)}<br />{text}</p>
          </li>
        ))}
      </ul>
      {doubt && <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed"><span className="mt-1"><Icon name="circle-info" size={14} /></span>{doubt}</p>}
      {again && <a className={`${btn} self-start`} href={`/tools/qr-code#s=${toCode({ ...DEFAULTS, ...again.words })}`} onClick={() => { if (again.password) passText(`wifi:${again.password}`); }}><Icon name="magic-wand" />{grade ? 'Make a clean one' : 'Make it again'}</a>}
    </li>
  );
}
