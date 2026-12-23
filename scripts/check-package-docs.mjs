#!/usr/bin/env node
/**
 * Packs the three publishable packages for real and checks the documentation a consumer reads in
 * each tarball, not in the repository: what npm shows is the README inside the tarball, and what
 * `--help` prints is the packed executable's.
 *
 * For every package: README.md and LICENSE are in the tarball, the README's heading is the package's
 * name, it pins no version (a candidate must not say a version is on npm before it is), and no code
 * block imports a workspace-only path (`from 'volt'`, `@shared/`, a relative import).
 *
 *   @voltui/components  every `@voltui/components…` specifier the README uses is an export of the
 *                       packed package.json; its backend block matches the packed peer ranges.
 *   @voltui/cli         every `volt …` / `npx @voltui/cli …` line in the README and every example in
 *                       the packed `volt help` parses with the packed CLI's own argument parser (an
 *                       unknown command or flag fails); the help pins no version.
 *   @voltui/agent       every agent the README names is one the packed installer accepts.
 *
 * Needs a built library and a generated manifest:
 *   pnpm build:lib && pnpm manifest && pnpm check:package-docs
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'volt-package-docs-'));
const problems = [];
const problem = (name, message) => problems.push(`${name}: ${message}`);

/** Fenced code blocks of a Markdown file, with their language. */
const fences = markdown =>
  [...markdown.matchAll(/```(\w*)\n([\s\S]*?)```/g)].map(([, lang, body]) => ({ lang, body }));

/** `name@1.2.3` written anywhere: a candidate cannot know that version is on npm. */
const PINNED = /@voltui\/(?:components|cli|agent)@\d+\.\d+\.\d+/g;

function pack(folder) {
  const [packed] = JSON.parse(
    execFileSync(
      'npm',
      ['pack', '--json', '--pack-destination', work, '--cache', join(ROOT, '.npm-cache')],
      { cwd: join(ROOT, folder), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
    )
  );
  const tarball = join(work, packed.filename.replace('@', '').replace('/', '-'));
  const unpacked = join(work, packed.name.replace('/', '-'));
  mkdirSync(unpacked, { recursive: true });
  execFileSync('tar', ['-xzf', tarball, '-C', unpacked]);
  const dir = join(unpacked, 'package');
  return {
    name: packed.name,
    version: packed.version,
    files: packed.files.map(file => file.path),
    dir,
    read: file => readFileSync(join(dir, file), 'utf8'),
  };
}

function common(pkg) {
  for (const file of ['README.md', 'LICENSE', 'package.json']) {
    if (!pkg.files.includes(file)) problem(pkg.name, `no ${file} in the tarball`);
  }
  if (!pkg.files.includes('README.md')) return null;
  const readme = pkg.read('README.md');
  if (!readme.startsWith(`# ${pkg.name}\n`))
    problem(pkg.name, 'README does not open with its name');
  for (const match of readme.match(PINNED) ?? []) {
    problem(pkg.name, `README pins ${match}: use the unversioned name or @latest`);
  }
  for (const { body } of fences(readme)) {
    for (const [, specifier] of body.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      // The reader's own root component, where `ng new` puts it: main.ts has to import it.
      if (specifier === './app/app') continue;
      if (specifier === 'volt' || specifier.startsWith('@shared/') || specifier.startsWith('.')) {
        problem(pkg.name, `README imports the workspace-only path '${specifier}'`);
      }
    }
  }
  return readme;
}

function checkComponents(pkg) {
  const readme = common(pkg);
  if (!readme) return;
  const manifest = JSON.parse(pkg.read('package.json'));
  const exported = new Set(Object.keys(manifest.exports ?? {}));
  const specifiers = new Set(readme.match(/@voltui\/components(?:\/[\w./-]+)?/g) ?? []);
  for (const specifier of specifiers) {
    const subpath = specifier === '@voltui/components' ? '.' : `.${specifier.slice(18)}`;
    if (exported.has(subpath)) continue;
    // `./themes/*`: a wildcard export, so the file itself must be in the tarball.
    const wildcard = [...exported].find(
      key => key.endsWith('/*') && subpath.startsWith(key.slice(0, -1))
    );
    if (!wildcard || !pkg.files.includes(subpath.slice(2))) {
      problem(pkg.name, `README uses ${specifier}, not an export of the packed package`);
    }
  }
  // The generated backend block states the peer ranges of this very tarball.
  const block = /<!-- package-backends:start[\s\S]*?<!-- package-backends:end -->/.exec(readme);
  if (!block) {
    problem(pkg.name, 'README has no generated backend block');
    return;
  }
  const quartzRange = manifest.peerDependencies?.['@quartz-headless/primitives'];
  const quartzVersion = /Quartz Headless (\d+\.\d+\.\d+)/.exec(block[0])?.[1];
  if (
    !quartzRange ||
    !quartzVersion ||
    !quartzRange.includes(quartzVersion.replace(/\.\d+$/, ''))
  ) {
    problem(pkg.name, `README names Quartz ${quartzVersion}; the peer range is ${quartzRange}`);
  }
  const angular = manifest.peerDependencies?.['@angular/core'] ?? '';
  for (const major of angular.match(/\^(\d+)/g) ?? []) {
    if (!block[0].includes(major.slice(1))) {
      problem(pkg.name, `README backend block does not mention Angular ${major.slice(1)}`);
    }
  }
}

function checkCli(pkg) {
  const readme = common(pkg);
  const require = createRequire(join(pkg.dir, 'package.json'));
  const { parseArgs } = require('./lib/args.js');
  const help = execFileSync(process.execPath, [join(pkg.dir, 'bin/volt'), 'help'], {
    encoding: 'utf8',
  });
  for (const match of help.match(PINNED) ?? []) {
    problem(pkg.name, `\`volt help\` pins ${match}`);
  }
  if (/@voltui\/cli@\d/.test(help)) problem(pkg.name, '`volt help` pins a CLI version');
  /** argv of a command line, without placeholders such as <component>. */
  const argvOf = line =>
    line
      .replace(/\s+#.*$/, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const check = (where, line) => {
    const argv = argvOf(line);
    if (argv.some(arg => /[<>|[\]…]/.test(arg))) return; // a usage pattern, not an example
    try {
      parseArgs(argv);
    } catch (error) {
      problem(pkg.name, `${where}: "${line.trim()}" — ${error.message}`);
    }
  };
  const examples = help.slice(help.indexOf('Examples:'));
  for (const [, rest] of examples.matchAll(/npx @voltui\/cli(?:@\S+)? (.+)/g)) {
    check('volt help example', rest);
  }
  if (readme) {
    for (const { body } of fences(readme)) {
      for (const [, rest] of body.matchAll(/^npx @voltui\/cli(?:@\S+)? (.+)$/gm)) {
        check('README', rest);
      }
    }
    for (const [, rest] of readme.matchAll(/`(?:npx @voltui\/cli(?:@\S+)?|volt) ([^`]+)`/g)) {
      check('README', rest);
    }
  }
}

function checkAgent(pkg) {
  const readme = common(pkg);
  if (!readme) return;
  const help = execFileSync(process.execPath, [join(pkg.dir, 'setup-agent.js'), '--help'], {
    encoding: 'utf8',
  });
  const agents = new Set((/Agents:\s*([^\n]+)/.exec(help)?.[1] ?? '').split(/,\s*/));
  for (const [, name] of readme.matchAll(/npx @voltui\/agent(?:@\S+)? ([a-z]+)/g)) {
    if (name === 'doctor') continue;
    if (!agents.has(name)) problem(pkg.name, `README names the agent "${name}", not accepted`);
  }
  for (const [, name] of readme.matchAll(/^\| `([a-z]+)` +\|/gm)) {
    if (!name.startsWith('volt-ui') && !agents.has(name)) {
      problem(pkg.name, `README table lists "${name}", not an accepted agent`);
    }
  }
}

try {
  const checks = [
    ['dist/volt', checkComponents],
    ['cli', checkCli],
    ['cli/agent', checkAgent],
  ];
  for (const [folder, check] of checks) {
    const pkg = pack(folder);
    check(pkg);
    console.log(
      `${pkg.name}@${pkg.version}: README ${pkg.files.includes('README.md') ? 'included' : 'MISSING'}, LICENSE ${pkg.files.includes('LICENSE') ? 'included' : 'MISSING'}`
    );
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Package documentation matches the packed packages.');
