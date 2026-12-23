// What `volt composition add` and `volt starter add` say to someone using Volt for the first time: what
// the project lacks to show the block with its styles, and how to put it on a page. Through the real
// binary in throwaway projects.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const CLI = resolve(__dirname, '../bin/volt');
const TAILWIND = 'Tailwind CSS v4 does not look configured';
const THEME = 'No stylesheet in this project loads a Volt UI theme';
const PACKAGE_THEME = "@import '@voltui/components/themes.css';";

let project;
const write = (file, content) => {
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(join(project, file), content);
};
const run = (...args) => {
  const result = spawnSync('node', [CLI, ...args], { cwd: project, encoding: 'utf-8' });
  expect(result.status).toBe(0);
  return result.stdout;
};
const EMPTY = '/* You can add global styles to this file */\n';

beforeEach(() => {
  project = realpathSync(mkdtempSync(join(tmpdir(), 'volt-first-use-')));
  write('package.json', '{"name":"app"}\n');
  write('src/styles.css', EMPTY);
});
afterEach(() => rmSync(project, { recursive: true, force: true }));

describe('a new Angular project', () => {
  it('hears about Tailwind and the package theme in package mode', () => {
    const out = run('composition', 'add', 'blocks/hero', '--mode=package');
    expect(out).toContain(TAILWIND);
    expect(out).toContain('npm install -D tailwindcss @tailwindcss/postcss');
    expect(out).toContain('{ "plugins": { "@tailwindcss/postcss": {} } }');
    expect(out).toContain(THEME);
    expect(out).toContain(PACKAGE_THEME);
    expect(out).not.toContain('theme add');
    expect(readFileSync(join(project, 'src/styles.css'), 'utf-8')).toBe(EMPTY);
  });

  it.each([
    ['composition', ['composition', 'add', 'blocks/hero', '--mode=copy']],
    ['starter', ['starter', 'add', 'website', '--mode=copy']],
    ['dry run', ['composition', 'add', 'blocks/hero', '--mode=copy', '--dry-run']],
  ])('hears about Tailwind and a copied theme in copy mode: %s', (_name, args) => {
    const out = run(...args);
    expect(out).toContain(TAILWIND);
    expect(out).toContain('npx @voltui/cli theme add volt-sharp');
    expect(out).not.toContain(PACKAGE_THEME);
  });

  it('is told the import and the tag, which are those of the file written', () => {
    const out = run('composition', 'add', 'blocks/hero', '--mode=package');
    expect(out).toContain("import { HeroSpotlight } from './hero-spotlight/hero-spotlight';");
    expect(out).toContain('<app-hero-spotlight />');
    const written = readFileSync(
      join(project, 'src/app/hero-spotlight/hero-spotlight.ts'),
      'utf-8'
    );
    expect(written).toContain('export class HeroSpotlight');
    expect(written).toContain("selector: 'app-hero-spotlight'");
  });

  it('gets an import that follows --path', () => {
    const out = run('composition', 'add', 'blocks/hero', '--mode=package', '--path=src/pages');
    expect(out).toContain("from '../pages/hero-spotlight/hero-spotlight';");
  });
});

it('a project that is ready hears only how to use the block', () => {
  write(
    'package.json',
    '{"name":"app","devDependencies":{"tailwindcss":"^4.0.0","@tailwindcss/postcss":"^4.0.0"}}\n'
  );
  write('src/styles.css', `@import 'tailwindcss';\n${PACKAGE_THEME}\n`);
  const out = run('composition', 'add', 'blocks/hero', '--mode=package');
  expect(out).not.toContain(TAILWIND);
  expect(out).not.toContain(THEME);
  expect(out).toContain('<app-hero-spotlight />');
});

it('--json keeps stdout as JSON and carries the usage of every composition', () => {
  const ids = JSON.parse(run('composition', 'list', '--json'))
    .items.map(item => item.id)
    .filter(id => !id.startsWith('starters/'));
  const { usage } = JSON.parse(run('composition', 'add', ...ids, '--mode=package', '--json'));
  expect(usage.map(use => use.id).sort()).toEqual([...ids].sort());
});
