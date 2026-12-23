// The files of a kit. What writes them comes right after the tool, so that the sample is there sooner.
import { asClass, asUtility } from '@/lib/css-rule';
import { modes } from '@/lib/dark-mode';
import { paletteOf, roleCss, roleGuide, roleTailwind } from '@/tools/color-scale/roles';
import { REDUCED, easingGuide, easingTheme, easingVars } from '@/tools/easing/easing';
import { glassRule, glassVars } from '@/tools/glass/glass';
import { loaderCode } from '@/tools/loader/loaders';
import { shadowGuide, shadowTheme, shadowVars } from '@/tools/shadow/shadow';
import { framesOf, shimmerRule, shimmerVars } from '@/tools/shimmer/shimmer';
import { storyOf, typeCss, typeGuide, typeTheme } from '@/tools/type-scale/export';
import { included, soundCode } from '@/tools/ui-sounds/sounds';
import { formatsOf, kitVars, radiusVars, type Kit, type KitFormat } from './kit';
import { bootstrapCss, daisyuiCss, shadcnCss } from './libraries';
import { mantineNight, mantineTheme, muiTheme } from './react-themes';

// The pages for one file make a kit too: they take all of it from here.
export { NOTHING, kitOf } from './kit';

/** What the sample beside a file shows: the variables of the kit, with main buttons as they come out there. */
export const shownVars = (kit: Kit, dark: boolean, format: KitFormat): Record<string, string> => ({ ...kitVars(kit, dark), ...(dark && format === 'mantine' && mantineNight(kit)) });

/** Every file in the ZIP. */
export const kitFiles = (kit: Kit): [name: string, text: string][] => [
  ...formatsOf(kit).map((f): [string, string] => [f.file, kitCode(kit, f.id)]),
  ['loader.tsx', loaderCode(kit.loader, 'react')],
];

/** The skeleton, and the glass if there is any, with their variables. */
const classes = (kit: Kit, write: typeof asClass) => `/* Skeleton */
${modes(shimmerVars(kit.skeleton, false), shimmerVars(kit.skeleton, true), kit.dark)}
${write('skeleton', shimmerRule(kit.skeleton, 'var(--radius-sm)'))}
${framesOf(kit.skeleton)}
${kit.glass ? `
/* Glass */
${modes(glassVars(kit.glass, false), glassVars(kit.glass, true), kit.dark)}
${write('glass', glassRule(kit.glass, 'var(--radius-lg)'))}` : ''}`;

export function kitCode(kit: Kit, format: KitFormat): string {
  if (format === 'shadcn') return shadcnCss(kit);
  if (format === 'daisyui') return daisyuiCss(kit);
  if (format === 'bootstrap') return bootstrapCss(kit);
  if (format === 'mui') return muiTheme(kit);
  if (format === 'mantine') return mantineTheme(kit);
  if (format === 'loader') return loaderCode(kit.loader, 'html');
  if (format === 'sounds') return kit.sound ? soundCode(kit.sound, 'script') : '';
  const p = paletteOf(kit.colour), { notation } = kit.colour;
  if (format === 'css') {
    return `/* Colours */
${roleCss(p, notation, kit.dark)}
${kit.type ? `/* Type: ${storyOf(kit.type)} */
${typeCss(kit.type)}
` : ''}/* Shadows */
${modes(shadowVars(kit.shadow, 'shadow', false), shadowVars(kit.shadow, 'shadow', true), kit.dark)}
/* Corners */
${modes(radiusVars(kit.radius), [])}
/* Motion */
${modes(easingVars(kit.motion), [])}
${REDUCED}
${classes(kit, asClass)}`;
  }
  if (format === 'tailwind') {
    return `@import "tailwindcss";
${kit.dark === 'class' ? '@custom-variant dark (&:where(.dark, .dark *));\n' : ''}
/* Colours */
${roleTailwind(p, notation, kit.dark)}
${kit.type ? `/* Type: ${storyOf(kit.type)} */
${typeTheme(kit.type)}
` : ''}/* Shadows */
${shadowTheme}
${modes(shadowVars(kit.shadow, 'elevation', false), shadowVars(kit.shadow, 'elevation', true), kit.dark)}
/* Corners */
@theme {\n${radiusVars(kit.radius).map((l) => `  --${l};`).join('\n')}\n}

/* Motion */
${easingTheme(kit.motion)}
${REDUCED}
${classes(kit, asUtility)}`;
  }
  return `# Design kit

The look of this project: colours,${kit.type ? ' type,' : ''} shadows, corners and motion. The values live in \`design-kit.css\` (or \`design-kit.tailwind.css\` for Tailwind 4). Use the variables and do not add new values.

With Tailwind, drop \`var(--…)\` and use the class: \`bg-primary text-on-primary\`, \`text-ink-quiet\`, \`border-line\`,${kit.type ? ' \`text-xl\`,' : ''} \`shadow-lg\`, \`rounded-md\`, \`ease-enter duration-enter\`.
With shadcn/ui, \`design-kit.shadcn.css\` has the same colours under its names: \`page\` is \`background\`, \`surface\` is \`card\`, \`ink\` is \`foreground\`, \`fill\` is \`muted\` and \`accent\`, \`line\` is \`border\`, \`danger\` is \`destructive\`.
With daisyUI 5, \`design-kit.daisyui.css\` is the theme: \`page\` is \`base-200\`, \`surface\` is \`base-100\`, \`line\` is \`base-300\`, \`ink\` is \`base-content\`, \`danger\` is \`error\`.
With Bootstrap 5.3, \`design-kit.bootstrap.css\` goes after its own file: use its classes and \`--bs-\` variables. For text on a filled colour take \`text-bg-primary\`, not \`bg-primary text-white\`.
With Material UI, \`design-kit.mui.ts\` is the theme: \`page\` is \`background.default\`, \`surface\` is \`background.paper\`, \`line\` is \`divider\`, \`ink\` is \`text.primary\`, \`danger\` is \`error\`. In \`sx\`, write these names, not hex codes.
With Mantine, \`design-kit.mantine.ts\` is the theme: the main colour is \`brand\`, \`danger\` is \`red\`, \`success\` is \`green\`, \`warning\` is \`yellow\`, \`info\` is \`blue\`, and quiet text is \`dimmed\`.

Dark mode ${kit.dark === 'class' ? 'is on when the `dark` class is on the `html` element.' : 'follows the system.'}

## Colours

${roleGuide(p)}
${kit.type ? `## Type

${typeGuide(kit.type)}
` : ''}## Shadows

${shadowGuide(kit.shadow)}
## Corners

| Variable | Use it for |
| --- | --- |
| \`var(--radius-sm)\` | Badges, checkboxes, menu rows |
| \`var(--radius-md)\` | Buttons and inputs |
| \`var(--radius-lg)\` | Cards and menus |
| \`var(--radius-xl)\` | Dialogs and sheets |

- Something inside a rounded box takes a smaller radius: the outer radius minus the space between the two.

## Motion

${easingGuide(kit.motion)}
## Waiting

- Show the loader from \`loader.html\` (or \`loader.tsx\` in React) when a wait is likely to pass half a second. It takes the text colour around it.
- In a button, make it 18px beside the label, keep the width of the button, and say what is happening: “Saving”.
- When you know how far along it is, show a progress bar instead. When you know the shape of what is coming, show a skeleton: the class \`skeleton\` on empty shapes the size of what will take their place, inside an area with \`aria-busy="true"\`.
${kit.glass ? `
## Glass

- The class \`glass\` is for bars, menus and players that float over pictures. Never on cards in a list, and never glass on glass.
- Text on it takes \`var(--glass-text)\`: at this fill (${kit.glass.fill}%) it reads over any picture. No quieter colour does.
- Keep the \`@supports\` and \`prefers-reduced-transparency\` parts, and do not animate the blur.
` : ''}${kit.sound ? `
## Sounds

Import \`play\` from \`ui-sounds.js\`. Only these: ${included(kit.sound).map((x) => `\`${x.id}\``).join(', ')}.

${soundCode(kit.sound, 'guide').split('\n').filter((l) => l.startsWith('- ')).join('\n')}
` : ''}
## Building blocks

- **Card:** \`surface\`, \`shadow-sm\`, \`radius-lg\`, text in \`ink\`.
- **Primary button:** \`primary\` and \`on-primary\`, \`radius-md\`; \`primary-hover\` under the pointer.
- **Quiet button:** \`fill\` and \`ink\`, \`radius-md\`.
- **Input:** \`surface\` with a 1px \`line-strong\` border, \`radius-md\`.
- **Menu:** \`surface\`, \`shadow-lg\`, \`radius-lg\`; opens with \`enter\`, closes with \`exit\`.
- **Dialog:** \`surface\`, \`shadow-xl\`, \`radius-xl\`; opens with \`enter\`, closes with \`exit\`.
- **Focus:** a 2px \`focus\` outline, 2px away, on every control.
`;
}
