import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import docs from '../playwright.config';
import consumerCli from '../playwright.consumer-cli.config';
import onboarding from '../playwright.consumer-onboarding.config';
import starters from '../playwright.consumer-starters.config';
import tarball from '../playwright.consumer-tarball.config';
import consumer from '../playwright.consumer.config';
import contracts from '../playwright.contracts.config';
import parity from '../playwright.parity.config';
import quartz from '../playwright.quartz-consumer.config';
import recipes from '../playwright.recipes.config';
import storybook from '../playwright.storybook.config';

// Only the config objects are read; Playwright itself does not load in the unit test environment.
vi.mock('@playwright/test', () => ({ defineConfig: config => config, devices: {}, test: {} }));

/*
 * A suite missing from every `testMatch` never runs and nothing says so (plan 14 found one that had
 * never executed). Every spec file under e2e/ belongs to exactly one Playwright config.
 */
const configs = {
  docs,
  consumerCli,
  onboarding,
  starters,
  tarball,
  consumer,
  contracts,
  parity,
  quartz,
  recipes,
  storybook,
};
const specs = readdirSync('e2e', { recursive: true })
  .filter(file => file.endsWith('.spec.ts') && !file.includes('node_modules'))
  .map(file => resolve(join('e2e', file)));
const list = value => [value ?? []].flat();

const owns = (config, file) =>
  file.startsWith(`${resolve(config.testDir)}/`) &&
  (config.testMatch === undefined || list(config.testMatch).some(re => re.test(file))) &&
  !list(config.testIgnore).some(re => re.test(file));

describe('Playwright discovery', () => {
  it.each(specs)('%s runs under exactly one config', file => {
    const owners = Object.entries(configs)
      .filter(([, config]) => owns(config, file))
      .map(([name]) => name);
    expect(owners).toHaveLength(1);
  });
});
