import { defineConfig, devices } from '@playwright/test';

/* `npm test` serves the repository the way GitHub Pages does and runs the
   journeys in tests/. The scene is drawn in software, so no GPU is needed. */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  timeout: 40_000,
  expect: { timeout: 8_000 },
  reporter: [['list']],
  webServer: { command: 'node scripts/serve.mjs', port: 4173, reuseExistingServer: true },
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
});
