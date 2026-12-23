#!/usr/bin/env node
/**
 * Every example Volt UI hands a consumer to copy compiles, in the mode it is shown in.
 *
 * Inventory (also written to <out>/inventory.json):
 *
 *   complete   the component usage examples (apps/web/src/app/lib/snippets/usage.ts): a whole
 *              standalone component, shown on the component pages and served by the MCP server
 *              (`get_usage_example`). Compiled in BOTH modes — package (`@voltui/components`) and
 *              CLI copy (the same source through packages/shared/lib/distribution.ts, against the
 *              files `volt add` really copies).
 *   partial    the MCP template fragments (apps/web/src/server/routes/mcp/editorial.ts). Compiled
 *              inside the documented host: a standalone component importing every Volt directive
 *              plus CommonModule, FormsModule, ReactiveFormsModule and RouterLink, whose members are
 *              untyped (`[key: string]: any`), so only selectors, inputs, outputs and their literal
 *              values are checked — which is what a fragment claims.
 *   guides     the ```ts blocks of the installation, theme and customization guides
 *              (apps/web/src/authoring/docs{,-es,-uk}/ introduction, themes, customization). Each one compiles
 *              as a module in both modes, like a complete example, unless its first line says
 *              `// Fragment: …` — an excerpt the reader is told is not standalone. The Spanish and
 *              Ukrainian pages must carry the same code. The inventory lists which release
 *              capabilities each one needs, so an example npm cannot run yet is visible.
 *   fragments  `// Fragment:` TypeScript and every HTML block of the guides and the component pages:
 *              compiled inside a host with real imports and typed members (scripts/lib/guide-hosts.mjs),
 *              or listed there as illustrative. An unclassified block fails.
 *   prompt     the code of VOLT_UI_PROMPT.md: whole `ts` modules in both modes, `html` blocks in the
 *              MCP fragment host, `@voltui/cli` commands through the CLI's parser.
 *   published  every ```ts block of the READMEs, CLI.md, the skills, the Recipes guides and the Storybook
 *              foundations pages (scripts/lib/published-texts.mjs) that is a component or a `main.ts`
 *              compiles as shown; the others are excerpts, and what they import from Volt must exist.
 *   config     bash and CSS blocks: every `@voltui/cli` command parses with the CLI's own parser and
 *              names real components, and every `@voltui/components/*.css` import is a shipped file.
 *   blocks     Recipes blocks, layouts and patterns: complete, package mode only; compiled by
 *              scripts/check-copied-source.mjs (unchanged, not weakened).
 *
 * Static rules on top of compilation: no `'volt'` alias, no relative or docs-app import, no
 * NO_ERRORS_SCHEMA / CUSTOM_ELEMENTS_SCHEMA, no npm package outside Angular, rxjs and
 * @voltui/components, and an example for every component the MCP server serves.
 *
 *   node scripts/check-examples.mjs                  compile both modes against dist/volt (build:lib first)
 *   quartz     what the component pages show with the Quartz backend, package and CLI copy: every
 *              usage example, compiled with the same strictness against that backend.
 *
 *   node scripts/check-examples.mjs --emit <dir>     only write the example sources (for the isolated
 *                                                    consumer harness, scripts/check-consumer.mjs)
 *   --mode=package | --mode=copy                     one mode only
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { publishedTexts } from './lib/published-texts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const emitIndex = args.indexOf('--emit');
const emitDir = emitIndex !== -1 ? resolve(args[emitIndex + 1]) : null;
const modeArg = args.find(a => a.startsWith('--mode='))?.slice(7);
const MODES = modeArg ? [modeArg] : ['package', 'copy'];

const load = rel => import(pathToFileURL(join(ROOT, rel)).href);
const usage = await load('apps/web/src/app/lib/snippets/usage.ts');
const { EDITORIAL } = await load('apps/web/src/server/routes/mcp/editorial.ts');
const { COMPONENT_API } = await load('apps/web/src/server/routes/mcp/api.generated.ts');
const { VOLT_NAMES } = await load('packages/shared/lib/volt-names.generated.ts');
const { createDistribution } = await load('packages/shared/lib/distribution.ts');
const { RELEASE_CAPABILITIES } = await load('packages/shared/lib/release-capabilities.ts');
const { FRAGMENT_HOSTS, ILLUSTRATIVE } = await load('scripts/lib/guide-hosts.mjs');
const { parseArgs } = createRequire(import.meta.url)('../cli/lib/args.js');
const distribution = createDistribution(VOLT_NAMES);
const { copySourceFor, packageSourceFor } = await load('packages/shared/lib/backend-source.ts');

const ALLOWED_PACKAGES = [/^@angular\//, /^@voltui\/components$/, /^rxjs(\/|$)/];
const problems = [];

// ---- inventory ------------------------------------------------------------------------------
// A usage snippet that is a whole `@Component` is complete; one that is only markup (the sidebar
// sizing note: a template line and a stylesheet) is partial and compiled in the host below.
const snippets = Object.entries(usage).filter(([, value]) => typeof value === 'string');
const complete = snippets
  .filter(([, source]) => /@Component\(/.test(source))
  .map(([name, source]) => ({ name, file: `${name.toLowerCase().replace(/_/g, '-')}.ts`, source }));
const partialUsage = snippets.filter(([, source]) => !/@Component\(/.test(source));

// Guide code blocks (see the header). Same code in every locale, fragments say so.
const GUIDE_PAGES = ['introduction', 'themes', 'customization'];
const GUIDE_LOCALES = ['docs', 'docs-es', 'docs-uk'];
const FRAGMENT = /^\/\/ Fragment\b/;
const tsBlocks = text =>
  [...text.matchAll(/```(?:ts|typescript)[^\n]*\n([\s\S]*?)```/g)].map(match => match[1]);
const guides = [];
for (const page of GUIDE_PAGES) {
  const read = locale =>
    tsBlocks(readFileSync(join(ROOT, `apps/web/src/authoring/${locale}/${page}.md`), 'utf8'));
  const english = read('docs');
  for (const locale of GUIDE_LOCALES.slice(1)) {
    if (JSON.stringify(read(locale)) !== JSON.stringify(english))
      problems.push(`${locale}/${page}.md: its TypeScript examples differ from the English page`);
  }
  english.forEach((code, i) =>
    guides.push({ page, index: i + 1, code, fragment: FRAGMENT.test(code) })
  );
}
/** Capabilities an example relies on that are declared by name (package-exports probes). */
const capabilitiesIn = source =>
  RELEASE_CAPABILITIES.filter(
    capability =>
      capability.probe.kind === 'package-exports' &&
      capability.probe.names.some(name => new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(source))
  ).map(capability => `${capability.id} (${capability.package} ${capability.since})`);
// ---- fragments, HTML and configuration blocks of every authored page ---------------------------
const authored = locale => {
  const root = join(ROOT, 'apps/web/src/authoring', locale);
  return [
    ...readdirSync(root).filter(f => f.endsWith('.md')),
    ...readdirSync(join(root, 'components')).map(f => `components/${f}`),
  ].sort();
};
const blocks = text =>
  [...text.matchAll(/^```(\w*)[^\n]*\n([\s\S]*?)^```/gm)].map(m => ({ lang: m[1], code: m[2] }));
const fragments = [];
const usedHosts = new Set();
for (const page of authored('docs')) {
  const read = locale =>
    blocks(readFileSync(join(ROOT, 'apps/web/src/authoring', locale, page), 'utf8'));
  const english = read('docs');
  for (const locale of GUIDE_LOCALES.slice(1)) {
    const code = list => list.filter(b => b.lang === 'html' || b.lang === 'bash').map(b => b.code);
    if (JSON.stringify(code(read(locale))) !== JSON.stringify(code(english)))
      problems.push(`${locale}/${page}: its HTML or shell examples differ from the English page`);
  }
  english.forEach(({ lang, code }, i) => {
    const where = `${page} block ${i + 1}`;
    if (lang === 'bash') checkShell(where, code);
    if (lang === 'css') checkCss(where, code);
    const isTs = lang === 'ts' || lang === 'typescript';
    if (!(lang === 'html' || (isTs && FRAGMENT.test(code)))) return;
    if (ILLUSTRATIVE.some(text => code.includes(text))) return;
    const at = FRAGMENT_HOSTS.findIndex(h => code.includes(h.match));
    if (at === -1) {
      problems.push(`${where}: unclassified ${lang} block — give it a host in guide-hosts.mjs`);
      return;
    }
    usedHosts.add(at);
    const { mode, host } = FRAGMENT_HOSTS[at];
    // The selectors of a block must be the ones of the distribution mode it is shown for.
    const wrong =
      mode === 'copy' ? /<\/?volt-|\svolt[A-Z]|\[volt[A-Z]/ : /<\/?ui-|\sui[A-Z]|\[ui[A-Z]/;
    if (wrong.test(code)) problems.push(`${where}: uses the other distribution mode's selectors`);
    fragments.push({ file: `fragment-${at}.ts`, mode, source: host(code.trimEnd()) });
  });
}
FRAGMENT_HOSTS.forEach((h, i) => {
  if (!usedHosts.has(i)) problems.push(`guide-hosts.mjs: no block contains "${h.match}"`);
});

function checkShell(where, code) {
  for (const line of code.split('\n')) {
    const command = line.match(/^\s*npx @voltui\/cli(?:@[\w.]+)?\s+(.*?)(?:\s+#.*)?$/)?.[1];
    if (!command) continue;
    const argv = command.split(/\s+/);
    try {
      const { command: action, positionals } = parseArgs(argv);
      if (action === 'add' || action === 'diff') {
        for (const name of positionals) {
          if (!COMPONENT_API[name] && name !== 'theme' && !name.includes('/'))
            problems.push(`${where}: "${name}" is not a component`);
        }
      }
    } catch (error) {
      problems.push(`${where}: the CLI rejects "volt ${command}": ${error.message}`);
    }
  }
}
function checkCss(where, code) {
  for (const [, file] of code.matchAll(/@import\s+['"]@voltui\/components\/([^'"]+)['"]/g)) {
    const path = file === 'themes.css' ? 'core.css' : file.replace(/^themes\//, '');
    if (!existsSync(join(ROOT, 'packages/volt/src/themes', path)))
      problems.push(`${where}: @voltui/components/${file} is not a shipped stylesheet`);
  }
}

// The single-file prompt (VOLT_UI_PROMPT.md) is pasted into chats with no MCP server, so its code
// has to be right on its own: every whole `ts` module compiles like a guide example, every `html`
// block like an MCP template fragment. `// Fragment:` excerpts are illustrative.
const promptBlocks = blocks(readFileSync(join(ROOT, 'VOLT_UI_PROMPT.md'), 'utf8'));
promptBlocks
  .filter(b => b.lang === 'ts')
  .forEach(({ code }, i) => {
    if (!FRAGMENT.test(code))
      complete.push({ name: `PROMPT ts #${i + 1}`, file: `prompt-${i + 1}.ts`, source: code });
  });
promptBlocks
  .filter(b => b.lang === 'bash')
  .forEach(({ code }, i) => checkShell(`VOLT_UI_PROMPT.md bash block ${i + 1}`, code));
for (const guide of guides.filter(g => !g.fragment)) {
  complete.push({
    name: `GUIDE ${guide.page} #${guide.index}`,
    file: `guide-${guide.page}-${guide.index}.ts`,
    source: guide.code,
  });
}

// The other published texts. The guides, the prompt and the generated pages are read above or are
// built from the usage examples; what is left is typed by hand, and a reader copies it as it stands.
const COVERED = /authoring|VOLT_UI_PROMPT|\.generated\.|stories\/components|^\.agents/;
const published = [];
for (const { file, text } of publishedTexts(ROOT).filter(({ file }) => !COVERED.test(file))) {
  blocks(text).forEach(({ lang, code }, i) => {
    const where = `${file} block ${i + 1}`;
    if (lang === 'bash') checkShell(where, code);
    if (lang === 'css') checkCss(where, code);
    if (lang !== 'ts' && lang !== 'typescript') return;
    const whole = /^@Component\(|^bootstrapApplication\(/m.test(code) && !FRAGMENT.test(code);
    const name = `published-${published.length + 1}`;
    published.push({ where, name, kind: whole ? 'complete' : 'excerpt (Volt imports checked)' });
    if (!whole) {
      for (const [, names, entry] of code.matchAll(
        /import\s*\{([^}]*)\}\s*from\s*'@voltui\/components(\/quartz)?'/g
      )) {
        const known = new Set(Object.keys(VOLT_NAMES.exportOwners));
        for (const name of names.split(',').map(n => n.replace(/^\s*type\s/, '').trim())) {
          if (name && !known.has(name))
            problems.push(`${where}: @voltui/components${entry ?? ''} does not export ${name}`);
        }
      }
      return;
    }
    // A copied component is in `./ui`, next to the reader's own files; `emit` puts it one level up.
    const copy = /from '\.\/ui\//.test(code);
    let source = `// ${where}\n${code.replace(/from '\.\/ui\//g, "from '../ui/")}`;
    // The reader's own root component, and the Recipes entry a guide saves first.
    source = source.replace(
      /import \{ (\w+) \} from '\.\/app\/[\w.]+';/,
      "import { Component as Root } from '@angular/core';\n@Root({ selector: 'app-root', template: '' })\nexport class $1 {}"
    );
    for (const [, id] of [...source.matchAll(/from '\.\/([\w-]+)\/\1'/g)]) {
      const entry = readFileSync(join(ROOT, `apps/recipes/src/app/blocks/${id}/${id}.ts`), 'utf8');
      fragments.push({
        file: `${id}/${id}.ts`,
        mode: 'package',
        source: entry.replace(/from 'volt'/, "from '@voltui/components'"),
      });
    }
    fragments.push({ file: `${name}.ts`, mode: copy ? 'copy' : 'package', source });
  });
}

for (const { name, source } of complete) {
  if (/from\s+['"]volt['"]/.test(source))
    problems.push(`${name}: imports the monorepo 'volt' alias`);
  if (/NO_ERRORS_SCHEMA|CUSTOM_ELEMENTS_SCHEMA/.test(source))
    problems.push(`${name}: uses a schema that hides template errors`);
  for (const [, spec] of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    if (spec.startsWith('.'))
      problems.push(`${name}: relative import "${spec}" a consumer does not have`);
    else if (!ALLOWED_PACKAGES.some(re => re.test(spec)))
      problems.push(
        `${name}: imports "${spec}", which is not a documented dependency of the example`
      );
  }
}

const partial = partialUsage.map(([name, template]) => ({
  name,
  component: name.toLowerCase().replace(/_/g, '-'),
  index: 0,
  template,
}));
promptBlocks
  .filter(b => b.lang === 'html')
  .forEach(({ code }, index) => {
    partial.push({ name: `prompt#${index + 1}`, component: 'prompt', index, template: code });
  });
for (const [component, entry] of Object.entries(EDITORIAL)) {
  if (!COMPONENT_API[component]) problems.push(`editorial.ts: "${component}" is not a component`);
  if (!entry.examples.length && !entry.code?.length)
    problems.push(`editorial.ts: "${component}" has no example`);
  entry.examples.forEach((template, index) => {
    if (!/^\s*</.test(template))
      problems.push(
        `editorial.ts: ${component} example ${index + 1} is not a template (move it to code)`
      );
    partial.push({ name: `${component}#${index + 1}`, component, index, template });
  });
  (entry.code ?? []).forEach((code, index) => {
    partial.push({ name: `${component}#code${index + 1}`, component, index, code });
  });
}
for (const component of Object.keys(COMPONENT_API)) {
  if (!EDITORIAL[component]) problems.push(`editorial.ts: no entry for "${component}"`);
}

if (problems.length) {
  console.error(`Examples break the consumer rules:\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}

// ---- sources ----------------------------------------------------------------------------------
// Every Volt directive, plus the ng-primitives structural render directives Volt re-exports
// (`*ngpDatePickerRowRender`, `*ngpDatePickerCellRender`), which a date picker template needs.
const directives = [
  ...new Set(
    Object.values(COMPONENT_API).flatMap(api => [
      ...api.directives.map(d => d.className),
      ...api.imports.filter(name => /^Ngp\w*Render$/.test(name)),
    ])
  ),
].sort();

const escapeTemplate = text =>
  text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

function hostSource(example) {
  if (example.code) return codeHostSource(example);
  return `import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ${directives.join(', ')} } from '@voltui/components';

// Host for the MCP example ${example.name}: every Volt directive, untyped members.
@Component({
  selector: 'example-host',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, ${directives.join(', ')}],
  template: \`${escapeTemplate(example.template)}\`,
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class ExampleHost { [key: string]: any; }
`;
}

/** TypeScript examples: class-body code, or statements inside a method of such a class. */
function codeHostSource(example) {
  const { placement, source } = example.code;
  const used = Object.keys(VOLT_NAMES.exportOwners).filter(name =>
    new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(source)
  );
  const body = placement === 'member' ? source : `run(): void {\n${source}\n}`;
  return `import { Component, TemplateRef, inject, viewChild } from '@angular/core';
${used.length ? `import { ${used.join(', ')} } from '@voltui/components';\n` : ''}
// Host for the MCP code example ${example.name} (${placement}).
@Component({ selector: 'example-host', template: '' })
export class ExampleHost {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
  readonly _keep = [inject, viewChild, TemplateRef];
${body}
}
`;
}

/** Writes `<dir>/<mode>/{complete,partial}/*.ts`. Copy mode imports from `<dir>/copy/ui`. */
function emit(dir) {
  const written = { package: [], copy: [] };
  for (const mode of MODES) {
    for (const { file, source } of complete) {
      const target = join(dir, mode, 'complete', file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, distribution.sourceFor(source, mode, '../ui'));
      written[mode].push(target);
    }
    for (const example of partial) {
      const target = join(
        dir,
        mode,
        'partial',
        `${example.component}-${example.code ? 'code' : ''}${example.index + 1}.ts`
      );
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, distribution.sourceFor(hostSource(example), mode, '../ui'));
      written[mode].push(target);
    }
  }
  for (const { file, mode, source } of fragments) {
    if (!MODES.includes(mode)) continue;
    const target = join(dir, mode, 'fragments', file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, source);
    written[mode].push(target);
  }
  const inventory = {
    complete: complete.map(c => ({
      name: c.name,
      components: distribution.componentsUsed(c.source),
      modes: ['package', 'copy'],
    })),
    partial: partial.map(p => ({
      name: p.name,
      host: 'ExampleHost (every Volt directive, untyped members)',
    })),
    guides: guides.map(g => ({
      page: `${g.page}.md`,
      example: g.index,
      kind: g.fragment ? 'context fragment (compiled in a host)' : 'complete (both modes)',
      needs: capabilitiesIn(g.code),
    })),
    published,
    blocks: 'scripts/check-copied-source.mjs (package mode)',
  };
  writeFileSync(join(dir, 'inventory.json'), JSON.stringify(inventory, null, 2));
  return written;
}

if (emitDir) {
  rmSync(emitDir, { recursive: true, force: true });
  emit(emitDir);
  console.log(
    `Wrote ${complete.length} complete (${guides.filter(g => !g.fragment).length} from the guides) and ${partial.length} partial examples (${MODES.join(' + ')}) to ${emitDir}`
  );
  process.exit(0);
}

// ---- compile ----------------------------------------------------------------------------------
const OUT = join(ROOT, 'dist/examples');
const LIB = join(ROOT, 'dist/volt');
if (MODES.includes('package') && !existsSync(join(LIB, 'package.json'))) {
  console.error('dist/volt is missing — run "pnpm build:lib" first.');
  process.exit(1);
}
rmSync(OUT, { recursive: true, force: true });
emit(OUT);

if (MODES.includes('copy')) {
  // The real CLI copies the whole catalog where the examples import it from.
  const all = Object.keys(COMPONENT_API);
  execFileSync(
    'node',
    [join(ROOT, 'cli/bin/volt'), 'add', ...all, `--path=${join(OUT, 'copy/ui')}`],
    {
      cwd: ROOT,
      stdio: ['ignore', 'ignore', 'inherit'],
    }
  );
}

const compilerOptions = {
  strict: true,
  noImplicitOverride: true,
  noImplicitReturns: true,
  skipLibCheck: true,
  isolatedModules: true,
  importHelpers: true,
  target: 'ES2022',
  module: 'preserve',
  moduleResolution: 'bundler',
  noEmit: true,
  types: [],
  typeRoots: [],
};
const angularCompilerOptions = {
  strictInjectionParameters: true,
  strictInputAccessModifiers: true,
  strictTemplates: true,
  // Extended diagnostics are errors too: a structural directive used without its import renders
  // nothing, and an unused import (NG8113) means the template names a selector the import does not
  // have, so the reader gets an unstyled element.
  extendedDiagnostics: { defaultCategory: 'error' },
};
/** For the hosts of partial examples, which import every directive whatever the example uses. */
const hostCompilerOptions = {
  ...angularCompilerOptions,
  extendedDiagnostics: {
    defaultCategory: 'error',
    checks: { unusedStandaloneImports: 'suppress' },
  },
};

let failed = false;
for (const mode of MODES) {
  console.log(
    `\n▶ ${mode} mode: ${complete.length} complete + ${partial.length} partial + ${fragments.filter(f => f.mode === mode).length} guide fragments (strict templates)`
  );
  const programs = [
    ['tsconfig.json', angularCompilerOptions, ['complete/**/*.ts', 'fragments/**/*.ts']],
    ['tsconfig.partial.json', hostCompilerOptions, ['partial/**/*.ts']],
  ];
  let modeFailed = false;
  for (const [file, angular, include] of programs) {
    const tsconfig = join(OUT, mode, file);
    writeFileSync(
      tsconfig,
      JSON.stringify(
        {
          compilerOptions: {
            ...compilerOptions,
            // Package mode: the only mapping a consumer has is the package itself.
            ...(mode === 'package' ? { paths: { '@voltui/components': [LIB] } } : {}),
          },
          angularCompilerOptions: angular,
          include,
        },
        null,
        2
      )
    );
    try {
      execFileSync(join(ROOT, 'node_modules/.bin/ngc'), ['-p', tsconfig], {
        cwd: ROOT,
        stdio: 'inherit',
      });
    } catch {
      modeFailed = true;
    }
  }
  if (modeFailed) {
    console.error(`✖ ${mode}-mode examples do not compile (sources in ${join(OUT, mode)})`);
    failed = true;
  } else console.log(`✔ every ${mode}-mode example compiles`);
}
const usageExamples = complete.filter(example => !example.name.startsWith('GUIDE '));
for (const mode of MODES) {
  const dir = join(OUT, 'quartz', mode);
  mkdirSync(join(dir, 'examples'), { recursive: true });
  // Keeps the CLI's volt.json inside this throwaway folder.
  writeFileSync(join(dir, 'package.json'), '{}');
  for (const { file, source } of usageExamples) {
    const code =
      mode === 'package'
        ? packageSourceFor(source, 'quartz')
        : copySourceFor(distribution.sourceFor(source, 'copy', '../ui'), 'quartz');
    writeFileSync(join(dir, 'examples', file), code);
  }
  if (mode === 'copy') {
    execFileSync(
      'node',
      [
        join(ROOT, 'cli/bin/volt'),
        'add',
        ...Object.keys(COMPONENT_API),
        '--base=quartz',
        `--path=${join(dir, 'ui')}`,
      ],
      { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] }
    );
  }
  const tsconfig = join(dir, 'tsconfig.json');
  writeFileSync(
    tsconfig,
    JSON.stringify({
      compilerOptions: {
        ...compilerOptions,
        ...(mode === 'package'
          ? {
              paths: {
                '@voltui/components/quartz': [join(LIB, 'types/voltui-components-quartz')],
                '@voltui/components/shared': [join(LIB, 'types/voltui-components-shared')],
              },
            }
          : {}),
      },
      angularCompilerOptions,
      include: ['**/*.ts'],
    })
  );
  console.log(
    `\n▶ quartz backend, ${mode} mode: ${usageExamples.length} usage examples (strict templates)`
  );
  try {
    execFileSync(join(ROOT, 'node_modules/.bin/ngc'), ['-p', tsconfig], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    console.log(`✔ every ${mode}-mode usage example compiles with Quartz`);
  } catch {
    console.error(`✖ Quartz ${mode}-mode examples do not compile (sources in ${dir})`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
