#!/usr/bin/env node
/**
 * The one required check. Fails closed: every job must be known here; a job the scope selected must
 * have succeeded; only a job the scope did not select may be skipped.
 *
 *   NEEDS='${{ toJSON(needs) }}' node scripts/ci-gate.mjs
 */
import { pathToFileURL } from 'node:url';

/** Job id → the scope that selects it; null means it always runs. */
export const JOBS = {
  changes: null,
  static: null,
  unit: null,
  packages: 'packages',
  published: 'published',
  contracts: 'contracts',
  compat: 'compat',
  quartz: 'quartz',
  consumer: 'consumer',
  build: 'web',
  e2e: 'web',
  ssr: 'web',
  parity: 'parity',
  'build-recipes': 'recipes',
  recipes: 'recipes',
  storybook: 'storybook',
};

/** @param {Record<string, { result?: string, outputs?: Record<string, string> }>} needs */
export function gate(needs) {
  const problems = [];
  const outputs = needs.changes?.outputs ?? {};
  if (needs.changes?.result !== 'success') problems.push('scope detection did not succeed');
  for (const name of Object.keys(needs)) {
    if (!(name in JOBS)) problems.push(`${name}: unknown job; add it to scripts/ci-gate.mjs`);
  }
  for (const [name, selector] of Object.entries(JOBS)) {
    const result = needs[name]?.result;
    if (!result) {
      problems.push(`${name}: no result (missing from verify's needs?)`);
      continue;
    }
    let required = true;
    if (selector) {
      const value = outputs[selector];
      if (value !== 'true' && value !== 'false') {
        problems.push(`${name}: scope "${selector}" was not decided`);
      }
      required = value !== 'false';
    }
    if (result !== 'success' && (required || result !== 'skipped')) {
      problems.push(`${name}: ${result}${required ? ' (required)' : ''}`);
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const needs = JSON.parse(process.env.NEEDS || '{}');
  for (const [name, job] of Object.entries(needs)) console.log(`${name}: ${job.result}`);
  const problems = gate(needs);
  if (problems.length) {
    console.error(`\nVerification failed:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log('\nEvery required job passed.');
}
