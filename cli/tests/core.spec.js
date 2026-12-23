import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync, existsSync, rmSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';

const core = require('../lib/core.js');

describe('CLI Core', () => {
  describe('transformContent', () => {
    it('renames the element selectors of ng-content projection slots', () => {
      // Without this a copied volt-progress dropped its projected ui-progress-label (the bar
      // lost its accessible name and pointed aria-labelledby at an element never rendered).
      const output = core.transformContent(
        '<ng-content select="volt-progress-label" /><ng-content select="volt-a, [voltB], .volt-c" />'
      );
      expect(output).toContain('<ng-content select="ui-progress-label" />');
      expect(output).toContain('<ng-content select="ui-a, [uiB], .volt-c" />');
    });

    it('should replace volt- selectors with ui-', () => {
      const input = `selector: 'volt-button'`;
      const output = core.transformContent(input);
      expect(output).toContain("selector: 'ui-button'");
    });

    it('should replace Volt class names with Ui', () => {
      const input = `export class VoltButton {}`;
      const output = core.transformContent(input);
      expect(output).toContain('class UiButton');
    });

    it('should replace Volt identifiers and volt selectors together', () => {
      const input = `
        @Component({ selector: 'volt-toggle-group' })
        export class VoltToggleGroup {
          protected readonly voltToggleGroupState = true;
        }
      `;
      const output = core.transformContent(input);
      expect(output).toContain("selector: 'ui-toggle-group'");
      expect(output).toContain('class UiToggleGroup');
      expect(output).toContain('uiToggleGroupState');
    });

    it('should replace voltCamelCase with uiCamelCase', () => {
      const input = `const voltThemeColor = 'blue';`;
      const output = core.transformContent(input);
      expect(output).toContain("const uiThemeColor = 'blue';");
    });

    it('should replace imports from volt to local index', () => {
      const input = `import { VoltButton } from 'volt';`;
      const output = core.transformContent(input);
      expect(output).toContain("from './index'");
    });

    it('should not rewrite relative imports', () => {
      const input = `
        import { helper } from './helper';
        import { Thing } from '../thing';
      `;
      const output = core.transformContent(input);
      expect(output).toContain("from './helper'");
      expect(output).toContain("from '../thing'");
    });

    it('should collapse a components/layouts-relative cross-component import to a flat sibling', () => {
      const input = `import { VoltTooltip } from '../../components/tooltip';`;
      const output = core.transformContent(input);
      expect(output).toContain("from '../tooltip'");
    });

    it('should rewrite Volt element tags inside inline templates', () => {
      const output = core.transformContent(
        'template: `<volt-toast [variant]="v"><volt-toast-title>x</volt-toast-title></volt-toast>`'
      );
      expect(output).toContain('<ui-toast [variant]="v">');
      expect(output).toContain('<ui-toast-title>x</ui-toast-title></ui-toast>');
      expect(output).not.toContain('volt-toast');
    });

    it('should rewrite shared lib-root imports (utils, form-control-state) to a flat sibling', () => {
      const input = `
        import { cn } from '../../utils';
        import { injectFormControlState } from '../../form-control-state';
      `;
      const output = core.transformContent(input);
      expect(output).toContain("from '../utils'");
      expect(output).toContain("from '../form-control-state'");
    });

    it('should not replace non-selector volt strings', () => {
      const input = `const voltage = 12;`;
      const output = core.transformContent(input);
      expect(output).toContain('voltage');
    });

    it('should handle multiple selectors', () => {
      const input = `selector: 'volt-tabs-list'`;
      const output = core.transformContent(input);
      expect(output).toContain("selector: 'ui-tabs-list'");
    });
  });

  describe('getLocalManifest', () => {
    it('should load the local manifest when available', () => {
      const manifest = core.getLocalManifest();
      expect(manifest).toBeTruthy();
      expect(manifest.version).toBeTruthy();
      expect(manifest.components).toBeTruthy();
      expect(Object.keys(manifest.components).length).toBeGreaterThan(0);
    });

    it('should contain button component', () => {
      const manifest = core.getLocalManifest();
      expect(manifest.components.button).toBeTruthy();
      expect(manifest.components.button.files).toContain('components/button/button.ts');
      expect(manifest.components.button.files).toContain('components/button/index.ts');
      expect(manifest.components.button.files).toContain('components/button/variants.ts');
      expect(manifest.components.button.stability).toBe('stable');
      // Label, group and description come from the Storybook guide, not a table in the generator.
      expect(manifest.components.button.group).toBe('Forms & Inputs');
      expect(manifest.components.button.label).toBe('Button');
      expect(manifest.components.button.description).toBe('Triggers an action or navigates.');
    });

    it('should contain tabs component', () => {
      const manifest = core.getLocalManifest();
      expect(manifest.components.tabs).toBeTruthy();
      expect(manifest.components.tabs.files).toContain('components/tabs/index.ts');
    });

    it('should not contain a network baseUrl', () => {
      const manifest = core.getLocalManifest();
      expect(manifest.baseUrl).toBeUndefined();
    });
  });

  describe('manifest dependency mapping', () => {
    it('should reflect inter-component dependencies detected from source imports', () => {
      const manifest = core.getLocalManifest();
      // sidebar imports tooltip from the components folder
      expect(manifest.components.sidebar.dependencies).toContain('tooltip');
    });
  });

  describe('component listing', () => {
    it('should list components with metadata', () => {
      const manifest = core.getLocalManifest();
      const components = core.listComponents(manifest);

      expect(components.length).toBeGreaterThan(0);
      expect(components).toContainEqual(
        expect.objectContaining({
          name: 'button',
          group: 'Forms & Inputs',
          stability: 'stable',
        })
      );
    });

    it('should filter components by stability', () => {
      const manifest = core.getLocalManifest();
      const stable = core.listComponents(manifest, { status: 'stable' });

      expect(stable.length).toBeGreaterThan(0);
      expect(stable.every(component => component.stability === 'stable')).toBe(true);
      expect(stable.map(component => component.name)).toContain('button');
    });

    it('should group components by metadata group', () => {
      const manifest = core.getLocalManifest();
      const groups = core.groupComponents(core.listComponents(manifest));

      expect(groups['Forms & Inputs'].map(component => component.name)).toContain('button');
      expect(groups.Overlays.map(component => component.name)).toContain('dialog');
    });
  });

  describe('initProject', () => {
    let testDir;

    beforeEach(() => {
      testDir = join(tmpdir(), `volt-test-${Date.now()}`);
    });

    afterEach(() => {
      if (existsSync(testDir)) {
        rmSync(testDir, { recursive: true, force: true });
      }
    });

    it('should create the target directory', () => {
      core.initProject(testDir);
      expect(existsSync(testDir)).toBe(true);
    });

    it('should flag a project without tailwindcss as unconfigured and explain both gaps', () => {
      const tailwind = core.detectTailwindSetup(testDir);
      expect(tailwind.configured).toBe(false);
      expect(tailwind.hasTailwindDependency).toBe(false);
      expect(tailwind.hasTailwindImport).toBe(false);

      const guidance = core.formatTailwindGuidance(tailwind);
      expect(guidance).toContain('pnpm add -D tailwindcss');
      expect(guidance).toContain("@import 'tailwindcss';");
    });

    it('should detect tailwindcss when the dependency and stylesheet import are both present', () => {
      mkdirSync(join(testDir, 'src'), { recursive: true });
      writeFileSync(
        join(testDir, 'package.json'),
        JSON.stringify({ devDependencies: { tailwindcss: '^4.0.0' } })
      );
      writeFileSync(join(testDir, 'src', 'styles.css'), `@import 'tailwindcss';\n`);

      const tailwind = core.detectTailwindSetup(testDir);
      expect(tailwind.configured).toBe(true);
      expect(tailwind.hasTailwindDependency).toBe(true);
      expect(tailwind.hasTailwindImport).toBe(true);
    });

    it('should flag a project with the dependency installed but no stylesheet import', () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(
        join(testDir, 'package.json'),
        JSON.stringify({ dependencies: { tailwindcss: '^4.0.0' } })
      );

      const tailwind = core.detectTailwindSetup(testDir);
      expect(tailwind.hasTailwindDependency).toBe(true);
      expect(tailwind.hasTailwindImport).toBe(false);
      expect(tailwind.configured).toBe(false);

      const guidance = core.formatTailwindGuidance(tailwind);
      // Tailwind is there, but `ng build` still needs the PostCSS plugin and its configuration file.
      expect(guidance).toContain('pnpm add -D @tailwindcss/postcss');
      expect(guidance).toContain('Create .postcssrc.json');
      expect(guidance).toContain("@import 'tailwindcss';");
    });

    it('should recommend the Vite plugin, without a PostCSS file, to a project with its own Vite config', () => {
      mkdirSync(testDir, { recursive: true });
      writeFileSync(join(testDir, 'vite.config.ts'), '');

      const guidance = core.formatTailwindGuidance(core.detectTailwindSetup(testDir), 'npm');
      expect(guidance).toContain('npm install -D tailwindcss @tailwindcss/vite');
      expect(guidance).not.toContain('postcss');
    });

    it('should create an index.ts with the expected content', () => {
      core.initProject(testDir);
      const indexPath = join(testDir, 'index.ts');
      expect(existsSync(indexPath)).toBe(true);
      const content = readFileSync(indexPath, 'utf-8');
      expect(content).toContain('UI Components');
      expect(content).toContain('Generated by volt CLI');
    });
  });

  describe('copyComponent', () => {
    let testDir;
    const manifest = core.getLocalManifest();

    beforeEach(() => {
      testDir = join(tmpdir(), `volt-copy-${Date.now()}`);
    });

    afterEach(() => {
      if (existsSync(testDir)) {
        rmSync(testDir, { recursive: true, force: true });
      }
    });

    it('should copy and transform button component', async () => {
      const result = await core.copyComponent('button', testDir, manifest);
      expect(result.componentName).toBe('button');
      expect(result.className).toBe('UiButton');

      const buttonDir = join(testDir, 'button');
      expect(existsSync(buttonDir)).toBe(true);
      expect(existsSync(join(buttonDir, 'button.ts'))).toBe(true);
      expect(existsSync(join(buttonDir, 'index.ts'))).toBe(true);
      expect(existsSync(join(buttonDir, 'variants.ts'))).toBe(true);

      const content = readFileSync(join(buttonDir, 'button.ts'), 'utf-8');
      expect(content).toContain("selector: 'ui-button'");
      expect(content).toContain('class UiButton');
      expect(content).not.toContain('class VoltButton');

      const variants = readFileSync(join(buttonDir, 'variants.ts'), 'utf-8');
      expect(variants).toContain('export const buttonVariants');
    });

    it('should copy and transform card component from local source', async () => {
      const result = await core.copyComponent('card', testDir, manifest);
      expect(result.componentName).toBe('card');
      expect(result.className).toBe('UiCard');

      const cardDir = join(testDir, 'card');
      const files = readdirSync(cardDir);
      expect(files.length).toBeGreaterThanOrEqual(1);

      const content = readFileSync(join(cardDir, 'card.ts'), 'utf-8');
      expect(content).toContain('class UiCard');
      expect(content).toContain("selector: 'ui-card'");
    });

    it('should copy transitive dependencies declared in the manifest', async () => {
      const result = await core.copyComponent('sidebar', testDir, manifest);
      expect(result.dependencies).toContain('tooltip');

      const tooltipDir = join(testDir, 'tooltip');
      expect(existsSync(tooltipDir)).toBe(true);
    });

    it('should rewrite a cross-component relative import to the flat sibling layout', async () => {
      await core.copyComponent('sidebar', testDir, manifest);

      const content = readFileSync(join(testDir, 'sidebar', 'sidebar-item.ts'), 'utf-8');
      expect(content).toContain("from '../tooltip'");
      expect(content).not.toContain('components/tooltip');
    });

    it('should not overwrite existing files without force', async () => {
      mkdirSync(join(testDir, 'button'), { recursive: true });
      writeFileSync(join(testDir, 'button', 'button.ts'), 'user-owned code');

      expect(() => core.copyComponent('button', testDir, manifest)).toThrow(
        /Refusing to overwrite/
      );

      expect(readFileSync(join(testDir, 'button', 'button.ts'), 'utf-8')).toBe('user-owned code');
    });

    it('should overwrite existing files when force is enabled', async () => {
      mkdirSync(join(testDir, 'button'), { recursive: true });
      writeFileSync(join(testDir, 'button', 'button.ts'), 'old code');

      await core.copyComponent('button', testDir, manifest, { force: true });

      const content = readFileSync(join(testDir, 'button', 'button.ts'), 'utf-8');
      expect(content).toContain('class UiButton');
      expect(content).not.toBe('old code');
    });

    it('should report planned files without writing during dry-run', async () => {
      const result = await core.copyComponent('button', testDir, manifest, { dryRun: true });

      expect(result.dryRun).toBe(true);
      expect(result.files.some(file => file.endsWith(join('button', 'button.ts')))).toBe(true);
      expect(existsSync(join(testDir, 'button', 'button.ts'))).toBe(false);
      expect(existsSync(join(testDir, 'index.ts'))).toBe(false);
    });

    it('should throw for unknown component', async () => {
      try {
        await core.copyComponent('nonexistent', testDir, manifest);
        expect.unreachable('Expected copyComponent to throw');
      } catch (err) {
        expect(err.message).toContain('Component "nonexistent" not found');
      }
    });

    it('should copy utils.ts flat and rewrite its import for components that need it', async () => {
      const result = await core.copyComponent('button', testDir, manifest);
      expect(result.sharedFiles).toContain('utils.ts');

      const utilsPath = join(testDir, 'utils.ts');
      expect(existsSync(utilsPath)).toBe(true);

      const content = readFileSync(join(testDir, 'button', 'button.ts'), 'utf-8');
      expect(content).toContain("from '../utils'");
      expect(content).not.toContain("from '../../utils'");
    });

    it('should copy form-control-state.ts flat and rewrite its import for form components', async () => {
      const result = await core.copyComponent('checkbox', testDir, manifest);
      expect(result.sharedFiles).toContain('form-control-state.ts');

      expect(existsSync(join(testDir, 'form-control-state.ts'))).toBe(true);

      const content = readFileSync(join(testDir, 'checkbox', 'checkbox.ts'), 'utf-8');
      expect(content).toContain("from '../form-control-state'");
    });

    it('should copy aria-invalid.ts flat for Input, which re-asserts aria-invalid after ng-primitives', async () => {
      const result = await core.copyComponent('input', testDir, manifest);
      expect(result.sharedFiles).toContain('aria-invalid.ts');
      expect(existsSync(join(testDir, 'aria-invalid.ts'))).toBe(true);

      const content = readFileSync(join(testDir, 'input', 'input.ts'), 'utf-8');
      expect(content).toContain("from '../aria-invalid'");
      expect(content).toContain('[uiAriaInvalid]');

      // The shared file is renamed to match, or the import above would not resolve.
      const shared = readFileSync(join(testDir, 'aria-invalid.ts'), 'utf-8');
      expect(shared).toContain('export class UiAriaInvalid');
      expect(shared).toContain("selector: '[uiAriaInvalid]'");
      expect(shared).not.toMatch(/\bVolt[A-Z]|\bvolt[A-Z]/);
    });

    it('should copy the native breadcrumb directive with the ui prefix and its shared classes', async () => {
      await core.copyComponent('breadcrumbs', testDir, manifest);

      const native = readFileSync(
        join(testDir, 'breadcrumbs', 'native-breadcrumbs-link.ts'),
        'utf-8'
      );
      expect(native).toContain("selector: 'a[uiBreadcrumbLink]'");
      expect(native).toContain('export class UiNativeBreadcrumbLink');
      expect(native).not.toMatch(/\bVolt[A-Z]|\bvolt[A-Z]/);
      expect(existsSync(join(testDir, 'breadcrumbs', 'breadcrumbs-link-variants.ts'))).toBe(true);

      const index = readFileSync(join(testDir, 'breadcrumbs', 'index.ts'), 'utf-8');
      expect(index).toContain('UiNativeBreadcrumbLink');
    });

    it('should not fail re-adding a shared file when a prior add already copied it', async () => {
      await core.copyComponent('button', testDir, manifest);
      const utilsContent = readFileSync(join(testDir, 'utils.ts'), 'utf-8');

      // badge also needs utils.ts; must not throw "Refusing to overwrite" for a
      // file the user never owns directly.
      expect(() => core.copyComponent('badge', testDir, manifest)).not.toThrow();
      expect(readFileSync(join(testDir, 'utils.ts'), 'utf-8')).toBe(utilsContent);
    });

    it('should not copy shared files for components that do not need them', async () => {
      const result = await core.copyComponent('autofill', testDir, manifest);
      expect(result.sharedFiles).toEqual([]);
      expect(existsSync(join(testDir, 'utils.ts'))).toBe(false);
      expect(existsSync(join(testDir, 'form-control-state.ts'))).toBe(false);
      expect(existsSync(join(testDir, 'host-forwarding.ts'))).toBe(false);
    });

    it('should copy host-forwarding.ts flat for wrapper components that need it', async () => {
      const result = await core.copyComponent('input', testDir, manifest);
      expect(result.sharedFiles).toContain('host-forwarding.ts');
      expect(existsSync(join(testDir, 'host-forwarding.ts'))).toBe(true);
      const content = readFileSync(join(testDir, 'input', 'input.ts'), 'utf-8');
      expect(content).toContain("from '../host-forwarding'");
    });

    it('should copy mirror-value.ts flat for components that own their value', async () => {
      const result = await core.copyComponent('radio', testDir, manifest);
      expect(result.sharedFiles).toContain('mirror-value.ts');
      expect(existsSync(join(testDir, 'mirror-value.ts'))).toBe(true);
      const content = readFileSync(join(testDir, 'radio', 'radio-group.ts'), 'utf-8');
      expect(content).toContain("from '../mirror-value'");
    });

    it('should copy roving-focus.ts flat for composites that own their arrow keys', async () => {
      for (const name of ['tabs', 'toggle-group', 'radio', 'toolbar']) {
        const dir = join(testDir, name);
        const result = await core.copyComponent(name, dir, manifest);
        expect(result.sharedFiles).toContain('roving-focus.ts');
        expect(existsSync(join(dir, 'roving-focus.ts'))).toBe(true);
      }
      const content = readFileSync(join(testDir, 'tabs', 'tabs', 'tabs.ts'), 'utf-8');
      expect(content).toContain("from '../roving-focus'");
    });
  });

  describe('CLI integration', () => {
    const repoRoot = resolve(__dirname, '../..');
    const cliPath = join(repoRoot, 'cli/bin/volt');
    let testDir;

    beforeEach(() => {
      testDir = join(tmpdir(), `volt-cli-integration-${Date.now()}`);
    });

    afterEach(() => {
      if (existsSync(testDir)) {
        rmSync(testDir, { recursive: true, force: true });
      }
    });

    it('should init and add a component via the CLI binary', () => {
      execSync(`node ${cliPath} init ${testDir}`, { cwd: repoRoot, stdio: 'pipe' });
      expect(existsSync(join(testDir, 'index.ts'))).toBe(true);

      // A consumer project (the CLI's cwd) with Tailwind v4 configured. The repo root no longer
      // is one: its stylesheets live in apps/web and apps/recipes.
      const consumer = join(testDir, '..', `${basename(testDir)}-consumer`);
      mkdirSync(join(consumer, 'src'), { recursive: true });
      writeFileSync(
        join(consumer, 'package.json'),
        JSON.stringify({ devDependencies: { tailwindcss: '^4.0.0' } })
      );
      writeFileSync(join(consumer, 'src', 'styles.css'), `@import 'tailwindcss';\n`);
      const output = execSync(`node ${cliPath} init ${testDir}`, {
        cwd: consumer,
        stdio: 'pipe',
        encoding: 'utf-8',
      });
      rmSync(consumer, { recursive: true, force: true });
      // A configured project gets no setup guidance.
      expect(output).not.toContain('Tailwind CSS v4 does not look configured');

      execSync(`node ${cliPath} add button ${testDir}`, { cwd: repoRoot, stdio: 'pipe' });
      expect(existsSync(join(testDir, 'button', 'button.ts'))).toBe(true);

      const indexContent = readFileSync(join(testDir, 'index.ts'), 'utf-8');
      expect(indexContent).toContain("export * from './button';");

      const buttonContent = readFileSync(join(testDir, 'button', 'button.ts'), 'utf-8');
      expect(buttonContent).toContain("selector: 'ui-button'");
      expect(buttonContent).toContain('class UiButton');
    });

    it('should print Tailwind setup guidance when init runs in a project without it', () => {
      mkdirSync(testDir, { recursive: true });

      const output = execSync(`node ${cliPath} init ./ui`, {
        cwd: testDir,
        stdio: 'pipe',
        encoding: 'utf-8',
      });

      expect(output).toContain('Tailwind CSS v4 does not look configured');
      expect(output).toContain('npm install -D tailwindcss @tailwindcss/postcss');
      expect(existsSync(join(testDir, 'ui', 'index.ts'))).toBe(true);
    });

    it('should add multiple components in a single command', () => {
      execSync(`node ${cliPath} init ${testDir}`, { cwd: repoRoot, stdio: 'pipe' });
      execSync(`node ${cliPath} add button badge ${testDir}`, { cwd: repoRoot, stdio: 'pipe' });

      expect(existsSync(join(testDir, 'button', 'button.ts'))).toBe(true);
      expect(existsSync(join(testDir, 'badge', 'badge.ts'))).toBe(true);

      const indexContent = readFileSync(join(testDir, 'index.ts'), 'utf-8');
      expect(indexContent).toContain("export * from './button';");
      expect(indexContent).toContain("export * from './badge';");
    });

    it('should fail when adding over an edited component unless --force is passed', () => {
      execSync(`node ${cliPath} init ${testDir}`, { cwd: repoRoot, stdio: 'pipe' });
      execSync(`node ${cliPath} add button ${testDir}`, { cwd: repoRoot, stdio: 'pipe' });
      // Re-adding an untouched copy reuses it (see integrity.spec.js); an edited one is protected.
      writeFileSync(join(testDir, 'button', 'button.ts'), '// edited\n');

      expect(() =>
        execSync(`node ${cliPath} add button ${testDir}`, { cwd: repoRoot, stdio: 'pipe' })
      ).toThrow();
      expect(readFileSync(join(testDir, 'button', 'button.ts'), 'utf-8')).toBe('// edited\n');

      execSync(`node ${cliPath} add button ${testDir} --force`, { cwd: repoRoot, stdio: 'pipe' });
      expect(readFileSync(join(testDir, 'button', 'button.ts'), 'utf-8')).toContain(
        'class UiButton'
      );
    });

    it('should print a dry-run plan without creating files', () => {
      const output = execSync(`node ${cliPath} add button ${testDir} --dry-run`, {
        cwd: repoRoot,
        stdio: 'pipe',
        encoding: 'utf-8',
      });

      expect(output).toContain('Dry run');
      expect(output).toContain('button.ts');
      expect(existsSync(join(testDir, 'button', 'button.ts'))).toBe(false);
    });

    it('should list components grouped by status metadata', () => {
      const output = execSync(`node ${cliPath} list --status=stable`, {
        cwd: repoRoot,
        stdio: 'pipe',
        encoding: 'utf-8',
      });

      expect(output).toContain('Available stable components');
      expect(output).toContain('Forms');
      expect(output).toContain('button');
      expect(output).toContain('Triggers an action or navigates.');
      // Dialog is a 1.0 component; spinner (1.1) was promoted, so both are listed.
      expect(output).toContain('dialog');
      expect(output).toContain('spinner');
    });

    it('lists no beta components once every beta has been promoted', () => {
      const components = JSON.parse(
        execSync(`node ${cliPath} list --status=beta --json`, {
          cwd: repoRoot,
          stdio: 'pipe',
          encoding: 'utf-8',
        })
      );
      expect(components).toEqual([]);
    });

    it('should print list metadata as JSON', () => {
      const output = execSync(`node ${cliPath} list --status=stable --json`, {
        cwd: repoRoot,
        stdio: 'pipe',
        encoding: 'utf-8',
      });
      const components = JSON.parse(output);

      expect(components).toContainEqual(
        expect.objectContaining({
          name: 'button',
          stability: 'stable',
        })
      );
    });

    it('records a sibling import as a dependency, so a copy is complete', () => {
      const components = core.getLocalManifest().components;
      const dependencies = name =>
        (Array.isArray(components) ? components.find(c => c.name === name) : components[name])
          .dependencies;
      for (const overlay of ['popover', 'tooltip', 'select', 'combobox', 'dialog', 'drawer']) {
        expect(dependencies(overlay)).toContain('theme');
      }
    });
  });

  describe('transformContent with theme tokens', () => {
    it('renames the scope API and leaves tokens and data attributes alone', () => {
      const output = core.transformContent(
        `selector: '[voltTheme]', class="h-control-md border-(length:--volt-control-border-width)" data-volt-theme voltThemeInherit VoltTheme`
      );
      expect(output).toContain("selector: '[uiTheme]'");
      expect(output).toContain('uiThemeInherit');
      expect(output).toContain('UiTheme');
      expect(output).toContain('border-(length:--volt-control-border-width)');
      expect(output).toContain('data-volt-theme');
    });
  });
});
