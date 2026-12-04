#!/usr/bin/env node
/**
 * Maintains the committed catalog snapshots used by tests and CI builds. Needs no token: it reads
 * Glossa's public delivery endpoint. Never writes to Glossa.
 *
 *   node scripts/i18n-snapshots.mjs check       offline: validate the committed snapshots
 *   node scripts/i18n-snapshots.mjs freshness   read-only: compare them with live Glossa
 *   node scripts/i18n-snapshots.mjs refresh     download, validate everything, then replace
 *
 * Exit codes of `freshness`: 0 current, 1 stale, 2 unavailable, 3 invalid, 4 missing-keys.
 */
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  catalogProblems,
  contractKeys,
  fetchCatalogs,
  freshness,
  LOCALES,
  serialize,
} from './lib/i18n-catalogs.mjs';

const I18N = new URL('../packages/shared/i18n/', import.meta.url);
const file = locale => fileURLToPath(new URL(`__fixtures__/${locale}.json`, I18N));
const read = locale => JSON.parse(readFileSync(file(locale), 'utf8'));
const committed = () => Object.fromEntries(LOCALES.map(locale => [locale, read(locale)]));
const requiredKeys = () => contractKeys(readFileSync(new URL('etyma.generated.ts', I18N), 'utf8'));

function fail(title, problems) {
  console.error(`${title}\n  ${problems.slice(0, 40).join('\n  ')}`);
  if (problems.length > 40) console.error(`  … and ${problems.length - 40} more`);
  process.exit(1);
}

const command = process.argv[2] ?? 'check';

if (command === 'check') {
  const catalogs = committed();
  const problems = catalogProblems(catalogs, requiredKeys());
  for (const locale of LOCALES) {
    if (readFileSync(file(locale), 'utf8') !== serialize(catalogs[locale])) {
      problems.push(`${locale}.json is not in canonical form: run \`pnpm i18n:snapshots refresh\``);
    }
  }
  if (problems.length) fail('Catalog snapshots are invalid:', problems);
  console.log(`catalog snapshots valid: ${LOCALES.join(', ')}`);
} else if (command === 'refresh') {
  // Everything is downloaded and validated before the first file changes. The committed contract
  // is not required here: a key removed in Glossa must be able to leave the snapshots.
  const catalogs = await fetchCatalogs().catch(error =>
    fail('Nothing was changed, the download failed:', [error.message])
  );
  const problems = catalogProblems(catalogs);
  if (problems.length) fail('Nothing was changed, the downloaded catalogs are invalid:', problems);
  const temporary = LOCALES.map(locale => `${file(locale)}.tmp`);
  try {
    LOCALES.forEach((locale, i) => writeFileSync(temporary[i], serialize(catalogs[locale])));
    LOCALES.forEach((locale, i) => renameSync(temporary[i], file(locale)));
  } finally {
    temporary.forEach(path => rmSync(path, { force: true }));
  }
  console.log(
    'catalog snapshots refreshed; run `pnpm build` to refresh the contract if keys changed'
  );
} else if (command === 'freshness') {
  const { state, details } = await freshness({
    committed: committed(),
    requiredKeys: requiredKeys(),
  });
  console.log(`catalogs: ${state}`);
  for (const detail of details.slice(0, 40)) console.log(`  ${detail}`);
  process.exit({ current: 0, stale: 1, unavailable: 2, invalid: 3, 'missing-keys': 4 }[state]);
} else {
  fail('Unknown command:', [`${command} (check | freshness | refresh)`]);
}
