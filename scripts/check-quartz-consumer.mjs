#!/usr/bin/env node
/**
 * Proves the Quartz backend (`@voltui/components/quartz`) works for a consumer, from the real
 * packed tarball, and that the two headless engines stay isolated from each other.
 *
 *   1. build + `npm pack` the library (no workspace alias, no symlink);
 *   2. outside the repository, install that tarball with a given Angular version and the published
 *      Quartz packages (`@quartz-headless/{core,primitives}`, never a Git ref or workspace path);
 *   3. build apps from the same template — `./backend` re-exports Checkbox/Radio/Switch/Toggle/ToggleGroup/Tabs/Accordion/Listbox/Select
 *      and Progress/Slider/Textarea (in a Form Field)/Navigation Menu/Combobox from
 *      `@voltui/components` in one and from `@voltui/components/quartz` in the other — with strict
 *      AOT, strict templates, zoneless, prerendered (SSR) and hydrated;
 *   4. isolation: the default bundle must not contain Quartz and the Quartz bundle must not contain
 *      ng-primitives; the incremental bundle size of each is reported;
 *   5. the same two engines through the CLI copy-and-own path — the `volt` binary installed from the
 *      packed @voltui/cli tarball (`volt add … --path=… [--base=quartz]`, one project root each) —
 *      compiled with the same strictness and held to the same isolation rule;
 *   6. one app per engine that imports the package AND a CLI copy of the same components
 *      (`mixed/demo.ts`): ids, label targets and hydration across the two namespaces;
 *      plus `admin.ts`, an integrated admin screen, built the same four ways (package and copy, both
 *      engines) and driven by `admin.spec.ts`;
 *   7. serve all ten and run `e2e/quartz-consumer/browser.spec.ts` (Forms, keyboard, focus-visible,
 *      hydration, computed paint parity) in Chromium, Firefox and WebKit.
 *
 *   node scripts/check-quartz-consumer.mjs 21            latest Angular 21.x
 *   node scripts/check-quartz-consumer.mjs 21.2.0         exact version (the declared minimum)
 *   node scripts/check-quartz-consumer.mjs 22 --keep      keep the temp project
 *   --no-build        reuse dist/volt        --project=chromium   pass-through to Playwright
 *   --quartz=0.16.0   the published Quartz version to install (default: the one this repo pins)
 *   --quartz-candidate=DIR
 *                     install the two tarballs of a Quartz `release-artifacts` directory instead of a
 *                     published version, for a release that is not on npm yet (Plan 25). Each tarball is
 *                     checked against the directory's manifest (sha256 and integrity) and installed from
 *                     the temporary project only; peer ranges are overridden there, never in the repo.
 *                     The source commit and integrity are printed and written to the evidence file.
 *   --theme=local     every app imports a theme copied by the installed `volt theme add all`
 *                     instead of `@voltui/components/themes.css` (default: --theme=package); the
 *                     copy apps then use no package CSS at all. Run once per mode for the matrix
 *                     (mode × theme × engine; see specs/archive/v2/20-…, workstream F).
 *
 * Every install is a strict one: an Angular version the peer ranges do not admit fails the check.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { packAll } from './lib/pack.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const version = args.find(a => /^\d+(\.\d+){0,2}$/.test(a));
const keep = args.includes('--keep');
const noBuild = args.includes('--no-build');
const themeMode = args.find(a => a.startsWith('--theme='))?.slice(8) ?? 'package';
if (!['package', 'local'].includes(themeMode)) {
  console.error(`--theme must be package or local, not "${themeMode}"`);
  process.exit(2);
}
const passThrough = args.filter(
  a => a.startsWith('--project') || a.startsWith('--grep') || a.startsWith('--repeat-each')
);
const rootPkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const candidateDir = args.find(a => a.startsWith('--quartz-candidate='))?.slice(19);
/** The Quartz candidate named by `--quartz-candidate`, verified against its own manifest. */
function readCandidate(dir) {
  const abs = resolve(dir);
  const manifest = JSON.parse(readFileSync(join(abs, 'release-manifest.json'), 'utf8'));
  const specs = {};
  const integrity = {};
  for (const pkg of manifest.packages) {
    const file = join(abs, pkg.filename);
    const bytes = readFileSync(file);
    if (createHash('sha256').update(bytes).digest('hex') !== pkg.sha256)
      throw new Error(`${pkg.filename} does not match the sha256 in its manifest`);
    const sri = `sha512-${createHash('sha512').update(bytes).digest('base64')}`;
    if (sri !== pkg.integrity) throw new Error(`${pkg.filename} does not match its integrity`);
    specs[pkg.name] = `file:${file}`;
    integrity[pkg.name] = sri;
  }
  if (!specs['@quartz-headless/core'] || !specs['@quartz-headless/primitives'])
    throw new Error('the candidate directory must carry both Quartz packages');
  return { specs, integrity, sourceCommit: manifest.sourceCommit, version: manifest.version };
}
const candidate = candidateDir ? readCandidate(candidateDir) : null;
const quartzVersion = candidate
  ? `candidate ${candidate.sourceCommit.slice(0, 7)} (packages self-identify as ${candidate.version})`
  : (args.find(a => a.startsWith('--quartz='))?.slice(9) ??
    rootPkg.devDependencies['@quartz-headless/primitives']);
if (!version) {
  console.error('usage: check-quartz-consumer.mjs <angular-version> [--keep] [--no-build]');
  process.exit(2);
}
const major = version.split('.')[0];
const range =
  version.split('.').length === 3 ? version : `^${version}.0`.replace(/^\^(\d+)\.0$/, '^$1.0.0');
const PORT = Number(process.env.QUARTZ_CONSUMER_PORT ?? 5400 + Number(major));
const npmCache = join(ROOT, '.npm-cache');
const env = { ...process.env, npm_config_cache: npmCache };

function run(label, command, cmdArgs, options = {}) {
  console.log(`\n▶ ${label}\n  $ ${command} ${cmdArgs.join(' ')}`);
  const result = spawnSync(command, cmdArgs, { stdio: 'inherit', env, ...options });
  if (result.status !== 0) {
    console.error(`\n✖ Angular ${version}: "${label}" failed (exit ${result.status}).`);
    process.exit(1);
  }
  return result;
}
const fail = message => {
  console.error(`\n✖ ${message}`);
  process.exit(1);
};

// 1. the tarballs: the library and the CLI whose installed binary makes the copy variants
const work = mkdtempSync(join(tmpdir(), `volt-quartz-${major}-`));
let tarballs;
try {
  tarballs = packAll({
    root: ROOT,
    dest: work,
    build: !noBuild || !existsSync(join(ROOT, 'dist/volt/package.json')),
  });
} catch (error) {
  fail(error.message);
}
const tarball = tarballs.components.file;
const lib = { version: tarballs.components.version };

// 2. the consumer project
const app = join(work, 'app');
mkdirSync(app, { recursive: true });
const ng = range;
const dependencies = {
  '@angular/cdk': ng,
  '@angular/common': ng,
  '@angular/compiler': ng,
  '@angular/core': ng,
  '@angular/forms': ng,
  '@angular/platform-browser': ng,
  '@angular/platform-server': ng,
  '@angular/router': ng,
  '@angular/ssr': ng,
  '@voltui/components': `file:${tarball}`,
  '@quartz-headless/core': candidate ? candidate.specs['@quartz-headless/core'] : quartzVersion,
  '@quartz-headless/primitives': candidate
    ? candidate.specs['@quartz-headless/primitives']
    : quartzVersion,
  rxjs: '^7.8.0',
  tslib: '^2.6.0',
  // What the CLI-copied sources import (the copy variants are built in the same project).
  'ng-primitives': rootPkg.dependencies['ng-primitives'],
  'class-variance-authority': '^0.7.0',
  clsx: '^2.0.0',
  'tailwind-merge': '^3.0.0',
};
writeFileSync(
  join(app, 'package.json'),
  JSON.stringify(
    {
      name: `volt-quartz-${major}`,
      private: true,
      type: 'module',
      dependencies,
      // A candidate is newer than the peer range Volt declares until Quartz publishes it: the
      // temporary project overrides the range, the repository's manifests never do.
      ...(candidate
        ? {
            overrides: {
              '@voltui/components': {
                '@quartz-headless/core': '$@quartz-headless/core',
                '@quartz-headless/primitives': '$@quartz-headless/primitives',
              },
            },
          }
        : {}),
      devDependencies: {
        '@voltui/cli': `file:${tarballs.cli.file}`,
        '@angular/build': ng,
        '@angular/cli': ng,
        '@angular/compiler-cli': ng,
        '@tailwindcss/postcss': '^4.0.0',
        postcss: '^8.4.0',
        tailwindcss: '^4.0.0',
      },
    },
    null,
    2
  )
);
console.log(`\n▶ install Angular ${range}, the packed tarball and Quartz ${quartzVersion}`);
const result = spawnSync('npx', ['--yes', 'npm@11', 'install', '--no-audit', '--no-fund'], {
  cwd: app,
  env,
  encoding: 'utf8',
});
if (result.status !== 0) {
  console.error(result.stderr);
  fail(`strict install failed for Angular ${version}`);
}

// 3. two apps from one template
const template = join(ROOT, 'e2e/quartz-consumer');
const BACKENDS = {
  primitives:
    `export { VoltCheckbox, VoltRadioGroup, VoltRadioItem, VoltSwitch, VoltToggle, VoltToggleGroup, VoltToggleGroupItem, VoltAccordion, VoltAccordionContent, VoltAccordionItem, VoltAccordionTrigger, VoltTabs, VoltTabsContent, VoltTabsList, VoltTabsTrigger, VoltListbox, VoltListboxHeader, VoltListboxOption, VoltListboxSection, VoltSelect, VoltSelectContent, VoltSelectItem, VoltSelectLabel, VoltSelectSeparator, VoltProgress, VoltProgressLabel, VoltProgressValue, VoltSlider, VoltTextarea, VoltFormField, VoltLabel, VoltHint, VoltNavigationMenu, VoltNavigationMenuList, VoltNavigationMenuItem, VoltNavigationMenuTrigger, VoltNavigationMenuContent, VoltNavigationMenuContentItem, VoltNavigationMenuLink, VoltCombobox, VoltAutofill, VoltDatePicker, VoltDatePickerCell, VoltDatePickerDateButton, VoltDatePickerGrid, VoltDatePickerLabel, VoltDatePickerNextMonth, VoltDatePickerPreviousMonth, VoltDrawer, VoltDrawerClose, VoltDrawerContent, VoltDrawerDescription, VoltDrawerOverlay, VoltDrawerTitle, VoltFileDropzone, VoltFileUpload, VoltInputOtp, VoltPopoverContent, VoltPopoverTrigger, VoltRangeSlider, VoltToastService, VoltToolbar, VoltToolbarButton, VoltError, VoltInput } from '@voltui/components';\n` +
    `export { NgpDatePickerRowRender as VoltDatePickerRowRender, NgpDatePickerCellRender as VoltDatePickerCellRender } from 'ng-primitives/date-picker';\n`,
  quartz: `export { VoltCheckbox, VoltRadioGroup, VoltRadioItem, VoltSwitch, VoltToggle, VoltToggleGroup, VoltToggleGroupItem, VoltAccordion, VoltAccordionContent, VoltAccordionItem, VoltAccordionTrigger, VoltTabs, VoltTabsContent, VoltTabsList, VoltTabsTrigger, VoltListbox, VoltListboxHeader, VoltListboxOption, VoltListboxSection, VoltSelect, VoltSelectContent, VoltSelectItem, VoltSelectLabel, VoltSelectSeparator, VoltProgress, VoltProgressLabel, VoltProgressValue, VoltSlider, VoltTextarea, VoltFormField, VoltLabel, VoltHint, VoltNavigationMenu, VoltNavigationMenuList, VoltNavigationMenuItem, VoltNavigationMenuTrigger, VoltNavigationMenuContent, VoltNavigationMenuContentItem, VoltNavigationMenuLink, VoltCombobox, VoltAutofill, VoltDatePicker, VoltDatePickerCell, VoltDatePickerDateButton, VoltDatePickerGrid, VoltDatePickerLabel, VoltDatePickerNextMonth, VoltDatePickerPreviousMonth, VoltDrawer, VoltDrawerClose, VoltDrawerContent, VoltDrawerDescription, VoltDrawerOverlay, VoltDrawerTitle, VoltFileDropzone, VoltFileUpload, VoltInputOtp, VoltPopoverContent, VoltPopoverTrigger, VoltRangeSlider, VoltToastService, VoltToolbar, VoltToolbarButton, VoltDatePickerRowRender, VoltDatePickerCellRender, VoltError, VoltInput } from '@voltui/components/quartz';\n`,
  // The CLI copies are renamed (`ui-*` / `Ui*`); the demo is run through the CLI's own transform.
  'primitives-copy':
    `export { UiCheckbox, UiRadioGroup, UiRadioItem, UiSwitch, UiToggle, UiToggleGroup, UiToggleGroupItem, UiAccordion, UiAccordionContent, UiAccordionItem, UiAccordionTrigger, UiTabs, UiTabsContent, UiTabsList, UiTabsTrigger, UiListbox, UiListboxHeader, UiListboxOption, UiListboxSection, UiSelect, UiSelectContent, UiSelectItem, UiSelectLabel, UiSelectSeparator, UiProgress, UiProgressLabel, UiProgressValue, UiSlider, UiTextarea, UiFormField, UiLabel, UiHint, UiNavigationMenu, UiNavigationMenuList, UiNavigationMenuItem, UiNavigationMenuTrigger, UiNavigationMenuContent, UiNavigationMenuContentItem, UiNavigationMenuLink, UiCombobox, UiAutofill, UiDatePicker, UiDatePickerCell, UiDatePickerDateButton, UiDatePickerGrid, UiDatePickerLabel, UiDatePickerNextMonth, UiDatePickerPreviousMonth, UiDrawer, UiDrawerClose, UiDrawerContent, UiDrawerDescription, UiDrawerOverlay, UiDrawerTitle, UiFileDropzone, UiFileUpload, UiInputOtp, UiPopoverContent, UiPopoverTrigger, UiRangeSlider, UiToastService, UiToolbar, UiToolbarButton, UiError, UiInput } from './ui';\n` +
    `export { NgpDatePickerRowRender as UiDatePickerRowRender, NgpDatePickerCellRender as UiDatePickerCellRender } from 'ng-primitives/date-picker';\n`,
  'quartz-copy': `export { UiCheckbox, UiRadioGroup, UiRadioItem, UiSwitch, UiToggle, UiToggleGroup, UiToggleGroupItem, UiAccordion, UiAccordionContent, UiAccordionItem, UiAccordionTrigger, UiTabs, UiTabsContent, UiTabsList, UiTabsTrigger, UiListbox, UiListboxHeader, UiListboxOption, UiListboxSection, UiSelect, UiSelectContent, UiSelectItem, UiSelectLabel, UiSelectSeparator, UiProgress, UiProgressLabel, UiProgressValue, UiSlider, UiTextarea, UiFormField, UiLabel, UiHint, UiNavigationMenu, UiNavigationMenuList, UiNavigationMenuItem, UiNavigationMenuTrigger, UiNavigationMenuContent, UiNavigationMenuContentItem, UiNavigationMenuLink, UiCombobox, UiAutofill, UiDatePicker, UiDatePickerCell, UiDatePickerDateButton, UiDatePickerGrid, UiDatePickerLabel, UiDatePickerNextMonth, UiDatePickerPreviousMonth, UiDrawer, UiDrawerClose, UiDrawerContent, UiDrawerDescription, UiDrawerOverlay, UiDrawerTitle, UiFileDropzone, UiFileUpload, UiInputOtp, UiPopoverContent, UiPopoverTrigger, UiRangeSlider, UiToastService, UiToolbar, UiToolbarButton, UiDatePickerRowRender, UiDatePickerCellRender, UiError, UiInput } from './ui';\n`,
};
const require = createRequire(import.meta.url);
const { transformContent } = require(join(ROOT, 'cli/lib/core.js'));
const projects = {};
for (const [name, backend] of Object.entries(BACKENDS)) {
  const src = join(app, `src-${name}`);
  mkdirSync(src, { recursive: true });
  const copy = name.endsWith('-copy');
  for (const file of [
    'demo.ts',
    'coverage.ts',
    'remaining.ts',
    'main.ts',
    'main.server.ts',
    'index.html',
    'styles.css',
  ]) {
    let text = null;
    if (copy && (file === 'demo.ts' || file === 'coverage.ts' || file === 'remaining.ts')) {
      text = transformContent(readFileSync(join(template, file), 'utf8'));
    } else if (file === 'remaining.ts') {
      text = readFileSync(join(template, file), 'utf8');
    }
    if (text !== null) {
      // The one template difference between the engines: the structural directives that render the
      // calendar's weeks and days (`*ngpDatePickerRowRender` vs Volt's own).
      if (name.startsWith('primitives')) {
        text = text.replace(/\*(volt|ui)DatePickerRowRender/g, '*ngpDatePickerRowRender');
        text = text.replace(/\*(volt|ui)DatePickerCellRender/g, '*ngpDatePickerCellRender');
      }
      writeFileSync(join(src, file), text);
    } else {
      cpSync(join(template, file), join(src, file));
    }
  }
  writeFileSync(join(src, 'backend.ts'), backend);
  if (copy) {
    // A package of its own per copy, so each has its own volt.json — as a consumer would. The CLI
    // records the base beside the package.json that contains the destination.
    const root = src;
    writeFileSync(join(root, 'package.json'), '{"name":"copy","private":true}');
    const base = name.startsWith('quartz') ? ['--base=quartz'] : [];
    // The binary installed from the packed @voltui/cli tarball, not the repository's source.
    const cli = join(app, 'node_modules/@voltui/cli/bin/volt');
    run(`volt init (${name})`, 'node', [cli, 'init', `--path=${join(src, 'ui')}`, ...base], {
      cwd: root,
    });
    run(
      `volt add checkbox radio switch toggle toggle-group tabs accordion listbox select progress slider textarea form-field navigation-menu combobox autofill range-slider input-otp file-upload drawer popover toast toolbar date-picker input (${name})`,
      'node',
      [
        cli,
        'add',
        'checkbox',
        'radio',
        'switch',
        'toggle',
        'toggle-group',
        'tabs',
        'accordion',
        'listbox',
        'select',
        'progress',
        'slider',
        'textarea',
        'form-field',
        'navigation-menu',
        'combobox',
        'autofill',
        'range-slider',
        'input-otp',
        'file-upload',
        'drawer',
        'popover',
        'toast',
        'toolbar',
        'date-picker',
        'input',
        // admin.ts
        'alert',
        'badge',
        'card',
        'button',
        'dialog',
        'dropdown-menu',
        'table',
        'tooltip',
        `--path=${join(src, 'ui')}`,
        ...base,
      ],
      { cwd: root }
    );
    if (
      name.startsWith('quartz') &&
      JSON.parse(readFileSync(join(root, 'volt.json'), 'utf8')).base !== 'quartz'
    ) {
      fail('volt.json did not record the quartz base');
    }
  }
  writeFileSync(join(src, 'routes.txt'), '/\n');
  writeFileSync(
    join(app, `tsconfig.${name}.json`),
    JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          noImplicitOverride: true,
          noImplicitReturns: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          skipLibCheck: false,
          isolatedModules: true,
          importHelpers: true,
          lib: ['ES2022', 'dom'],
          types: [],
        },
        angularCompilerOptions: {
          strictTemplates: true,
          strictInjectionParameters: true,
          strictInputAccessModifiers: true,
          extendedDiagnostics: { defaultCategory: 'error' },
        },
        files: [`src-${name}/main.ts`, `src-${name}/main.server.ts`],
      },
      null,
      2
    )
  );
  projects[name] = {
    projectType: 'application',
    root: '',
    sourceRoot: `src-${name}`,
    architect: {
      build: {
        builder: '@angular/build:application',
        options: {
          outputPath: `dist/${name}`,
          browser: `src-${name}/main.ts`,
          server: `src-${name}/main.server.ts`,
          outputMode: 'static',
          prerender: { routesFile: `src-${name}/routes.txt`, discoverRoutes: false },
          index: `src-${name}/index.html`,
          tsConfig: `tsconfig.${name}.json`,
          styles: [`src-${name}/styles.css`],
          outputHashing: 'none',
        },
        configurations: { production: { optimization: true } },
        defaultConfiguration: 'production',
      },
    },
  };
}
// Package and copy in one application: `mixed/demo.ts` imports both, one app per engine.
const MIXED = ['primitives-mixed', 'quartz-mixed'];
for (const name of MIXED) {
  const quartz = name.startsWith('quartz');
  const src = join(app, `src-${name}`);
  mkdirSync(src, { recursive: true });
  for (const file of ['main.ts', 'main.server.ts', 'index.html', 'styles.css']) {
    cpSync(join(template, file), join(src, file));
  }
  const demo = readFileSync(join(template, 'mixed/demo.ts'), 'utf8');
  writeFileSync(
    join(src, 'demo.ts'),
    quartz ? demo.replace("'@voltui/components'", "'@voltui/components/quartz'") : demo
  );
  writeFileSync(join(src, 'package.json'), '{"name":"mixed","private":true}');
  const cli = join(app, 'node_modules/@voltui/cli/bin/volt');
  const base = quartz ? ['--base=quartz'] : [];
  run(`volt init (${name})`, 'node', [cli, 'init', `--path=${join(src, 'ui')}`, ...base], {
    cwd: src,
  });
  const added =
    'form-field input textarea checkbox switch select radio combobox slider range-slider dialog';
  run(
    `volt add ${added} (${name})`,
    'node',
    [cli, 'add', ...added.split(' '), `--path=${join(src, 'ui')}`, ...base],
    { cwd: src }
  );
  writeFileSync(join(src, 'routes.txt'), '/\n');
  const reference = name.replace('-mixed', '-copy');
  const tsconfig = JSON.parse(readFileSync(join(app, `tsconfig.${reference}.json`), 'utf8'));
  tsconfig.files = [`src-${name}/main.ts`, `src-${name}/main.server.ts`];
  writeFileSync(join(app, `tsconfig.${name}.json`), JSON.stringify(tsconfig, null, 2));
  projects[name] = JSON.parse(JSON.stringify(projects[reference]).replaceAll(reference, name));
}
// The integrated application (`admin.ts`): the same four distributions, one build each. Its
// `backend.ts` is derived from what it imports, and the copy variants use the `volt add` of the
// copy project beside them.
const ADMIN = Object.keys(BACKENDS).map(name => `admin-${name}`);
const adminSource = readFileSync(join(template, 'admin.ts'), 'utf8');
const adminImports = adminSource
  .match(/import \{([^}]*)\} from '\.\/backend';/)[1]
  .split(',')
  .map(n => n.trim())
  .filter(Boolean);
for (const name of ADMIN) {
  const variant = name.slice('admin-'.length);
  const copy = variant.endsWith('-copy');
  const src = join(app, `src-${name}`);
  mkdirSync(src, { recursive: true });
  for (const file of ['index.html', 'styles.css', 'admin-app.ts']) {
    cpSync(join(template, file), join(src, file));
  }
  cpSync(join(template, 'admin-main.ts'), join(src, 'main.ts'));
  cpSync(join(template, 'admin-main.server.ts'), join(src, 'main.server.ts'));
  writeFileSync(join(src, 'demo.ts'), copy ? transformContent(adminSource) : adminSource);
  const names = adminImports.join(', ');
  writeFileSync(
    join(src, 'backend.ts'),
    copy
      ? `export { ${names.replace(/\bVolt/g, 'Ui')} } from '../src-${variant}/ui';\n`
      : `export { ${names} } from '@voltui/components${variant === 'quartz' ? '/quartz' : ''}';\n`
  );
  if (copy) {
    const styles = readFileSync(join(src, 'styles.css'), 'utf8').replace(
      "@source './**/*.{html,ts}';\n",
      `@source './**/*.{html,ts}';\n@source '../src-${variant}/ui';\n`
    );
    writeFileSync(join(src, 'styles.css'), styles);
  }
  writeFileSync(join(src, 'routes.txt'), '/\n');
  const tsconfig = JSON.parse(readFileSync(join(app, `tsconfig.${variant}.json`), 'utf8'));
  tsconfig.files = [`src-${name}/main.ts`, `src-${name}/main.server.ts`];
  writeFileSync(join(app, `tsconfig.${name}.json`), JSON.stringify(tsconfig, null, 2));
  projects[name] = JSON.parse(
    JSON.stringify(projects[variant])
      .replaceAll(`src-${variant}/`, `src-${name}/`)
      .replaceAll(`"src-${variant}"`, `"src-${name}"`)
      .replaceAll(`dist/${variant}"`, `dist/${name}"`)
      .replaceAll(`tsconfig.${variant}.json`, `tsconfig.${name}.json`)
  );
}
const APPS = [...Object.keys(BACKENDS), ...MIXED, ...ADMIN];

// The theme dimension. `local`: the installed CLI copies every palette and style into the app and
// the stylesheet imports that copy; only an app that also imports the package scans its bundle.
const PACKAGE_THEME_IMPORTS = /^@import '@voltui\/components\/themes[^']*';\n/gm;
if (themeMode === 'local') {
  const cli = join(app, 'node_modules/@voltui/cli/bin/volt');
  for (const name of APPS) {
    const src = join(app, `src-${name}`);
    const themeDir = join(src, 'theme');
    run(
      `volt theme add all --track (${name})`,
      'node',
      [cli, 'theme', 'add', 'all', `--path=${themeDir}`, '--track'],
      { cwd: app }
    );
    run(
      `volt theme diff all (${name}): the copy equals the CLI source`,
      'node',
      [cli, 'theme', 'diff', 'all', `--path=${themeDir}`],
      { cwd: app }
    );
    const usesPackage = !name.endsWith('-copy');
    const styles = readFileSync(join(src, 'styles.css'), 'utf8');
    const local =
      `@import './theme/all.css';\n` +
      (usesPackage ? `@source '../node_modules/@voltui/components/fesm2022';\n` : '');
    const rewritten = styles
      .replace(PACKAGE_THEME_IMPORTS, '')
      .replace("@source './**/*.{html,ts}';\n", `@source './**/*.{html,ts}';\n${local}`);
    if (rewritten.includes('@voltui/components/themes') || !rewritten.includes(local)) {
      fail(`${name}: could not switch styles.css to the local theme`);
    }
    writeFileSync(join(src, 'styles.css'), rewritten);
  }
  console.log(
    `  ✔ theme: ${APPS.length} apps import a CLI-copied theme (copy apps: no package CSS)`
  );
}
// Negative compilation: the public API must be strict. Each engine gets an app whose template
// breaks the Volt contract (a string where `value` is a string[]; a number for a radio value; a
// radio item without its required value); the build has to FAIL, naming the problem.
const NEGATIVE = {
  'negative-primitives': '@voltui/components',
  'negative-quartz': '@voltui/components/quartz',
};
for (const [name, entry] of Object.entries(NEGATIVE)) {
  const src = join(app, `src-${name}`);
  mkdirSync(src, { recursive: true });
  writeFileSync(
    join(src, 'main.ts'),
    `import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { VoltRadioGroup, VoltRadioItem, VoltToggleGroup, VoltToggleGroupItem } from '${entry}';

@Component({
  selector: 'app-negative',
  imports: [VoltRadioGroup, VoltRadioItem, VoltToggleGroup, VoltToggleGroupItem],
  template: \`
    <volt-toggle-group [value]="'bold'" type="sideways">
      <volt-toggle-group-item value="bold">Bold</volt-toggle-group-item>
    </volt-toggle-group>
    <volt-radio-group [value]="42">
      <volt-radio-item />
    </volt-radio-group>
  \`,
})
class Negative {}
bootstrapApplication(Negative);
`
  );
  writeFileSync(join(src, 'index.html'), '<app-negative></app-negative>');
  writeFileSync(
    join(app, `tsconfig.${name}.json`),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        target: 'ES2022',
        module: 'ES2022',
        moduleResolution: 'bundler',
        importHelpers: true,
        lib: ['ES2022', 'dom'],
        types: [],
      },
      angularCompilerOptions: { strictTemplates: true },
      files: [`src-${name}/main.ts`],
    })
  );
  projects[name] = {
    projectType: 'application',
    root: '',
    sourceRoot: `src-${name}`,
    architect: {
      build: {
        builder: '@angular/build:application',
        options: {
          outputPath: `dist/${name}`,
          browser: `src-${name}/main.ts`,
          index: `src-${name}/index.html`,
          tsConfig: `tsconfig.${name}.json`,
        },
      },
    },
  };
}
writeFileSync(
  join(app, '.postcssrc.json'),
  JSON.stringify({ plugins: { '@tailwindcss/postcss': {} } })
);
writeFileSync(
  join(app, 'angular.json'),
  JSON.stringify(
    {
      $schema: './node_modules/@angular/cli/lib/config/schema.json',
      version: 1,
      cli: { analytics: false },
      projects,
    },
    null,
    2
  )
);
const installed = id =>
  JSON.parse(readFileSync(join(app, 'node_modules', id, 'package.json'), 'utf8')).version;
console.log(
  `\n  installed @angular/core ${installed('@angular/core')}, @voltui/components ${lib.version}, ` +
    `@quartz-headless/primitives ${installed('@quartz-headless/primitives')}`
);
const angularVersion = installed('@angular/core');
for (const name of Object.keys(NEGATIVE)) {
  console.log(`\n▶ negative compilation: ${name} must fail`);
  const broken = spawnSync(join(app, 'node_modules/.bin/ng'), ['build', name], {
    cwd: app,
    env,
    encoding: 'utf8',
  });
  const output = `${broken.stdout}${broken.stderr}`.replace(/\x1b\[[0-9;]*m/g, '');
  if (broken.status === 0) fail(`${name}: a template that breaks the public API compiled.`);
  for (const expected of [/not assignable/, /sideways|42|'bold'/, /required|\bvalue\b/]) {
    if (!expected.test(output))
      fail(`${name}: the failure does not name the problem (${expected}):\n${output}`);
  }
  console.log('  ✔ rejected, as it must be');
}
for (const name of APPS) {
  run(
    `strict AOT production build + prerender: ${name}`,
    join(app, 'node_modules/.bin/ng'),
    ['build', name],
    {
      cwd: app,
    }
  );
}

// 4. isolation + size
const jsOf = dir => {
  const out = [];
  const walk = d => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.js')) out.push(p);
    }
  };
  walk(dir);
  return out;
};
const measure = name => {
  const files = jsOf(join(app, 'dist', name, 'browser'));
  const text = files.map(f => readFileSync(f, 'utf8')).join('\n');
  return { text, raw: Buffer.byteLength(text), gzip: gzipSync(text).length };
};
const sizes = Object.fromEntries(Object.keys(BACKENDS).map(name => [name, measure(name)]));
const MARKERS = {
  quartz: [
    /@quartz-headless/,
    /data-qz-state/,
    /qzCheckbox|qzSwitch|qzToggle|qzRadio|qzToggleItem|qzTabs|qzTabPanel|qzAccordion|qzListbox|qzSelect/,
    /qzProgress|qzSlider|qzNavigationMenu|qzCombobox/,
    /qzAutofill|qzRangeSlider|qzInputOtp|qzFileUpload|qzCalendar|qzToolbar|qzPopover|qzDrawer|qzToast/,
  ],
  primitives: [
    /ngpCheckbox|ngpSwitch|ngpToggle|ngpRadio|ngpToggleGroup|ngpTabset|ngpTabButton|ngpAccordion|ngpListbox|ngpSelect/,
    /ng-primitives/,
    /NgpCheckbox|NgpSwitch|NgpToggle|NgpRadio|NgpToggleGroup|NgpTabset|NgpAccordion|NgpListbox|NgpSelect/,
    /ngpProgress|ngpSlider|ngpTextarea|ngpNavigationMenu|ngpCombobox|NgpProgress|NgpSlider|NgpTextarea|NgpNavigationMenu|NgpCombobox/,
    /ngpAutofill|ngpRangeSlider|ngpInputOtp|ngpFileUpload|ngpDatePicker|ngpToolbar|ngpPopover|ngpDialog|ngpToast|NgpDatePicker|NgpToast|NgpToolbar/,
    // `data-hover` / `data-press` are Volt's styling hooks now (injectVoltInteractions writes them for the
    // Quartz Button, links and menu items), so only ng-primitives' own interaction API marks the engine.
    /ngpInteractions|ngpFocusVisible|NgpInteractions/,
  ],
};
const leaks = [];
for (const [name, size] of Object.entries(sizes)) {
  const isQuartz = name.startsWith('quartz');
  // A bundle must not contain the OTHER engine…
  for (const re of MARKERS[isQuartz ? 'primitives' : 'quartz']) {
    if (re.test(size.text)) leaks.push(`${name} bundle contains the other engine (${re})`);
  }
  // …and must contain its own, so the greps above can fail (positive controls).
  const own = isQuartz ? /data-qz-state/ : /ngpCheckbox/;
  if (!own.test(size.text))
    leaks.push(`positive control failed: ${name} bundle lacks its own engine`);
}
const kb = n => `${(n / 1024).toFixed(1)} kB`;
console.log(`\n  bundle (browser JS: the nine component families + Forms + Angular):`);
for (const [name, size] of Object.entries(sizes)) {
  console.log(
    `    ${name.padEnd(16)}: ${kb(size.raw).padStart(9)} raw, ${kb(size.gzip).padStart(9)} gzip`
  );
}
const delta = (a, b) =>
  `${kb(sizes[a].raw - sizes[b].raw)} raw, ${kb(sizes[a].gzip - sizes[b].gzip)} gzip`;
console.log(`    delta package  (quartz − primitives)     : ${delta('quartz', 'primitives')}`);
console.log(
  `    delta CLI copy (quartz − primitives)     : ${delta('quartz-copy', 'primitives-copy')}`
);
writeFileSync(
  join(work, 'bundle.json'),
  JSON.stringify(
    {
      angular: installed('@angular/core'),
      quartz: installed('@quartz-headless/primitives'),
      sizes: Object.fromEntries(
        Object.entries(sizes).map(([k, v]) => [k, { raw: v.raw, gzip: v.gzip }])
      ),
    },
    null,
    2
  )
);
// Evidence mode (.github/workflows/contract-evidence.yml): what was installed, how, and the
// isolation verdict, next to the Playwright report of the same run.
const evidenceDir = process.env.EVIDENCE_DIR
  ? join(
      process.env.EVIDENCE_DIR,
      `quartz-consumer-${process.env.EVIDENCE_LABEL ?? `angular-${major}${themeMode === 'local' ? '-local-theme' : ''}`}`
    )
  : null;
if (evidenceDir) {
  mkdirSync(evidenceDir, { recursive: true });
  writeFileSync(
    join(evidenceDir, 'install.json'),
    JSON.stringify(
      {
        requestedAngular: version,
        angular: installed('@angular/core'),
        voltComponents: lib.version,
        quartzCore: installed('@quartz-headless/core'),
        quartzPrimitives: installed('@quartz-headless/primitives'),
        ...(candidate
          ? {
              quartzCandidate: {
                sourceCommit: candidate.sourceCommit,
                selfIdentifiesAs: candidate.version,
                integrity: candidate.integrity,
                note: 'not an npm release; peer ranges overridden in the temporary project',
              },
            }
          : {}),
        ngPrimitives: installed('ng-primitives'),
        theme: themeMode,
        // A candidate install overrides the peer ranges, so it proves nothing about a strict,
        // unmodified resolution. Only a published version reports PASS.
        strictPeerResolution: candidate
          ? 'NOT PROVEN (peer ranges overridden for a candidate)'
          : 'PASS',
        installedWith: candidate
          ? 'npm install (candidate tarballs, peer override)'
          : 'npm install (strict)',
        isolation: leaks.length ? leaks : 'PASS',
        sizes: Object.fromEntries(
          Object.entries(sizes).map(([k, v]) => [k, { raw: v.raw, gzip: v.gzip }])
        ),
      },
      null,
      2
    )
  );
}
for (const name of ADMIN) {
  const quartz = name.includes('quartz');
  const { text } = measure(name);
  for (const re of MARKERS[quartz ? 'primitives' : 'quartz']) {
    if (re.test(text)) leaks.push(`${name} bundle contains the other engine (${re})`);
  }
  if (!(quartz ? /data-qz-state/ : /ngpCheckbox|ngpSwitch|ngpSelect/).test(text))
    leaks.push(`positive control failed: ${name} bundle lacks its own engine`);
}
if (leaks.length) fail(`engine isolation broken:\n  - ${leaks.join('\n  - ')}`);
console.log('  ✔ isolation: no bundle contains the other headless engine (package and CLI copy)');

// 5. serve both and run the browser contract
const servers = APPS.map((name, i) =>
  spawn(
    'node',
    [join(ROOT, 'scripts/serve-static.mjs'), join(app, 'dist', name, 'browser'), String(PORT + i)],
    {
      stdio: 'inherit',
    }
  )
);
const stop = () => servers.forEach(s => s.kill());
process.on('exit', stop);
// Wait until every server answers instead of sleeping a fixed time.
for (let i = 0; i < APPS.length; i++) {
  const deadline = Date.now() + 15_000;
  for (;;) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT + i}/`)).ok) break;
    } catch {
      // not listening yet
    }
    if (Date.now() > deadline) fail(`the server on port ${PORT + i} did not start`);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}
const playwright = spawnSync(
  'pnpm',
  [
    'exec',
    'playwright',
    'test',
    '-c',
    'playwright.quartz-consumer.config.ts',
    ...(passThrough.length ? passThrough : []),
  ],
  {
    cwd: ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      E2E_PRIMITIVES_URL: `http://127.0.0.1:${PORT}/`,
      E2E_QUARTZ_URL: `http://127.0.0.1:${PORT + 1}/`,
      E2E_PRIMITIVES_COPY_URL: `http://127.0.0.1:${PORT + 2}/`,
      E2E_QUARTZ_COPY_URL: `http://127.0.0.1:${PORT + 3}/`,
      E2E_PRIMITIVES_MIXED_URL: `http://127.0.0.1:${PORT + 4}/`,
      E2E_QUARTZ_MIXED_URL: `http://127.0.0.1:${PORT + 5}/`,
      E2E_ADMIN_PRIMITIVES_URL: `http://127.0.0.1:${PORT + 6}/`,
      E2E_ADMIN_QUARTZ_URL: `http://127.0.0.1:${PORT + 7}/`,
      E2E_ADMIN_PRIMITIVES_COPY_URL: `http://127.0.0.1:${PORT + 8}/`,
      E2E_ADMIN_QUARTZ_COPY_URL: `http://127.0.0.1:${PORT + 9}/`,
    },
  }
);
stop();
if (!keep) spawnSync('rm', ['-rf', work]);
else console.log(`\n  kept ${work}`);
if (playwright.status !== 0)
  fail(`Angular ${version}: the browser contract failed against the packed package.`);
console.log(
  `\n✔ Angular ${angularVersion} (${themeMode} theme): install, strict AOT, SSR prerender, hydration, isolation and browser contract pass` +
    '.'
);
