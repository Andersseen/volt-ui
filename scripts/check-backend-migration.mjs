#!/usr/bin/env node
/**
 * Switching a project from the default entry to `@voltui/components/quartz` (VOLT-AUD-010): every
 * input `lib/quartz/contract-exceptions.json` says Quartz does not carry over must be a compile error
 * there and compile on the default entry — so the migration checklist in docs/headless-backends.md
 * (generated from the same file) names exactly what a template has to drop, no more and no less.
 *
 * For each omitted input it writes one standalone component binding it, compiles the set with strict
 * templates against the built package (`pnpm build:lib` first) once per entry, and requires:
 *   default entry  no error at all;
 *   Quartz entry   one "Can't bind to '<input>'" error in that file, and nothing else.
 *
 * It also compiles every numeric input of the generated API as a static attribute (`delay="200"`) on
 * both entries. A one-way input converts it (`numberAttribute`); a two-way model cannot (its type is
 * also what it emits), so `page="3"` has to be a compile error, never a string at run time.
 *
 *   node scripts/check-backend-migration.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIB = join(ROOT, 'dist/volt');
const OUT = join(ROOT, 'dist/backend-migration');
if (!existsSync(join(LIB, 'package.json'))) {
  console.error('dist/volt is missing — run "pnpm build:lib" first.');
  process.exit(1);
}

const exceptions = JSON.parse(
  readFileSync(join(ROOT, 'packages/volt/src/lib/quartz/contract-exceptions.json'), 'utf8')
);
const { COMPONENT_API } = await import(
  join(ROOT, 'apps/web/src/server/routes/mcp/api.generated.ts')
);

/** `[voltTooltip]` and `voltTooltip` name the same directive; `volt-x` is an element. */
const sameSelector = (selector, key) => selector.replace(/^\[|\]$/g, '') === key;

const cases = [];
for (const [family, entry] of Object.entries(exceptions)) {
  if (family.startsWith('$')) continue;
  for (const [selectorKey, inputs] of Object.entries(entry.omittedInputs ?? {})) {
    const directive = COMPONENT_API[family]?.directives.find(d =>
      sameSelector(d.selector, selectorKey)
    );
    if (!directive) throw new Error(`${family}: no directive with selector ${selectorKey}`);
    for (const input of inputs) cases.push({ family, directive, input });
  }
}

/** `delay="200"` for every numeric input; `model` ones are the two-way bindings. */
const numeric = Object.entries(COMPONENT_API).flatMap(([family, api]) =>
  api.directives.flatMap(directive =>
    directive.inputs
      .filter(i => /^number( \| (undefined|null))*$/.test(i.type))
      .map(i => ({ family, directive, input: i.name, model: !!i.model, attribute: true }))
  )
);

/** A host element for the directive, binding the input under test and any required input. */
function template({ directive, input, attribute }) {
  const required = directive.inputs
    .filter(i => i.required && i.name !== input)
    .map(i => ` [${i.name}]="$any(null)"`)
    .join('');
  const bound = attribute ? ` ${input}="3"` : ` [${input}]="$any(null)"`;
  if (!directive.selector.startsWith('[')) {
    return `<${directive.selector}${required}${bound}></${directive.selector}>`;
  }
  const attr = directive.selector.slice(1, -1);
  const self = directive.inputs.some(i => i.name === attr) && attr !== input;
  return `<button type="button" ${self ? `[${attr}]="$any(null)"` : attr}${required}${bound}></button>`;
}

const compilerOptions = {
  strict: true,
  skipLibCheck: true,
  isolatedModules: true,
  target: 'ES2022',
  module: 'preserve',
  moduleResolution: 'bundler',
  noEmit: true,
  types: [],
  typeRoots: [],
};
const angularCompilerOptions = { strictTemplates: true, strictInputAccessModifiers: true };

function compile(entry, cases, set = '') {
  const dir = join(OUT, `${entry === '@voltui/components' ? 'default' : 'quartz'}${set}`);
  mkdirSync(dir, { recursive: true });
  cases.forEach((c, i) => {
    writeFileSync(
      join(dir, `case-${i}.ts`),
      `// ${c.family}: ${c.directive.selector} [${c.input}]
import { Component } from '@angular/core';
import { ${c.directive.className} } from '${entry}';

@Component({
  selector: 'app-case-${i}',
  imports: [${c.directive.className}],
  template: \`${template(c)}\`,
})
export class Case${i} {}
`
    );
  });
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        ...compilerOptions,
        paths: {
          '@voltui/components': [LIB],
          '@voltui/components/quartz': [join(LIB, 'types/voltui-components-quartz.d.ts')],
          '@voltui/components/shared': [join(LIB, 'types/voltui-components-shared.d.ts')],
        },
      },
      angularCompilerOptions,
      include: ['*.ts'],
    })
  );
  try {
    execFileSync(join(ROOT, 'node_modules/.bin/ngc'), ['-p', join(dir, 'tsconfig.json')], {
      cwd: ROOT,
      stdio: 'pipe',
    });
    return '';
  } catch (error) {
    return `${error.stdout ?? ''}${error.stderr ?? ''}`;
  }
}

rmSync(OUT, { recursive: true, force: true });
const problems = [];

const defaultOutput = compile('@voltui/components', cases);
if (defaultOutput.trim()) problems.push(`default entry did not compile:\n${defaultOutput}`);

/** ngc prints `case-N.ts:line:col - error NGxxxx: message` (coloured); group the errors by case. */
function errorsByCase(output) {
  const errors = new Map();
  const plain = output.replace(/\x1b\[[0-9;]*m/g, '');
  for (const match of plain.matchAll(/case-(\d+)\.ts:\d+:\d+ - error ([A-Z0-9]+): ([^\n]+)/g)) {
    const list = errors.get(Number(match[1])) ?? [];
    list.push(`${match[2]}: ${match[3]}`);
    errors.set(Number(match[1]), list);
  }
  return errors;
}
const errors = errorsByCase(compile('@voltui/components/quartz', cases));
cases.forEach((c, i) => {
  const found = errors.get(i) ?? [];
  const label = `${c.family} ${c.directive.selector} [${c.input}]`;
  if (found.length !== 1 || !found[0].includes(`Can't bind to '${c.input}'`)) {
    problems.push(
      `${label}: expected one "Can't bind to '${c.input}'" with Quartz, got ${JSON.stringify(found)}`
    );
  }
});

const omitted = new Set(cases.map(c => `${c.directive.className} ${c.input}`));
for (const entry of ['@voltui/components', '@voltui/components/quartz']) {
  const set =
    entry === '@voltui/components'
      ? numeric
      : numeric.filter(c => !omitted.has(`${c.directive.className} ${c.input}`));
  const found = errorsByCase(compile(entry, set, '-numeric'));
  set.forEach((c, i) => {
    const got = found.get(i) ?? [];
    const right = c.model
      ? got.length === 1 && /'string' is not assignable to type 'number'/.test(got[0])
      : got.length === 0;
    if (!right) {
      problems.push(
        `${entry} ${c.directive.selector} ${c.input}="3": expected ${c.model ? 'one type error (a model)' : 'no error'}, got ${JSON.stringify(got)}`
      );
    }
  });
}

if (problems.length) {
  console.error(`✖ backend migration: ${problems.length} problem(s)\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(
  `✔ backend migration: ${cases.length} inputs Quartz does not carry over compile on the default entry and are rejected by the Quartz entry\n✔ numeric inputs: ${numeric.length} checked as attributes on both entries`
);
