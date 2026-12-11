import { defineConfig, devices } from '@playwright/test';
import { evidenceOutputDir, htmlReporter } from './e2e/utils/evidence';

/**
 * Visual parity between the two headless engines (`e2e/visual-parity/`), in its own run: it loads
 * every component page once per engine, theme and state, which is too slow to ride along with the
 * docs e2e suite. It serves the docs site the same way `playwright.config.ts` does; point
 * `E2E_SERVER=preview` at a build to compare what is deployed rather than the dev server.
 *
 * Every comparison is engine against engine inside one browser, so the three projects are three
 * independent verdicts, never one browser's rendering held against another's.
 */
const port = Number(process.env['E2E_PORT'] ?? 5176);
const baseURL = `http://127.0.0.1:${port}`;
const serverMode = process.env['E2E_SERVER'] ?? 'dev';

export default defineConfig({
  testDir: './e2e/visual-parity',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A parity difference is deterministic; a retry would only hide a flaky fixture.
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  // `test-results/visual-parity` (the comparison evidence CI uploads) is written by the spec
  // itself, beside this suite's own Playwright output, never inside another suite's.
  outputDir: evidenceOutputDir('parity'),
  reporter: process.env.CI ? [['line'], htmlReporter('parity')] : 'line',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command:
      serverMode === 'preview'
        ? `pnpm exec vite preview --config apps/web/vite.config.ts --host 127.0.0.1 --port ${port} --strictPort`
        : `pnpm dev -- --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: process.env['PLAYWRIGHT_REUSE_SERVER'] === '1',
    timeout: 180_000,
  },
});
