#!/usr/bin/env node
/**
 * Generates the marketing numbers shown on the landing page from the repo itself,
 * so they can never drift from reality the way hand-written copy does.
 *
 *   node scripts/generate-site-stats.mjs              # structural facts only (fast)
 *   node scripts/generate-site-stats.mjs --with-tests # also re-runs the suite for the test count
 *
 *   node scripts/generate-site-stats.mjs --check      # write nothing; exit 1 if the committed file is stale
 *   node scripts/generate-site-stats.mjs --offline    # never ask npm; keep the last known publishedVersion
 *
 * The structural facts (component count, preset counts) are cheap and exact, so they
 * regenerate on every dev/build. The test count needs a real run, so it refreshes only
 * on --with-tests and is otherwise carried over from the previously generated file.
 *
 * Two versions, never confused:
 *   sourceVersion     packages/volt/package.json - what the repository will publish next
 *   publishedVersion  npm's `latest` dist-tag for @voltui/components - what a visitor can install
 *
 * The site advertises publishedVersion only. A version bump in the source therefore cannot announce
 * a release before npm has it. publishedVersion is read from the registry at generation time
 * (every dev/build); if npm cannot be reached, or answers something unusable, the value already in
 * the committed file is kept and a warning is printed - the build never fails on the network and
 * never invents a number. `--check` and `--offline` never touch the network, and `--check` ignores
 * publishedVersion (it is the one field that legitimately moves without a commit).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePublishedVersion } from './lib/published-version.mjs';
import { RENDERLESS_FAMILIES } from './lib/component-count.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = resolve(root, 'apps/web/src/app/lib/generated/site-stats.ts');
/**
 * Source and published versions of all three packages, for version-aware notices on both sites and
 * the MCP server (packages/shared/lib/release-capabilities.ts). Same rules as publishedVersion:
 * npm's `latest`, the last known value when npm cannot be read, never the source version.
 */
const RELEASES_OUTPUT = resolve(root, 'packages/shared/lib/release-availability.generated.ts');
const RELEASE_PACKAGES = [
  ['@voltui/components', 'packages/volt/package.json'],
  ['@voltui/cli', 'cli/package.json'],
  ['@voltui/agent', 'cli/agent/package.json'],
];

const countDirs = relativePath =>
  readdirSync(resolve(root, relativePath), { withFileTypes: true }).filter(entry =>
    entry.isDirectory()
  ).length;

const countCssPresets = relativePath =>
  readdirSync(resolve(root, relativePath)).filter(file => file.endsWith('.css')).length;

/** Reads the test count from the last generated file so a fast run never invents a number. */
function previousTestCount() {
  try {
    const match = readFileSync(OUTPUT, 'utf8').match(/tests: (\d+)/);
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
}

function runTestCount() {
  const reportPath = resolve(root, 'node_modules/.cache/site-stats-vitest.json');
  mkdirSync(dirname(reportPath), { recursive: true });

  try {
    execFileSync(
      'pnpm',
      ['exec', 'vitest', '--run', '--reporter=json', `--outputFile=${reportPath}`],
      { cwd: root, stdio: 'ignore' }
    );
    const report = JSON.parse(readFileSync(reportPath, 'utf8'));
    return report.numPassedTests ?? report.numTotalTests ?? null;
  } catch {
    console.warn('[site-stats] test run failed; keeping the previous test count');
    return null;
  } finally {
    rmSync(reportPath, { force: true });
  }
}

const sourceVersion = () =>
  JSON.parse(readFileSync(resolve(root, 'packages/volt/package.json'), 'utf8')).version;

/** The last publishedVersion written to the generated file, or null. */
function previousPublishedVersion() {
  try {
    return readFileSync(OUTPUT, 'utf8').match(/publishedVersion: '([^']+)'/)?.[1] ?? null;
  } catch {
    return null;
  }
}

const withTests = process.argv.includes('--with-tests');
const version = sourceVersion();
const fixtureArg = process.argv.find(arg => arg.startsWith('--published-from='));
const checking = process.argv.includes('--check');
const publishedVersion = checking
  ? previousPublishedVersion()
  : await resolvePublishedVersion({
      previous: previousPublishedVersion(),
      offline: process.argv.includes('--offline'),
      fixture: fixtureArg?.slice('--published-from='.length),
    });
/** The last published version recorded for each package in the availability file. */
function previousReleases() {
  try {
    const text = readFileSync(RELEASES_OUTPUT, 'utf8');
    return Object.fromEntries(
      RELEASE_PACKAGES.map(([name]) => [
        name,
        text.match(new RegExp(`'${name}': \\{ source: '[^']+', published: '([^']+)'`))?.[1] ?? null,
      ])
    );
  } catch {
    return {};
  }
}
const lastReleases = previousReleases();
const releases = [];
for (const [name, file] of RELEASE_PACKAGES) {
  const source = JSON.parse(readFileSync(resolve(root, file), 'utf8')).version;
  const previous = name === '@voltui/components' ? publishedVersion : (lastReleases[name] ?? null);
  const published =
    checking || name === '@voltui/components'
      ? previous
      : await resolvePublishedVersion({
          name,
          previous,
          offline: process.argv.includes('--offline'),
        });
  releases.push([name, source, published]);
}
const releasesContents = `// GENERATED FILE - do not edit by hand. Regenerate with: pnpm stats
// \`source\` is the version in this repository (the next release); \`published\` is npm's \`latest\`, read
// at generation time (the last known value when npm could not be read; never the source version).
import type { PackageName, PackageRelease } from './release-capabilities';

export const RELEASES: Readonly<Record<PackageName, PackageRelease>> = {
${releases
  .map(
    ([name, source, published]) =>
      `  '${name}': { source: '${source}', published: ${published ? `'${published}'` : 'null'} },`
  )
  .join('\n')}
};
`;

/**
 * The one public component count: what a visitor can open in the gallery. The library folders plus the
 * layout ones (`sidebar`), without the families that render nothing (`theme`: a provider and a guide).
 * product-facts.spec.ts fails when it stops matching the gallery.
 */
const components =
  countDirs('packages/volt/src/lib/components') +
  countDirs('packages/volt/src/lib/layouts') -
  RENDERLESS_FAMILIES.length;
const colorPresets = countCssPresets('packages/volt/src/themes/colors');
const stylePresets = countCssPresets('packages/volt/src/themes/styles');
const tests = (withTests ? runTestCount() : null) ?? previousTestCount();

if (publishedVersion === null) {
  console.error(
    '[site-stats] no published version known: npm was unreachable and the generated file has none.\n' +
      'Run `pnpm stats` once with network access and commit the result.'
  );
  process.exit(1);
}

if (tests === null) {
  console.error('[site-stats] no test count available; run once with --with-tests');
  process.exit(1);
}

const contents = `// GENERATED FILE - do not edit by hand.
// Regenerate with: pnpm stats (structural only) or pnpm stats:full (re-runs the suite).
export const SITE_STATS = {
  /** packages/volt/package.json: the next release. NOT what the site advertises as installable. */
  sourceVersion: '${version}',
  /** npm's \`latest\` for @voltui/components, read at build time with the last known value as fallback. */
  publishedVersion: '${publishedVersion}',
  components: ${components},
  tests: ${tests},
  colorPresets: ${colorPresets},
  stylePresets: ${stylePresets},
  themeCombos: ${colorPresets * stylePresets},
} as const;
`;

let previous = '';
try {
  previous = readFileSync(OUTPUT, 'utf8');
} catch {
  previous = '';
}

// CI path: the dev/build hooks rewrite this file, which would hide a forgotten commit. `--check`
// only compares. The test count is carried over, so a release bump or a component added without
// running `pnpm stats` is the only way to fail here.
if (process.argv.includes('--check')) {
  let previousReleasesFile = '';
  try {
    previousReleasesFile = readFileSync(RELEASES_OUTPUT, 'utf8');
  } catch {
    previousReleasesFile = '';
  }
  if (previousReleasesFile !== releasesContents) {
    console.error(
      `[site-stats] ${RELEASES_OUTPUT} is stale (${releases.map(([n, s]) => `${n} ${s}`).join(', ')}).\n` +
        'Run `pnpm stats` and commit the result.'
    );
    process.exit(1);
  }
  if (previous !== contents) {
    console.error(
      `[site-stats] ${OUTPUT} is stale (source ${version}, published ${publishedVersion}, ${components} components).\n` +
        'Run `pnpm stats` and commit the result.'
    );
    process.exit(1);
  }
  console.log('[site-stats] up to date');
  process.exit(0);
}

mkdirSync(dirname(OUTPUT), { recursive: true });

let currentReleases = '';
try {
  currentReleases = readFileSync(RELEASES_OUTPUT, 'utf8');
} catch {
  currentReleases = '';
}
if (currentReleases !== releasesContents) {
  writeFileSync(RELEASES_OUTPUT, releasesContents);
  console.log(
    `[site-stats] wrote release availability: ${releases.map(([n, s, p]) => `${n} ${s} (npm ${p ?? '?'})`).join(', ')}`
  );
}

if (previous !== contents) {
  writeFileSync(OUTPUT, contents);
  console.log(
    `[site-stats] wrote source v${version}, published v${publishedVersion}, ${components} components, ${tests} tests, ${colorPresets * stylePresets} theme combos`
  );
}
