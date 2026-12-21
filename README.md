# Healing Studio

A free, open-source gradient generator. Pick one of 34 WebGL styles, set your colours, and export a PNG, JPG or WebP up to 5K, a looping video, or CSS. No sign-up, no paywall.

**Live:** https://healingstudio.vercel.app · **Style pages:** https://healingstudio.vercel.app/gradients

## Features

- **34 styles** in four groups (Soft, Lines, Shapes, Scenes): mesh, aurora, waves, grain, glass, skyline and more. Each has its own page with examples.
- **Colour that behaves:** colours blend in OKLab, so mixes stay bright instead of turning grey. Drag rings on the canvas or handles on the colour bar; a built-in colour picker has a hex field, an eyedropper and recent colours.
- **Motion:** play the gradient, pick the speed and the canvas shape (16:9, 1:1, 9:16 or free).
- **Export:** images in PNG, JPG or WebP up to 5120×2880, copy an image straight to the clipboard, videos in 720p, 1080p or phone size with a seamless loop for website backgrounds, and CSS (exact for Linear, Radial and Conic, close for the rest).
- **Save and share:** saves stay on your device; a share link carries the whole design.
- **Gallery and palettes:** 24 ready-made starting points and 12 named palettes.
- **Keyboard first:** Cmd/Ctrl+K to find any style, palette or action, Cmd/Ctrl+Z to undo, `?` for all shortcuts.
- **Accessible:** checked with axe on every page, light and dark, phone and desktop.

## Run it locally

Needs Node.js 20 or newer (CI uses 22).

```bash
npm ci
npm run dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run check` | Lint, type check and production build |
| `npm run test:e2e` | Playwright tests on the production build (run `npm run build` first; first time: `npx playwright install chromium webkit`) |
| `npm run images` | Redraws the style page pictures and social cards with the real renderer (run `npm run dev` first) |

## How it is built

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and shadcn/ui on Base UI. The canvas is drawn with WebGL in the browser; the style pages under `/gradients` are static HTML for search engines.

```
src/
  app/                 Routes: the Studio (/), style pages (/gradients), sitemap, robots
  components/          Studio interface (app.tsx is the root), dialogs, colour picker
  components/ui/       shadcn components
  engine/shader.ts     Shared GLSL plus one body per style, compiled on first use
  engine/renderer.ts   Drawing, image and video export
  engine/thumbs.ts     Style thumbnails, drawn in a Web Worker when the browser allows
  data/styles.ts       The 34 styles: name, group, how colours are placed, sliders
  data/style-pages.ts  Copy for the style pages
  data/palettes.ts     Palettes and colour names
  state/design.ts      The design model, drafts, saves and share links
```

### Adding a style

1. Add an id to `StyleId` and an entry to `STYLES` in `src/data/styles.ts`.
2. Add a GLSL body with the same id to `BODIES` in `src/engine/shader.ts`. It sets the OKLab colour `c`; sliders arrive as `u_p.x` to `u_p.w` (0 to 1).
3. Add a short introduction to `COPY` in `src/data/style-pages.ts`, then run `npm run images`.

TypeScript reports anything missing.

## Self-hosting

`npm ci && npm run build && npm start` on any Node host, or connect the repo to Vercel or Netlify. Set `SITE_URL` to your address so canonical links, social cards and the sitemap use it.

## Contributing

Issues and pull requests are welcome. Please run `npm run check` and `npm run test:e2e` before opening a pull request.

## Licence

MIT. See [LICENSE](LICENSE).
