// The kit as themes for the React libraries that take theirs as an object: Material UI and Mantine.
// The files are plain JavaScript under the name of a TypeScript one, so they work in either. Colours
// are written as hex whatever the kit is in: both libraries reckon with them.
import { contrast } from '@/engine/color';
import { STEPS, type Step } from '@/tools/color-scale/scale';
import { easingCss, lengthOf } from '@/tools/easing/easing';
import { shadowVars } from '@/tools/shadow/shadow';
import { rolesOf, sizeCss, stepsOf } from '@/tools/type-scale/scale';
import { familyOf } from '@/tools/type-scale/settings';
import { corner, type Kit } from './kit';
import { between, coloursOf, type Mode } from './libraries';

const WHITE = '#FFFFFF', BLACK = '#000000';
const q = (s: string) => `'${s.replaceAll("'", "\\'")}'`;
/** Ten of the eleven shades: Mantine has no eleventh, and Material UI no use for one. */
const TEN = STEPS.filter((s) => s < 950);
/** The shadows of the kit by size, in one mode. */
const shadowsOf = (kit: Kit, dark: boolean) => shadowVars(kit.shadow, 's', dark).map((l): [string, string] => [l.slice(2, l.indexOf(':')), l.slice(l.indexOf(': ') + 2)]);
/** Next.js asks for this where a server component hands the theme on: it has functions in it. */
const CLIENT = `'use client'; // For Next.js. Everything else passes over this line.\n`;

/** Their names for what the kit calls danger, warning, info and success. */
const STATUS = [['error', 'danger'], ['warning', 'warning'], ['info', 'info'], ['success', 'success']] as const;

export function muiTheme(kit: Kit): string {
  const { role, step, own } = coloursOf(kit);
  // Words, ticks and lines are in the main colour too. One that does not read there is a deeper shade in them, and itself only under words.
  const apart = Math.min(contrast(role('primary', 'light'), role('page', 'light')), contrast(role('primary', 'dark'), role('surface', 'dark'))) < 4.5;
  const palette = (mode: Mode) => {
    const light = mode === 'light', r = (id: string) => q(role(id, mode)), g = (day: Step, night: Step) => q(step('grey', light ? day : night)), on = q(light ? WHITE : BLACK);
    const filled = (id: string) => `{ main: ${r(id)}, light: ${r(`${id}-hover`)}, dark: ${r(`${id}-hover`)}, contrastText: ${r(`on-${id}`)} }`;
    return `        primary: ${apart ? `{ main: ${r('link')}, light: ${q(step(0, light ? 600 : 200))}, dark: ${q(step(0, light ? 800 : 200))}, contrastText: ${on} }` : filled('primary')},
        secondary: ${own > 1 ? filled('accent') : `{ main: ${g(600, 300)}, light: ${g(500, 200)}, dark: ${g(700, 200)}, contrastText: ${on} }`},
${STATUS.map(([name, id]) => `        ${name}: ${filled(id)},`).join('\n')}
        text: { primary: ${r('ink')}, secondary: ${g(700, 300)} },
        background: { default: ${r('page')}, paper: ${r('surface')} },
        divider: ${r('line')},
        grey,
        Alert: {
${STATUS.map(([name, id]) => `          ${name}StandardBg: ${r(`${id}-soft`)}, ${name}Color: ${r(`on-${id}-soft`)}, ${name}IconColor: ${r(id)}, ${name}FilledBg: ${r(id)}, ${name}FilledColor: ${r(`on-${id}`)},`).join('\n')}
        },
        Avatar: { defaultBg: ${g(600, 300)} },
        SnackbarContent: { bg: ${g(900, 50)}, color: ${light ? on : g(900, 900)} },
        TableCell: { border: ${r('line')} },`;
  };
  const vars = (mode: Mode) => [
    ...shadowsOf(kit, mode === 'dark').filter(([size]) => size !== 'xs').map(([size, css]) => `    '--shadow-${size}': ${q(css)},`),
    `    '--line-strong': ${q(role('line-strong', mode))},`, `    '--focus': ${q(role('focus', mode))},`,
    ...(apart ? [`    '--brand': ${q(role('primary', mode))}, '--brand-hover': ${q(role('primary-hover', mode))}, '--on-brand': ${q(role('on-primary', mode))},`] : []),
  ].join('\n');
  const t = kit.type, all = t && stepsOf(t), roles = t && rolesOf(t);
  const size = (at: number) => { const x = all!.find((s) => s.step === at)!; return `fontSize: ${q(sizeCss(t!, x))}, lineHeight: ${x.leading}, letterSpacing: ${x.tracking === 0 ? 0 : `'${x.tracking}em'`}`; };
  const heading = (name: string, at: number) => `    ${name}: { fontFamily: heading, fontWeight: ${t!.weight}, ${size(at)} },`;
  const type = t ? `    fontFamily: text,
${[heading('h1', roles!.h1), heading('h2', roles!.h2), heading('h3', roles!.h3), heading('h4', roles!.h4), heading('h5', roles!.lead), heading('h6', roles!.body)].join('\n')}
    subtitle1: { ${size(roles!.body)} },
    subtitle2: { ${size(roles!.small)} },
    body1: { ${size(roles!.body)} },
    body2: { ${size(roles!.small)} },
    caption: { ${size(roles!.caption)} },
    button: { fontSize: ${q(sizeCss(t, all!.find((s) => s.step === roles!.small)!))}, fontWeight: 500, textTransform: 'none' },` : `    button: { textTransform: 'none' },`;
  const { enter, exit, move } = kit.motion, system = kit.dark === 'system';
  return `${CLIENT}
// Material UI 9 with your kit. Put it around your app, with CssBaseline inside:
//
//   <ThemeProvider theme={theme}>
//     <CssBaseline />
//
// Dark mode follows the system${system ? '.' : `, until useColorScheme().setMode('dark') or setMode('light') says otherwise.`}
// For version 7 or 6, take out the lines motion and focusVisible: they came with later ones.
import { createTheme } from '@mui/material/styles';

// What Material UI has no names for. CssBaseline puts these on the page.
const own = {
  ':root': {
${vars('light')}
  },
  ${system ? "'@media (prefers-color-scheme: dark)': { ':root': {" : "':root.dark': {"}
${vars('dark')}
  }${system ? ' }' : ''},
};

const grey = { ${TEN.map((s) => `${s}: ${q(step('grey', s))}`).join(', ')} };
const [sm, md, lg, xl] = ['var(--shadow-sm)', 'var(--shadow-md)', 'var(--shadow-lg)', 'var(--shadow-xl)'];
/** For coloured words with a tint of the same colour behind them. */
const deeper = (color = 'primary') => 'var(--mui-palette-' + color + '-dark)';
${apart ? `
// Your colour does not read as text everywhere. So primary is a shade of it that does, and what has words on it takes the colour itself.
const brand = { color: 'var(--on-brand)', backgroundColor: 'var(--brand)' };
const button = { ...brand, '&:hover': { backgroundColor: 'var(--brand-hover)' } };
` : ''}${t ? `const text = ${q(familyOf(t, 'text'))};\nconst heading = ${q(familyOf(t, 'heading'))};\n` : ''}
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: ${system ? "'media'" : "'class'"} },
  colorSchemes: {
    light: {
      palette: {
${palette('light')}
      },
    },
    dark: {
      palette: {
${palette('dark')}
      },
    },
  },
  shape: { borderRadius: ${corner(kit.radius, 'md')} },
  // By elevation: cards, sticky bars, menus, dialogs.
  shadows: ['none', sm, sm, sm, md, md, md, md, lg, lg, lg, lg, lg, lg, lg, lg, xl, xl, xl, xl, xl, xl, xl, xl, xl],
  typography: {
${type}
  },
  transitions: {
    easing: { easeOut: ${q(easingCss(enter))}, easeIn: ${q(easingCss(exit))}, easeInOut: ${q(easingCss(move))}, sharp: ${q(easingCss(move))} },
    duration: { enteringScreen: ${lengthOf(enter)}, leavingScreen: ${lengthOf(exit)}, standard: ${lengthOf(move)} },
  },
  motion: { reducedMotion: 'system' },
  focusVisible: { outlineColor: 'var(--focus)' },
  components: {
    MuiCssBaseline: { styleOverrides: own },
    // Dark surfaces do not get lighter with their height: their shadow has an edge.
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' }, rounded: { borderRadius: ${corner(kit.radius, 'lg')} } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: ${corner(kit.radius, 'xl')} } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      // The tint is there under the pointer.
      styleOverrides: { root: ({ ownerState }) => ownerState.color !== 'inherit' && { '&:hover': { '--variant-textColor': deeper(ownerState.color), '--variant-outlinedColor': deeper(ownerState.color) } } },
${apart ? `      variants: [{ props: { variant: 'contained', color: 'primary' }, style: button }],
` : ''}    },
    MuiChip: {
      styleOverrides: { root: ({ ownerState }) => ownerState.variant === 'outlined' && ownerState.color !== 'default' && { '&.MuiChip-clickable:hover': { color: deeper(ownerState.color) } } },
${apart ? `      variants: [{ props: { variant: 'filled', color: 'primary' }, style: { ...brand, '&.MuiChip-clickable:hover, &.Mui-focusVisible': { backgroundColor: 'var(--brand-hover)' }, '& .MuiChip-deleteIcon, & .MuiChip-deleteIcon:hover': { color: 'var(--on-brand)' } } }],
` : ''}    },
${apart ? `    MuiFab: { variants: [{ props: { color: 'primary' }, style: button }] },
    MuiBadge: { styleOverrides: { colorPrimary: brand } },
    MuiAppBar: { variants: [{ props: { color: 'primary' }, style: ({ theme }) => theme.applyStyles('light', brand) }] },
` : ''}    MuiFormLabel: { variants: [{ props: { color: 'primary' }, style: { '&.Mui-focused': { color: deeper() }, '&.Mui-error': { color: deeper('error') } } }] },
    MuiToggleButton: { styleOverrides: { root: { color: 'var(--mui-palette-text-secondary)' } }, variants: [{ props: { color: 'primary' }, style: { '&.Mui-selected': { color: deeper() } } }] },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: 'var(--line-strong)' } } },
    MuiInputBase: { styleOverrides: { input: { '&::placeholder': { color: 'var(--mui-palette-text-secondary)', opacity: 1 } } } },
  },
});
`;
}

/**
 * What Mantine fills with. It chooses white or black words once for both modes, so the fill is the same in both, too, unless it would
 * fade into the dark page. `apart`: too bright for rings, ticks and lines, which take a deeper shade, and the colour is only under words.
 */
function fillsOf(kit: Kit) {
  const { role, step } = coloursOf(kit), primary = role('primary', 'light');
  const apart = contrast(primary, role('page', 'light')) < 3, fades = contrast(apart ? step(0, 700) : primary, role('page', 'dark')) < 3;
  return { apart, fades };
}

/** The main buttons of dark mode there, as the variables of the sample. */
export function mantineNight(kit: Kit): Record<string, string> {
  const { role, step } = coloursOf(kit), { apart, fades } = fillsOf(kit);
  return { '--primary': !apart && fades ? step(0, 600) : role('primary', 'light'), '--on-primary': role('on-primary', 'light') };
}

export function mantineTheme(kit: Kit): string {
  const { role, step, own } = coloursOf(kit), { apart, fades } = fillsOf(kit);
  const day = (id: string) => role(id, 'light'), night = (id: string) => role(id, 'dark');
  const ten = (list: string[]) => `[${list.map(q).join(', ')}]`;
  const scale = (of: number | string) => TEN.map((s) => step(of, s));
  const deeper = (a: string, b: string) => contrast(a, WHITE) > contrast(b, WHITE);
  /** The main scale, with the seventh and eighth of it these: what is filled, and that under the pointer. The others stay different from both. */
  const filled = (fill: string, hover: string) => {
    const s = scale(0), last = deeper(s[9], hover) ? s[9] : between(hover, BLACK);
    return ten([...s.slice(0, 6).map((x, i) => (x === fill || x === hover ? between(x, s[i + 1]) : x)), fill, hover, deeper(s[8], hover) ? s[8] : between(hover, last), last]);
  };
  const deep = between(night('page'), BLACK), grey = scale('grey'), line = day('line'), edge = day('line-strong'), more = ['accent', 'accent2'].slice(0, Math.max(0, own - 1));
  const colours: [string, string][] = [
    ['brand', apart ? filled(step(0, 700), step(0, 800)) : filled(day('primary'), day('primary-hover'))],
    ...(apart ? [['vivid', filled(day('primary'), day('primary-hover'))] as [string, string]] : []),
    ...more.map((name, i): [string, string] => [name, ten(scale(i + 1))]),
    // The fourth is a line, the fifth the edge of a field: those beside them lie between.
    ['gray', ten([grey[0], grey[1], between(grey[1], line), line, edge, between(edge, grey[6]), ...grey.slice(6)])],
    // Text, quiet text, lines, what is under the pointer, surfaces, the page.
    ['dark', ten([night('ink'), step('grey', 200), step('grey', 300), step('grey', 400), night('line'), night('fill'), night('surface'), night('page'), between(night('page'), deep), deep])],
    ['red', ten(scale('danger'))], ['green', 'success'], ['teal', 'success'], ['yellow', 'warning'], ['orange', 'warning'], ['blue', ten(scale('info'))],
  ];
  const t = kit.type, all = t && stepsOf(t), roles = t && rolesOf(t);
  const at = (n: number) => all!.find((s) => s.step === n)!, size = (n: number) => q(sizeCss(t!, at(n)));
  const heading = (name: string, n: number) => `${name}: { fontSize: ${size(n)}, lineHeight: '${at(n).leading}' }`;
  const sizes = t && ([['xs', roles!.caption], ['sm', roles!.small], ['md', roles!.body], ['lg', roles!.lead], ['xl', Math.min(2, t.up)]] as const);
  const { enter, exit } = kit.motion, system = kit.dark === 'system';
  return `${CLIENT}
// Mantine 9, 8 or 7 with your kit. Put it around your app:
//
//   <MantineProvider theme={theme} cssVariablesResolver={resolver} defaultColorScheme="${system ? 'auto' : 'light'}">
//
// Dark mode ${system ? 'follows the system.' : "is on with useMantineColorScheme().setColorScheme('dark')."}
import { colorsTuple, createTheme${apart ? ', defaultVariantColorsResolver' : ''} } from '@mantine/core';

const success = colorsTuple(${ten(scale('success'))});
const warning = colorsTuple(${ten(scale('warning'))});
${t ? `const text = ${q(familyOf(t, 'text'))};\nconst heading = ${q(familyOf(t, 'heading'))};\n` : ''}
const opens = { transitionProps: { duration: ${lengthOf(enter)}, exitDuration: ${lengthOf(exit)}, timingFunction: ${q(easingCss(enter))} } };
const names = [${['brand', ...more, 'gray', 'red', 'green', 'teal', 'yellow', 'orange', 'blue'].map(q).join(', ')}];
/** The words of a coloured menu item, readable in dark mode too. */
const words = Object.fromEntries(names.map((c) => ['--mantine-color-' + c + '-6', 'var(--mantine-color-' + c + '-text)']));
/** Edges of fields and boxes that can be seen in dark mode too. */
const edge = { '--mantine-color-dark-4': 'var(--mantine-color-default-border)' };

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: 6,
  // White words on a filled colour wherever they read, which is 4.5:1 or more, and black ones on the brighter.
  autoContrast: true,
  luminanceThreshold: 0.1833,
  colors: {
${colours.map(([n, v]) => `    ${n}: ${v},`).join('\n')}
  },
${apart ? `  // Your colour is too bright for lines and ticks, so brand is a deep shade of it. What has words on it is in the colour itself.
  variantColorResolver: (input) => defaultVariantColorsResolver(input.variant === 'filled' && input.color === 'brand' ? { ...input, color: 'vivid' } : input),
` : ''}${t ? `  fontFamily: text,
  headings: {
    fontFamily: heading,
    fontWeight: '${t.weight}',
    sizes: {
      ${[heading('h1', roles!.h1), heading('h2', roles!.h2), heading('h3', roles!.h3), heading('h4', roles!.h4), heading('h5', roles!.body), heading('h6', roles!.small)].join(',\n      ')},
    },
  },
  fontSizes: { ${sizes!.map(([n, s]) => `${n}: ${size(s)}`).join(', ')} },
  lineHeights: { ${sizes!.map(([n, s]) => `${n}: '${at(s).leading}'`).join(', ')} },
` : ''}  // Mantine has xl for what is round, such as switches, so that one stays.
  radius: { ${(['sm', 'md', 'lg'] as const).map((n) => `${n}: '${corner(kit.radius, n)}px'`).join(', ')} },
  defaultRadius: 'md',
  shadows: {
${shadowsOf(kit, false).map(([n, css]) => `    ${n}: ${q(css)},`).join('\n')}
  },
  respectReducedMotion: true,
  components: {
    // Cards and dialogs lie on the page: they are a step lighter.
    Paper: { defaultProps: { radius: 'lg' }, vars: () => ({ root: { '--mantine-color-body': 'var(--mantine-color-default)' } }) },
    Modal: { defaultProps: { radius: ${corner(kit.radius, 'xl')}, ...opens } },
    Drawer: { defaultProps: opens },
    Menu: { defaultProps: { radius: 'lg', shadow: 'lg', ...opens }, styles: { dropdown: words } },
    Popover: { defaultProps: { radius: 'lg', shadow: 'lg', ...opens } },
    Tooltip: { defaultProps: { radius: 'sm', ...opens } },
    Input: { vars: () => ({ wrapper: edge }) },
    Checkbox: { vars: () => ({ root: edge }) },
    Radio: { vars: () => ({ root: edge }) },
    // Small words that would be too pale.
    Switch: { vars: () => ({ root: { '--mantine-color-gray-6': 'var(--mantine-color-dimmed)' } }) },
    NavLink: { styles: { description: { opacity: 1 } } },
${apart ? `    // These four ask for their colour only when they are told what they are.
${['Button', 'ActionIcon', 'Badge', 'ThemeIcon'].map((c) => `    ${c}: { defaultProps: { variant: 'filled' } },`).join('\n')}
` : ''}  },
});

/** One part of every colour, such as its tint, in one of its shades. */
const each = (part = 'light', shade = 1) => Object.fromEntries(names.map((c) => ['--mantine-color-' + c + '-' + part, 'var(--mantine-color-' + c + '-' + shade + ')']));

/** What createTheme has no place for: page, text and lines, and all that is different in dark mode. */
export const resolver = () => ({
  variables: {},
  light: {
    // A pale tint under deep words, and in dark mode the other way round.
    ...each('light', 1), ...each('light-hover', 2), ...each('light-color', 7), ...each('outline', 7),
    '--mantine-color-body': ${q(day('page'))},
    '--mantine-color-text': ${q(day('ink'))},
    '--mantine-color-bright': ${q(day('ink'))},
    '--mantine-color-default-color': ${q(day('ink'))},
    '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
    '--mantine-color-placeholder': 'var(--mantine-color-gray-6)',
    '--mantine-color-anchor': ${q(day('link'))},
    '--mantine-color-brand-text': 'var(--mantine-color-anchor)',
    '--mantine-color-brand-outline': 'var(--mantine-color-anchor)',
    '--mantine-color-error': 'var(--mantine-color-red-7)',
  },
  dark: {
    ...each('light', 9), ...each('light-hover', 8), ...each('light-color', 0),
${fades ? `    '--mantine-color-brand-filled': ${q(step(0, 600))},\n    '--mantine-color-brand-filled-hover': ${q(step(0, 700))},\n` : ''}    '--mantine-color-default-border': ${q(night('line-strong'))},
    '--mantine-color-placeholder': 'var(--mantine-color-dark-2)',
    '--mantine-color-anchor': ${q(night('link'))},
    '--mantine-color-error': 'var(--mantine-color-red-4)',
    '--mantine-color-success': 'var(--mantine-color-green-4)',
${shadowsOf(kit, true).map(([n, css]) => `    '--mantine-shadow-${n}': ${q(css)},`).join('\n')}
  },
});
`;
}
