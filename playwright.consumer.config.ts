import { defineConfig, devices } from '@playwright/test';
import { evidenceOutputDir, htmlReporter } from './e2e/utils/evidence';

const port = Number(process.env['E2E_CONSUMER_PORT'] ?? 5184);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  testMatch: /e2e\/consumer(-workflow|-async)?\.spec\.ts/,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  outputDir: evidenceOutputDir('consumer'),
  reporter: [htmlReporter('consumer')],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Focus and dialog behaviour differ per engine. CI installs Chromium only, so the others are
    // opt-in: `E2E_ALL_BROWSERS=1 pnpm test:e2e:consumer`.
    ...(process.env['E2E_ALL_BROWSERS']
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
  webServer: {
    command: `pnpm exec vite --config e2e/consumer/vite.config.ts --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: process.env['PLAYWRIGHT_REUSE_SERVER'] === '1',
  },
});
