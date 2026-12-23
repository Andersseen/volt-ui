#!/usr/bin/env node
/**
 * The package's entry points loaded together, from the built library (`pnpm build:lib` first).
 *
 *   - alone, no entry logs an Angular component id collision (NG0912);
 *   - the engine-free families are one class whichever entry they come from;
 *   - with both engines in one process, the collisions are exactly the known ones: components whose
 *     metadata is the same in both engines. A new one has to be looked at (does it have styles?).
 *
 * The coexistence contract is in docs/headless-backends.md.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FESM = join(import.meta.dirname, '../dist/volt/fesm2022');
const url = entry => pathToFileURL(join(FESM, `voltui-components${entry}.mjs`)).href;

const KNOWN = [
  'VoltDatePickerGrid',
  'VoltDateRangePicker',
  'VoltDrawerClose',
  'VoltDropdownMenuLabel',
  'VoltMeterTrack',
  'VoltSelectLabel',
  'VoltSelectSeparator',
  'VoltSidebar',
  'VoltSidebarContent',
  'VoltSidebarFooter',
  'VoltSidebarGroup',
  'VoltSidebarHeader',
  'VoltSidebarItem',
  'VoltTabsContent',
  'VoltTabsList',
  'VoltToastClose',
  'VoltToastDescription',
  'VoltToastTitle',
  'VoltToolbar',
  'VoltTooltipContent',
  'VoltVirtualOptions',
];

/** Child mode: load the entries given and report what Angular says and which exports are shared. */
if (process.argv[2] === '--load') {
  await import('@angular/compiler');
  const collisions = [];
  console.warn = message => {
    const name = /NG0912.*?Components '(\w+)'/s.exec(String(message))?.[1];
    if (name) collisions.push(name);
  };
  const [first, second] = await Promise.all(
    process.argv.slice(3).map(entry => import(url(entry === '.' ? '' : `-${entry}`)))
  );
  const values = Object.entries(first).filter(([, value]) => typeof value === 'function');
  const duplicated = second ? values.filter(([name, value]) => second[name] !== value) : [];
  console.log(JSON.stringify({ collisions, duplicated: duplicated.map(([name]) => name) }));
  process.exit(0);
}

if (!existsSync(join(FESM, 'voltui-components-shared.mjs'))) {
  console.error('dist/volt is missing: run `pnpm build:lib` first.');
  process.exit(1);
}
const load = (...entries) =>
  JSON.parse(
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--load', ...entries], {
      encoding: 'utf8',
      cwd: join(import.meta.dirname, '..'),
    })
  );

const problems = [];
for (const entry of ['.', 'quartz', 'shared']) {
  const { collisions } = load(entry);
  if (collisions.length) problems.push(`${entry} alone collides: ${collisions.join(', ')}`);
}
for (const entry of ['.', 'quartz']) {
  const { duplicated } = load('shared', entry);
  if (duplicated.length) problems.push(`${entry} has its own copy of: ${duplicated.join(', ')}`);
}
const both = load('.', 'quartz').collisions;
const added = both.filter(name => !KNOWN.includes(name));
const gone = KNOWN.filter(name => !both.includes(name));
if (added.length) problems.push(`new collision with both engines loaded: ${added.join(', ')}`);
if (gone.length) problems.push(`no longer collides, remove from KNOWN: ${gone.join(', ')}`);

if (problems.length) {
  console.error(problems.map(problem => `✖ ${problem}`).join('\n'));
  process.exit(1);
}
console.log(
  `Each entry loads without a component id collision; both together have the ${KNOWN.length} known ones.`
);
