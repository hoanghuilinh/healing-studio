// The kit under the names component libraries read: shadcn/ui, daisyUI and Bootstrap. Material UI and
// Mantine, which take an object, are in react-themes.ts. Both come with the files, not with the tool.
import { hexToLab, hexToRgb, labToHex, type Lab } from '@/engine/color';
import { modes } from '@/lib/dark-mode';
import { colourText } from '@/lib/tokens';
import { paletteOf } from '@/tools/color-scale/roles';
import type { Step } from '@/tools/color-scale/scale';
import { shadowVars } from '@/tools/shadow/shadow';
import { storyOf, typeCss } from '@/tools/type-scale/export';
import { corner, type Kit } from './kit';

export type Mode = 'light' | 'dark';

/** The colour halfway between two. */
export const between = (a: string, b: string) => { const other = hexToLab(b); return labToHex(hexToLab(a).map((v, i) => (v + other[i]) / 2) as Lab); };

/** What the libraries draw from: the kit's roles, and the steps of its scales, in one mode. */
export function coloursOf(kit: Kit) {
  const p = paletteOf(kit.colour), text = (hex: string) => colourText(hex, kit.colour.notation);
  const grey = p.scales.length - 1;
  return {
    text,
    role: (id: string, mode: Mode) => p.roles.find((r) => r.id === id)![mode].hex,
    /** `scale`: 0 is the main colour, 1 the second if there is one; 'grey', or the name of a status. */
    step: (scale: number | string, step: Step) => (typeof scale === 'number' ? p.scales[scale] : scale === 'grey' ? p.scales[grey] : p.status.find((s) => s.name === scale)!).shades.find((x) => x.step === step)!.hex,
    /** How many colours of the person's own there are, without the grey. */
    own: grey,
  };
}

/** The kit's roles behind each name shadcn/ui uses. */
const SHADCN: [name: string, role: string][] = [
  ['background', 'page'], ['foreground', 'ink'], ['card', 'surface'], ['card-foreground', 'ink'], ['popover', 'surface'], ['popover-foreground', 'ink'],
  ['primary', 'primary'], ['primary-foreground', 'on-primary'], ['secondary', 'fill'], ['secondary-foreground', 'ink'], ['muted', 'fill'], ['muted-foreground', 'ink-quiet'],
  // Their accent is the quiet colour under the pointer, not a second brand colour.
  ['accent', 'fill'], ['accent-foreground', 'ink'], ['destructive', 'danger'], ['border', 'line'], ['input', 'line-strong'], ['ring', 'focus'],
  ['sidebar', 'surface'], ['sidebar-foreground', 'ink'], ['sidebar-primary', 'primary'], ['sidebar-primary-foreground', 'on-primary'], ['sidebar-accent', 'fill'], ['sidebar-accent-foreground', 'ink'],
  ['sidebar-border', 'line'], ['sidebar-ring', 'focus'],
];
/** Steps of the main colour for charts: neighbours differ, and none fades into the page. */
const CHART: Record<Mode, Step[]> = { light: [600, 400, 800, 300, 500], dark: [400, 600, 200, 500, 300] };

export function shadcnCss(kit: Kit): string {
  const { text, role, step } = coloursOf(kit);
  const lines = (mode: Mode) => [
    ...SHADCN.map(([name, id]) => {
      // Their components put muted text on muted too, where the quiet ink of light mode falls just short.
      // The same for their destructive button: red text on a tenth of the same red.
      const hex = mode === 'dark' ? role(id, mode) : name === 'muted-foreground' ? step('grey', 700) : name === 'destructive' ? role('danger-hover', mode) : role(id, mode);
      return `${name}: ${text(hex)}`;
    }),
    ...CHART[mode].map((s, i) => `chart-${i + 1}: ${text(step(0, s))}`),
  ];
  // shadcn/ui turns dark mode on with a class, whatever the kit's other files do.
  return `/* Goes in globals.css in place of :root and .dark. Keep the rest of that file. */\n${modes([...lines('light'), `radius: ${kit.radius}px`], lines('dark'), 'class')}`;
}

/** Two themes for the plugin of daisyUI 5. */
export function daisyuiCss(kit: Kit): string {
  const { text, role, step, own } = coloursOf(kit);
  /** A filled colour of the kit and the text on it. */
  const filled = (id: string, mode: Mode) => [role(id, mode), role(`on-${id}`, mode)];
  const theme = (mode: Mode) => {
    const light = mode === 'light', on = light ? '#FFFFFF' : '#000000';
    // Its soft buttons, alerts and badges have text in the colour itself on a tint of it, so in light mode half a step darker than the kit.
    const shade = (scale: number | string) => [light ? between(step(scale, 600), step(scale, 700)) : step(scale, 400), on];
    // One colour of the person's own: a grey stands beside it, and a deeper shade of it is the highlight.
    const pairs: [string, string[]][] = [
      ['primary', filled('primary', mode)], ['secondary', own > 1 ? filled('accent', mode) : shade('grey')], ['accent', own > 2 ? shade(2) : [step(0, light ? 800 : 200), on]],
      ['neutral', [step('grey', light ? 900 : 700), '#FFFFFF']], ['info', shade('info')], ['success', shade('success')], ['warning', shade('warning')], ['error', shade('danger')],
    ];
    const lines = [
      `name: "${mode}"`, ...(light ? ['default: true'] : [`prefersdark: ${kit.dark === 'system'}`]), `color-scheme: ${mode}`,
      ...(['surface', 'page', 'line'] as const).map((id, i) => `--color-base-${i + 1}00: ${text(role(id, mode))}`),
      // Quiet text in daisyUI is 60% of this one, so it has to be darker than the ink of the kit.
      `--color-base-content: ${text(light ? between(step('grey', 950), '#000000') : role('ink', mode))}`,
      ...pairs.flatMap(([name, [fill, on]]) => [`--color-${name}: ${text(fill)}`, `--color-${name}-content: ${text(on)}`]),
      `--radius-selector: ${corner(kit.radius, 'sm')}px`, `--radius-field: ${corner(kit.radius, 'md')}px`, `--radius-box: ${corner(kit.radius, 'lg')}px`,
      '--size-selector: 0.25rem', '--size-field: 0.25rem', '--border: 1px', '--depth: 0', '--noise: 0',
    ];
    return `@plugin "daisyui/theme" {\n${lines.map((l) => `  ${l};`).join('\n')}\n}\n`;
  };
  return `@import "tailwindcss";
@plugin "daisyui" {
  themes: false; /* The two below take the place of its own light and dark. */
}

${theme('light')}
/* ${kit.dark === 'system' ? 'On when the system is dark, or with data-theme="dark" on the html element.' : 'On with data-theme="dark" on the html element.'} */
${theme('dark')}`;
}

const THEME = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'] as const;
/** The three numbers Bootstrap puts an opacity to. */
const rgb = (hex: string) => hexToRgb(hex).map((v) => Math.round(v * 255)).join(', ');
const icon = (box: string, shape: string) => `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='${box}'%3e${shape}%3c/svg%3e")`;
const stroke = (hex: string, width: number, d: string) => `%3cpath fill='none' stroke='%23${hex.slice(1).toLowerCase()}' stroke-linecap='round' stroke-linejoin='round' stroke-width='${width}' d='${d}'/%3e`;
const dot = (r: number, hex: string) => `%3ccircle r='${r}' fill='%23${hex.slice(1).toLowerCase()}'/%3e`;
/** The marks in ticked boxes and switches, which Bootstrap draws in white. */
const marks = (at: string, hex: string) => `${at}.form-check-input:checked[type=checkbox] { --bs-form-check-bg-image: ${icon('0 0 20 20', stroke(hex, 3, 'm6 10 3 3 6-6'))}; }
${at}.form-check-input[type=checkbox]:indeterminate { --bs-form-check-bg-image: ${icon('0 0 20 20', stroke(hex, 3, 'M6 10h8'))}; }
${at}.form-check-input:checked[type=radio] { --bs-form-check-bg-image: ${icon('-4 -4 8 8', dot(2, hex))}; }
${at}.form-switch .form-check-input:checked { --bs-form-switch-bg: ${icon('-4 -4 8 8', dot(3, hex))}; }
`;

/** Goes after the ready-made file of Bootstrap 5.3: its variables, and the rules where it has colours of its own written in. */
export function bootstrapCss(kit: Kit): string {
  const { text, role, step } = coloursOf(kit), bright = role('on-primary', 'light') === '#000000';
  const both = (name: string, hex: string) => [`bs-${name}: ${text(hex)}`, `bs-${name}-rgb: ${rgb(hex)}`];
  // Bootstrap draws the edges itself.
  const shadows = (mode: Mode) => Object.fromEntries(shadowVars({ ...kit.shadow, edge: false }, 's', mode === 'dark').map((l) => [l.slice(2, l.indexOf(':')), l.slice(l.indexOf(': ') + 2)]));
  const vars = (mode: Mode) => {
    const light = mode === 'light', r = (id: string) => role(id, mode), s = shadows(mode);
    const at = (scale: number | string, day: Step, night: Step) => step(scale, light ? day : night);
    return [
      ...both('body-bg', r('page')), `surface: ${text(r('surface'))}`, ...both('tertiary-bg', r('fill')),
      // The next step up. In dark mode only half of it, or quiet text on it would not read.
      ...both('secondary-bg', light ? r('line') : between(r('fill'), r('line'))),
      ...both('body-color', r('ink')), ...both('emphasis-color', light ? step('grey', 950) : '#FFFFFF'), `bs-secondary-color: ${text(at('grey', 700, 300))}`, `bs-tertiary-color: ${text(at('grey', 600, 400))}`,
      `bs-border-color: ${text(r('line'))}`, 'bs-border-color-translucent: var(--bs-border-color)', `line-strong: ${text(r('line-strong'))}`,
      ...both('link-color', r('link')), ...both('link-hover-color', at(0, 800, 200)), `bs-code-color: var(--bs-link-color)`, 'bs-highlight-color: var(--bs-warning-text-emphasis)', 'bs-highlight-bg: var(--bs-warning-bg-subtle)',
      ...THEME.flatMap((c) => {
        const [scale, grey] = [c === 'primary' ? 0 : c === 'secondary' ? 'grey' : c, c === 'secondary'];
        return [
          ...both(c, grey ? at('grey', 600, 300) : r(c)), ...(grey ? [] : [`${c}-hover: ${text(r(`${c}-hover`))}`]), `on-${c}: ${text(grey ? (light ? '#FFFFFF' : '#000000') : r(`on-${c}`))}`,
          `bs-${c}-text-emphasis: ${text(at(scale, 700, 100))}`, `bs-${c}-bg-subtle: ${text(at(scale, 100, grey ? 800 : 900))}`, `bs-${c}-border-subtle: ${text(at(scale, 200, grey ? 700 : 800))}`,
        ];
      }),
      'bs-form-valid-color: var(--bs-success)', 'bs-form-valid-border-color: var(--bs-success)', 'bs-form-invalid-color: var(--bs-danger)', 'bs-form-invalid-border-color: var(--bs-danger)',
      `focus: ${text(r('focus'))}`, `bs-focus-ring-color: rgba(${rgb(r('focus'))}, 0.5)`, 'ring: 0 0 0 2px var(--bs-body-bg), 0 0 0 4px var(--focus)',
      `bs-box-shadow-sm: ${s.sm}`, `bs-box-shadow: ${s.md}`, `bs-box-shadow-lg: ${s.lg}`, `shadow-xl: ${s.xl}`,
      ...(light ? [
        ...both('light', step('grey', 100)), ...both('dark', step('grey', 900)),
        ...([['', 'md'], ['-sm', 'sm'], ['-lg', 'lg'], ['-xl', 'xl']] as const).map(([name, size]) => `bs-border-radius${name}: ${corner(kit.radius, size)}px`),
        ...(kit.type ? ['bs-font-sans-serif: var(--font-text)', 'bs-body-font-size: var(--text-base)', 'bs-body-line-height: var(--leading-base)'] : []),
      ] : []),
    ].map((l) => `  --${l};`).join('\n');
  };
  const list = (before: string, after = '') => THEME.map((c) => `.${before}${c}${after}`).join(', ');
  const each = (line: (c: string) => string) => THEME.map(line).join('\n');
  // Its headings are classes too, and there are six: h5 is the usual title of a card.
  const type = kit.type && typeCss(kit.type).replace(/^h1, h2, h3, h4 \{/m, 'h1, h2, h3, h4, h5, h6, .h1, .h2, .h3, .h4, .h5, .h6 {').replace(/^h4 (.*)$/m, (h4, set) => `${h4}\nh5 ${set}\nh6 ${set.replace(/-(\w+)\)/g, '-base)')}`)
    .replace(/^(h[1-6]) \{/gm, '$1, .$1 {').replace(/^small, figcaption/m, 'small, .small, figcaption');
  return `/* Bootstrap 5.3 with your kit. Link it after bootstrap.min.css: there is nothing to build.
   Dark mode is on with data-bs-theme="dark" on the html element.${kit.dark === 'system' ? ` To follow the system, put this in the head:
   <script>
     const dark = matchMedia('(prefers-color-scheme: dark)');
     const set = () => { document.documentElement.dataset.bsTheme = dark.matches ? 'dark' : 'light'; };
     set(); dark.addEventListener('change', set);
   </script>` : ''}
   Names that do not start with bs are the kit's own: Bootstrap has none for these. */
:root,
[data-bs-theme=light] {
${vars('light')}
}

[data-bs-theme=dark] {
${vars('dark')}
}

/* Cards, menus and fields lie on the page. */
.card, .dropdown-menu, .modal, .offcanvas, .popover, .toast, .list-group, .accordion, .pagination, .form-control, .form-select, .form-check-input { --bs-body-bg: var(--surface); }
.card { --bs-card-border-radius: var(--bs-border-radius-lg); --bs-card-inner-border-radius: calc(var(--bs-border-radius-lg) - var(--bs-border-width)); box-shadow: var(--bs-box-shadow-sm); }
.dropdown-menu, .popover { box-shadow: var(--bs-box-shadow-lg); }
.modal { --bs-modal-border-radius: var(--bs-border-radius-xl); --bs-modal-inner-border-radius: calc(var(--bs-border-radius-xl) - var(--bs-border-width)); }
.modal-content { box-shadow: var(--shadow-xl); }
.toast { --bs-toast-bg: var(--surface); --bs-toast-header-bg: var(--surface); }
.badge { --bs-badge-border-radius: var(--bs-border-radius-sm); }
.form-control, .form-select, .form-check-input, .input-group-text { border-color: var(--line-strong); }
.form-check-input[type=checkbox] { border-radius: min(var(--bs-border-radius-sm), 0.35em); }
.form-switch .form-check-input[type=checkbox] { border-radius: 2em; }

/* Buttons. The secondary one is quiet. */
.btn { --bs-btn-font-weight: 500; }
${each((c) => (c === 'secondary'
    ? '.btn-secondary { --fill: var(--bs-tertiary-bg); --fill-hover: var(--bs-secondary-bg); --on-fill: var(--bs-body-color); }\n.btn-outline-secondary { --fill: var(--bs-secondary); --on-fill: var(--on-secondary); --as-text: var(--bs-secondary); }'
    : `.btn-${c}, .btn-outline-${c} { --fill: var(--bs-${c}); --fill-hover: var(--${c}-hover); --on-fill: var(--on-${c}); --as-text: var(--bs-${c === 'primary' ? 'link-color' : c}); }`))}
.btn-light, .btn-outline-light { --fill: var(--bs-light); --fill-hover: ${text(step('grey', 200))}; --on-fill: ${text(step('grey', 900))}; --as-text: var(--bs-light); }
.btn-dark, .btn-outline-dark { --fill: var(--bs-dark); --fill-hover: ${text(step('grey', 800))}; --on-fill: #fff; --as-text: var(--bs-dark); }
${list('btn-')}, .btn-light, .btn-dark {
  --bs-btn-color: var(--on-fill); --bs-btn-bg: var(--fill); --bs-btn-border-color: var(--fill);
  --bs-btn-hover-color: var(--on-fill); --bs-btn-hover-bg: var(--fill-hover); --bs-btn-hover-border-color: var(--fill-hover);
  --bs-btn-active-color: var(--on-fill); --bs-btn-active-bg: var(--fill-hover); --bs-btn-active-border-color: var(--fill-hover);
  --bs-btn-disabled-color: var(--on-fill); --bs-btn-disabled-bg: var(--fill); --bs-btn-disabled-border-color: var(--fill);
}
${list('btn-outline-')}, .btn-outline-light, .btn-outline-dark {
  --bs-btn-color: var(--as-text); --bs-btn-border-color: var(--as-text);
  --bs-btn-hover-color: var(--on-fill); --bs-btn-hover-bg: var(--fill); --bs-btn-hover-border-color: var(--fill);
  --bs-btn-active-color: var(--on-fill); --bs-btn-active-bg: var(--fill); --bs-btn-active-border-color: var(--fill);
  --bs-btn-disabled-color: var(--as-text); --bs-btn-disabled-border-color: var(--as-text);
}

/* What is chosen. */
.nav-pills { --bs-nav-pills-link-active-color: var(--on-primary); --bs-nav-pills-link-active-bg: var(--bs-primary); }
.dropdown-menu { --bs-dropdown-link-active-color: var(--on-primary); --bs-dropdown-link-active-bg: var(--bs-primary); --bs-dropdown-header-color: var(--bs-secondary-color); }
.list-group { --bs-list-group-active-color: var(--on-primary); --bs-list-group-active-bg: var(--bs-primary); --bs-list-group-active-border-color: var(--bs-primary); }
.pagination { --bs-pagination-active-color: var(--on-primary); --bs-pagination-active-bg: var(--bs-primary); --bs-pagination-active-border-color: var(--bs-primary); }
.progress, .progress-stacked { --bs-progress-bar-color: var(--on-primary); --bs-progress-bar-bg: var(--bs-primary); }
.form-check-input:checked, .form-check-input[type=checkbox]:indeterminate { background-color: var(--bs-primary); border-color: var(--bs-primary); }
.form-range::-webkit-slider-thumb { background-color: var(--bs-primary); }
.form-range::-webkit-slider-thumb:active { background-color: var(--primary-hover); }
.form-range::-moz-range-thumb { background-color: var(--bs-primary); }
.form-range::-moz-range-thumb:active { background-color: var(--primary-hover); }
${marks(bright ? '' : '[data-bs-theme=dark] ', '#000000')}.accordion { --bs-accordion-btn-active-icon: var(--bs-accordion-btn-icon); }
[data-bs-theme=dark] .accordion-button::after { --bs-accordion-btn-icon: ${icon('0 0 16 16', stroke(step('grey', 100), 1, 'm2 5 6 6 6-6'))}; --bs-accordion-btn-active-icon: var(--bs-accordion-btn-icon); }

/* Focus, as a ring that can be seen. */
.btn { --bs-btn-focus-box-shadow: var(--ring); }
.btn-close { --bs-btn-close-focus-shadow: var(--ring); }
.accordion { --bs-accordion-btn-focus-box-shadow: var(--ring); }
.pagination { --bs-pagination-focus-box-shadow: var(--ring); }
.nav-link:focus-visible, .form-check-input:focus { box-shadow: var(--ring); }
.form-control:focus, .form-select:focus { box-shadow: 0 0 0 1px var(--focus); }
.form-control:focus, .form-select:focus, .form-check-input:focus { border-color: var(--focus); }
.form-switch .form-check-input:focus:not(:checked) { --bs-form-switch-bg: ${icon('-4 -4 8 8', dot(3, step('grey', 500)))}; }
.form-range:focus::-webkit-slider-thumb { box-shadow: var(--ring); }
.form-range:focus::-moz-range-thumb { box-shadow: var(--ring); }

/* Colours on text, and tables. */
.blockquote-footer { color: var(--bs-secondary-color); }
.text-primary { color: rgba(var(--bs-link-color-rgb), var(--bs-text-opacity)) !important; }
${each((c) => `.link-${c}, .link-${c}:hover, .link-${c}:focus { --as-link: var(--bs-${c === 'primary' ? 'link-color' : c}-rgb); }`)}
${THEME.flatMap((c) => ['', ':hover', ':focus'].map((x) => `.link-${c}${x}`)).join(', ')} { color: rgba(var(--as-link), var(--bs-link-opacity, 1)) !important; text-decoration-color: rgba(var(--as-link), var(--bs-link-underline-opacity, 1)) !important; }
${each((c) => `.table-${c} { --bs-table-color: var(--bs-${c}-text-emphasis); --bs-table-bg: var(--bs-${c}-bg-subtle); --bs-table-border-color: var(--bs-${c}-border-subtle); }`)}
${list('table-')} { ${['striped', 'hover', 'active'].map((x) => `--bs-table-${x}-color: var(--bs-table-color); --bs-table-${x}-bg: var(--bs-table-${x === 'striped' ? 'bg' : 'border-color'});`).join(' ')} }

/* text-bg- brings the text that reads on it. bg- is the same in light and dark, because pages put white text on it, and dark text on warning and info. */
${each((c) => `.text-bg-${c} { color: var(--on-${c}) !important; }`)}
${each((c) => `.bg-${c} { background-color: rgba(${rgb(c === 'secondary' ? step('grey', 600) : c === 'warning' || c === 'info' ? step(c, 400) : role(c, 'light'))}, var(--bs-bg-opacity)) !important; }`)}
.progress-bar[class*=bg-] { color: #fff; }
${[...(bright ? ['primary'] : []), 'info', 'warning'].flatMap((c) => [`.badge.bg-${c}`, `.progress-bar.bg-${c}`]).join(', ')} { color: #000; }
.navbar.bg-primary { ${['', '-hover', '-active', '-brand', '-brand-hover'].map((x) => `--bs-navbar${x}-color: ${bright ? '#000' : '#fff'};`).join(' ')} }
.navbar.bg-primary .nav-link.active { font-weight: 600; }
${type ? `\n/* Type: ${storyOf(kit.type!)} */\n${type}` : ''}`;
}
