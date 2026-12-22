// How things move in an interface, as three motions: one to enter, one to leave, one to move in
// place. Each is a cubic Bézier curve or a spring; a spring becomes CSS linear().

import { modes } from '@/lib/dark-mode';

export const ROLES = [
  { id: 'enter', label: 'Enter', use: 'Menus, dialogs and toasts as they appear' },
  { id: 'exit', label: 'Exit', use: 'The same things as they leave' },
  { id: 'move', label: 'Move', use: 'Switches, tabs and anything already on screen' },
] as const;
export type RoleId = (typeof ROLES)[number]['id'];

export type Curve = [number, number, number, number];
export interface Motion {
  kind: 'curve' | 'spring';
  /** x1, y1, x2, y2 of the Bézier. */
  curve: Curve;
  /** 0 settles without passing the end; higher overshoots more. */
  bounce: number;
  /** Milliseconds: the length of a curve, or how long a spring feels: most of the way is done by then, the rest is settling. */
  ms: number;
}
export type MotionSet = Record<RoleId, Motion>;

export const MS_MIN = 50, MS_MAX = 1000, BOUNCE_MAX = 0.7, Y_MIN = -0.6, Y_MAX = 1.6;

export const CURVES: { id: string; label: string; curve: Curve }[] = [
  { id: 'out', label: 'Ease out', curve: [0.2, 0.8, 0.2, 1] },
  { id: 'out-strong', label: 'Strong out', curve: [0.16, 1, 0.3, 1] },
  { id: 'in', label: 'Ease in', curve: [0.6, 0, 0.9, 0.4] },
  { id: 'in-out', label: 'Ease in-out', curve: [0.65, 0, 0.35, 1] },
  { id: 'over', label: 'Overshoot', curve: [0.34, 1.5, 0.64, 1] },
  { id: 'linear', label: 'Linear', curve: [0, 0, 1, 1] },
];
export const bez = (id: string, ms: number): Motion => ({ kind: 'curve', curve: [...CURVES.find((c) => c.id === id)!.curve], bounce: 0.2, ms });
export const spr = (bounce: number, ms: number): Motion => ({ kind: 'spring', curve: [...CURVES[0].curve], bounce, ms });

export const PRESETS: { id: string; label: string; set: MotionSet }[] = [
  { id: 'calm', label: 'Calm', set: { enter: bez('out', 260), exit: bez('in', 160), move: bez('in-out', 240) } },
  { id: 'quick', label: 'Quick', set: { enter: bez('out-strong', 180), exit: bez('in', 110), move: bez('out', 160) } },
  { id: 'smooth', label: 'Smooth', set: { enter: bez('out-strong', 480), exit: bez('in', 260), move: bez('in-out', 420) } },
  { id: 'springy', label: 'Springy', set: { enter: spr(0.25, 380), exit: bez('in', 160), move: spr(0.2, 340) } },
  { id: 'playful', label: 'Playful', set: { enter: spr(0.5, 460), exit: bez('in', 180), move: spr(0.45, 420) } },
];

const isMotion = (v: unknown): v is Motion => {
  if (typeof v !== 'object' || !v) return false;
  const m = v as Record<string, unknown>;
  const num = (x: unknown, a: number, b: number) => typeof x === 'number' && x >= a && x <= b;
  return (m.kind === 'curve' || m.kind === 'spring') && num(m.bounce, 0, BOUNCE_MAX) && num(m.ms, MS_MIN, MS_MAX)
    && Array.isArray(m.curve) && m.curve.length === 4 && m.curve.every((x, i) => (i % 2 ? num(x, Y_MIN, Y_MAX) : num(x, 0, 1)));
};
export const isMotionSet = (v: unknown): v is MotionSet => typeof v === 'object' && !!v && ROLES.every((r) => isMotion((v as Record<string, unknown>)[r.id]));

/** The spring in the terms physics libraries take, for a mass of 1. */
export function springOf(m: Motion) {
  // One turn of the undamped spring lasts `ms`. That holds at any bounce, so the spring feels as quick.
  const zeta = 1 - m.bounce, w = (2 * Math.PI) / (m.ms / 1000);
  return { zeta, w, stiffness: Math.round(w * w), damping: Math.round(2 * zeta * w * 10) / 10 };
}

/** Where the spring is after t seconds; 1 is the end. */
function springAt(zeta: number, w: number, t: number): number {
  if (zeta > 0.999) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
}

/** Milliseconds from start to rest. */
export function lengthOf(m: Motion): number {
  if (m.kind === 'curve') return m.ms;
  const { zeta, w } = springOf(m);
  // Rest is within 0.2% of the end, for good.
  const step = 1 / 240;
  let last = 0;
  for (let t = 0; t < 8; t += step) if (Math.abs(1 - springAt(zeta, w, t)) > 0.002) last = t;
  return Math.round((last + step) * 100) * 10;
}

/** Points [progress in time, value] along the motion, 0..1 in time. */
export function pointsOf(m: Motion, n = 120): [number, number][] {
  if (m.kind === 'spring') {
    const { zeta, w } = springOf(m), s = lengthOf(m) / 1000;
    return Array.from({ length: n + 1 }, (_, i) => [i / n, i === n ? 1 : springAt(zeta, w, (i / n) * s)]);
  }
  const [x1, y1, x2, y2] = m.curve;
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return Array.from({ length: n + 1 }, (_, i) => [at(x1, x2, i / n), at(y1, y2, i / n)]);
}

/** Fewest points that stay within `off` of the line (Ramer, Douglas and Peucker). */
function simplify(p: [number, number][], off: number): [number, number][] {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1];
  let worst = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs(p[i][1] - (ay + ((by - ay) * (p[i][0] - ax)) / (bx - ax)));
    if (d > worst) { worst = d; at = i; }
  }
  return worst <= off ? [p[0], p[p.length - 1]] : [...simplify(p.slice(0, at + 1), off).slice(0, -1), ...simplify(p.slice(at), off)];
}

const n2 = (n: number, d = 2) => String(+n.toFixed(d));

export function easingCss(m: Motion): string {
  if (m.kind === 'curve') return `cubic-bezier(${m.curve.map((x) => n2(x)).join(', ')})`;
  const p = simplify(pointsOf(m, 240), 0.004);
  return `linear(${p.map(([x, y], i) => (i === 0 || i === p.length - 1 ? n2(y, 3) : `${n2(y, 3)} ${n2(x * 100, 1)}%`)).join(', ')})`;
}

export type EasingFormat = 'css' | 'tailwind' | 'motion' | 'swiftui' | 'guide';
export const EASING_FORMATS: { id: EasingFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'css', mime: 'text/css', note: 'Custom properties, and one rule for people who prefer less motion.' },
  { id: 'tailwind', label: 'Tailwind', file: 'css', mime: 'text/css', note: 'A Tailwind 4 theme: ease-enter, duration-enter and so on.' },
  { id: 'motion', label: 'Motion', file: 'ts', mime: 'text/plain', note: 'Transitions for Motion (Framer Motion), as real springs.' },
  { id: 'swiftui', label: 'SwiftUI', file: 'swift', mime: 'text/plain', note: 'Animations for an iOS or macOS app.' },
  { id: 'guide', label: 'AI guide', file: 'md', mime: 'text/markdown', note: 'The values and when to use each, for Claude, Cursor or any coding assistant.' },
];

export const REDUCED = `@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
  }
}
`;

/** The motions as "name: value" lines. */
export const easingVars = (set: MotionSet, duration = 'duration') => ROLES.flatMap((r) => [`ease-${r.id}: ${easingCss(set[r.id])}`, `${duration}-${r.id}: ${lengthOf(set[r.id])}ms`]);
export const easingTheme = (set: MotionSet) => `@theme {\n${easingVars(set, 'transition-duration').map((l) => `  --${l};`).join('\n')}\n}\n`;

export const easingGuide = (set: MotionSet) => `Three motions for the whole interface. Use these variables; do not write a new duration or easing.

| Motion | Length | Use it for |
| --- | --- | --- |
${ROLES.map((r) => `| \`${r.id}\` | ${lengthOf(set[r.id])} ms | ${r.use} |`).join('\n')}

- Write \`transition: transform var(--duration-enter) var(--ease-enter)\`, with the ease and duration of the same motion.
- Animate \`transform\` and \`opacity\` only. Never \`width\`, \`height\`, \`top\` or \`left\`.
- What opens with \`enter\` closes with \`exit\`.
- Things people do many times a minute, such as typing or moving with the arrow keys, do not animate.
- Keep the \`prefers-reduced-motion\` rule in the CSS.
`;

export function easingCode(set: MotionSet, format: EasingFormat): string {
  const css = modes(easingVars(set), []);
  if (format === 'css') return `${css}\n/* transition: transform var(--duration-enter) var(--ease-enter); */\n\n${REDUCED}`;
  if (format === 'tailwind') return `@import "tailwindcss";\n\n${easingTheme(set)}\n/* <div class="transition-transform duration-enter ease-enter"> */\n`;
  if (format === 'motion') {
    return `// <motion.div transition={transitions.enter} />\nexport const transitions = {\n${ROLES.map((r) => {
      const m = set[r.id], s = springOf(m);
      return `  ${r.id}: ${m.kind === 'spring' ? `{ type: 'spring', stiffness: ${s.stiffness}, damping: ${s.damping}, mass: 1 }` : `{ duration: ${n2(m.ms / 1000, 3)}, ease: [${m.curve.map((x) => n2(x)).join(', ')}] }`},`;
    }).join('\n')}\n} as const;\n`;
  }
  if (format === 'swiftui') {
    return `import SwiftUI\n\n// withAnimation(.enter) { isOpen = true }\nextension Animation {\n${ROLES.map((r) => {
      const m = set[r.id], s = springOf(m);
      return `    static let ${r.id} = Animation.${m.kind === 'spring' ? `interpolatingSpring(mass: 1, stiffness: ${s.stiffness}, damping: ${s.damping})` : `timingCurve(${m.curve.map((x) => n2(x)).join(', ')}, duration: ${n2(m.ms / 1000, 3)})`}`;
    }).join('\n')}\n}\n`;
  }
  return `# Motion\n\n${easingGuide(set)}\n## CSS\n\n\`\`\`css\n${css}\n${REDUCED.trimEnd()}\n\`\`\`\n`;
}
