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

const core = require('../lib/core.js');
const { classifyBackends, QUARTZ_SUPPORTED } = require('../lib/backend-support.js');
const { SHARED_LIB_FILES } = require('../lib/shared-files.js');
const { syntheticUnsupportedCli } = require('./helpers/unsupported-cli.js');
const CLI = resolve(__dirname, '../bin/volt');
// The families with a Quartz implementation (own or shared engine-free source), read from the
// canonical classification rather than typed here a second time.
const SUPPORT = classifyBackends(resolve(__dirname, '../..'));
const QUARTZ = Object.entries(SUPPORT.families)
  .filter(([, family]) => QUARTZ_SUPPORTED.has(family.status))
  .map(([name]) => name)
  .sort();
const QUARTZ_LIST = QUARTZ.join(', ');

/** Runs the real binary in a throwaway project root, as a consumer would. */
function volt(cwd, ...args) {
  return voltWith(CLI, cwd, ...args);
}

function voltWith(cli, cwd, ...args) {
  const result = spawnSync('node', [cli, ...args], { cwd, encoding: 'utf-8' });
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

function sources(dir) {
  const files = [];
  const walk = d => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(full);
    }
  };
  walk(dir);
  return files;
}

describe('headless bases', () => {
  let project;
  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'volt-base-'));
    // An Angular application (declared, not installed: --install --dry-run must not need node_modules).
    writeFileSync(
      join(project, 'package.json'),
      JSON.stringify({ name: 'app', dependencies: { '@angular/core': '^22.0.0' } })
    );
  });
  afterEach(() => rmSync(project, { recursive: true, force: true }));

  const ui = () => join(project, 'src/app/ui');

  describe('manifest', () => {
    it('records the Quartz implementation of exactly the supported components', () => {
      const manifest = core.getLocalManifest();
      expect(manifest.backends.quartz.components).toEqual(QUARTZ);
      expect(core.componentsForBase(manifest, 'quartz')).toEqual(QUARTZ);
      for (const name of QUARTZ)
        expect(manifest.components[name].backends.quartz.files.length).toBeGreaterThan(0);
      // The default source of every component is untouched.
      expect(manifest.components.checkbox.files).toContain('components/checkbox/checkbox.ts');
      // Starter families now have a Quartz implementation; a family without one has no backend.
      expect(QUARTZ).toEqual(
        expect.arrayContaining(['button', 'dialog', 'dropdown-menu', 'sidebar', 'card', 'table'])
      );
      expect(manifest.components.button.backends.quartz.source).toBe('own');
      expect(manifest.components.card.backends.quartz.source).toBe('shared');
      // Plan 12: every family has a Quartz implementation or is engine-free.
      expect(manifest.components.toast.backends.quartz.source).toBe('own');
      expect(manifest.components.toast.backendSupport.quartz).toBe('separate');
      expect(Object.values(manifest.components).every(c => c.backends && c.backends.quartz)).toBe(
        true
      );
      expect(manifest.components.combobox.backends.quartz.source).toBe('own');
    });

    it('lists the shared Toggle variants so a copy is self-contained', () => {
      const { files } = core.getLocalManifest().components.toggle.backends.quartz;
      expect(files).toContain('quartz/toggle/toggle.ts');
      expect(files).toContain('components/toggle/variants.ts');
    });

    it('declares the Quartz package ranges from the library peer ranges', () => {
      const { packages } = core.getLocalManifest().backends.quartz;
      expect(packages.map(p => p.replace(/@\^.*/, ''))).toEqual([
        '@quartz-headless/core',
        '@quartz-headless/primitives',
      ]);
    });
  });

  describe('default behaviour is unchanged', () => {
    it('a project without volt.json copies the ng-primitives source and writes no config', () => {
      expect(volt(project, 'init', ui()).status).toBe(0);
      expect(existsSync(join(project, 'volt.json'))).toBe(false);
      const result = volt(project, 'add', 'checkbox', ui());
      expect(result.status).toBe(0);
      expect(readFileSync(join(ui(), 'checkbox/checkbox.ts'), 'utf-8')).toContain(
        "'ng-primitives/checkbox'"
      );
      expect(result.out).toContain('ng-primitives');
      expect(existsSync(join(project, 'volt.json'))).toBe(false);
    });

    it('an explicit --base=ng-primitives is accepted and remembered', () => {
      expect(volt(project, 'add', 'switch', ui(), '--base=ng-primitives').status).toBe(0);
      expect(JSON.parse(readFileSync(join(project, 'volt.json'), 'utf-8'))).toEqual({
        base: 'ng-primitives',
      });
    });
  });

  describe('quartz', () => {
    it('init --base=quartz records the base and says what is supported', () => {
      const result = volt(project, 'init', ui(), '--base=quartz');
      expect(result.status).toBe(0);
      expect(JSON.parse(readFileSync(join(project, 'volt.json'), 'utf-8'))).toEqual({
        base: 'quartz',
      });
      expect(result.out).toContain(QUARTZ_LIST);
      expect(result.out).toContain('experimental');
    });

    it('adds every supported component, with Quartz imports and no ng-primitives import anywhere', () => {
      const result = volt(project, 'add', ...QUARTZ, ui(), '--base=quartz');
      expect(result.status).toBe(0);
      const files = sources(ui());
      // Exactly what the manifest says each family's Quartz copy is, plus the lib-root helpers.
      const manifest = core.getLocalManifest();
      const expected = new Set(['index.ts']);
      for (const name of QUARTZ) {
        for (const file of manifest.components[name].backends.quartz.files)
          expected.add(`${name}/${file.split('/').pop()}`);
      }
      const copied = files.map(f => f.slice(ui().length + 1));
      for (const file of copied.filter(f => !f.includes('/'))) expected.add(file);
      expect(copied.sort()).toEqual([...expected].sort());
      expect(
        copied
          .filter(f => !f.includes('/'))
          .every(f => SHARED_LIB_FILES.includes(f) || f === 'index.ts')
      ).toBe(true);
      const all = files.map(f => readFileSync(f, 'utf-8')).join('\n');
      expect(all).not.toMatch(/from\s+['"]ng-primitives/);
      expect(all).not.toMatch(/\bVolt[A-Z]|selector:\s*'volt-/);
      expect(all).toContain("from '@quartz-headless/primitives'");
      expect(readFileSync(join(ui(), 'checkbox/checkbox.ts'), 'utf-8')).toContain(
        "selector: 'ui-checkbox'"
      );
      // Toggle's variants resolve next to it, not through a components/ folder that was not copied.
      expect(readFileSync(join(ui(), 'toggle/toggle.ts'), 'utf-8')).toContain(
        "from '../toggle/variants'"
      );
      expect(JSON.parse(readFileSync(join(project, 'volt.json'), 'utf-8')).base).toBe('quartz');
    });

    it('adds radio and toggle-group alone with their helpers and no ng-primitives', () => {
      const result = volt(project, 'add', 'radio', 'toggle-group', ui(), '--base=quartz');
      expect(result.status).toBe(0);
      const copied = sources(ui())
        .map(f => f.slice(ui().length + 1))
        .sort();
      expect(copied).toEqual(
        [
          'form-control-state.ts',
          // The radio group registers with the Quartz form field, so that family comes along.
          'form-field/form-field-error.ts',
          'form-field/form-field-hint.ts',
          'form-field/form-field-label.ts',
          'form-field/form-field-state.ts',
          'form-field/form-field.ts',
          'form-field/index.ts',
          'host-classes.ts',
          'host-forwarding.ts',
          'index.ts',
          'quartz-attributes.ts',
          'radio-group-focus.ts',
          'radio/index.ts',
          'radio/radio-group.ts',
          'radio/radio-item.ts',
          'toggle-group/index.ts',
          'toggle-group/toggle-group-item.ts',
          'toggle-group/toggle-group.ts',
          'toggle-group/variants.ts',
          'utils.ts',
          'volt-ids.ts',
        ].sort()
      );
      const all = copied.map(f => readFileSync(join(ui(), f), 'utf-8')).join('\n');
      expect(all).not.toMatch(/from\s+['"]ng-primitives/);
      expect(all).toContain("from '../volt-ids'");
      expect(readFileSync(join(ui(), 'radio/radio-item.ts'), 'utf-8')).toContain(
        "selector: 'ui-radio-item'"
      );
      expect(readFileSync(join(ui(), 'toggle-group/toggle-group-item.ts'), 'utf-8')).toContain(
        "from '../toggle-group/variants'"
      );
    });

    it('adds tabs and accordion alone: every part, the id helper, no ng-primitives', () => {
      const result = volt(project, 'add', 'tabs', 'accordion', ui(), '--base=quartz');
      expect(result.status).toBe(0);
      const copied = sources(ui())
        .map(f => f.slice(ui().length + 1))
        .sort();
      expect(copied).toEqual(
        [
          'accordion/accordion-content.ts',
          'accordion/accordion-item.ts',
          'accordion/accordion-trigger.ts',
          'accordion/accordion.ts',
          'accordion/index.ts',
          'host-classes.ts',
          'index.ts',
          'quartz-attributes.ts',
          'quartz-ids.ts',
          'tabs/index.ts',
          'tabs/tabs-content.ts',
          'tabs/tabs-list.ts',
          'tabs/tabs-trigger.ts',
          'tabs/tabs.ts',
          'volt-ids.ts',
          'utils.ts',
        ].sort()
      );
      const all = copied.map(f => readFileSync(join(ui(), f), 'utf-8')).join('\n');
      expect(all).not.toMatch(/from\s+['"]ng-primitives/);
      expect(all).not.toMatch(/\bVolt[A-Z]|selector:\s*'volt-/);
      expect(all).toContain("from '@quartz-headless/primitives'");
      expect(readFileSync(join(ui(), 'tabs/tabs-trigger.ts'), 'utf-8')).toContain(
        "selector: 'ui-tabs-trigger'"
      );
      expect(readFileSync(join(ui(), 'accordion/accordion-trigger.ts'), 'utf-8')).toContain(
        "from './accordion'"
      );
    });

    it('adds listbox and select alone: every part, the shared helpers, no ng-primitives', () => {
      const result = volt(project, 'add', 'listbox', 'select', ui(), '--base=quartz');
      expect(result.status).toBe(0);
      const copied = sources(ui())
        .map(f => f.slice(ui().length + 1))
        .sort();
      expect(copied).toEqual(
        [
          'form-control-state.ts',
          // The Quartz native select registers with the Quartz form field, which comes along.
          'form-field/form-field-error.ts',
          'form-field/form-field-hint.ts',
          'form-field/form-field-label.ts',
          'form-field/form-field-state.ts',
          'form-field/form-field.ts',
          'form-field/index.ts',
          'host-classes.ts',
          'host-forwarding.ts',
          'index.ts',
          'interactions.ts',
          'listbox/index.ts',
          'listbox/listbox-header.ts',
          'listbox/listbox-option.ts',
          'listbox/listbox-section.ts',
          'listbox/listbox-trigger.ts',
          'listbox/listbox.ts',
          'listbox/variants.ts',
          'quartz-ids.ts',
          'select-label-warning.ts',
          'select/index.ts',
          'select/native-select.ts',
          'select/select-content.ts',
          'select/select-item.ts',
          'select/select-label.ts',
          'select/select-separator.ts',
          'select/select.ts',
          'virtual-options.ts',
          'quartz-overlay-options.ts',
          'overlay-types.ts',
          'utils.ts',
          'volt-ids.ts',
        ].sort()
      );
      const all = copied.map(f => readFileSync(join(ui(), f), 'utf-8')).join('\n');
      expect(all).not.toMatch(/from\s+['"]ng-primitives/);
      expect(all).not.toMatch(/from\s+['"]@floating-ui/);
      expect(all).not.toMatch(/\bVolt[A-Z]|selector:\s*'volt-/);
      expect(all).toContain("from '@quartz-headless/primitives'");
      expect(readFileSync(join(ui(), 'listbox/listbox-option.ts'), 'utf-8')).toContain(
        "selector: 'ui-listbox-option'"
      );
      expect(readFileSync(join(ui(), 'listbox/listbox-option.ts'), 'utf-8')).toMatch(
        /from '\.\/variants'|from '\.\.\/listbox\/variants'/
      );
      expect(readFileSync(join(ui(), 'select/select.ts'), 'utf-8')).toContain(
        "selector: 'ui-select'"
      );
    });

    it('does not copy the Quartz id helpers for components that do not use them', () => {
      volt(project, 'add', 'checkbox', 'toggle', ui(), '--base=quartz');
      expect(existsSync(join(ui(), 'quartz-ids.ts'))).toBe(false);
      expect(existsSync(join(ui(), 'quartz-attributes.ts'))).toBe(false);
    });

    it('persists the base: later adds need no flag', () => {
      volt(project, 'add', 'checkbox', ui(), '--base=quartz');
      const result = volt(project, 'add', 'switch', ui());
      expect(result.status).toBe(0);
      expect(readFileSync(join(ui(), 'switch/switch.ts'), 'utf-8')).toContain(
        '@quartz-headless/primitives'
      );
    });

    it('--dry-run writes nothing, not even volt.json', () => {
      const result = volt(project, 'add', 'toggle', ui(), '--base=quartz', '--dry-run');
      expect(result.status).toBe(0);
      expect(result.out).toContain('toggle/variants.ts');
      expect(existsSync(ui())).toBe(false);
      expect(existsSync(join(project, 'volt.json'))).toBe(false);
    });

    it('never overwrites copied files without --force', () => {
      volt(project, 'add', 'checkbox', ui(), '--base=quartz');
      writeFileSync(join(ui(), 'checkbox/checkbox.ts'), '// my edit\n');
      const refused = volt(project, 'add', 'checkbox', ui());
      expect(refused.status).toBe(1);
      expect(refused.out).toContain('Refusing to overwrite');
      expect(readFileSync(join(ui(), 'checkbox/checkbox.ts'), 'utf-8')).toBe('// my edit\n');
      expect(volt(project, 'add', 'checkbox', ui(), '--force').status).toBe(0);
      expect(readFileSync(join(ui(), 'checkbox/checkbox.ts'), 'utf-8')).toContain(
        '@quartz-headless/primitives'
      );
    });

    it('installs only what the copied source needs — never ng-primitives', () => {
      const manifest = core.getLocalManifest();
      const dependencies = components =>
        components.flatMap(name =>
          core.runtimeDependenciesFor(
            'quartz',
            manifest,
            manifest.components[name].backends.quartz.files.map(f =>
              readFileSync(join(resolve(__dirname, '../../packages/volt/src/lib'), f), 'utf-8')
            )
          )
        );
      const deps = [...new Set(dependencies(QUARTZ))];
      expect(deps).toContain('@quartz-headless/primitives@^0.22.0');
      expect(deps).toContain('@quartz-headless/core@^0.22.0');
      // They end up in a shell command, where a range with alternatives would be cut at its `||`.
      expect(deps.filter(d => /[\s|<>]/.test(d))).toEqual([]);
      expect(deps.some(d => d.startsWith('ng-primitives'))).toBe(false);
      // Checkbox alone needs neither the variants library nor the class-merging helpers' CVA.
      const checkboxOnly = core.runtimeDependenciesFor('quartz', manifest, [
        readFileSync(
          resolve(__dirname, '../../packages/volt/src/lib/quartz/checkbox/checkbox.ts'),
          'utf-8'
        ),
      ]);
      expect(checkboxOnly.some(d => d.startsWith('class-variance-authority'))).toBe(false);
    });

    it('--install --dry-run reports the Quartz command, not the ng-primitives one', () => {
      const result = volt(
        project,
        'add',
        'switch',
        ui(),
        '--base=quartz',
        '--install',
        '--dry-run'
      );
      expect(result.status).toBe(0);
      expect(result.out).toContain('Runtime dependencies would be installed');
    });

    it('the default base keeps installing the historical list', () => {
      const manifest = core.getLocalManifest();
      expect(core.runtimeDependenciesFor('ng-primitives', manifest)).toEqual(
        core.RUNTIME_DEPENDENCIES
      );
    });
  });

  describe('safety', () => {
    it('rejects an unknown base', () => {
      const result = volt(project, 'add', 'checkbox', ui(), '--base=headlessui');
      expect(result.status).toBe(1);
      expect(result.out).toContain('Unknown --base "headlessui"');
      expect(existsSync(ui())).toBe(false);
    });

    it('rejects a valueless --base', () => {
      const result = volt(project, 'add', 'checkbox', ui(), '--base');
      expect(result.status).toBe(1);
      expect(result.out).toContain('--base needs a value');
    });

    it('rejects an unsupported component, explains, and writes nothing — even in a mixed request', () => {
      // A registry in which Toast has no Quartz version (none does any more; see the helper).
      const synthetic = syntheticUnsupportedCli();
      try {
        const result = voltWith(
          synthetic.cli,
          project,
          'add',
          'checkbox',
          'toast',
          ui(),
          '--base=quartz'
        );
        expect(result.status).toBe(1);
        expect(result.out).toContain('does not support: toast');
        expect(result.out).toContain('without --base');
        expect(existsSync(ui())).toBe(false);
        expect(existsSync(join(project, 'volt.json'))).toBe(false);
      } finally {
        rmSync(synthetic.root, { recursive: true, force: true });
      }
      // …and the real registry accepts it.
      expect(volt(project, 'add', 'checkbox', 'toast', ui(), '--base=quartz').status).toBe(0);
    });

    it('rejects a flag that contradicts volt.json', () => {
      volt(project, 'add', 'checkbox', ui(), '--base=quartz');
      const result = volt(project, 'add', 'switch', ui(), '--base=ng-primitives');
      expect(result.status).toBe(1);
      expect(result.out).toContain('configured for the "quartz" base');
      expect(existsSync(join(ui(), 'switch'))).toBe(false);
    });

    it('a quartz-configured project rejects components Quartz does not have', () => {
      volt(project, 'init', ui(), '--base=quartz');
      const synthetic = syntheticUnsupportedCli('drawer');
      try {
        const result = voltWith(synthetic.cli, project, 'add', 'drawer', ui());
        expect(result.status).toBe(1);
        expect(result.out).toContain('does not support: drawer');
      } finally {
        rmSync(synthetic.root, { recursive: true, force: true });
      }
      // An engine-free family is supported by both bases.
      expect(volt(project, 'add', 'card', ui()).status).toBe(0);
    });

    it('does not mix Quartz into a directory that already holds ng-primitives copies', () => {
      volt(project, 'add', 'checkbox', ui());
      const result = volt(project, 'add', 'switch', ui(), '--base=quartz');
      expect(result.status).toBe(1);
      expect(result.out).toContain(
        'already contains components copied with the ng-primitives base'
      );
      expect(existsSync(join(ui(), 'switch'))).toBe(false);
      expect(existsSync(join(project, 'volt.json'))).toBe(false);
    });

    it('a corrupted volt.json is reported, not ignored', () => {
      writeFileSync(join(project, 'volt.json'), '{ nope');
      const result = volt(project, 'add', 'checkbox', ui());
      expect(result.status).toBe(1);
      expect(result.out).toContain('volt.json is not valid JSON');
    });
  });

  describe('list', () => {
    it('--base=quartz lists exactly the supported components', () => {
      const result = volt(project, 'list', '--base=quartz', '--json');
      expect(result.status).toBe(0);
      expect(
        JSON.parse(result.out)
          .map(c => c.name)
          .sort()
      ).toEqual(QUARTZ);
    });

    it('every component reports its bases', () => {
      const all = JSON.parse(volt(project, 'list', '--json').out);
      expect(all.find(c => c.name === 'toast').bases).toEqual(['ng-primitives', 'quartz']);
      expect(all.every(c => c.bases.includes('quartz'))).toBe(true);
      expect(all.find(c => c.name === 'combobox').bases).toEqual(['ng-primitives', 'quartz']);
      expect(all.find(c => c.name === 'button').bases).toEqual(['ng-primitives', 'quartz']);
      expect(all.find(c => c.name === 'checkbox').bases).toEqual(['ng-primitives', 'quartz']);
    });

    it('rejects an unknown base', () => {
      expect(volt(project, 'list', '--base=nope').status).toBe(1);
    });
  });
});
