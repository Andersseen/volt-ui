#!/usr/bin/env node
/**
 * Which CI jobs a pull request needs, from the files it changes. Pushes (main), the weekly run and
 * manual runs always run every job: that full run is what a release is authorised from.
 *
 * Each rule names a responsibility and the jobs it can affect. The result is the union over every
 * changed path (a rename counts as both paths). A path no rule claims, an empty or unreadable diff
 * and an unknown event select everything. `static` and `unit` always run and are not listed here.
 *
 *   node scripts/ci-scope.mjs      in CI: reads EVENT and BASE, writes $GITHUB_OUTPUT
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SCOPES = [
  'packages', // library/CLI/agent packs, copied source, examples, consumer e2e
  'published', // what npm serves versus what the docs claim, and the upgrade path
  'contracts', // default-backend browser contracts
  'compat', // packed package per Angular major
  'quartz', // packed Quartz consumer
  'consumer', // packed tarballs in an isolated app
  'web', // docs build, e2e, SSR
  'parity', // the two engines compared on the docs demos (needs the docs build, so rules pair it with web)
  'recipes', // Recipes build, SSR, e2e
  'storybook',
];

/** First match wins. */
export const RULES = [
  // Plans and engineering notes: nothing installs or executes them.
  ['repository docs', /^(specs\/|docs\/(?!doqs-docs|recipes-app)[^/]+\.md$|docs\/quality\/)/, []],
  // Guides a consumer follows: static and unit checks compare them with the library.
  [
    'root guides',
    /^(README|CLI|CHANGELOG|RELEASING|CONTRIBUTING|AGENTS|CLAUDE|VOLT_UI_PROMPT)\.md$/,
    [],
  ],
  ['agent skills', /^(cli\/agent\/skills\/|\.agents\/|\.claude\/)/, ['packages', 'published']],
  ['agent installer', /^cli\/agent\//, ['packages', 'published', 'consumer']],
  ['cli', /^cli\//, ['packages', 'published', 'consumer', 'quartz']],
  ['mcp', /^apps\/web\/src\/server\//, ['web', 'packages', 'published']],
  // Snippets and usage examples are compiled by the packages job.
  ['site snippets', /^apps\/web\/src\/app\/lib\//, ['web', 'packages']],
  // The parity suite reads the live demos of the component pages, so a demo change can move it.
  // The parity job also runs the Quartz demo-loading recovery in each of its browsers.
  [
    'visual parity',
    /^(e2e\/visual-parity\/|e2e\/(backend-loading|motion-lifecycle)\.spec\.ts$|playwright\.parity\.config\.ts$|apps\/web\/src\/app\/(pages\/\(components-docs\)|components\/demo)\/)/,
    ['web', 'parity'],
  ],
  [
    'website',
    /^(apps\/web\/|e2e\/[^/]+\.spec\.ts$|playwright\.config\.ts$|docs\/doqs-docs\.md$)/,
    ['web'],
  ],
  // Composition sources are compiled in a consumer workspace and shipped by the CLI.
  [
    'composition sources',
    /^apps\/recipes\/src\/app\/(blocks|layouts|patterns|starters)\//,
    ['recipes', 'packages'],
  ],
  [
    'recipes app',
    /^(apps\/recipes\/|e2e\/recipes\/|playwright\.recipes\.config\.ts$|docs\/recipes-app\.md$)/,
    ['recipes'],
  ],
  [
    'storybook',
    /^(stories\/|\.storybook\/|e2e\/storybook\/|playwright\.storybook\.config\.ts$)/,
    ['storybook'],
  ],
  [
    'quartz backend',
    /^(packages\/volt\/src\/lib\/quartz\/|packages\/volt\/quartz\/|e2e\/quartz-consumer\/)/,
    // Also the docs demos that run on it (parity) and the two-engine dialog contract (contracts).
    ['packages', 'published', 'quartz', 'consumer', 'contracts', 'web', 'parity'],
  ],
  [
    'default-backend contracts',
    /^(e2e\/contracts\/|playwright\.contracts\.config\.ts$)/,
    ['contracts', 'compat'],
  ],
  [
    'consumer fixtures',
    /^(e2e\/consumer\/|playwright\.consumer[^/]*\.config\.ts$)/,
    ['packages', 'contracts', 'compat', 'consumer'],
  ],
  // Everything else is shared: library, themes, packages/shared, scripts, dependencies, workflows.
];

/** @param {string[]} files @returns {Record<string, boolean>} */
export function scope(files) {
  const selected = new Set();
  let full = files.length === 0;
  for (const file of files) {
    // Specs beside the source are run by the unit job, which always runs.
    if (/^(packages|apps|scripts|cli)\/.*\.spec\.(ts|mjs|js)$/.test(file)) continue;
    const rule = RULES.find(([, re]) => re.test(file));
    if (!rule) full = true;
    else rule[2].forEach(name => selected.add(name));
  }
  return Object.fromEntries(SCOPES.map(name => [name, full || selected.has(name)]));
}

/** Changed paths of a pull request, or null when they cannot be known. */
export function changedFiles(base, run = execFileSync) {
  try {
    return run('git', ['diff', '--name-only', '--no-renames', `${base}...HEAD`], {
      encoding: 'utf8',
    })
      .split('\n')
      .filter(Boolean);
  } catch {
    return null;
  }
}

/** @param {{ event?: string, base?: string }} input */
export function plan({ event, base }, run = execFileSync) {
  const files = event === 'pull_request' && base ? changedFiles(base, run) : null;
  return { files, result: scope(files ?? []) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { files, result } = plan({ event: process.env.EVENT, base: process.env.BASE });
  console.log(
    files
      ? `${files.length} changed file(s):\n  ${files.join('\n  ')}`
      : `${process.env.EVENT}: full verification`
  );
  console.log(`scope: ${JSON.stringify(result)}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      Object.entries(result)
        .map(([key, value]) => `${key}=${value}\n`)
        .join('')
    );
  }
}
