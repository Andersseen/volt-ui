#!/usr/bin/env node
/**
 * What a consumer's production bundle weighs with each engine, and whose code is in it.
 *
 * Each scenario is a small application compiled ahead of time against the built package (`pnpm
 * build:lib` first), linked and bundled with esbuild the way the Angular CLI's application builder
 * does it (its JavaScript transformer, `ngDevMode`/`ngJitMode` off, minified). Sizes are JavaScript only; `added` is the
 * difference to the same application with no component, which is Angular itself.
 *
 * Fails when an application that uses one engine ships code of the other. Sizes are reported, not
 * enforced (specs/v2/bundle-baseline.json has the budgets of the CLI-built fixtures).
 *
 *   node scripts/measure-bundles.mjs [--json]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIB = join(ROOT, 'dist/volt');
const OUT = join(ROOT, 'dist/bundles');
if (!existsSync(join(LIB, 'package.json'))) {
  console.error('dist/volt is missing: run `pnpm build:lib` first.');
  process.exit(1);
}
const require = createRequire(realpathSync(join(ROOT, 'node_modules/@angular/build/package.json')));
const esbuild = require('esbuild');
const { JavaScriptTransformer } = require('@angular/build/private');

const ENTRY = { 'ng-primitives': '@voltui/components', quartz: '@voltui/components/quartz' };
const PARTS = {
  Button: [['VoltNativeButton'], '<button voltButton type="button">Save</button>'],
  Input: [['VoltInput'], '<volt-input aria-label="Name" />'],
  Checkbox: [['VoltCheckbox'], '<volt-checkbox aria-label="Terms" />'],
  Dialog: [
    ['VoltDialog', 'VoltDialogOverlay', 'VoltDialogContent', 'VoltDialogTitle'],
    `<button [voltDialog]="dialog" type="button">Open</button>
     <ng-template #dialog><div voltDialogOverlay><div voltDialogContent><h2 voltDialogTitle>Title</h2></div></div></ng-template>`,
  ],
  Select: [
    ['VoltSelect', 'VoltSelectContent', 'VoltSelectItem'],
    `<volt-select aria-label="Fruit"><volt-select-content><volt-select-item value="a">A</volt-select-item></volt-select-content></volt-select>`,
  ],
  Combobox: [['VoltCombobox'], `<volt-combobox label="City" [items]="['A', 'B']" />`],
  Tabs: [
    ['VoltTabs', 'VoltTabsList', 'VoltTabsTrigger', 'VoltTabsContent'],
    `<volt-tabs value="a"><volt-tabs-list><volt-tabs-trigger value="a">A</volt-tabs-trigger></volt-tabs-list><volt-tabs-content value="a">A</volt-tabs-content></volt-tabs>`,
  ],
  Switch: [['VoltSwitch'], '<volt-switch aria-label="Wi-Fi" />'],
  Card: [
    ['VoltCard', 'VoltCardContent'],
    '<volt-card><volt-card-content>x</volt-card-content></volt-card>',
  ],
  Table: [
    ['VoltTable', 'VoltTableRow', 'VoltTableCell'],
    '<volt-table><volt-table-row><volt-table-cell>x</volt-table-cell></volt-table-row></volt-table>',
  ],
};
const APP = [
  'Button',
  'Input',
  'Checkbox',
  'Dialog',
  'Select',
  'Combobox',
  'Tabs',
  'Switch',
  'Card',
  'Table',
];
const SCENARIOS = {
  'No component': [],
  Button: ['Button'],
  'Input + Checkbox': ['Input', 'Checkbox'],
  Dialog: ['Dialog'],
  'Select + Combobox': ['Select', 'Combobox'],
  'Ten families': APP,
};

const apps = [];
const app = (scenario, engine, used) => {
  const byEntry = new Map();
  for (const [part, from] of used) {
    const list = byEntry.get(ENTRY[from]) ?? [];
    list.push(...PARTS[part][0]);
    byEntry.set(ENTRY[from], list);
  }
  const imports = [...byEntry].map(
    ([entry, names]) => `import { ${names.join(', ')} } from '${entry}';`
  );
  const file = `app-${apps.length}`;
  writeFileSync(
    join(OUT, `${file}.ts`),
    `import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
${imports.join('\n')}
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [${[...byEntry.values()].flat().join(', ')}],
  template: \`<main>${used.map(([part]) => PARTS[part][1]).join('\n')}</main>\`,
})
class App {}
void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
`
  );
  apps.push({ scenario, engine, file });
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [scenario, parts] of Object.entries(SCENARIOS)) {
  for (const engine of parts.length ? Object.keys(ENTRY) : ['none']) {
    app(
      scenario,
      engine,
      parts.map(part => [part, engine])
    );
  }
}
app(
  'Ten families',
  'mixed',
  APP.map((part, i) => [part, i % 2 ? 'quartz' : 'ng-primitives'])
);

writeFileSync(
  join(OUT, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: {
      strict: true,
      skipLibCheck: true,
      target: 'ES2022',
      module: 'preserve',
      moduleResolution: 'bundler',
      outDir: 'js',
      rootDir: '.',
      types: [],
      paths: {
        '@voltui/components': [LIB],
        '@voltui/components/quartz': [join(LIB, 'types/voltui-components-quartz.d.ts')],
        '@voltui/components/shared': [join(LIB, 'types/voltui-components-shared.d.ts')],
      },
    },
    angularCompilerOptions: { strictTemplates: true },
    include: ['*.ts'],
  })
);
execFileSync(join(ROOT, 'node_modules/.bin/ngc'), ['-p', join(OUT, 'tsconfig.json')], {
  cwd: ROOT,
  stdio: 'inherit',
});

// The CLI's own transformer: links the partially compiled packages and marks what may be dropped.
// Without its optimizer passes nothing is tree-shaken and every application weighs the same.
const transformer = new JavaScriptTransformer({
  sourcemap: false,
  thirdPartySourcemaps: false,
  advancedOptimizations: true,
  jit: false,
  maxConcurrency: 2,
});
const transformed = new Map();
const angular = {
  name: 'angular',
  setup(build) {
    build.onLoad({ filter: /\.m?js$/ }, async ({ path }) => {
      if (!transformed.has(path))
        transformed.set(
          path,
          transformer.transformFile(path, {
            // Every package here declares its scripts free of side effects; the application is not.
            sideEffects: async () => path.startsWith(OUT),
          })
        );
      return { contents: await transformed.get(path), loader: 'js' };
    });
  },
};
const fesm = entry => join(LIB, `fesm2022/voltui-components${entry}.mjs`);
const problems = [];
const rows = [];
for (const { scenario, engine, file } of apps) {
  const { outputFiles, metafile } = await esbuild.build({
    entryPoints: [join(OUT, 'js', `${file}.js`)],
    bundle: true,
    write: false,
    minify: true,
    metafile: true,
    outfile: join(OUT, `${file}.min.js`),
    format: 'esm',
    target: 'es2022',
    treeShaking: true,
    legalComments: 'none',
    nodePaths: [join(ROOT, 'node_modules'), join(ROOT, 'packages/volt/node_modules')],
    alias: {
      '@voltui/components/quartz': fesm('-quartz'),
      '@voltui/components/shared': fesm('-shared'),
      '@voltui/components': fesm(''),
    },
    define: { ngDevMode: 'false', ngJitMode: 'false', ngServerMode: 'false' },
    plugins: [angular],
  });
  const [{ contents }] = outputFiles;
  const bytes = { 'ng-primitives': 0, quartz: 0 };
  for (const [input, { bytesInOutput }] of Object.entries(
    Object.values(metafile.outputs)[0].inputs
  )) {
    if (/node_modules\/ng-primitives\//.test(input)) bytes['ng-primitives'] += bytesInOutput;
    if (/node_modules\/@quartz-headless\//.test(input)) bytes.quartz += bytesInOutput;
  }
  const other = { 'ng-primitives': 'quartz', quartz: 'ng-primitives' }[engine];
  if (other && bytes[other])
    problems.push(`${scenario} on ${engine} ships ${bytes[other]} bytes of ${other}`);
  // Proof that the detector sees both engines at all.
  if (engine === 'mixed' && !(bytes['ng-primitives'] && bytes.quartz))
    problems.push('the mixed application should contain both engines');
  rows.push({
    scenario,
    engine,
    raw: contents.length,
    gzip: gzipSync(contents, { level: 9 }).length,
    brotli: brotliCompressSync(contents).length,
    engineBytes: bytes,
  });
}

await transformer.close();

const [base] = rows;
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
else {
  const kb = value => (value / 1000).toFixed(1);
  console.log('| Application | Engine | Raw kB | Gzip kB | Brotli kB | Added gzip kB |');
  console.log('| --- | --- | ---: | ---: | ---: | ---: |');
  for (const { scenario, engine, raw, gzip, brotli } of rows)
    console.log(
      `| ${scenario} | ${engine} | ${kb(raw)} | ${kb(gzip)} | ${kb(brotli)} | ${kb(gzip - base.gzip)} |`
    );
}
if (problems.length) {
  console.error(problems.map(problem => `✖ ${problem}`).join('\n'));
  process.exit(1);
}
