#!/usr/bin/env node
/**
 * Writes packages/shared/lib/compositions.generated.ts: every Recipes composition (block, layout,
 * pattern) and what a consumer needs to use it, derived from the source the page shows.
 *
 *   node scripts/generate-compositions.mjs          write
 *   node scripts/generate-compositions.mjs --check  write nothing; exit 1 if the committed file is stale
 *
 * For each entry of the Recipes catalog (apps/recipes/src/app/lib/catalog.ts) it finds the page
 * (`pages/(gallery)/<kind>/<slug>.page.ts`), the composition folder the page renders, and the
 * snippet the page displays and copies. It FAILS — it never skips an entry — when:
 *   - an entry has no page, or the page renders no composition from `src/app/<kind>/<folder>/`;
 *   - the source the page displays is not the composition it renders (preview ≠ copy);
 *   - a composition imports anything a consumer does not have: the app (`@shared/*`, a relative
 *     path outside its folder), a docs-only service, or a sibling file it does not ship;
 *   - the catalog lists a Volt component the source does not import (the "built from" list would
 *     advertise a dependency that is not there).
 * Components and npm packages are read off the source with the transform the site and the MCP use
 * (packages/shared/lib/distribution.ts), so instructions cannot drift from the code.
 *
 * Consumed by the MCP server (`find_compositions`), scripts/check-copied-source.mjs and
 * scripts/check-consumer.mjs. Recipes pages compute the same facts from the code they display.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'packages/shared/lib/compositions.generated.ts');
/** What the installed `volt composition` reads: ids, files and hashes, never the source itself. */
const REGISTRY_OUT = join(ROOT, 'cli/composition-registry.json');
const APP = join(ROOT, 'apps/recipes/src/app');
const CHECK = process.argv.includes('--check');

const load = rel => import(pathToFileURL(join(ROOT, rel)).href);
const { toConsumerSource, externalPackages, importSpecifiers } = await load(
  'apps/recipes/src/app/lib/snippets/consumer-source.ts'
);
const { VOLT_NAMES } = await load('packages/shared/lib/volt-names.generated.ts');
const { createDistribution } = await load('packages/shared/lib/distribution.ts');
const { compositionPurpose, COMPOSITION_PURPOSES, PATTERN_GUIDES, STARTER_GUIDES } = await load(
  'packages/shared/lib/composition-guides.ts'
);
const { RELEASE_CAPABILITIES } = await load('packages/shared/lib/release-capabilities.ts');
const { PUBLISHED_COMPOSITION_EXCEPTIONS } = await load(
  'packages/shared/lib/published-exceptions.ts'
);
const distribution = createDistribution(VOLT_NAMES);
// The canonical backend classification (cli/lib/backend-support.js): which families Quartz supports.
const { assertBackendSupport, classifyBackends, omittedInputBindings, supportFor } = createRequire(
  import.meta.url
)('../cli/lib/backend-support.js');
let backendSupport;
try {
  backendSupport = assertBackendSupport(classifyBackends(ROOT));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const BACKENDS = ['ng-primitives', 'quartz'];

const vite = await createServer({
  root: ROOT,
  configFile: false,
  appType: 'custom',
  logLevel: 'silent',
  resolve: { alias: { '@shared': join(ROOT, 'packages/shared') } },
  server: { middlewareMode: true, hmr: false, watch: null },
});
let catalog;
let site;
let starters;
try {
  catalog = await vite.ssrLoadModule('/apps/recipes/src/app/lib/catalog.ts');
  site = await vite.ssrLoadModule('/apps/recipes/src/app/lib/site.ts');
  starters = await vite.ssrLoadModule('/apps/recipes/src/app/lib/starters-metadata.ts');
} finally {
  await vite.close();
}

const SNIPPET_MODULE = { blocks: 'blocks', layouts: 'layouts', patterns: 'recipes' };
const read = file => readFileSync(file, 'utf8');

/** `{ CONST_NAME: '<folder>/<file>.ts' }` for one lib/snippets module, from its `?raw` imports. */
function snippetFiles(kind) {
  const source = read(join(APP, 'lib/snippets', `${SNIPPET_MODULE[kind]}.ts`));
  const raw = Object.fromEntries(
    [...source.matchAll(/import (\w+) from '\.\.\/\.\.\/[a-z]+\/([^']+)\?raw';/g)].map(m => [
      m[1],
      m[2],
    ])
  );
  const out = {};
  for (const m of source.matchAll(/export const (\w+) = (?:toConsumerSource\()?(\w+)\)?;/g)) {
    if (raw[m[2]]) out[m[1]] = raw[m[2]];
  }
  return out;
}

const problems = [];
const entries = [];
const snippets = Object.fromEntries(
  ['blocks', 'layouts', 'patterns'].map(kind => [kind, snippetFiles(kind)])
);

for (const entry of catalog.CATALOG) {
  const where = `${entry.id} (${entry.path})`;
  const page = join(APP, 'pages/(gallery)', entry.kind, `${entry.slug}.page.ts`);
  if (!existsSync(page)) {
    problems.push(`${where}: no page at ${page.slice(ROOT.length + 1)}`);
    continue;
  }
  const pageSource = read(page);
  const rendered = [
    ...pageSource.matchAll(
      new RegExp(`from '\\.\\./\\.\\./\\.\\./${entry.kind}/([\\w-]+)/([\\w.-]+)'`, 'g')
    ),
  ];
  const folders = [...new Set(rendered.map(m => m[1]))];
  if (folders.length !== 1) {
    problems.push(
      `${where}: the page must render exactly one composition from src/app/${entry.kind}/<folder>/ (found ${folders.length ? folders.join(', ') : 'none'})`
    );
    continue;
  }
  const folder = folders[0];
  const dir = join(APP, entry.kind, folder);

  // What the page displays (and so what the copy button copies) must be the rendered folder.
  const displayed = [
    ...pageSource.matchAll(/import \{([^}]+)\} from '\.\.\/\.\.\/\.\.\/lib\/snippets\/\w+'/g),
  ]
    .flatMap(m => m[1].split(',').map(s => s.trim()))
    .filter(Boolean)
    .map(name => snippets[entry.kind][name]);
  if (!displayed.length || displayed.some(file => !file)) {
    problems.push(`${where}: the page does not display its source from lib/snippets`);
    continue;
  }
  const off = displayed.filter(file => !file.startsWith(`${folder}/`));
  if (off.length) {
    problems.push(`${where}: renders ${folder}/ but displays ${off.join(', ')}`);
    continue;
  }

  const files = readdirSync(dir)
    .filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
    .sort((a, b) => (a === `${folder}.ts` ? -1 : b === `${folder}.ts` ? 1 : a.localeCompare(b)));
  if (files[0] !== `${folder}.ts`) {
    problems.push(`${where}: ${entry.kind}/${folder}/${folder}.ts is missing`);
    continue;
  }
  const missingFromPage = files.filter(f => !displayed.includes(`${folder}/${f}`));
  if (missingFromPage.length) {
    problems.push(`${where}: ships ${missingFromPage.join(', ')} but the page does not show it`);
  }

  const consumer = files.map(f => ({ name: f, source: toConsumerSource(read(join(dir, f))) }));
  for (const { name, source } of consumer) {
    for (const spec of importSpecifiers(source)) {
      if (spec.startsWith('./')) {
        const sibling = `${spec.slice(2)}.ts`;
        if (!files.includes(sibling))
          problems.push(`${where}: ${name} imports ${spec}, which is not shipped beside it`);
      } else if (
        spec.startsWith('.') ||
        spec.startsWith('@shared') ||
        spec === 'volt' ||
        /apps\//.test(spec)
      ) {
        problems.push(`${where}: ${name} imports "${spec}", which a consumer does not have`);
      }
    }
  }

  const components = [...new Set(consumer.flatMap(f => distribution.componentsUsed(f.source)))];
  const packages = [...new Set(consumer.flatMap(f => externalPackages(f.source)))].filter(
    p => p !== '@voltui/components' && !p.startsWith('@angular/') && p !== 'rxjs'
  );
  // The catalog names building blocks by class (VoltButton links to the Button page); what a consumer
  // installs is the component folder, so the two are compared at that level.
  const declared = entry.atoms.map(atom => atom.name);
  for (const name of declared) {
    const owner = VOLT_NAMES.exportOwners[name];
    if (!owner) problems.push(`${where}: catalog lists ${name}, which Volt UI does not export`);
    else if (!components.includes(owner)) {
      problems.push(
        `${where}: catalog lists ${name} as a building block, but the source imports nothing from "${owner}"`
      );
    }
  }

  entries.push({
    id: entry.id,
    kind: entry.kind,
    slug: entry.slug,
    group: entry.groupId ?? null,
    url: `${site.SITE_ORIGIN}${entry.path}`,
    folder,
    files,
    components,
    packages,
    atoms: declared,
  });
}

// ---- Starters: application blueprints assembled from the compositions above ----------------------
// A starter's own files live in src/app/starters/<folder>/ and import the compositions they assemble
// from ../../<kind>/<folder>/. Which compositions a starter needs is read off those imports, never
// listed by hand, so the blueprint cannot drift from its code.
const byLocation = new Map(entries.map(e => [`${e.kind}/${e.folder}`, e]));
const starterEntries = [];
for (const starter of starters.STARTERS) {
  const where = `starters/${starter.slug}`;
  const dir = join(APP, 'starters', starter.folder);
  if (!existsSync(dir)) {
    problems.push(`${where}: no folder at apps/recipes/src/app/starters/${starter.folder}`);
    continue;
  }
  const files = readdirSync(dir)
    .filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
    .sort((a, b) =>
      a === `${starter.folder}.ts` ? -1 : b === `${starter.folder}.ts` ? 1 : a.localeCompare(b)
    );
  if (files[0] !== `${starter.folder}.ts`) {
    problems.push(`${where}: starters/${starter.folder}/${starter.folder}.ts is missing`);
    continue;
  }
  const raw = files.map(f => ({ name: f, source: read(join(dir, f)) }));
  const used = [];
  for (const { name, source } of raw) {
    for (const spec of importSpecifiers(source)) {
      const m = spec.match(/^\.\.\/\.\.\/(blocks|layouts|patterns)\/([\w-]+)\/([\w.-]+)$/);
      if (m) {
        const target = byLocation.get(`${m[1]}/${m[2]}`);
        if (!target)
          problems.push(`${where}: ${name} imports ${spec}, which is not a catalog composition`);
        else if (!target.files.includes(`${m[3]}.ts`)) {
          problems.push(`${where}: ${name} imports ${spec}, which that composition does not ship`);
        } else if (!used.includes(target.id)) used.push(target.id);
      } else if (spec.startsWith('./')) {
        if (!files.includes(`${spec.slice(2)}.ts`))
          problems.push(`${where}: ${name} imports ${spec}, which is not shipped beside it`);
      } else if (spec.startsWith('.') || spec.startsWith('@shared') || /apps\//.test(spec)) {
        problems.push(`${where}: ${name} imports "${spec}", which a consumer does not have`);
      }
    }
  }
  const consumer = raw.map(f => ({ name: f.name, source: toConsumerSource(f.source) }));
  starterEntries.push({
    id: where,
    kind: 'starters',
    slug: starter.slug,
    group: null,
    url: `${site.SITE_ORIGIN}${starter.path}`,
    folder: starter.folder,
    files,
    compositions: used,
    components: [...new Set(consumer.flatMap(f => distribution.componentsUsed(f.source)))],
    packages: [...new Set(consumer.flatMap(f => externalPackages(f.source)))].filter(
      p => p !== '@voltui/components' && !p.startsWith('@angular/') && p !== 'rxjs'
    ),
  });
  if (!STARTER_GUIDES[starter.slug]) {
    problems.push(`${where}: no STARTER_GUIDES entry in packages/shared/lib/composition-guides.ts`);
  }
}

// Every catalog entry has its English purpose, and nothing is described that does not exist.
for (const e of entries) {
  if (!compositionPurpose(e.id)) {
    problems.push(`${e.id}: no purpose in packages/shared/lib/composition-guides.ts`);
  }
}
const ids = new Set(entries.map(e => e.id));
for (const id of Object.keys(COMPOSITION_PURPOSES)) {
  if (!ids.has(id))
    problems.push(`composition-guides.ts describes ${id}, which the catalog does not have`);
}
for (const slug of Object.keys(PATTERN_GUIDES)) {
  if (!ids.has(`recipes/${slug}`))
    problems.push(
      `composition-guides.ts describes recipes/${slug}, which the catalog does not have`
    );
}
const allIds = [...entries, ...starterEntries].map(e => e.id);
const allFolders = [...entries, ...starterEntries].map(e => e.folder);
for (const [label, list] of [
  ['id', allIds],
  ['folder', allFolders],
]) {
  const dupes = list.filter((v, i) => list.indexOf(v) !== i);
  if (dupes.length)
    problems.push(`two compositions share the ${label} ${[...new Set(dupes)].join(', ')}`);
}

if (problems.length) {
  console.error(
    `Recipes compositions are not consistent with their pages:\n  - ${problems.join('\n  - ')}`
  );
  process.exit(1);
}

const makeBody =
  () => `// Generated by scripts/generate-compositions.mjs from the Recipes catalog and the source each page
// shows — do not hand-edit. Components and packages are read off the source; the build fails when a
// page, its preview and its copyable source disagree.

export type CompositionKind = 'blocks' | 'layouts' | 'patterns';

export type CompositionBackend = 'ng-primitives' | 'quartz';

export interface BackendBlocker {
  readonly component?: string;
  readonly composition?: string;
  readonly reason: string;
}

export interface CompositionManifestEntry {
  /** Stable catalog id, e.g. \`blocks/hero\`. */
  readonly id: string;
  readonly kind: CompositionKind;
  readonly slug: string;
  /** The listing group (block category, layout category); null for patterns. */
  readonly group: string | null;
  /** The page on recipes.voltui.dev: live preview, source in both modes, install commands. */
  readonly url: string;
  /** Folder name under src/app/<kind>/ in Volt UI Recipes; the copy keeps the same file names. */
  readonly folder: string;
  /** Files to copy together, main file first. */
  readonly files: readonly string[];
  /** CLI component folders the source imports (\`volt add …\`), in order of first use. */
  readonly components: readonly string[];
  /** npm packages besides Angular, rxjs and Volt UI that the source imports. */
  readonly packages: readonly string[];
  /** The Volt classes the catalog names as building blocks. */
  readonly atoms: readonly string[];
  /** Headless backends the complete closure is verified with (see cli/lib/backend-support.js). */
  readonly backends: readonly CompositionBackend[];
  /** Per unsupported backend, what blocks it: a component (and why) or a nested composition. */
  readonly unsupported: Partial<Record<CompositionBackend, readonly BackendBlocker[]>>;
  /** Every component family the entry needs, nested compositions included. */
  readonly componentClosure: readonly string[];
}

export const COMPOSITIONS: readonly CompositionManifestEntry[] = ${JSON.stringify(entries, null, 2)};

export interface StarterManifestEntry {
  /** Stable id, e.g. \`starters/admin\`. */
  readonly id: string;
  readonly kind: 'starters';
  readonly slug: string;
  readonly group: null;
  readonly url: string;
  /** Folder name under src/app/starters/ in Volt UI Recipes, and beside the compositions in a copy. */
  readonly folder: string;
  readonly files: readonly string[];
  /** Catalog ids of the compositions the starter imports, read off its source. */
  readonly compositions: readonly string[];
  /** Components the starter's own files import (the compositions add theirs). */
  readonly components: readonly string[];
  readonly packages: readonly string[];
  readonly backends: readonly CompositionBackend[];
  readonly unsupported: Partial<Record<CompositionBackend, readonly BackendBlocker[]>>;
  readonly componentClosure: readonly string[];
}

export const STARTERS: readonly StarterManifestEntry[] = ${JSON.stringify(starterEntries, null, 2)};
`;

// ---- The registry the CLI ships (cli/composition-registry.json) ------------------------------------
const hash = text => createHash('sha256').update(text.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
const rootPackage = JSON.parse(read(join(ROOT, 'package.json')));
const rootDeps = { ...rootPackage.devDependencies, ...rootPackage.dependencies };
const sourceDir = e => `${e.kind === 'patterns' ? 'patterns' : e.kind}/${e.folder}`;
const compareVersions = (a, b) => {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  return 0;
};
const PACKAGE_IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@voltui\/components['"]/g;
const exportCapabilities = RELEASE_CAPABILITIES.filter(
  c => c.package === '@voltui/components' && c.probe.kind === 'package-exports'
);
/** The oldest @voltui/components a package-mode copy of these sources needs. */
function minimumComponents(id, sources) {
  const names = new Set(
    sources.flatMap(source =>
      [...source.matchAll(PACKAGE_IMPORT)].flatMap(m =>
        m[1]
          .split(',')
          .map(part =>
            part
              .replace(/^\s*type\s+/, '')
              .split(/\s+as\s+/)[0]
              .trim()
          )
          .filter(Boolean)
      )
    )
  );
  let min = '1.0.0';
  const needs = [];
  for (const capability of exportCapabilities) {
    if (capability.probe.names.some(name => names.has(name))) needs.push(capability);
  }
  for (const exception of PUBLISHED_COMPOSITION_EXCEPTIONS.filter(
    e => e.id === id && e.mode === 'package'
  )) {
    const capability = RELEASE_CAPABILITIES.find(c => c.id === exception.capability);
    if (capability) needs.push(capability);
  }
  for (const capability of needs)
    if (compareVersions(capability.since, min) > 0) min = capability.since;
  return { version: min, capabilities: [...new Set(needs.map(c => c.id))].sort() };
}
/** Volt names a package-mode source imports (`import { … } from '@voltui/components'`). */
const importedVoltNames = sources => [
  ...new Set(
    sources.flatMap(source =>
      [...source.matchAll(PACKAGE_IMPORT)].flatMap(m =>
        m[1]
          .split(',')
          .map(part =>
            part
              .replace(/^\s*type\s+/, '')
              .split(/\s+as\s+/)[0]
              .trim()
          )
          .filter(Boolean)
      )
    )
  ),
];
const quartzNames = new Set([
  ...backendSupport.quartzEntry.values,
  ...backendSupport.quartzEntry.types,
]);
const byIdForBackends = new Map([...entries, ...starterEntries].map(e => [e.id, e]));
/**
 * Backend support of one entry, from its complete closure: its own components, every nested
 * composition's, and every name its files import. Never declared by hand.
 */
function backendsOf(e, sources) {
  const closure = new Set(e.components);
  const nestedBlockers = [];
  for (const id of e.compositions ?? []) {
    const nested = byIdForBackends.get(id);
    nested.components.forEach(c => closure.add(c));
  }
  const names = [...closure].sort();
  const backends = [];
  const unsupported = {};
  for (const backend of BACKENDS) {
    const { supported, unsupported: blocked } = supportFor(backendSupport.families, names, backend);
    const blockedFamilies = new Set(blocked.map(b => b.component));
    // A name the backend's entry point lacks blocks it too — unless its family is already listed.
    const missingNames =
      backend === 'quartz'
        ? importedVoltNames(sources).filter(
            n => !quartzNames.has(n) && !blockedFamilies.has(VOLT_NAMES.exportOwners[n])
          )
        : [];
    // An input the Quartz implementation does not carry over, bound in the source, blocks it too.
    const omitted =
      backend === 'quartz'
        ? [
            ...new Map(
              sources
                .flatMap(source => omittedInputBindings(source, backendSupport.exceptions))
                .map(b => [`${b.selector}.${b.input}`, b])
            ).values(),
          ]
        : [];
    for (const id of e.compositions ?? []) {
      const nested = byIdForBackends.get(id);
      const nestedSupport = supportFor(backendSupport.families, nested.components, backend);
      if (!nestedSupport.supported) nestedBlockers.push({ backend, composition: id });
    }
    if (supported && !missingNames.length && !omitted.length) {
      backends.push(backend);
    } else {
      unsupported[backend] = [
        ...omitted.map(b => ({
          component: b.family,
          reason: `binds "${b.input}" on ${b.selector}, which the Quartz implementation does not carry over`,
        })),
        ...blocked.map(b => ({ component: b.component, reason: b.reason })),
        ...missingNames.map(n => ({
          component: VOLT_NAMES.exportOwners[n] ?? n,
          reason: `${n} is not exported by ${backend === 'quartz' ? '@voltui/components/quartz' : '@voltui/components'}`,
        })),
        ...nestedBlockers
          .filter(b => b.backend === backend)
          .map(b => ({
            composition: b.composition,
            reason: 'a nested composition does not support this backend',
          })),
      ];
    }
  }
  return { backends, unsupported, closure: names };
}

const registryEntries = [...entries, ...starterEntries].map(e => {
  const dir = join(APP, sourceDir(e));
  const sources = e.files.map(f => toConsumerSource(read(join(dir, f))));
  const slug = e.id.split('/').pop();
  const guide =
    e.kind === 'patterns'
      ? PATTERN_GUIDES[slug]
      : e.kind === 'starters'
        ? STARTER_GUIDES[slug]
        : null;
  return {
    id: e.id,
    kind: e.kind,
    slug: e.slug,
    folder: e.folder,
    group: e.group,
    name:
      e.kind === 'starters' && guide
        ? guide.name
        : slug.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()),
    description: (e.kind === 'starters' ? guide?.purpose : compositionPurpose(e.id)) ?? '',
    url: e.url,
    source: sourceDir(e),
    files: e.files.map((f, i) => ({ path: f, sha256: hash(sources[i]) })),
    compositions: e.compositions ?? [],
    components: e.components,
    packages: e.packages,
    requires: { '@voltui/components': minimumComponents(e.id, sources) },
    // Package mode with Quartz imports @voltui/components/quartz, whose application families first
    // ship with `components.quartz-application`, and Progress, Slider, Textarea, Navigation Menu and
    // Combobox with `components.quartz-composition-coverage`.
    ...(() => {
      const base = minimumComponents(e.id, sources);
      const closure = backendsOf(e, sources).closure;
      const capability = id => RELEASE_CAPABILITIES.find(c => c.id === id);
      const coverage = capability('components.quartz-composition-coverage');
      const needed = [
        capability('components.quartz-application'),
        ...(coverage.components.some(name => closure.includes(name)) ? [coverage] : []),
      ];
      const version = needed
        .map(c => c.since)
        .reduce((a, b) => (compareVersions(a, b) >= 0 ? a : b), base.version);
      return {
        requiresByBackend: {
          quartz: {
            '@voltui/components': {
              version,
              capabilities: [...new Set([...base.capabilities, ...needed.map(c => c.id)])].sort(),
            },
          },
        },
      };
    })(),
    modes: ['package', 'copy'],
    // Derived from the complete closure (components, nested compositions, imported names) and the
    // canonical classification in cli/lib/backend-support.js.
    ...(() => {
      const { backends, unsupported, closure } = backendsOf(e, sources);
      return {
        backends,
        ...(Object.keys(unsupported).length ? { unsupported } : {}),
        componentClosure: closure,
      };
    })(),
    ...(guide && 'connect' in guide
      ? {
          applicationOwned: {
            state: guide.consumerState,
            connect: guide.connect,
            loadingAndErrors: guide.loadingAndErrors,
          },
        }
      : {}),
  };
});
// The same backend facts, for the MCP server and the sites (compositions.generated.ts).
for (const r of registryEntries) {
  const target = byIdForBackends.get(r.id);
  target.backends = r.backends;
  target.unsupported = r.unsupported ?? {};
  target.componentClosure = r.componentClosure;
}

const registryPackages = Object.fromEntries(
  [...new Set(registryEntries.flatMap(e => e.packages))].sort().map(name => {
    if (!rootDeps[name])
      problems.push(`compositions import ${name}, which the workspace does not declare`);
    return [name, { range: rootDeps[name] ?? null }];
  })
);
const registry = `${JSON.stringify(
  {
    schemaVersion: 1,
    generatedBy: 'scripts/generate-compositions.mjs — do not edit',
    packages: registryPackages,
    compositions: registryEntries,
  },
  null,
  2
)}\n`;

if (problems.length) {
  console.error(`The composition registry is not consistent:\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}

const prettier = await import('prettier');
const formatted = await prettier.format(makeBody(), {
  ...(await prettier.resolveConfig(OUT)),
  filepath: OUT,
});
const formattedRegistry = await prettier.format(registry, {
  ...(await prettier.resolveConfig(REGISTRY_OUT)),
  filepath: REGISTRY_OUT,
});

const summary = `${entries.length} compositions, ${starterEntries.length} starters`;
if (CHECK) {
  const stale = [
    [OUT, formatted],
    [REGISTRY_OUT, formattedRegistry],
  ].filter(([file, text]) => (existsSync(file) ? read(file) : '') !== text);
  if (stale.length) {
    console.error(`${stale.map(([file]) => file.slice(ROOT.length + 1)).join(' and ')} stale.`);
    process.exit(1);
  }
  console.log(`compositions.generated.ts and composition-registry.json are current (${summary}).`);
} else {
  writeFileSync(OUT, formatted);
  writeFileSync(REGISTRY_OUT, formattedRegistry);
  console.log(
    `Wrote ${OUT.slice(ROOT.length + 1)} and ${REGISTRY_OUT.slice(ROOT.length + 1)} (${summary}).`
  );
}
