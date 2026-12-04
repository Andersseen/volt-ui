#!/usr/bin/env node
/**
 * Reads a built application and proves which catalog endpoint it was built with: both the Cloudflare
 * server output (SSR) and the browser bundle (hydration) must carry it.
 *
 *   node scripts/check-i18n-origin.mjs --app web|recipes            fixtures if VITE_I18N_REMOTE is set
 *   node scripts/check-i18n-origin.mjs --app web --expect live      what a deployment must pass
 */
import { originProblems, readBuild } from './lib/i18n-origin.mjs';
import { LIVE_REMOTE } from './lib/i18n-catalogs.mjs';

const value = name => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const app = value('--app') ?? 'web';
const override = process.env.VITE_I18N_REMOTE;
const expect = value('--expect') ?? (override ? 'override' : 'live');
const expected = expect === 'live' ? LIVE_REMOTE : override;
if (!expected) {
  console.error('--expect override needs VITE_I18N_REMOTE');
  process.exit(1);
}
const problems = originProblems(readBuild(app), expected);
if (problems.length) {
  console.error(`${app}: built with the wrong catalog endpoint\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`${app}: server and client bundles read ${expected}`);
