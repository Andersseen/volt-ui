import { defineConfig, devices } from '@playwright/test';
import { evidenceOutputDir, htmlReporter } from './e2e/utils/evidence';

const port = Number(process.env['E2E_PORT'] ?? 5174);
const baseURL = `http://127.0.0.1:${port}`;
const serverMode = process.env['E2E_SERVER'] ?? 'dev';
const webServerCommand =
  serverMode === 'wrangler'
    ? `pnpm exec wrangler pages dev --ip 127.0.0.1 --port ${port}`
    : serverMode === 'preview'
      ? `pnpm exec vite preview --config apps/web/vite.config.ts --host 127.0.0.1 --port ${port} --strictPort`
      : `pnpm dev -- --host 127.0.0.1 --port ${port}`;

export default defineConfig({
  testDir: './e2e',
  // contracts/ has its own config and server (playwright.contracts.config.ts).
  testIgnore: [
    /consumer(-cli)?(-workflow|-async|-themes)?\.spec\.ts/,
    /storybook\//,
    /contracts\//,
    // Served and run by scripts/check-quartz-consumer.mjs (playwright.quartz-consumer.config.ts).
    /quartz-consumer\//,
    // Built, served and run by scripts/check-consumer.mjs.
    /consumer-(onboarding|starters|tarball)\//,
    // The Recipes app has its own config and server (playwright.recipes.config.ts).
    /recipes\//,
    // Engine-against-engine visual parity has its own run (playwright.parity.config.ts).
    /visual-parity\//,
  ],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  outputDir: evidenceOutputDir('docs'),
  reporter: [htmlReporter('docs')],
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
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      // Only the backend-loading recovery runs in WebKit: how a browser treats a failed module
      // import differs between engines, and that is the point of the test. The motion
      // lifecycle regression (VOLT-AUD-014) runs here too: WebKit threw its own variant. So does the
      // accessibility spec: keyboard scrolling and focus differ most in this engine.
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: /(a11y-site|backend-loading|motion-lifecycle)\.spec\.ts/,
    },
  ],
  webServer: {
    command: webServerCommand,
    // wrangler runs from the app's folder so its wrangler.toml (output dir, compatibility date) applies.
    cwd: serverMode === 'wrangler' ? 'apps/web' : undefined,
    url: baseURL,
    reuseExistingServer: process.env['PLAYWRIGHT_REUSE_SERVER'] === '1',
  },
});
