#!/usr/bin/env node
/**
 * The visual parity inventory covers every Volt family, or says why not.
 *
 * `e2e/visual-parity/inventory.json` lists, per family, the docs page whose live demo is rendered
 * once per headless engine and compared (`e2e/visual-parity/visual-parity.spec.ts`). The families
 * are not typed here: they come from the same classification the manifest and the CLI use
 * (`cli/lib/backend-support.js`). This fails when
 *
 *   - a family has neither an entry nor an exclusion with a reason (a new family cannot ship
 *     without a parity fixture or a documented exclusion);
 *   - an entry or an exclusion names a family that no longer exists, or a family has both;
 *   - an entry's page has no demo host (`apps/web/src/app/demos/`) and no Doqs page;
 *   - a known difference has no reason, or a state has no steps.
 *
 * It does not run a browser: `pnpm test:e2e:parity` does.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { assertBackendSupport, classifyBackends } = require('../cli/lib/backend-support.js');

const families = assertBackendSupport(classifyBackends(ROOT)).families;
const inventory = JSON.parse(readFileSync(join(ROOT, 'e2e/visual-parity/inventory.json'), 'utf8'));
const problems = [];
const KINDS = new Set(['structure', 'role', 'rect', 'style']);
const ACTIONS = ['click', 'hover', 'focus', 'fill', 'press'];

for (const name of Object.keys(families)) {
  const listed = name in inventory.families;
  const excluded = name in inventory.excluded;
  if (!listed && !excluded) {
    problems.push(`${name}: no parity fixture and no exclusion (add it to inventory.json)`);
  }
  if (listed && excluded) problems.push(`${name}: both a fixture and an exclusion`);
}
for (const [name, reason] of Object.entries(inventory.excluded)) {
  if (!(name in families)) problems.push(`${name}: excluded, but it is not a Volt family`);
  if (typeof reason !== 'string' || reason.trim().length < 20) {
    problems.push(`${name}: an exclusion needs a reason`);
  }
}
for (const [name, entry] of Object.entries(inventory.families)) {
  if (!(name in families)) {
    problems.push(`${name}: listed, but it is not a Volt family`);
    continue;
  }
  const hostPage = join(ROOT, 'apps/web/src/app/demos', `${entry.page}.demo.ts`);
  const doqsPage = join(ROOT, 'apps/web/src/authoring/docs/components', `${entry.page}.md`);
  if (!existsSync(hostPage) && !existsSync(doqsPage)) {
    problems.push(`${name}: page "${entry.page}" has no demo host and no Doqs page`);
  }
  for (const [state, steps] of Object.entries(entry.states ?? {})) {
    if (!Array.isArray(steps) || !steps.length) problems.push(`${name}: state "${state}" is empty`);
    for (const step of steps ?? []) {
      if (!ACTIONS.some(action => action in step)) {
        problems.push(`${name}: a step of "${state}" has no action (${ACTIONS.join(', ')})`);
      }
    }
  }
  for (const known of entry.known ?? []) {
    if (!KINDS.has(known.kind)) problems.push(`${name}: unknown difference kind "${known.kind}"`);
    if (typeof known.reason !== 'string' || known.reason.trim().length < 20) {
      problems.push(`${name}: a known difference needs a reason`);
    }
    if (known.state && !(known.state === 'initial' || known.state in (entry.states ?? {}))) {
      problems.push(
        `${name}: a known difference names the state "${known.state}", which is not listed`
      );
    }
  }
}

const total = Object.keys(families).length;
const separate = Object.entries(families).filter(([, f]) => f.status === 'separate');
const states = Object.values(inventory.families).reduce(
  (sum, entry) => sum + 1 + Object.keys(entry.states ?? {}).length,
  0
);
const known = Object.values(inventory.families).reduce(
  (sum, entry) => sum + (entry.known ?? []).length,
  0
);

if (problems.length) {
  console.error(`check:visual-parity — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(
  `check:visual-parity — ${Object.keys(inventory.families).length} of ${total} families have a fixture ` +
    `(${separate.length} with two implementations), ${Object.keys(inventory.excluded).length} excluded with a reason; ` +
    `${states} states, ${known} known differences recorded.`
);
