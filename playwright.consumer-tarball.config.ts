import { defineConfig, devices } from '@playwright/test';
import { evidenceOutputDir } from './e2e/utils/evidence';

/**
 * The apps are built and served by scripts/check-consumer.mjs (outside the repository, from the
 * packed tarballs); this config only runs the browser checks against E2E_CONSUMER_APPS.
 */
export default defineConfig({
  testDir: './e2e/consumer-tarball',
  testMatch: /consumer\.spec\.ts/,
  fullyParallel: true,
  retries: 0,
  outputDir: evidenceOutputDir('consumer-tarball'),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
