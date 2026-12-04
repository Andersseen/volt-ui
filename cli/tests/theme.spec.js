// `volt theme`, driven through the real binary in throwaway consumer projects.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const theme = require('../lib/theme.js');

const CLI = resolve(__dirname, '../bin/volt');
const SOURCE = resolve(__dirname, '../../packages/volt/src/themes');

let project;
const run = (...args) => spawnSync('node', [CLI, ...args], { cwd: project, encoding: 'utf-8' });
const dir = (...parts) => join(project, 'src/styles/volt', ...parts);
const read = (...parts) => readFileSync(dir(...parts), 'utf-8');

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), 'volt-theme-'));
  writeFileSync(join(project, 'package.json'), '{"name":"app","dependencies":{}}\n');
  mkdirSync(join(project, 'src'));
  writeFileSync(join(project, 'src/styles.css'), "@import 'tailwindcss';\n");
});
afterEach(() => rmSync(project, { recursive: true, force: true }));

describe('theme registry', () => {
  it('lists every preset of the package, plus "all" and "tokens"', () => {
    const ids = theme.listThemes().map(entry => entry.id);
    const presets = readdirSync(join(SOURCE, 'presets')).map(f => f.replace(/\.css$/, ''));
    expect(ids).toEqual([...presets.sort(), 'all', 'tokens']);
    expect(presets).toHaveLength(25);
  });

  it('closes every theme over its imports, and "all" over every palette and style', () => {
    expect(theme.validateRegistry()).toContain('LICENSE');
    const all = theme.themeClosure('all.css', SOURCE);
    for (const folder of ['colors', 'styles']) {
      for (const file of readdirSync(join(SOURCE, folder))) {
        // The default palette and style live in tokens.css, so "all" does not import them.
        if (file === 'volt.css' || file === 'sharp.css') continue;
        expect(all).toContain(`${folder}/${file}`);
      }
    }
  });

  it('keeps the source CSS, except the package-only @source', () => {
    for (const [path, file] of theme.referenceFiles(theme.listThemes())) {
      if (path === 'LICENSE') continue;
      expect(file.content).not.toContain("@source '../fesm2022';");
      if (path === 'tokens.css') continue;
      expect(file.content).toBe(readFileSync(join(SOURCE, path), 'utf-8'));
    }
    const tokens = readFileSync(join(SOURCE, 'tokens.css'), 'utf-8');
    const local = theme.localContent('tokens.css', tokens);
    expect(local.slice(local.indexOf('@custom-variant'))).toBe(
      tokens.slice(tokens.indexOf('@custom-variant'))
    );
  });

  it('refuses a tokens file it has no local form for', () => {
    expect(() => theme.localContent('tokens.css', ':root {}')).toThrow(/expected package/);
  });
});

describe('volt theme add', () => {
  it('writes the closure and a license, and says how to load it without editing anything', () => {
    const result = run('theme', 'add', 'ember-soft');
    expect(result.status).toBe(0);
    for (const file of ['presets/ember-soft.css', 'core.css', 'tokens.css', 'LICENSE']) {
      expect(existsSync(dir(file))).toBe(true);
    }
    expect(existsSync(dir('colors/dusk.css'))).toBe(false);
    expect(result.stdout).toContain("@import './styles/volt/presets/ember-soft.css';");
    expect(readFileSync(join(project, 'src/styles.css'), 'utf-8')).toBe("@import 'tailwindcss';\n");
  });

  it('--dry-run writes nothing', () => {
    const result = run('theme', 'add', 'all', '--dry-run', '--json');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).files.every(file => file.action === 'create')).toBe(true);
    expect(existsSync(dir())).toBe(false);
  });

  it('reuses identical files and never replaces a customised one without --force', () => {
    run('theme', 'add', 'volt-sharp');
    writeFileSync(dir('tokens.css'), `${read('tokens.css')}\n:root { --radius: 2rem; }\n`);
    const custom = read('tokens.css');

    const refused = run('theme', 'add', 'ember-soft');
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('tokens.css');
    expect(read('tokens.css')).toBe(custom);
    expect(existsSync(dir('presets/ember-soft.css'))).toBe(false);

    expect(run('theme', 'add', 'ember-soft', '--force').status).toBe(0);
    expect(read('tokens.css')).not.toBe(custom);
  });

  it('warns when the stylesheet still imports the package theme', () => {
    writeFileSync(join(project, 'src/styles.css'), "@import '@voltui/components/themes.css';\n");
    expect(run('theme', 'add', 'volt-sharp').stdout).toContain('Keep one theme entry point');
  });

  it('rejects an unknown theme and writes nothing', () => {
    const result = run('theme', 'add', 'neon-soft');
    expect(result.status).toBe(1);
    expect(existsSync(dir())).toBe(false);
  });
});

describe('volt theme diff', () => {
  it('is clean after add, and tells a local edit apart with --track', () => {
    run('theme', 'add', 'dusk-brutal', '--track');
    expect(JSON.parse(read('.volt-ui.json')).base).toBe('theme');
    expect(run('theme', 'diff', 'dusk-brutal').status).toBe(0);

    writeFileSync(dir('colors/dusk.css'), `${read('colors/dusk.css')}/* mine */\n`);
    const before = read('colors/dusk.css');
    const result = run('theme', 'diff', 'dusk-brutal', '--json');
    expect(result.status).toBe(1);
    const changed = JSON.parse(result.stdout).files.filter(file => file.different);
    expect(changed.map(file => [file.path, file.status])).toEqual([
      ['colors/dusk.css', 'local-changed'],
    ]);
    expect(read('colors/dusk.css')).toBe(before);
  });

  it('exits 2 when there is no theme folder', () => {
    expect(run('theme', 'diff', 'volt-sharp').status).toBe(2);
  });

  it('keeps components and theme records apart', () => {
    run('theme', 'add', 'volt-sharp', '--track');
    const result = run('add', 'button', '--path=src/styles/volt');
    expect(result.status).toBe(1);
  });
});
