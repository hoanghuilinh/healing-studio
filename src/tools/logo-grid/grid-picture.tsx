import { BOX, LINE_COLOURS, PAPER, guideShapes, strokeOf, type GridSettings, type Shape } from './grid';

export function ShapeEl({ s }: { s: Shape }) {
  switch (s.kind) {
    case 'line': return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />;
    case 'circle': return <circle cx={s.cx} cy={s.cy} r={s.r} />;
    case 'rect': return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} />;
    case 'path': return <path d={s.d} />;
  }
}

export const Guides = ({ grid }: { grid: GridSettings }) => (
  <g fill="none" stroke={LINE_COLOURS.find((c) => c.id === grid.colour)!.hex} strokeWidth={strokeOf(grid)} strokeOpacity={grid.opacity / 100}>
    {grid.guides.flatMap((id) => guideShapes(id, grid.divisions)).map((s, i) => <ShapeEl key={i} s={s} />)}
  </g>
);

/** The grid over the Healing Studio logo, as a still picture for the example pages. */
export function GridPicture({ grid }: { grid: GridSettings }) {
  const logo = BOX * (0.3 + (grid.logoSize / 100) * 0.65);
  return (
    <svg viewBox={`0 0 ${BOX} ${BOX}`} aria-hidden="true" className="block h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]">
      <rect width={BOX} height={BOX} fill={PAPER[grid.paper] ?? 'none'} />
      <image href="/favicon.svg" x={(BOX - logo) / 2} y={(BOX - logo) / 2} width={logo} height={logo} opacity={grid.logoOpacity / 100} />
      <Guides grid={grid} />
    </svg>
  );
}
