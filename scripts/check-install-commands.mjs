#!/usr/bin/env node
/**
 * Runs the install commands the READMEs, guides, sites and the CLI give, in clean projects.
 *
 * For each Angular major in the package's peer range, with npm and pnpm, with and without a lockfile:
 * a project that looks like a fresh `ng new` (Angular, no CDK) runs every documented command for that
 * major with the manager's normal peer resolution. A resolution error, an unmet peer or a CDK of
 * another major fails the check. The library is the one built from this source, served as a tarball in
 * place of the registry version, so a peer range that breaks a command is caught before it is released.
 *
 * Resolution is what differs between the cases, so they resolve without downloading; one npm install
 * per major is then done for real and loaded.
 *
 *   node scripts/check-install-commands.mjs [--no-build]
 */
import { execFile } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { packageCommands, publishedTexts } from './lib/published-texts.mjs';

const exec = promisify(execFile);
const ROOT = join(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'volt-install-'));
const run = async (command, args, cwd) => {
  try {
    const { stdout, stderr } = await exec(command, args, { cwd, maxBuffer: 1 << 26 });
    return { ok: true, out: stdout + stderr };
  } catch (error) {
    return { ok: false, out: `${error.stdout ?? ''}${error.stderr ?? ''}` || String(error) };
  }
};

if (!process.argv.includes('--no-build') || !existsSync(join(ROOT, 'dist/volt/package.json'))) {
  const built = await run('pnpm', ['build:lib'], ROOT);
  if (!built.ok) {
    console.error(built.out);
    process.exit(1);
  }
}
const lib = JSON.parse(readFileSync(join(ROOT, 'dist/volt/package.json'), 'utf8'));
const packed = await run('npm', ['pack', '--pack-destination', work], join(ROOT, 'dist/volt'));
if (!packed.ok) throw new Error(packed.out);
const tarball = join(work, `voltui-components-${lib.version}.tgz`);

const ranges = [...lib.peerDependencies['@angular/core'].matchAll(/\^(\d+)\.\d+\.\d+/g)].map(
  ([range, major]) => ({ range, major })
);
/** The commands as documented, with the major filled in and other placeholders (`<packages>`) left out. */
const documented = major => {
  const commands = publishedTexts(ROOT)
    .flatMap(({ text }) => packageCommands(text))
    .map(command => command.replace(/<[^>]*major>/g, major).replace(/\s+<[^>]+>/g, ''))
    .filter(command => new RegExp(`@angular/cdk@${major}\\b`).test(command))
    .map(command => command.replace(/^(?:npm (?:install|i)|pnpm add|yarn add)\s+/, ''));
  return [
    ...new Set([
      ...commands,
      `ng-primitives @angular/cdk@${major} class-variance-authority clsx tailwind-merge`,
    ]),
  ];
};

function project(name, range) {
  const dir = join(work, name);
  mkdirSync(dir, { recursive: true });
  const angular = ['common', 'compiler', 'core', 'forms', 'platform-browser', 'router'];
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({
      name: 'app',
      private: true,
      dependencies: {
        ...Object.fromEntries(angular.map(pkg => [`@angular/${pkg}`, range])),
        rxjs: '~7.8.0',
        tslib: '^2.3.0',
      },
    })
  );
  return dir;
}

const cases = [];
for (const { range, major } of ranges) {
  const base = project(`base-${major}`, range);
  const locks = await Promise.all([
    run('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], base),
    run('pnpm', ['install', '--lockfile-only', '--ignore-workspace'], base),
  ]);
  for (const lock of locks) if (!lock.ok) throw new Error(lock.out);
  for (const command of documented(major)) {
    for (const manager of ['npm', 'pnpm']) {
      for (const locked of [true, false])
        cases.push({ range, major, command, manager, locked, base });
    }
  }
}

const results = [];
async function check({ range, major, command, manager, locked, base }, index) {
  const dir = project(`case-${index}`, range);
  const lockfile = manager === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml';
  if (locked) cpSync(join(base, lockfile), join(dir, lockfile));
  const specs = command.replace('@voltui/components', `file:${tarball}`).split(/\s+/);
  const { ok, out } =
    manager === 'npm'
      ? await run(
          'npm',
          ['install', '--package-lock-only', '--no-audit', '--no-fund', ...specs],
          dir
        )
      : await run('pnpm', ['add', '--lockfile-only', '--ignore-workspace', ...specs], dir);
  const lock = existsSync(join(dir, lockfile)) ? readFileSync(join(dir, lockfile), 'utf8') : '';
  const cdk =
    manager === 'npm'
      ? lock && JSON.parse(lock).packages['node_modules/@angular/cdk']?.version
      : /'@angular\/cdk@([\d.]+)'/.exec(lock)?.[1];
  const problem = !ok
    ? (/ERESOLVE[^\n]*/.exec(out)?.[0] ?? out.slice(-400))
    : /unmet peer/.test(out)
      ? 'unmet peer'
      : cdk?.split('.')[0] !== major
        ? `@angular/cdk ${cdk}`
        : null;
  results.push({
    label: `Angular ${major}, ${manager}${locked ? ', lockfile' : ''}: ${command}`,
    problem,
  });
  rmSync(dir, { recursive: true, force: true });
}
const queue = cases.map((entry, index) => () => check(entry, index));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await next();
  })
);

// The failure this check exists for: without a major, npm has to refuse on every older Angular. If it
// starts to resolve, the documented commands can be simplified.
for (const { range, major } of ranges.slice(0, 1)) {
  const dir = project(`plain-${major}`, range);
  const { ok } = await run(
    'npm',
    ['install', '--package-lock-only', `file:${tarball}`, '@angular/cdk'],
    dir
  );
  console.log(
    `  note: without a CDK major, Angular ${major} ${ok ? 'now resolves' : 'fails with ERESOLVE'}`
  );
}

await Promise.all(
  ranges.map(async ({ range, major }) => {
    const dir = project(`real-${major}`, range);
    const install = await run(
      'npm',
      ['install', '--no-audit', '--no-fund', `file:${tarball}`, `@angular/cdk@${major}`],
      dir
    );
    const tree = install.ok ? await run('npm', ['ls', '--all'], dir) : install;
    results.push({
      label: `Angular ${major}, npm: real install, valid tree`,
      problem: tree.ok ? null : tree.out.slice(-600),
    });
  })
);

rmSync(work, { recursive: true, force: true });
const failed = results.filter(result => result.problem);
for (const { label, problem } of results.sort((a, b) => a.label.localeCompare(b.label))) {
  console.log(`${problem ? '✖' : '✓'} ${label}${problem ? `\n    ${problem}` : ''}`);
}
console.log(`\n${results.length - failed.length} of ${results.length} installs resolve.`);
process.exit(failed.length ? 1 : 0);
