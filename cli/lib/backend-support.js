// The canonical backend capability model: which component families work with which headless engine.
//
// One function reads the library source and answers it; everything else is generated from its answer
// (the CLI manifest's `backends`, the composition registry, Recipes' install panel, the MCP server and
// the docs table). Nothing here is typed by hand except `contract-exceptions.json`, which records — with
// a reason — every public name or input a Quartz implementation deliberately does not carry over.
//
// A family is classified by what its code actually imports, transitively (its own files, the lib-root
// helpers they import, and the other families they import), never by its name:
//
//   shared               no headless engine anywhere in its closure; one source serves both entry points
//                        (packages/volt/src/quartz-api.ts re-exports it from lib/components|layouts)
//   separate             lib/quartz/<name>/ implements it for Quartz and quartz-api.ts exports it
//   unverified           lib/quartz/<name>/ exists but quartz-api.ts does not export it (not public)
//   ng-primitives-only   it (or something it imports) needs ng-primitives and there is no Quartz version
//
// `assertBackendSupport` fails — and with it `pnpm manifest`, `pnpm generate:compositions` and their
// `--check` modes — when the entry points and the classification disagree:
//   - quartz-api.ts exports a family that is not engine-free from lib/components|layouts (it would put
//     ng-primitives in the Quartz bundle), or exports a family that does not exist;
//   - a lib/quartz file imports ng-primitives, or reaches it through a helper or another family;
//   - an engine-free family is not exported from quartz-api.ts (package mode could not import it);
//   - a Quartz family's exports differ from the ng-primitives family's beyond the recorded exceptions,
//     or an exception no longer describes a real difference.

const fs = require('fs');
const path = require('path');
const { SHARED_LIB_FILES } = require('./shared-files');

const ENGINE_PACKAGES = {
  'ng-primitives': /^ng-primitives(?:\/|$)/,
  quartz: /^@quartz-headless\//,
};

const STATUSES = ['shared', 'separate', 'unverified', 'ng-primitives-only'];
const QUARTZ_SUPPORTED = new Set(['shared', 'separate']);

const tsFiles = dir =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts') && !f.endsWith('.test.ts'))
        .sort()
    : [];

const specifiers = source =>
  [
    ...source.matchAll(
      /(?:^|\n)\s*(?:import|export)\b[^;'"]*?\bfrom\s*(['"])([^'"]+)\1|(?:^|\n)\s*import\s*(['"])([^'"]+)\3/g
    ),
  ].map(m => m[2] ?? m[4]);

/** Resolves a relative specifier to a `.ts` file (or a folder's `index.ts`). */
function resolveTs(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  for (const candidate of [`${base}.ts`, path.join(base, 'index.ts')]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Names a barrel exports: `{ values, types }`. Follows `export *` and `export { … } from`, and reads
 * declarations (`export class`, `export const`, `export type`, …) in the files it reaches.
 */
function exportedNames(file, seen = new Set()) {
  const values = new Set();
  const types = new Set();
  if (seen.has(file)) return { values, types };
  seen.add(file);
  const source = fs
    .readFileSync(file, 'utf-8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  for (const m of source.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    if (!m[1].startsWith('.')) continue;
    const target = resolveTs(file, m[1]);
    if (!target) continue;
    const nested = exportedNames(target, seen);
    nested.values.forEach(v => values.add(v));
    nested.types.forEach(t => types.add(t));
  }
  for (const m of source.matchAll(/export\s+(type\s+)?\{([^}]*)\}(?:\s*from\s*['"][^'"]+['"])?/g)) {
    for (const raw of m[2]
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)) {
      const typeOnly = !!m[1] || raw.startsWith('type ');
      const name = raw
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)
        .pop()
        .trim();
      (typeOnly ? types : values).add(name);
    }
  }
  for (const m of source.matchAll(
    /export\s+(?:declare\s+)?(?:abstract\s+)?(class|const|let|function|enum|type|interface)\s+([A-Za-z_$][\w$]*)/g
  )) {
    (m[1] === 'type' || m[1] === 'interface' ? types : values).add(m[2]);
  }
  return { values, types };
}

/** `{ own: Set<family>, shared: Set<family>, unknown: string[] }` from quartz-api.ts. */
function quartzEntryFamilies(volt) {
  const file = path.join(volt, 'src/quartz-api.ts');
  const source = fs.readFileSync(file, 'utf-8');
  const own = new Set();
  const shared = new Set();
  const unknown = [];
  for (const m of source.matchAll(/export\s+\*\s+from\s+['"]\.\/lib\/([^'"]+)['"]/g)) {
    const [kind, name] = m[1].split('/');
    if (kind === 'quartz') own.add(name);
    else if (kind === 'components' || kind === 'layouts') shared.add(name);
    else unknown.push(m[1]);
  }
  for (const m of source.matchAll(/export\s+(?:type\s+)?\{[^}]*\}\s*from\s*['"]([^'"]+)['"]/g)) {
    unknown.push(m[1]);
  }
  return { own, shared, unknown };
}

/**
 * Classifies every family under packages/volt/src/lib/{components,layouts}.
 *
 * Returns `{ families, quartzEntry, problems }`. `families[name]`:
 *   { category, status, reason, engineImports: string[], quartz: null | { source: 'shared' | 'own',
 *     files: string[] (relative to lib/), dependencies: string[] } }
 */
function classifyBackends(repoRoot) {
  const volt = path.join(repoRoot, 'packages/volt');
  const lib = path.join(volt, 'src/lib');
  const problems = [];
  const exceptions = readExceptions(lib);

  const families = {};
  for (const category of ['components', 'layouts']) {
    for (const entry of fs.readdirSync(path.join(lib, category), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const files = tsFiles(path.join(lib, category, entry.name));
      if (!files.length) continue;
      families[entry.name] = {
        category,
        files: files.map(f => path.posix.join(category, entry.name, f)),
      };
    }
  }
  const familyOfFile = file => {
    const rel = path.relative(lib, file).split(path.sep);
    if ((rel[0] === 'components' || rel[0] === 'layouts' || rel[0] === 'quartz') && rel.length > 2)
      return { kind: rel[0], name: rel[1] };
    return null;
  };

  /**
   * Engine packages reachable from a set of files, and the other families they reach:
   * `{ engines: Map<engine, string[]>, families: Set<name>, files: Set<abs> }`.
   */
  const reach = (startFiles, owner) => {
    const engines = new Map();
    const reached = new Set();
    const files = new Set();
    const visit = file => {
      if (files.has(file)) return;
      files.add(file);
      const rel = path.relative(lib, file);
      for (const spec of specifiers(fs.readFileSync(file, 'utf-8'))) {
        if (!spec.startsWith('.')) {
          for (const [engine, re] of Object.entries(ENGINE_PACKAGES)) {
            if (re.test(spec))
              engines.set(engine, [...(engines.get(engine) ?? []), `${rel} → ${spec}`]);
          }
          continue;
        }
        const target = resolveTs(file, spec);
        if (!target) continue;
        const fam = familyOfFile(target);
        if (fam && fam.name !== owner) reached.add(`${fam.kind}/${fam.name}`);
        visit(target);
      }
    };
    startFiles.forEach(visit);
    return { engines, families: reached, files };
  };

  const entry = quartzEntryFamilies(volt);
  for (const unknown of entry.unknown) {
    problems.push(
      `quartz-api.ts: "${unknown}" — the Quartz entry re-exports whole families only (export * from './lib/<quartz|components|layouts>/<name>')`
    );
  }

  // Engine-free closure of every default implementation.
  const defaultReach = {};
  for (const [name, fam] of Object.entries(families)) {
    defaultReach[name] = reach(
      fam.files.map(f => path.join(lib, f)),
      name
    );
  }

  for (const [name, fam] of Object.entries(families)) {
    const quartzDir = path.join(lib, 'quartz', name);
    const ownFiles = tsFiles(quartzDir);
    const ngp = defaultReach[name].engines.get('ng-primitives') ?? [];
    fam.engineImports = ngp;

    if (ownFiles.length) {
      const r = reach(
        ownFiles.map(f => path.join(quartzDir, f)),
        name
      );
      const leaked = r.engines.get('ng-primitives') ?? [];
      if (leaked.length) {
        problems.push(
          `lib/quartz/${name} reaches ng-primitives: ${leaked.join('; ')}. The Quartz entry must never load it.`
        );
      }
      const deps = new Set();
      const sharedFiles = [];
      for (const target of r.families) {
        const [kind, dep] = target.split('/');
        if (dep === name) continue;
        deps.add(dep);
      }
      // Files of the same family's default implementation the Quartz one imports (Toggle's variants).
      for (const file of r.files) {
        const rel = path.relative(lib, file).split(path.sep).join('/');
        const fam2 = familyOfFile(file);
        if (fam2 && fam2.name === name && fam2.kind !== 'quartz') sharedFiles.push(rel);
      }
      fam.quartz = {
        source: 'own',
        files: [...ownFiles.map(f => `quartz/${name}/${f}`), ...sharedFiles.sort()],
        dependencies: [...deps].sort(),
      };
      fam.status = entry.own.has(name) ? 'separate' : 'unverified';
      fam.reason = entry.own.has(name)
        ? 'Quartz implementation in lib/quartz/' + name
        : `lib/quartz/${name} exists but is not exported from quartz-api.ts`;
    } else if (!ngp.length) {
      fam.status = 'shared';
      fam.reason = 'no headless engine in its closure';
      fam.quartz = {
        source: 'shared',
        files: [...fam.files],
        dependencies: [...defaultReach[name].families]
          .map(t => t.split('/')[1])
          .filter(dep => dep !== name)
          .sort(),
      };
      if (!entry.shared.has(name)) {
        problems.push(
          `"${name}" has no headless engine in its closure, so it is backend-neutral: export it from quartz-api.ts (export * from './lib/${fam.category}/${name}') so a Quartz application can import it.`
        );
      }
    } else {
      fam.status = 'ng-primitives-only';
      fam.quartz = null;
      const viaFamilies = [...defaultReach[name].families]
        .map(t => t.split('/')[1])
        .filter(
          dep => dep !== name && (defaultReach[dep]?.engines.get('ng-primitives') ?? []).length
        );
      fam.reason = viaFamilies.length
        ? `needs ng-primitives through ${viaFamilies.join(', ')}`
        : `imports ${[...new Set(ngp.map(i => i.split(' → ')[1]))].join(', ')}`;
    }
  }

  for (const name of entry.own) {
    if (!families[name])
      problems.push(
        `quartz-api.ts exports lib/quartz/${name}, which has no ng-primitives counterpart`
      );
  }
  for (const name of entry.shared) {
    if (!families[name]) problems.push(`quartz-api.ts exports lib/*/${name}, which does not exist`);
    else if (families[name].status !== 'shared') {
      problems.push(
        `quartz-api.ts re-exports "${name}" from lib/${families[name].category}, but it reaches ng-primitives (${families[name].engineImports.join('; ') || families[name].reason}). Give it a Quartz implementation in lib/quartz/${name} instead.`
      );
    }
  }

  // A family is only Quartz-capable when every family its Quartz files reach is too.
  let changed = true;
  while (changed) {
    changed = false;
    for (const [name, fam] of Object.entries(families)) {
      if (!QUARTZ_SUPPORTED.has(fam.status)) continue;
      const blocked = fam.quartz.dependencies.filter(
        dep => !QUARTZ_SUPPORTED.has(families[dep]?.status)
      );
      if (blocked.length) {
        problems.push(
          `"${name}" (${fam.status}) depends on ${blocked.join(', ')}, which has no Quartz implementation`
        );
        fam.status = 'ng-primitives-only';
        fam.reason = `needs ${blocked.join(', ')}`;
        changed = true;
      }
    }
  }

  // Public surface: a Quartz family exports what the default family exports, modulo the exceptions.
  for (const [name, fam] of Object.entries(families)) {
    if (fam.status !== 'separate') continue;
    const def = exportedNames(path.join(lib, fam.category, name, 'index.ts'));
    const qz = exportedNames(path.join(lib, 'quartz', name, 'index.ts'));
    const exception = exceptions[name] ?? {};
    const omitted = new Set(exception.omittedExports ?? []);
    const added = new Set(exception.addedExports ?? []);
    const all = s => new Set([...s.values, ...s.types]);
    const d = all(def);
    const q = all(qz);
    const missing = [...d].filter(n => !q.has(n) && !omitted.has(n));
    const extra = [...q].filter(n => !d.has(n) && !added.has(n));
    if (missing.length)
      problems.push(
        `lib/quartz/${name} does not export ${missing.join(', ')} (exported by lib/${fam.category}/${name}). Implement it or record it in lib/quartz/contract-exceptions.json with a reason.`
      );
    if (extra.length)
      problems.push(
        `lib/quartz/${name} exports ${extra.join(', ')}, which lib/${fam.category}/${name} does not. Record it in contract-exceptions.json or remove it.`
      );
    for (const n of omitted)
      if (q.has(n) || !d.has(n))
        problems.push(
          `contract-exceptions.json: ${name}.omittedExports lists ${n}, which is not an omitted export`
        );
    for (const n of added)
      if (d.has(n) || !q.has(n))
        problems.push(
          `contract-exceptions.json: ${name}.addedExports lists ${n}, which is not an added export`
        );
  }
  for (const name of Object.keys(exceptions)) {
    if (families[name]?.status !== 'separate')
      problems.push(
        `contract-exceptions.json describes "${name}", which has no published Quartz implementation`
      );
  }

  // Every recorded difference is audited: a reason, and a classification per kind of difference.
  for (const [name, exception] of Object.entries(exceptions)) {
    if (typeof exception.reason !== 'string' || !exception.reason.trim())
      problems.push(`contract-exceptions.json: ${name} has no reason`);
    const classification = exception.classification ?? {};
    for (const field of EXCEPTION_FIELDS)
      if (exception[field] && !(field in classification))
        problems.push(
          `contract-exceptions.json: ${name}.${field} is not classified (classification.${field}: ${EXCEPTION_CLASSES.join(' | ')})`
        );
    for (const [field, value] of Object.entries(classification)) {
      if (field !== 'behaviour' && !exception[field])
        problems.push(
          `contract-exceptions.json: ${name}.classification.${field} classifies a difference the entry does not list`
        );
      if (!EXCEPTION_CLASSES.includes(value))
        problems.push(
          `contract-exceptions.json: ${name}.classification.${field} is "${value}", not one of ${EXCEPTION_CLASSES.join(', ')}`
        );
    }
  }

  // Inputs a Quartz implementation does not carry over: real in the default source, absent in Quartz's.
  const declaresInput = (files, input) =>
    files.some(file =>
      new RegExp(`\\breadonly\\s+${input}\\s*=\\s*(?:input|model)\\b`).test(
        fs.readFileSync(file, 'utf-8')
      )
    );
  for (const [name, exception] of Object.entries(exceptions)) {
    const fam = families[name];
    if (!fam || fam.status !== 'separate') continue;
    const defaultFiles = fam.files.map(f => path.join(lib, f));
    const quartzFiles = tsFiles(path.join(lib, 'quartz', name)).map(f =>
      path.join(lib, 'quartz', name, f)
    );
    // The class with that selector: `selector: 'volt-select'` or `selector: '[voltTooltip]'`.
    const declaring = (files, selector) =>
      files.filter(file =>
        new RegExp(`selector:\\s*['"](?:[^'"]*[\\s,\\[])?${selector}[\\]\\s,'"]`).test(
          fs.readFileSync(file, 'utf-8')
        )
      );
    for (const [selector, inputs] of Object.entries(exception.omittedInputs ?? {})) {
      const defaultOwner = declaring(defaultFiles, selector);
      const quartzOwner = declaring(quartzFiles, selector);
      if (!defaultOwner.length || !quartzOwner.length) {
        problems.push(
          `contract-exceptions.json: ${name}.omittedInputs names "${selector}", which is not a selector of both implementations`
        );
        continue;
      }
      for (const input of inputs) {
        if (!declaresInput(defaultOwner, input))
          problems.push(
            `contract-exceptions.json: ${name}.omittedInputs["${selector}"] lists "${input}", which lib/${fam.category}/${name} does not declare`
          );
        if (declaresInput(quartzOwner, input))
          problems.push(
            `contract-exceptions.json: ${name}.omittedInputs["${selector}"] lists "${input}", which lib/quartz/${name} does declare`
          );
      }
    }
  }

  const quartzEntry = { values: new Set(), types: new Set() };
  const apiNames = exportedNames(path.join(volt, 'src/quartz-api.ts'));
  apiNames.values.forEach(v => quartzEntry.values.add(v));
  apiNames.types.forEach(t => quartzEntry.types.add(t));

  return { families, quartzEntry, exceptions, problems };
}

/** The kinds of difference an entry of contract-exceptions.json can list. */
const EXCEPTION_FIELDS = [
  'omittedExports',
  'addedExports',
  'omittedInputs',
  'addedInputs',
  'omittedOutputs',
  'addedOutputs',
  'retypedInputs',
];
/** What an audited difference is (Plan 18, workstream E). */
const EXCEPTION_CLASSES = [
  'intentional',
  'upstream-limitation',
  'missing-adapter',
  'volt-defect',
  'obsolete',
];

function readExceptions(lib) {
  const file = path.join(lib, 'quartz', 'contract-exceptions.json');
  if (!fs.existsSync(file)) return {};
  const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
  delete data.$comment;
  return data;
}

/**
 * `{ family, selector, input }` triples a source binds that a Quartz implementation does not carry over
 * (`contract-exceptions.json` → `omittedInputs`). Reads the opening tags of inline templates: an
 * element selector (`volt-select`) matches the tag name, an attribute selector (`voltTooltip`) any
 * attribute of the tag; `[x]`, `x=`, `[(x)]` and a bare `x` count as binding input `x`.
 */
function omittedInputBindings(source, exceptions) {
  const rules = Object.entries(exceptions).flatMap(([family, e]) =>
    Object.entries(e.omittedInputs ?? {}).map(([selector, inputs]) => [family, selector, inputs])
  );
  if (!rules.length) return [];
  const found = [];
  const tags = [];
  for (let i = source.indexOf('<'); i !== -1; i = source.indexOf('<', i + 1)) {
    if (!/[a-zA-Z]/.test(source[i + 1] ?? '')) continue;
    let quote = null;
    let j = i + 1;
    for (; j < source.length; j++) {
      const c = source[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === '>') break;
    }
    tags.push(source.slice(i + 1, j));
  }
  for (const tag of tags) {
    const tagName = tag.match(/^[a-zA-Z][\w-]*/)[0];
    const attrs = [
      ...tag.slice(tagName.length).matchAll(/(?:^|\s)\[?\(?([a-zA-Z][\w.-]*)\)?\]?(?=\s*=|\s|$)/g),
    ].map(m => m[1]);
    for (const [family, selector, inputs] of rules) {
      const matches = selector.startsWith('volt-')
        ? tagName === selector
        : attrs.includes(selector);
      if (!matches) continue;
      for (const input of inputs)
        if (attrs.includes(input)) found.push({ family, selector, input });
    }
  }
  return found;
}

/** Throws with every problem `classifyBackends` found. */
function assertBackendSupport(result) {
  if (result.problems.length) {
    const error = new Error(
      `Backend support is inconsistent with the library source:\n  - ${result.problems.join('\n  - ')}`
    );
    error.problems = result.problems;
    throw error;
  }
  return result;
}

/** `{ supported, unsupported: [{ component, status, reason }] }` for a set of families and a backend. */
function supportFor(families, names, backend) {
  if (backend === 'ng-primitives') return { supported: true, unsupported: [] };
  const unsupported = names
    .filter(name => !QUARTZ_SUPPORTED.has(families[name]?.status))
    .map(name => ({
      component: name,
      status: families[name]?.status ?? 'unknown',
      reason: families[name]?.reason ?? 'not a Volt UI component',
    }));
  return { supported: unsupported.length === 0, unsupported };
}

module.exports = {
  ENGINE_PACKAGES,
  STATUSES,
  QUARTZ_SUPPORTED,
  classifyBackends,
  assertBackendSupport,
  exportedNames,
  supportFor,
  omittedInputBindings,
  SHARED_LIB_FILES,
};
