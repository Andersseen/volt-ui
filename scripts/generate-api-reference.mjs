#!/usr/bin/env node
/**
 * v0.8 Phase 3: generates a per-component API reference (inputs, outputs,
 * CVA variants) from the actual library source, instead of hand-writing 41
 * tables that would drift the moment a component's inputs change.
 *
 * Parsing logic lives in scripts/lib/api-extract.mjs, shared with
 * scripts/generate-api-freeze.mjs (the v0.9 API-freeze markdown reference) so
 * the two outputs can never drift from each other.
 *
 * Usage: node scripts/generate-api-reference.mjs
 * Writes: apps/web/src/app/lib/api-reference.generated.ts
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertNoErrors,
  listComponentDirs,
  processComponentDir,
  toUpperSnake,
} from './lib/api-extract.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
// VOLT_REPO_ROOT: tests run this generator against a modified copy of the sources.
const ROOT = process.env.VOLT_REPO_ROOT ?? join(__dirname, '..');
const COMP_ROOT = join(ROOT, 'packages/volt/src/lib/components');
const LAYOUT_ROOT = join(ROOT, 'packages/volt/src/lib/layouts');
const OUT_FILE = join(ROOT, 'apps/web/src/app/lib/api-reference.generated.ts');
const QUARTZ_ROOT = join(ROOT, 'packages/volt/src/lib/quartz');

// Components with no renderable directive (documented as a prose guide
// instead of a Preview+Code demo page — see themes.page.ts).
const EXEMPT = new Set(['theme']);

function tsString(value) {
  return value === undefined ? undefined : JSON.stringify(value);
}

function renderDirective(d) {
  const inputs = d.inputs
    .map(
      i =>
        `      { name: ${tsString(i.name)}, type: ${tsString(i.type)}` +
        (i.default !== undefined ? `, default: ${tsString(i.default)}` : '') +
        (i.required ? `, required: true` : '') +
        (i.transform ? `, transform: ${tsString(i.transform)}` : '') +
        ` }`
    )
    .join(',\n');
  const outputs = d.outputs
    .map(o => `      { name: ${tsString(o.name)}, type: ${tsString(o.type)} }`)
    .join(',\n');
  return `    {
      className: ${tsString(d.className)},
      selector: ${tsString(d.selector)},
      inputs: [
${inputs}
      ],
      outputs: [
${outputs}
      ],
    }`;
}

function renderVariants(v) {
  if (!v) return 'undefined';
  const groups = Object.entries(v.variants)
    .map(
      ([key, options]) =>
        `    { name: ${tsString(key)}, options: [${options.map(tsString).join(', ')}], default: ${tsString(
          v.defaults[key]
        )} }`
    )
    .join(',\n');
  return `[\n${groups}\n  ]`;
}

const componentNames = [
  ...listComponentDirs(COMP_ROOT).map(name => ({ name, root: COMP_ROOT })),
  ...listComponentDirs(LAYOUT_ROOT).map(name => ({ name, root: LAYOUT_ROOT })),
].filter(({ name }) => !EXEMPT.has(name));

const entries = [];
const results = componentNames.map(({ name, root }) => ({
  name,
  ...processComponentDir(join(root, name)),
}));
// An input, output or host-directive binding the extractor cannot read fails the run instead of
// silently disappearing from the reference.
try {
  assertNoErrors(results);
} catch (error) {
  console.error(`[api-reference] ${error.message}`);
  process.exit(1);
}
// ---------------------------------------------------------------------------------------------
// The same family as the Quartz entry point provides it (`@voltui/components/quartz`), read from
// the Quartz source with the same extractor: nothing about the second backend is typed by hand.
//   shared  the family uses no headless engine, one source serves both entry points
//   own     lib/quartz/<name>: its own directives, plus the default family's engine-free parts
//           its barrel re-exports. The names only one entry point exports come from
//           lib/quartz/contract-exceptions.json, which cli/lib/backend-support.js keeps honest.
// ---------------------------------------------------------------------------------------------
const backendRequire = createRequire(import.meta.url);
const { assertBackendSupport, classifyBackends } = backendRequire('../cli/lib/backend-support.js');
const backendFamilies = assertBackendSupport(classifyBackends(ROOT)).families;
const quartzExceptions = JSON.parse(
  readFileSync(join(QUARTZ_ROOT, 'contract-exceptions.json'), 'utf8')
);

function quartzApiFor(name, base) {
  const status = backendFamilies[name]?.status;
  if (status === 'shared') return { source: 'shared' };
  if (status !== 'separate') return null;
  const own = processComponentDir(join(QUARTZ_ROOT, name));
  try {
    assertNoErrors([{ name: `quartz/${name}`, ...own }]);
  } catch (error) {
    console.error(`[api-reference] ${error.message}`);
    process.exit(1);
  }
  const declaredHere = new Set(own.declared.map(d => d.className));
  // Engine-free parts of the default family that the Quartz barrel re-exports unchanged.
  const reexported = base.directives.filter(
    d => own.exports.includes(d.className) && !declaredHere.has(d.className)
  );
  const order = new Map(base.directives.map((d, index) => [d.className, index]));
  // Internal helpers of the Quartz family (a container, a host directive nobody imports) are not API.
  const directives = [...own.directives.filter(d => d.exported), ...reexported].sort(
    (a, b) =>
      (order.get(a.className) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(b.className) ?? Number.MAX_SAFE_INTEGER) ||
      a.className.localeCompare(b.className)
  );
  const exception = quartzExceptions[name] ?? {};
  checkMemberDifferences(name, base.directives, directives);
  return {
    source: 'own',
    directives,
    omittedExports: [...(exception.omittedExports ?? [])].sort(),
    addedExports: [...(exception.addedExports ?? [])].sort(),
  };
}

// ---------------------------------------------------------------------------------------------
// Member-level differences between the two APIs of a family. The export-level ones are checked by
// cli/lib/backend-support.js from the barrels; these come from the extracted directives, so an
// input, an output or an accepted type that differs between the engines is either recorded in
// contract-exceptions.json or the generator fails. An entry that no longer describes a real
// difference fails too.
//   omittedInputs / omittedOutputs   declared by the default family only
//   addedInputs / addedOutputs       declared by the Quartz family only
//   retypedInputs                    same input, another declared type: "same values" or what
//                                    Quartz does not accept
// ---------------------------------------------------------------------------------------------
const apiDifferenceProblems = [];
const selectorKey = selector => selector?.match(/^\[(\w+)\]$/)?.[1] ?? String(selector);

function checkMemberDifferences(name, base, quartz) {
  const exception = quartzExceptions[name] ?? {};
  const omittedExports = new Set(exception.omittedExports ?? []);
  const observed = {
    omittedInputs: {},
    addedInputs: {},
    omittedOutputs: {},
    addedOutputs: {},
    retypedInputs: {},
  };
  const note = (field, selector, member) => (observed[field][selector] ??= new Set()).add(member);
  const bySelector = new Map(quartz.map(d => [d.selector, d]));
  for (const d of base) {
    const other = bySelector.get(d.selector);
    if (!other) {
      if (!omittedExports.has(d.className))
        apiDifferenceProblems.push(
          `${name}: ${d.className} (${d.selector}) has no Quartz counterpart and is not in omittedExports`
        );
      continue;
    }
    const key = selectorKey(d.selector);
    for (const [kind, omitted, added] of [
      ['inputs', 'omittedInputs', 'addedInputs'],
      ['outputs', 'omittedOutputs', 'addedOutputs'],
    ]) {
      const theirs = new Map(other[kind].map(m => [m.name, m]));
      const ours = new Map(d[kind].map(m => [m.name, m]));
      for (const member of d[kind]) {
        const match = theirs.get(member.name);
        if (!match) note(omitted, key, member.name);
        else if (kind === 'inputs' && member.type !== match.type)
          note('retypedInputs', key, member.name);
      }
      for (const member of other[kind]) if (!ours.has(member.name)) note(added, key, member.name);
    }
  }
  for (const field of Object.keys(observed)) {
    const recorded = exception[field] ?? {};
    const names = selector =>
      new Set(
        Array.isArray(recorded[selector])
          ? recorded[selector]
          : Object.keys(recorded[selector] ?? {})
      );
    for (const [selector, members] of Object.entries(observed[field]))
      for (const member of members)
        if (!names(selector).has(member))
          apiDifferenceProblems.push(
            `${name}: ${selector} "${member}" differs between the engines (${field}) and is not recorded in contract-exceptions.json`
          );
    // omittedInputs may also name inputs a host directive forwards, which the extractor does not
    // list; cli/lib/backend-support.js checks those against the sources.
    if (field === 'omittedInputs') continue;
    for (const selector of Object.keys(recorded))
      for (const member of names(selector))
        if (!observed[field][selector]?.has(member))
          apiDifferenceProblems.push(
            `contract-exceptions.json: ${name}.${field}["${selector}"] lists "${member}", which is not a difference any more`
          );
  }
}

function renderQuartz(api) {
  if (!api) return 'undefined';
  if (api.source === 'shared') return `{ source: 'shared' }`;
  return `{
    source: 'own',
    directives: [
${api.directives.map(renderDirective).join(',\n')}
    ],
    omittedExports: ${JSON.stringify(api.omittedExports)},
    addedExports: ${JSON.stringify(api.addedExports)},
  }`;
}

for (const result of results) {
  const { name, directives, variants } = result;
  if (directives.length === 0) continue;
  const constName = `${toUpperSnake(name)}_API`;
  entries.push(`export const ${constName}: ComponentApi = {
  directives: [
${directives.map(renderDirective).join(',\n')}
  ],
  variants: ${renderVariants(variants)},
  quartz: ${renderQuartz(quartzApiFor(name, result))},
};`);
}

if (apiDifferenceProblems.length) {
  console.error(
    `[api-reference] the two backends differ in ways lib/quartz/contract-exceptions.json does not record:\n` +
      apiDifferenceProblems.map(problem => `  - ${problem}`).join('\n')
  );
  process.exit(1);
}

const header = `// Generated by scripts/generate-api-reference.mjs — do not hand-edit.
// Re-run \`node scripts/generate-api-reference.mjs\` after changing a
// component's inputs/outputs/variants, then re-check this diff into git
// (this file is committed, not regenerated on every build).

export interface ApiInputInfo {
  name: string;
  type: string;
  default?: string;
  required?: boolean;
  transform?: string;
}

export interface ApiOutputInfo {
  name: string;
  type: string;
}

export interface ApiDirectiveInfo {
  className: string;
  selector: string | null;
  inputs: ApiInputInfo[];
  outputs: ApiOutputInfo[];
}

export interface ApiVariantGroup {
  name: string;
  options: string[];
  default?: string;
}

/**
 * The family as \`@voltui/components/quartz\` provides it. \`shared\`: no headless engine, one source,
 * the same API. \`own\`: the Quartz implementation's directives, read from its source, and the public
 * names only one of the two entry points exports (lib/quartz/contract-exceptions.json).
 */
export type QuartzApi =
  | { source: 'shared' }
  | {
      source: 'own';
      directives: ApiDirectiveInfo[];
      omittedExports: string[];
      addedExports: string[];
    };

export interface ComponentApi {
  directives: ApiDirectiveInfo[];
  variants?: ApiVariantGroup[];
  quartz?: QuartzApi;
}

`;

// ---------------------------------------------------------------------------------------------
// Two more outputs from the same extraction, so nothing downstream re-derives an API by hand:
//
//   apps/web/src/server/routes/mcp/api.generated.ts   the MCP server's technical facts per component
//   packages/shared/lib/volt-names.generated.ts        which export/selector belongs to which
//                                                      component — what the package → CLI-copy
//                                                      transform of examples renames, and nothing else
// ---------------------------------------------------------------------------------------------
const MCP_FILE = join(ROOT, 'apps/web/src/server/routes/mcp/api.generated.ts');
const NAMES_FILE = join(ROOT, 'packages/shared/lib/volt-names.generated.ts');

const require = createRequire(import.meta.url);
const { buildManifest } = require('../cli/generate-manifest.js');
const manifest = await buildManifest();

const all = [
  ...listComponentDirs(COMP_ROOT).map(name => ({ name, root: COMP_ROOT })),
  ...listComponentDirs(LAYOUT_ROOT).map(name => ({ name, root: LAYOUT_ROOT })),
].map(({ name, root }) => ({
  name,
  // A component that is a form control (ControlValueAccessor) — what the MCP prompt wires with
  // formControlName instead of keeping a hand-written list.
  formControl: readdirSync(join(root, name)).some(
    file =>
      file.endsWith('.ts') &&
      !file.endsWith('.spec.ts') &&
      /NG_VALUE_ACCESSOR|ControlValueAccessor/.test(readFileSync(join(root, name, file), 'utf8'))
  ),
  ...processComponentDir(join(root, name)),
}));
assertNoErrors(all);

const strip = entry => Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined));
const mcpApi = {};
const exportOwner = {};
const elements = new Set();
const attributes = new Set();
const exportAs = new Set();
for (const result of all) {
  const meta = manifest.components[result.name];
  if (!meta) throw new Error(`api-reference: "${result.name}" is not in the CLI manifest`);
  const published = result.declared.filter(d => d.exported);
  const importable = Object.entries(result.exportKinds)
    .filter(([, kind]) => kind !== 'type')
    .map(([name]) => name);
  for (const name of Object.keys(result.exportKinds)) {
    const volt = /^[Vv]olt[A-Z]/.test(name);
    if (volt && exportOwner[name] && exportOwner[name] !== result.name) {
      throw new Error(
        `api-reference: ${name} is exported by both ${exportOwner[name]} and ${result.name}`
      );
    }
    // A re-export (NgpDatePickerCellRender) may come from several folders; the first one serves.
    if (volt || !exportOwner[name]) exportOwner[name] = result.name;
  }
  for (const d of published) {
    for (const part of (d.selector ?? '').split(',').map(x => x.trim())) {
      const el = part.match(/^(volt-[a-z0-9-]+)/)?.[1];
      if (el) elements.add(el);
      for (const [, attr] of part.matchAll(/\[(volt[A-Z]\w*)/g)) attributes.add(attr);
    }
    if (d.exportAs) d.exportAs.split(',').forEach(x => exportAs.add(x.trim()));
  }
  mcpApi[result.name] = {
    imports: importable,
    selectors: published.map(d => d.selector).filter(Boolean),
    directives: published.map(d =>
      strip({
        className: d.className,
        selector: d.selector ?? undefined,
        exportAs: d.exportAs,
        inputs: d.inputs.map(i =>
          strip({
            name: i.name,
            type: i.type,
            default: i.default,
            required: i.required || undefined,
            model: i.model,
          })
        ),
        outputs: d.outputs.map(o => strip({ name: o.name, type: o.type })),
      })
    ),
    variants: result.variantSets.map(set => ({
      name: set.name,
      groups: Object.entries(set.variants).map(([group, options]) =>
        strip({ name: group, options, default: set.defaults[group] })
      ),
    })),
    packages: meta.packages,
    componentDependencies: meta.dependencies,
    backends: ['ng-primitives', ...Object.keys(meta.backends ?? {})],
    ...(meta.backends?.quartz
      ? { quartz: { source: meta.backendSupport.quartz, packages: meta.backends.quartz.packages } }
      : {}),
    formControl: result.formControl,
  };
}

const MCP_HEADER = `// Generated by scripts/generate-api-reference.mjs from the library source — do not hand-edit.
// The MCP server's technical facts: what each component exports, its selectors, every input and
// output (host-directive and model ones included), its CVA variants and the npm packages it needs.
// Names are the package's (Volt*, volt-*); the server renames them for CLI-copy projects.

export interface McpApiInput {
  name: string;
  type: string;
  default?: string;
  required?: boolean;
  model?: boolean;
}

export interface McpApiDirective {
  className: string;
  selector?: string;
  exportAs?: string;
  inputs: McpApiInput[];
  outputs: { name: string; type: string }[];
}

export interface McpComponentApi {
  /** Values (classes, functions, constants) the component's entry exports. */
  imports: string[];
  selectors: string[];
  directives: McpApiDirective[];
  variants: { name: string | null; groups: { name: string; options: string[]; default?: string }[] }[];
  /** npm packages a CLI copy of it imports (its component dependencies included). */
  packages: string[];
  componentDependencies: string[];
  backends: string[];
  /** With the Quartz backend: its own implementation or the shared source, and what a copy imports. */
  quartz?: { source: string; packages: string[] };
  /** Implements ControlValueAccessor: works with formControl / formControlName / ngModel. */
  formControl: boolean;
}

export const COMPONENT_API: Record<string, McpComponentApi> = `;

const NAMES_HEADER = `// Generated by scripts/generate-api-reference.mjs from the library source — do not hand-edit.
// Which component owns each public name. The package → CLI-copy transform of examples
// (packages/shared/lib/distribution.ts) renames exactly these names and nothing else, and turns
// an import from '@voltui/components' into one import per copied component folder.
`;

const sorted = values => [...values].sort();
const namesSource =
  NAMES_HEADER +
  `
import type { VoltNames } from './distribution';

export const VOLT_NAMES: VoltNames = ${JSON.stringify({
    /* Export → component folder (`VoltButton` → `button`). */
    exportOwners: Object.fromEntries(
      Object.entries(exportOwner).sort(([a], [b]) => a.localeCompare(b))
    ),
    elements: sorted(elements),
    attributes: sorted(attributes),
    exportAs: sorted(exportAs),
  })};
`;

// The committed files are prettier-formatted (lint-staged), so format here too or `--check` would
// report a diff that is only whitespace.
async function formatted(file, source) {
  const config = (await resolveConfig(file)) ?? {};
  return format(source, { ...config, filepath: file });
}

const outputs = [
  [OUT_FILE, await formatted(OUT_FILE, header + entries.join('\n\n') + '\n')],
  [MCP_FILE, await formatted(MCP_FILE, `${MCP_HEADER}${JSON.stringify(mcpApi, null, 2)};\n`)],
  [NAMES_FILE, await formatted(NAMES_FILE, namesSource)],
];

// `--check`: write nothing, fail if a committed output no longer matches the source.
if (process.argv.includes('--check')) {
  const stale = outputs.filter(([file, content]) => {
    try {
      return readFileSync(file, 'utf8') !== content;
    } catch {
      return true;
    }
  });
  if (stale.length > 0) {
    console.error(
      `[api-reference] stale: ${stale.map(([file]) => relative(ROOT, file)).join(', ')}\nRun \`pnpm generate:api-reference\` and commit the result.`
    );
    process.exit(1);
  }
  console.log('[api-reference] up to date (docs reference, MCP facts, copy-mode names)');
} else {
  for (const [file, content] of outputs) writeFileSync(file, content);
  console.log(
    `Wrote ${entries.length} component API entries, the MCP facts and the copy-mode names`
  );
}
