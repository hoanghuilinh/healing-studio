import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (`npm run build` first, then `next start`). WebGL uses
// SwiftShader so the tests also work on CI machines without a GPU. After a deploy the same tests can
// go through the live site: `BASE_URL=https://healingstudio.vercel.app npm run test:e2e -- --project=chromium qr-scan`.
const live = process.env.BASE_URL;
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: live ?? 'http://localhost:4173',
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      // With hinting every letter is rounded to whole pixels: the widest that text gets, the same on every machine.
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--font-render-hinting=full'] } },
    },
    // Safari's engine, and Firefox. Accessibility runs once, in Chromium.
    // Without a graphics card they draw WebGL inside the page itself: the first pictures of a new machine hold it up for seconds.
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: /a11y/, expect: { timeout: 15_000 } },
    // Playwright's Firefox shows the numbers of a picture as they are. This turns on what people's Firefox does: a picture with a color profile is shown as that says.
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'gfx.color_management.mode': 2 } } }, testIgnore: /a11y/, expect: { timeout: 15_000 } },
  ],
  webServer: live ? undefined : {
    command: 'npx next start -p 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
