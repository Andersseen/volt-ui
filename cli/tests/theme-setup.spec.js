// The notice `volt init` and `volt add` print when no stylesheet loads a Volt theme, through the
// real binary in throwaway projects.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const CLI = resolve(__dirname, '../bin/volt');
const NOTICE = 'No stylesheet in this project loads a Volt UI theme';
const IMPORT_LINE = "@import './styles/volt/presets/volt-sharp.css';";

let project;
const write = (file, content) => {
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(join(project, file), content);
};
const runIn = (cwd, ...args) => spawnSync('node', [CLI, ...args], { cwd, encoding: 'utf-8' });
const run = (...args) => runIn(project, ...args);

beforeEach(() => {
  project = realpathSync(mkdtempSync(join(tmpdir(), 'volt-theme-setup-')));
  write('package.json', '{"name":"app","devDependencies":{"tailwindcss":"^4.0.0"}}\n');
  write('src/styles.css', "@import 'tailwindcss';\n");
});
afterEach(() => rmSync(project, { recursive: true, force: true }));

describe('without a theme', () => {
  it.each([
    ['init', ['init']],
    ['add', ['add', 'card']],
    ['add --dry-run', ['add', 'card', '--dry-run']],
  ])('%s prints the command and the line, edits nothing and succeeds', (_name, args) => {
    const result = run(...args);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(NOTICE);
    expect(result.stdout).toMatch(/npx @voltui\/cli theme add volt-sharp$/m);
    expect(result.stdout).toContain('Add this line to src/styles.css');
    expect(result.stdout).toContain(IMPORT_LINE);
    expect(readFileSync(join(project, 'src/styles.css'), 'utf-8')).toBe("@import 'tailwindcss';\n");
  });

  it('following the notice silences it', () => {
    expect(run('theme', 'add', 'volt-sharp').status).toBe(0);
    // Copied but not imported: only the line is missing.
    const copied = run('add', 'card').stdout;
    expect(copied).toContain(IMPORT_LINE);
    expect(copied).not.toContain('theme add volt-sharp');

    write('src/styles.css', `@import 'tailwindcss';\n${IMPORT_LINE}\n`);
    expect(run('add', 'card').stdout).not.toContain(NOTICE);
    expect(run('init').stdout).not.toContain(NOTICE);
  });

  it('is not fooled by a commented import, or by a theme that Tailwind does not reach', () => {
    write(
      'src/styles.css',
      "@import 'tailwindcss';\n/* @import '@voltui/components/themes.css'; */\n"
    );
    write('src/other.css', "@import '@voltui/components/themes.css';\n");
    expect(run('init').stdout).toContain(NOTICE);
  });

  it('names the stylesheet that loads Tailwind, with a path relative to it', () => {
    rmSync(join(project, 'src/styles.css'));
    write('src/css/main.css', "@import 'tailwindcss';\n");
    const { stdout } = run('init');
    expect(stdout).toContain('Add this line to src/css/main.css');
    expect(stdout).toContain("@import '../styles/volt/presets/volt-sharp.css';");
  });

  it('gives --path when the components go to another package than the current one', () => {
    write('apps/admin/package.json', '{"name":"admin"}');
    write('apps/admin/src/styles.css', "@import 'tailwindcss';\n");
    const { stdout } = run('add', 'card', '--path=apps/admin/src/app/ui');
    expect(stdout).toContain('theme add volt-sharp --path=apps/admin/src/styles/volt');
    expect(stdout).toContain('Add this line to apps/admin/src/styles.css');
  });
});

describe('with a theme', () => {
  it.each([
    ['the package theme', { 'src/styles.css': "@import '@voltui/components/themes.css';" }],
    [
      'a package preset',
      { 'src/styles.css': '@import "@voltui/components/themes/dusk-soft.css";' },
    ],
    ['url() syntax', { 'src/styles.css': "@import url('@voltui/components/themes.css');" }],
    [
      'a theme imported through another stylesheet',
      {
        'src/styles.css': "@import './theme.css';",
        'src/theme.css': "@import '@voltui/components/themes/all.css';",
      },
    ],
    ['tokens of its own', { 'src/styles.css': '@theme { --color-primary: rebeccapurple; }' }],
  ])('%s: no notice', (_name, files) => {
    for (const [file, content] of Object.entries(files)) {
      write(file, `${file === 'src/styles.css' ? "@import 'tailwindcss';\n" : ''}${content}\n`);
    }
    for (const args of [['init'], ['add', 'card']]) {
      const result = run(...args);
      expect(result.status).toBe(0);
      expect(result.stdout).not.toContain(NOTICE);
    }
  });

  it('accepts Tailwind and the theme imported from sibling files', () => {
    write('src/styles.css', "@import './tailwind.css';\n@import './theme.css';\n");
    write('src/tailwind.css', "@import 'tailwindcss';\n");
    write('src/theme.css', "@import '@voltui/components/themes.css';\n");
    expect(run('init').stdout).not.toContain(NOTICE);
  });
});
