#!/usr/bin/env node
/**
 * The callbacks of Select, Combobox and `volt-virtual-options` take the application's own type, on
 * both entries, compiled with strict templates against the built package (`pnpm build:lib` first):
 *
 *   typed.ts     `(country: Country) => country.name` compiles with no conversion
 *   untyped.ts   what consumers wrote while the inputs were `unknown` still compiles
 *   mistake.ts   a callback for another type is one type error
 *
 *   node scripts/check-option-types.mjs
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIB = join(ROOT, 'dist/volt');
const OUT = join(ROOT, 'dist/option-types');
const FIXTURES = join(ROOT, 'scripts/fixtures/option-types');
if (!existsSync(join(LIB, 'package.json'))) {
  console.error('dist/volt is missing — run "pnpm build:lib" first.');
  process.exit(1);
}
rmSync(OUT, { recursive: true, force: true });

async function errorsOf(entry, name) {
  const dir = join(OUT, entry.split('/')[2] ?? 'default', name);
  mkdirSync(dir, { recursive: true });
  const source = readFileSync(join(FIXTURES, `${name}.ts`), 'utf8');
  writeFileSync(
    join(dir, `${name}.ts`),
    source.replace("from '@voltui/components'", `from '${entry}'`)
  );
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        skipLibCheck: true,
        target: 'ES2022',
        module: 'preserve',
        moduleResolution: 'bundler',
        noEmit: true,
        types: [],
        typeRoots: [],
        paths: {
          '@voltui/components': [LIB],
          '@voltui/components/quartz': [join(LIB, 'types/voltui-components-quartz.d.ts')],
          '@voltui/components/shared': [join(LIB, 'types/voltui-components-shared.d.ts')],
        },
      },
      angularCompilerOptions: { strictTemplates: true },
      files: [`${name}.ts`],
    })
  );
  try {
    await promisify(execFile)(join(ROOT, 'node_modules/.bin/ngc'), ['-p', dir], { cwd: ROOT });
    return [];
  } catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
    return output.match(/^\S+ - error [^\n]+/gm) ?? [output];
  }
}

const EXPECTED = {
  typed: errors => errors.length === 0,
  untyped: errors => errors.length === 0,
  mistake: errors => errors.length === 1 && /TS2322/.test(errors[0]),
};
const results = await Promise.all(
  ['@voltui/components', '@voltui/components/quartz'].flatMap(entry =>
    Object.keys(EXPECTED).map(async name => ({ entry, name, errors: await errorsOf(entry, name) }))
  )
);
const wrong = results.filter(({ name, errors }) => !EXPECTED[name](errors));
if (wrong.length) {
  for (const { entry, name, errors } of wrong) {
    console.error(`✖ ${entry}: ${name}.ts\n  ${errors.join('\n  ') || 'compiled, and must not'}`);
  }
  process.exit(1);
}
console.log('✔ Select, Combobox and virtual options take typed callbacks on both entries');
