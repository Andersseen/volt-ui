#!/usr/bin/env node
/**
 * Upgrading a copy-and-own project: the CLI npm serves creates it, the CLI in this repository then
 * works on it. Nothing the consumer wrote may change without --force, a refusal must say why, and the
 * resulting mix of old and new copies must still compile.
 *
 *   pnpm check:upgrade      (needs the npm registry and a built workspace)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Inside the repository, so the copies resolve Angular and ng-primitives from its node_modules.
const OUT = join(ROOT, 'dist/check-upgrade');
const tools = mkdtempSync(join(tmpdir(), 'volt-published-cli-'));

execFileSync(
  'npm',
  ['install', '--prefix', tools, '--no-audit', '--no-fund', '@voltui/cli@latest'],
  {
    stdio: 'ignore',
  }
);
const OLD = join(tools, 'node_modules/@voltui/cli/bin/volt');
const NEW = join(ROOT, 'cli/bin/volt');
execFileSync('node', [join(ROOT, 'cli/generate-manifest.js')], { stdio: 'ignore' });
const published = JSON.parse(
  readFileSync(join(tools, 'node_modules/@voltui/cli/package.json'), 'utf8')
).version;
console.log(`published @voltui/cli ${published} → the CLI in this repository`);

function volt(bin, dir, args, expected = 0) {
  const result = spawnSync('node', [bin, ...args], { cwd: dir, encoding: 'utf8' });
  const out = `${result.stdout}${result.stderr}`;
  if (result.status !== expected) {
    throw new Error(`volt ${args.join(' ')} exited ${result.status}, expected ${expected}\n${out}`);
  }
  return out;
}

function check(condition, message) {
  if (!condition) throw new Error(`✖ ${message}`);
  console.log(`  ✔ ${message}`);
}

function tree(dir, base = dir, out = {}) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) tree(full, base, out);
    else out[relative(base, full)] = readFileSync(full, 'utf8');
  }
  return out;
}
const same = (a, b) =>
  JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/** A project made by the published CLI, with one customised component. */
function oldProject(name, { track }) {
  const dir = join(OUT, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), '{ "private": true }\n');
  volt(OLD, dir, ['init']);
  volt(OLD, dir, ['add', 'button', 'input', 'select', 'card', ...(track ? ['--track'] : [])]);
  appendFileSync(join(dir, 'src/app/ui/button/button.ts'), '\n// consumer change\n');
  return { dir, ui: join(dir, 'src/app/ui') };
}

function compile(dir, label) {
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      extends: join(ROOT, 'tsconfig.json'),
      compilerOptions: { noEmit: true, rootDir: ROOT },
      angularCompilerOptions: { strictTemplates: true },
      include: [],
      files: Object.keys(tree(join(dir, 'src')))
        .filter(file => file.endsWith('.ts'))
        .map(file => `src/${file}`),
    })
  );
  execFileSync(join(ROOT, 'node_modules/.bin/ngc'), ['-p', join(dir, 'tsconfig.json')], {
    stdio: 'inherit',
  });
  check(true, `${label} compiles`);
}

rmSync(OUT, { recursive: true, force: true });
try {
  console.log('\n▶ tracked project with a customised Button');
  const tracked = oldProject('tracked', { track: true });
  compile(tracked.dir, 'the project the published CLI made');
  let before = tree(tracked.ui);
  volt(NEW, tracked.dir, ['diff', 'button', 'input', 'select', 'card'], 1);
  check(same(before, tree(tracked.ui)), 'volt diff changes no file');

  let out = volt(NEW, tracked.dir, ['add', 'radio', 'combobox'], 1);
  check(
    same(before, tree(tracked.ui)),
    'adding components that need a newer helper writes nothing'
  );
  check(
    /volt-ids\.ts[^\n]*not edited since @voltui\/cli/.test(out) && out.includes('volt diff'),
    'the refusal names the untouched helper, the CLI that copied it and the read-only diff'
  );

  volt(NEW, tracked.dir, ['add', 'radio', 'combobox', '--force']);
  let after = tree(tracked.ui);
  check(
    after['button/button.ts'] === before['button/button.ts'] &&
      after['input/input.ts'] === before['input/input.ts'],
    'the explicit --force leaves the customised and the unrelated copies alone'
  );
  compile(tracked.dir, 'old copies beside new ones');
  volt(NEW, tracked.dir, ['add', 'radio', 'combobox']);
  check(same(after, tree(tracked.ui)), 'installing the same components again changes nothing');

  before = tree(tracked.ui);
  out = volt(NEW, tracked.dir, ['add', 'button'], 1);
  check(
    same(before, tree(tracked.ui)) && !/button\.ts[^\n]*not edited/.test(out),
    'the customised Button is protected and never called untouched'
  );
  volt(NEW, tracked.dir, ['add', 'button', '--force']);
  check(
    !tree(tracked.ui)['button/button.ts'].includes('consumer change'),
    'only an explicit --force replaces the customisation'
  );

  console.log('\n▶ tracked project with an edited shared helper');
  const edited = oldProject('edited-helper', { track: true });
  appendFileSync(join(edited.ui, 'volt-ids.ts'), '\n// consumer helper change\n');
  before = tree(edited.ui);
  out = volt(NEW, edited.dir, ['add', 'radio'], 1);
  check(
    same(before, tree(edited.ui)) && !out.includes('not edited since'),
    'an edited helper stops the add without claiming it was untouched'
  );

  console.log('\n▶ untracked project');
  const untracked = oldProject('untracked', { track: false });
  before = tree(untracked.ui);
  out = volt(NEW, untracked.dir, ['add', 'radio'], 1);
  check(
    same(before, tree(untracked.ui)) && !out.includes('not edited since'),
    'without a record nothing is assumed about who changed a file'
  );
  out = volt(NEW, untracked.dir, ['diff', 'button'], 1);
  check(out.includes('unknown-origin'), 'volt diff reports an unknown origin');
  check(!existsSync(join(untracked.ui, '.volt-ui.json')), 'no provenance record is invented');

  console.log('\n✔ upgrade check passed');
} finally {
  rmSync(tools, { recursive: true, force: true });
}
