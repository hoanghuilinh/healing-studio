# Contributing

Thank you for looking under the hood. Ideas and bug reports are as welcome as code: [open an issue](https://github.com/hoanghuilinh/healing-studio/issues/new/choose). For a larger change, ask there first, so that nobody works in vain.

## Set up

Needs Node.js 22 or newer.

```bash
npm ci
npm run dev            # http://localhost:3000
```

The README says [how it is built](README.md#how-it-is-built), and what to touch to add a gradient style or a tool.

## Before a pull request

```bash
npm run check          # lint, types, production build
npx playwright install chromium webkit firefox   # the first time only
npm run test:e2e       # on the build that check has made
```

The same runs on GitHub for every pull request. `npm run test:e2e -- --project=chromium` is quicker while you work, and a file name at the end runs that file alone.

## What we hold to

- **Files stay with the person.** Pictures, logos, fonts and text are read and drawn in the browser. The Content Security Policy in `next.config.ts` lets a page connect to its own address only: please add no script, font or API from elsewhere.
- **Settings of a tool are never lost.** They are kept with `useDraft` (`src/state/draft.ts`). When their shape changes, the old one still has to open.
- **Light, dark, phone, keyboard.** Look at 375 and 1280 pixels, in both themes. The tests check contrast, names for screen readers, large text and the weight of every page.
- **Buttons are never `disabled`.** A browser takes the keyboard away from a button that turns itself off with a press. Use `<button {...off(when)}>` (`src/lib/off.ts`). What moves with the arrow keys is a slider: `movable` (`src/lib/movable.ts`).
- **Icons** come from [HL] Icons only, through `src/sprite.ts`. If you need one that is not there, say so in the pull request.
- **Words** are plain and in American spelling. No long dashes.
- **`src/engine/pro/`** holds original code of Gradient Builder. Please leave the files with `original` in their name as they are.

Everything you contribute is under the [MIT license](LICENSE) of the project.
