// `volt composition` and `volt starter`: the registry, the transform, the plan and its safety
// guarantees, provenance and the read-only diff. Driven through the real binary in throwaway
// projects, and through the library where a filesystem failure has to be simulated.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const core = require('../lib/core.js');
const registry = require('../lib/composition-registry.js');
const records = require('../lib/composition-provenance.js');
const { planComposition } = require('../lib/composition-plan.js');
const { applyPlan, ApplyError } = require('../lib/apply-plan.js');
const { resolveProject } = require('../lib/project.js');
const { loadCanonical } = require('../lib/canonical.js');

const CLI = resolve(__dirname, '../bin/volt');
const REPO = resolve(__dirname, '../..');
const manifest = core.getLocalManifest();
const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;

function volt(cwd, args, env = {}) {
  const result = spawnSync('node', [CLI, ...args], {
    cwd,
    encoding: 'utf-8',
    env: { ...process.env, ...env },
  });
  return { status: result.status, out: `${result.stdout}${result.stderr}`, stdout: result.stdout };
}

function snapshot(root) {
  const entries = {};
  if (!existsSync(root)) return entries;
  const walk = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const key = relative(root, full);
      if (entry.isDirectory()) {
        entries[`${key}/`] = 'dir';
        walk(full);
      } else if (entry.isSymbolicLink()) {
        entries[key] = 'link';
      } else {
        entries[key] = readFileSync(full).toString('base64');
      }
    }
  };
  walk(root);
  return entries;
}

/** Every file under `dir`. */
function sources(dir) {
  const out = [];
  const walk = d => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(dir);
  return out;
}

let root;
let app;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'volt-composition-'));
  app = join(root, 'app');
  mkdirSync(join(app, 'src/app'), { recursive: true });
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ name: 'app', dependencies: { '@angular/core': '^21.2.0' } })
  );
});
afterEach(() => {
  try {
    chmodSync(join(app, 'src/app'), 0o755);
  } catch {
    // not changed
  }
  rmSync(root, { recursive: true, force: true });
});

const read = file => readFileSync(file, 'utf-8');

describe('composition registry', () => {
  it('covers every Recipes catalog entry and every starter, with unique ids and folders', async () => {
    const { compositions } = registry.loadRegistry();
    const generated = read(join(REPO, 'packages/shared/lib/compositions.generated.ts'));
    const catalogIds = [...generated.matchAll(/^\s+id: '([^']+)'/gm)].map(m => m[1]);
    const starters = catalogIds.filter(id => id.startsWith('starters/'));
    expect(catalogIds.length - starters.length).toBeGreaterThanOrEqual(63);
    expect(compositions.map(c => c.id).sort()).toEqual([...catalogIds].sort());
    expect(new Set(compositions.map(c => c.folder)).size).toBe(compositions.length);
    // Stable ids are kept, even where the public URL differs.
    const settings = compositions.find(c => c.id === 'recipes/settings-form');
    expect(settings.url).toMatch(/\/patterns\/settings-form$/);
  });

  it('verifies each source against its recorded hash', () => {
    for (const entry of registry.loadRegistry().compositions) {
      for (const file of entry.files) expect(() => registry.readSource(entry, file)).not.toThrow();
    }
    const entry = registry.loadRegistry().byId.get('blocks/hero');
    const stale = { ...entry.files[0], sha256: '0'.repeat(64) };
    expect(() => registry.readSource(entry, stale)).toThrow(/stale/);
    expect(() => registry.readSource({ ...entry, source: 'blocks/nope' }, entry.files[0])).toThrow(
      /incomplete/
    );
  });

  it('rejects corrupt metadata: duplicate ids, unsafe paths, unknown dependencies', () => {
    const valid = JSON.parse(read(join(REPO, 'cli/composition-registry.json')));
    const clone = () => JSON.parse(JSON.stringify(valid));
    let bad = clone();
    bad.compositions.push({ ...bad.compositions[0] });
    expect(() => registry.validateRegistry(bad)).toThrow(/two entries/);
    bad = clone();
    bad.compositions[0].source = '../../etc';
    expect(() => registry.validateRegistry(bad)).toThrow(/invalid source/);
    bad = clone();
    bad.compositions[0].files[0].path = '../escape.ts';
    expect(() => registry.validateRegistry(bad)).toThrow(/invalid file/);
    bad = clone();
    bad.compositions[0].files[0].path = '/abs.ts';
    expect(() => registry.validateRegistry(bad)).toThrow(/invalid file/);
    bad = clone();
    bad.compositions[0].compositions = ['blocks/missing'];
    expect(() => registry.validateRegistry(bad)).toThrow(/does not have/);
    bad = clone();
    bad.schemaVersion = 99;
    expect(() => registry.validateRegistry(bad)).toThrow(/schemaVersion/);
  });

  it('suggests ids and never reads an unknown name as a path', () => {
    const r = volt(app, ['composition', 'add', 'settings-from']);
    expect(r.status).toBe(1);
    expect(r.out).toContain('"recipes/settings-form"');
    const p = volt(app, ['composition', 'add', 'src/app/forms']);
    expect(p.status).toBe(1);
    expect(p.out).toMatch(/Unknown composition "src\/app\/forms"[\s\S]*--path=src\/app\/forms/);
    expect(snapshot(join(app, 'src'))).toEqual({ 'app/': 'dir' });
  });

  it('lists and filters, as text and as stable JSON', () => {
    const r = volt(app, ['composition', 'list', '--kind=patterns', '--json']);
    expect(r.status).toBe(0);
    const json = JSON.parse(r.stdout);
    expect(json.items.map(i => i.id)).toContain('recipes/data-table');
    expect(json.items.every(i => i.kind === 'patterns')).toBe(true);
    const byComponent = JSON.parse(
      volt(app, ['composition', 'list', '--component=table', '--json']).stdout
    );
    expect(byComponent.items.every(i => i.components.includes('table'))).toBe(true);
    const search = volt(app, ['composition', 'list', '--search=pricing']);
    expect(search.out).toContain('blocks/pricing');
    const starters = JSON.parse(volt(app, ['starter', 'list', '--json']).stdout);
    expect(starters.items.map(i => i.id)).toEqual(['starters/admin', 'starters/website']);
    const info = JSON.parse(volt(app, ['starter', 'info', 'admin', '--json']).stdout);
    expect(info.compositions).toEqual(
      expect.arrayContaining(['recipes/settings-form', 'recipes/data-table'])
    );
    expect(info.backends).toEqual(['ng-primitives', 'quartz']);
    expect(info.unsupportedBackends).toEqual({});
  });

  it('filters by backend: every composition and starter supports Quartz', () => {
    const quartz = JSON.parse(volt(app, ['composition', 'list', '--base=quartz', '--json']).stdout);
    const all = JSON.parse(volt(app, ['composition', 'list', '--json']).stdout);
    expect(quartz.items.every(i => i.backends.includes('quartz'))).toBe(true);
    expect(quartz.count).toBe(all.count);
    expect(all.items.filter(i => i.kind !== 'starters')).toHaveLength(63);
    expect(all.count).toBe(65); // and the two starters
    // The eight compositions Progress, Slider, Textarea, Navigation Menu and Combobox used to block.
    for (const id of [
      'blocks/hero-split',
      'blocks/hero-product',
      'layouts/analytics',
      'blocks/playground',
      'blocks/contact',
      'blocks/contact-map',
      'layouts/top-nav',
      'recipes/async-search',
      'recipes/data-table',
      'recipes/settings-form',
    ]) {
      expect(quartz.items.map(i => i.id)).toContain(id);
    }
    const info = JSON.parse(
      volt(app, ['composition', 'info', 'recipes/async-search', '--json']).stdout
    );
    expect(info.backends).toEqual(['ng-primitives', 'quartz']);
    expect(info.unsupportedBackends).toEqual({});
    expect(volt(app, ['composition', 'list', '--base=solid']).status).toBe(1);
  });
});

describe('composition backends', () => {
  it('refuses an unsupported backend before writing, naming the component', () => {
    // Every real composition supports Quartz today; the refusal is proven on a registry entry
    // marked the way the generator marks one whose closure reaches an ng-primitives-only family.
    const entry = registry.loadRegistry().byId.get('recipes/async-search');
    const saved = { backends: entry.backends, unsupported: entry.unsupported };
    entry.backends = ['ng-primitives'];
    entry.unsupported = {
      quartz: [{ component: 'toast', reason: 'imports ng-primitives/toast' }],
    };
    const before = snapshot(app);
    try {
      expect(() =>
        planComposition({
          ids: ['blocks/hero', 'recipes/async-search'],
          root: join(app, 'src/app'),
          ui: join(app, 'src/app/ui'),
          mode: 'copy',
          manifest,
          project: resolveProject({ cwd: app }),
          backend: 'quartz',
          cwd: app,
        })
      ).toThrow(
        /recipes\/async-search does not support the quartz backend: toast \(imports ng-primitives\/toast\)[\s\S]*Nothing was written/
      );
    } finally {
      Object.assign(entry, saved);
    }
    expect(snapshot(app)).toEqual(before);
  });

  it('package mode imports the Quartz entry point and needs the Quartz packages', () => {
    const r = volt(app, [
      'starter',
      'add',
      'website',
      '--mode=package',
      '--base=quartz',
      '--track',
      '--json',
    ]);
    expect(r.status).toBe(0);
    const plan = JSON.parse(r.stdout);
    expect(plan.backend).toBe('quartz');
    expect(plan.dependencies.map(d => d.name)).toEqual(
      expect.arrayContaining([
        '@quartz-headless/core',
        '@quartz-headless/primitives',
        '@voltui/components',
      ])
    );
    const hero = readFileSync(join(app, 'src/app/hero-spotlight/hero-spotlight.ts'), 'utf-8');
    expect(hero).toContain("from '@voltui/components/quartz'");
    expect(hero).not.toMatch(/from '@voltui\/components'/);
    const record = JSON.parse(readFileSync(join(app, 'src/app/.volt-compositions.json'), 'utf-8'));
    expect(record.compositions['starters/website'].backend).toBe('quartz');
    // The reference is the Quartz source: an untouched install compares clean.
    const diff = volt(app, ['starter', 'diff', 'website', '--json']);
    expect(diff.status).toBe(0);
    expect(JSON.parse(diff.stdout).compositions.every(c => c.backend === 'quartz')).toBe(true);
    // Switching engines is never done in place.
    const switched = volt(app, [
      'starter',
      'add',
      'website',
      '--mode=package',
      '--base=ng-primitives',
    ]);
    expect(switched.status).toBe(1);
    expect(switched.out).toMatch(/records these compositions with the quartz backend/);
  });

  it('copy mode installs the Quartz components and no ng-primitives import', () => {
    const r = volt(app, ['starter', 'add', 'admin', '--mode=copy', '--base=quartz', '--track']);
    expect(r.status).toBe(0);
    const ui = join(app, 'src/app/ui');
    const files = sources(ui);
    const text = files.map(f => readFileSync(f, 'utf-8')).join('\n');
    expect(text).not.toMatch(/from\s+['"]ng-primitives/);
    expect(text).toContain("from '@quartz-headless/primitives'");
    expect(readFileSync(join(ui, 'dialog/dialog-service.ts'), 'utf-8')).toContain('DialogService');
    expect(JSON.parse(readFileSync(join(app, 'volt.json'), 'utf-8')).base).toBe('quartz');
    const admin = readFileSync(join(app, 'src/app/admin-starter/admin-starter.ts'), 'utf-8');
    expect(admin).toContain("from '../ui/sidebar'");
    // A default-base composition is not installed into the Quartz folder.
    const mixed = volt(app, [
      'composition',
      'add',
      'blocks/cta',
      '--mode=copy',
      '--base=ng-primitives',
    ]);
    expect(mixed.status).toBe(1);
    expect(volt(app, ['starter', 'diff', 'admin']).status).toBe(0);
  });
});

describe('composition transform', () => {
  it('computes copy-mode imports from the real destinations', () => {
    const entry = registry.loadRegistry().byId.get('recipes/settings-form');
    const file = entry.files[0];
    const nested = registry.sourceFor(
      entry,
      file,
      'copy',
      registry.relativeImport('/p/src/app/features/settings-form', '/p/src/shared/ui')
    );
    expect(nested).toContain("from '../../../shared/ui/button'");
    expect(nested).not.toContain('@voltui/components');
    expect(nested).toMatch(/\bUiButton\b|\bUiNativeButton\b/);
    expect(registry.sourceFor(entry, file, 'package')).toContain("from '@voltui/components'");
  });

  it('is the canonical transform the websites use, not a second implementation', () => {
    const canonical = loadCanonical();
    const sample = `import { type ButtonVariants, VoltButton as Btn } from '@voltui/components';\nconst css = '--volt-radius';`;
    // Type-only specifiers and aliases survive; CSS custom properties are not renamed.
    const out = canonical.distribution.toCopyMode(sample, '../ui');
    expect(out).toContain("from '../ui/button'");
    expect(out).toContain('UiButton as Btn');
    expect(out).toContain('--volt-radius');
    expect(canonical.toConsumerSource(`import { A } from '../../blocks/hero/hero';`)).toBe(
      `import { A } from '../hero/hero';`
    );
  });
});

describe('volt composition add', () => {
  it('dry-run plans everything and writes nothing, not even tracking', () => {
    const before = snapshot(app);
    const r = volt(app, [
      'composition',
      'add',
      'recipes/settings-form',
      '--mode=copy',
      '--track',
      '--dry-run',
    ]);
    expect(r.status).toBe(0);
    expect(r.out).toContain('create   ./src/app/settings-form/settings-form.ts');
    expect(r.out).toMatch(/create\s+\.\/src\/app\/ui\/button\/button\.ts/);
    expect(r.out).toContain('Record: create ./src/app/.volt-compositions.json');
    expect(snapshot(app)).toEqual(before);
  });

  it('asks for --mode instead of guessing, and detects a clear project', () => {
    expect(volt(app, ['composition', 'add', 'blocks/hero', '--dry-run']).out).toMatch(/--mode/);
    const pkg = JSON.parse(read(join(app, 'package.json')));
    pkg.dependencies['@voltui/components'] = '^1.3.3';
    writeFileSync(join(app, 'package.json'), JSON.stringify(pkg));
    const r = volt(app, ['composition', 'add', 'blocks/hero', '--dry-run']);
    expect(r.out).toContain('Mode: package (package.json declares @voltui/components)');
  });

  it('installs in package mode with package imports and no copied components', () => {
    const r = volt(app, ['composition', 'add', 'recipes/data-table', '--mode=package']);
    expect(r.status).toBe(0);
    const source = read(join(app, 'src/app/data-table/data-table.ts'));
    expect(source).toContain("from '@voltui/components'");
    expect(existsSync(join(app, 'src/app/ui'))).toBe(false);
    expect(r.out).toMatch(/@voltui\/components@\^1\.0\.0/);
  });

  it('copy mode: custom --path and --ui, shared components once, idempotent repeat', () => {
    const args = [
      'composition',
      'add',
      'recipes/settings-form',
      'recipes/async-search',
      '--mode=copy',
      '--path=src/app/features',
      '--ui=src/shared/ui',
    ];
    const first = volt(app, args);
    expect(first.status).toBe(0);
    const form = read(join(app, 'src/app/features/settings-form/settings-form.ts'));
    expect(form).toContain("from '../../../shared/ui/button'");
    // Button is needed by both, written once, exported once from the barrel.
    const barrel = read(join(app, 'src/shared/ui/index.ts'));
    expect(barrel.split("export * from './button';").length - 1).toBe(1);
    const before = snapshot(app);
    const again = volt(app, args);
    expect(again.status).toBe(0);
    expect(again.out).toMatch(/0 written/);
    expect(snapshot(app)).toEqual(before);
  });

  it('starter add expands into its compositions and places them side by side', () => {
    const r = volt(app, ['starter', 'add', 'website', '--mode=package']);
    expect(r.status).toBe(0);
    const starter = read(join(app, 'src/app/website-starter/website-starter.ts'));
    expect(starter).toContain("from '../pricing-tiers/pricing-tiers'");
    expect(existsSync(join(app, 'src/app/pricing-tiers/pricing-tiers.ts'))).toBe(true);
  });

  it('keeps a customised component and checks the exports a composition imports', () => {
    expect(volt(app, ['add', 'button', '--path=src/app/ui']).status).toBe(0);
    const variants = join(app, 'src/app/ui/button/variants.ts');
    writeFileSync(variants, `${read(variants)}\n// our brand tweak\n`);
    const custom = read(variants);
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=copy', '--track']);
    expect(r.status).toBe(0);
    expect(r.out).toContain('1 customised kept');
    expect(read(variants)).toBe(custom);
    // A preserved local edit is never recorded as the reference.
    const record = JSON.parse(read(join(app, 'src/app/ui/.volt-ui.json')));
    expect(record.files['button/variants.ts']).toBeUndefined();

    // Removing an export the composition imports is caught before anything is written.
    const button = join(app, 'src/app/ui/button/button.ts');
    writeFileSync(button, read(button).replace(/export class UiButton\b/, 'class UiButton'));
    const before = snapshot(app);
    const blocked = volt(app, ['composition', 'add', 'blocks/hero', '--mode=copy']);
    expect(blocked.status).toBe(1);
    expect(blocked.out).toMatch(
      /imports UiButton from your customised button, which no longer exports it/
    );
    expect(snapshot(app)).toEqual(before);
  });

  it('stops on an incomplete component copy instead of mixing files', () => {
    expect(volt(app, ['add', 'button', '--path=src/app/ui']).status).toBe(0);
    const dir = join(app, 'src/app/ui/button');
    const files = readdirSync(dir);
    writeFileSync(join(dir, files[0]), `${read(join(dir, files[0]))}\n// edit\n`);
    rmSync(join(dir, files[1]));
    const before = snapshot(app);
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=copy']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/incomplete copy/);
    expect(snapshot(app)).toEqual(before);
  });

  it('restores missing files of an otherwise untouched component', () => {
    expect(volt(app, ['add', 'button', '--path=src/app/ui']).status).toBe(0);
    const dir = join(app, 'src/app/ui/button');
    const removed = readdirSync(dir)[0];
    rmSync(join(dir, removed));
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=copy']);
    expect(r.status).toBe(0);
    expect(existsSync(join(dir, removed))).toBe(true);
  });

  it('refuses a differing composition file, replaces it only with --force', () => {
    expect(volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']).status).toBe(0);
    const file = join(app, 'src/app/cta-magnetic/cta-magnetic.ts');
    writeFileSync(file, `${read(file)}\n// local\n`);
    const before = snapshot(app);
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/Refusing to overwrite/);
    expect(snapshot(app)).toEqual(before);
    const forced = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package', '--force']);
    expect(forced.status).toBe(0);
    expect(read(file)).not.toContain('// local');
  });

  it('refuses destinations outside the package, through symlinks, and non-file targets', () => {
    const outside = join(root, 'outside');
    mkdirSync(outside);
    expect(
      volt(app, ['composition', 'add', 'blocks/cta', '--mode=package', '--path=../outside']).out
    ).toMatch(/package/i);
    expect(readdirSync(outside)).toEqual([]);

    const pkgAppDir = join(app, 'src/app');
    symlinkSync(outside, join(pkgAppDir, 'cta-magnetic'));
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/symbolic link/);
    expect(readdirSync(outside)).toEqual([]);
    rmSync(join(pkgAppDir, 'cta-magnetic'));

    mkdirSync(join(pkgAppDir, 'cta-magnetic/cta-magnetic.ts'), { recursive: true });
    const d = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']);
    expect(d.status).toBe(1);
    expect(d.out).toMatch(/not a file/);
    rmSync(join(pkgAppDir, 'cta-magnetic'), { recursive: true });

    writeFileSync(join(pkgAppDir, 'cta-magnetic'), 'a file where a folder goes');
    const f = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']);
    expect(f.status).toBe(1);
    expect(f.out).toMatch(/not a directory/);

    const ui = volt(app, [
      'composition',
      'add',
      'blocks/hero',
      '--mode=copy',
      '--ui=../outside/ui',
    ]);
    expect(ui.status).toBe(1);
    expect(ui.out).toMatch(/same application|not inside the package/);
  });

  it('never mixes engines: a Quartz project gets Quartz components, not ng-primitives ones', () => {
    writeFileSync(join(app, 'volt.json'), JSON.stringify({ base: 'quartz' }));
    const mixed = volt(app, [
      'composition',
      'add',
      'blocks/cta',
      '--mode=copy',
      '--base=ng-primitives',
      '--dry-run',
    ]);
    expect(mixed.status).toBe(1);
    expect(mixed.out).toMatch(/volt\.json records the quartz base/);
    // Without --base the project's recorded base is used.
    const quartz = volt(app, ['composition', 'add', 'blocks/cta', '--mode=copy', '--dry-run']);
    expect(quartz.status).toBe(0);
    expect(quartz.out).toMatch(/Backend: quartz \(volt\.json\)/);
  });

  it('rejects a corrupt composition record before writing', () => {
    writeFileSync(
      join(app, 'src/app/.volt-compositions.json'),
      '{"schemaVersion":1,"compositions":{"x":1}}'
    );
    const before = snapshot(app);
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/invalid composition id/);
    expect(snapshot(app)).toEqual(before);
  });

  it('reports a failed package-manager run with what was actually written', () => {
    const bin = join(root, 'bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'npm'), '#!/bin/sh\necho "npm ERR! simulated" >&2\nexit 1\n');
    chmodSync(join(bin, 'npm'), 0o755);
    const r = volt(app, ['composition', 'add', 'blocks/cta', '--mode=package', '--install'], {
      PATH: `${bin}:${process.env.PATH}`,
    });
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/were written, but installing dependencies failed/);
    expect(r.out).toMatch(/not rolled back/);
    expect(existsSync(join(app, 'src/app/cta-magnetic/cta-magnetic.ts'))).toBe(true);
  });
});

describe('composition plan and apply (library)', () => {
  const planFor = (ids, opts = {}) => {
    const project = resolveProject({ cwd: app, destination: null });
    return planComposition({
      ids,
      root: join(app, 'src/app'),
      ui: join(app, 'src/app/ui'),
      mode: 'copy',
      manifest,
      project,
      cwd: app,
      ...opts,
    });
  };

  it('rolls back every write when one fails after several succeeded', () => {
    const plan = planFor(['recipes/settings-form'], { track: true });
    const before = snapshot(app);
    let writes = 0;
    const io = {
      ...fs,
      writeFileSync: (...args) => {
        writes++;
        if (writes === 6) throw new Error('disk full (simulated)');
        return fs.writeFileSync(...args);
      },
    };
    expect(() => applyPlan(plan, io)).toThrow(ApplyError);
    expect(writes).toBe(6);
    expect(snapshot(app)).toEqual(before);
  });

  it('rolls back when writing the composition record fails', () => {
    const plan = planFor(['blocks/cta'], { track: true });
    const before = snapshot(app);
    const recordPath = join(app, 'src/app', records.COMPOSITION_RECORD_FILE);
    const io = {
      ...fs,
      openSync: (target, flag) => {
        if (target === recordPath) throw new Error('read-only (simulated)');
        return fs.openSync(target, flag);
      },
    };
    expect(() => applyPlan(plan, io)).toThrow(/composition files/);
    expect(snapshot(app)).toEqual(before);
  });

  it('refuses to overwrite a file that changed after planning', () => {
    expect(volt(app, ['composition', 'add', 'blocks/cta', '--mode=package']).status).toBe(0);
    const file = join(app, 'src/app/cta-magnetic/cta-magnetic.ts');
    writeFileSync(file, `${read(file)}\n// v1\n`);
    const plan = planFor(['blocks/cta'], { mode: 'package', force: true });
    writeFileSync(file, `${read(file)}\n// v2, typed meanwhile\n`);
    const typed = read(file);
    expect(() => applyPlan(plan)).toThrow(/changed after the plan/);
    expect(read(file)).toBe(typed);
  });

  it.skipIf(isRoot)('rolls back on a permission error part way', () => {
    mkdirSync(join(app, 'src/app/ui'), { recursive: true });
    const plan = planFor(['blocks/cta']);
    chmodSync(join(app, 'src/app'), 0o555);
    const before = snapshot(app);
    expect(() => applyPlan(plan)).toThrow(ApplyError);
    chmodSync(join(app, 'src/app'), 0o755);
    expect(snapshot(app)).toEqual(before);
  });
});

describe('composition provenance and diff', () => {
  it('tracks only on --track, and diff is read-only with statuses', () => {
    expect(volt(app, ['composition', 'add', 'recipes/data-table', '--mode=copy']).status).toBe(0);
    expect(existsSync(join(app, 'src/app/.volt-compositions.json'))).toBe(false);

    // Untracked: the mode must be stated.
    const unknown = volt(app, ['composition', 'diff', 'recipes/data-table']);
    expect(unknown.status).toBe(2);
    expect(unknown.out).toMatch(/--mode/);
    const twoWay = volt(app, [
      'composition',
      'diff',
      'recipes/data-table',
      '--mode=copy',
      '--ui=src/app/ui',
      '--json',
    ]);
    expect(twoWay.status).toBe(0);
    expect(JSON.parse(twoWay.stdout).compositions[0].files[0].status).toBe('matches-reference');

    expect(
      volt(app, ['composition', 'add', 'recipes/data-table', '--mode=copy', '--track']).status
    ).toBe(0);
    const record = JSON.parse(read(join(app, 'src/app/.volt-compositions.json')));
    expect(record.compositions['recipes/data-table']).toMatchObject({
      folder: 'data-table',
      mode: 'copy',
      ui: 'ui',
    });
    expect(JSON.stringify(record)).not.toContain(app);

    const file = join(app, 'src/app/data-table/data-table.ts');
    writeFileSync(file, `${read(file)}\n// ours\n`);
    const before = snapshot(app);
    const r = volt(app, ['composition', 'diff', 'recipes/data-table', '--json']);
    expect(r.status).toBe(1);
    expect(JSON.parse(r.stdout).compositions[0].files[0].status).toBe('local-changed');
    expect(snapshot(app)).toEqual(before);

    const mismatch = volt(app, ['composition', 'diff', 'recipes/data-table', '--mode=package']);
    expect(mismatch.status).toBe(2);
    expect(mismatch.out).toMatch(/records recipes\/data-table in copy mode/);

    rmSync(file);
    const missing = JSON.parse(
      volt(app, ['composition', 'diff', 'recipes/data-table', '--json']).stdout
    );
    expect(missing.compositions[0].files[0].status).toBe('missing');
  });

  it('keeps older .volt-ui.json readers working: component records gain no new fields', () => {
    expect(volt(app, ['starter', 'add', 'admin', '--mode=copy', '--track']).status).toBe(0);
    const ui = JSON.parse(read(join(app, 'src/app/ui/.volt-ui.json')));
    expect(Object.keys(ui).sort()).toEqual(['base', 'files', 'schemaVersion']);
    const comp = records.readCompositionRecord(join(app, 'src/app'));
    expect(Object.keys(comp.record.compositions)).toContain('starters/admin');
  });
});
