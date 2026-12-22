import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (`npm run build` first, then `next start`). WebGL uses
// SwiftShader so the tests also work on CI machines without a GPU.
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      // With hinting every letter is rounded to whole pixels: the widest that text gets, the same on every machine.
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--font-render-hinting=full'] } },
    },
    // Safari's engine: rendering, exports and shortcuts. Accessibility runs once, in Chromium.
    // Without a graphics card it draws WebGL inside the page itself: the first pictures of a new machine hold it up for seconds.
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: /a11y/, expect: { timeout: 15_000 } },
    // Firefox: that every tool opens and its files are right.
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: /(downloads|no-webgl)\.spec/ },
  ],
  webServer: {
    command: 'npx next start -p 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
