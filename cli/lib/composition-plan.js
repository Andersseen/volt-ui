// One plan for a whole `volt composition add` / `volt starter add`: resolve → classify → plan →
// validate, before anything is written, then written by the same journal-based `applyPlan` as
// `volt add`.
//
// Destinations
//   root   --path: the folder that receives one sub-folder per composition (`<root>/<folder>/`).
//          Default: src/app of the package the command runs in.
//   ui     --ui: the copied components (copy mode). Default: <package>/src/app/ui.
// Both must resolve, symlinks included, inside the same consumer package; nothing is guessed across
// workspace packages.
//
// Composition files: missing → create, identical → reuse, different → conflict (or replace with
// --force). Components (copy mode) go through `planAdd` with `onDiffering: 'preserve'`: a component
// the consumer customised is never replaced; it is kept, and the exports the composition imports
// from it are checked. An incomplete copy (files missing next to edited ones) stops the plan.

const fs = require('fs');
const path = require('path');
const core = require('./core');
const { planAdd, PlanError, inspectTarget } = require('./add-plan');
const { findPackageDir, describeProject } = require('./project');
const {
  requiredDependencies,
  assessDependencies,
  manualInstall,
  installInvocation,
  displayInvocation,
  specOf,
  installedVersion,
} = require('./dependencies');
const registry = require('./composition-registry');
const records = require('./composition-provenance');
const provenance = require('./provenance');

const COMPONENTS_PACKAGE = '@voltui/components';

function toPosix(value) {
  return value.split(path.sep).join('/');
}

/** Real path of `target`, or of its nearest existing ancestor joined with the missing rest. */
function realish(target) {
  let current = path.resolve(target);
  const rest = [];
  for (;;) {
    try {
      return path.join(fs.realpathSync(current), ...rest);
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return path.resolve(target);
      rest.unshift(path.basename(current));
      current = parent;
    }
  }
}

const inside = (parent, child) => child === parent || child.startsWith(parent + path.sep);

function assertDirectoryOrMissing(dir, label) {
  let stat;
  try {
    stat = fs.lstatSync(dir);
  } catch {
    return;
  }
  if (!stat.isDirectory() && !stat.isSymbolicLink()) {
    throw new PlanError(`${label} ${dir} exists and is not a directory.`, 'NOT_A_DIRECTORY');
  }
}

/**
 * Checks that root (and ui) stay inside the package they were resolved for. Returns real paths.
 */
function checkDestinations({ root, ui, mode, project }) {
  if (!project.packageDir) {
    throw new PlanError(
      `No package.json found at or above ${root}. Run the command inside an Angular project, or pass --path to a folder in one.`,
      'NO_PACKAGE'
    );
  }
  if (project.voltRepository) {
    throw new PlanError(
      `${project.packageDir} is the Volt UI repository itself; compositions are installed into consumer projects.`,
      'VOLT_REPOSITORY'
    );
  }
  const realPackage = fs.realpathSync(project.packageDir);
  const realRoot = realish(root);
  assertDirectoryOrMissing(root, 'The composition folder');
  if (!inside(realPackage, realRoot)) {
    throw new PlanError(
      `The composition folder ${root} resolves to ${realRoot}, outside the package ${project.packageDir}.\n` +
        '   Choose a --path inside the application (symbolic links are followed).',
      'OUTSIDE_PACKAGE'
    );
  }
  const rootPackage = findPackageDir(root);
  if (rootPackage && fs.realpathSync(rootPackage) !== realPackage) {
    throw new PlanError(
      `--path ${root} belongs to ${rootPackage}, not to ${project.packageDir}. Run the command in that package.`,
      'OTHER_PACKAGE'
    );
  }
  let realUi = null;
  if (mode === 'copy') {
    realUi = realish(ui);
    assertDirectoryOrMissing(ui, 'The UI folder');
    const uiPackage = findPackageDir(ui);
    if (!inside(realPackage, realUi) || (uiPackage && fs.realpathSync(uiPackage) !== realPackage)) {
      throw new PlanError(
        `The UI folder ${ui} is not inside the package ${project.packageDir}, where the compositions go.\n` +
          '   Compositions and the components they import must belong to the same application: pass --ui to a folder in it.',
        'OUTSIDE_PACKAGE'
      );
    }
    if (realUi === realRoot) {
      throw new PlanError(
        '--path and --ui name the same folder. Compositions go in their own sub-folders next to the UI folder, e.g. --path=src/app --ui=src/app/ui.',
        'SAME_FOLDER'
      );
    }
  }
  return { realRoot, realUi };
}

/** Each composition folder must be a real directory inside the root (no symlink out of it). */
function checkFolder(root, realRoot, folder) {
  const dir = path.join(root, folder);
  let stat;
  try {
    stat = fs.lstatSync(dir);
  } catch {
    return;
  }
  if (stat.isSymbolicLink()) {
    const real = realish(dir);
    if (!inside(realRoot, real)) {
      throw new PlanError(
        `${dir} is a symbolic link to ${real}, outside ${root}. Nothing was written.`,
        'UNSAFE_PATH'
      );
    }
  } else if (!stat.isDirectory()) {
    throw new PlanError(
      `${dir} exists and is not a directory. Move it away first.`,
      'NOT_A_DIRECTORY'
    );
  }
}

/** Which headless backend the copied UI folder already uses. */
function uiBackend(ui) {
  if (!fs.existsSync(ui)) return null;
  let quartz = false;
  let ngp = false;
  const stack = [ui];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.name.endsWith('.ts')) {
        const text = fs.readFileSync(full, 'utf-8');
        if (/from\s+['"]@quartz-headless\//.test(text)) quartz = true;
        if (/from\s+['"]ng-primitives(\/|['"])/.test(text)) ngp = true;
      }
    }
  }
  return quartz ? 'quartz' : ngp ? 'ng-primitives' : null;
}

/**
 * How each component a copy-mode composition needs is present in the UI folder:
 *   missing      no file of it exists                         → copied
 *   identical    every file matches the CLI source            → reused
 *   restorable   some files missing, the rest identical       → the missing ones are copied
 *   customized   every file present, at least one edited      → preserved, exports checked
 *   incomplete   files missing next to edited ones            → the plan stops
 */
function classifyComponents(names, manifest, ui, base = core.DEFAULT_BASE) {
  const { componentsRoot } = core.resolveRegistryPaths();
  const result = {};
  for (const name of names) {
    let present = 0;
    let missing = 0;
    let edited = 0;
    const editedFiles = [];
    const missingFiles = [];
    for (const file of core.filesFor(manifest.components[name], base)) {
      const target = path.join(ui, name, path.basename(file));
      if (!fs.existsSync(target)) {
        missing++;
        missingFiles.push(path.basename(file));
        continue;
      }
      present++;
      const reference = core.transformContent(
        fs.readFileSync(path.join(componentsRoot, file), 'utf-8')
      );
      const local = fs.readFileSync(target, 'utf-8');
      if (local.replace(/\r\n/g, '\n') !== reference.replace(/\r\n/g, '\n')) {
        edited++;
        editedFiles.push(path.basename(file));
      }
    }
    const status =
      present === 0
        ? 'missing'
        : missing === 0
          ? edited === 0
            ? 'identical'
            : 'customized'
          : edited === 0
            ? 'restorable'
            : 'incomplete';
    result[name] = { status, editedFiles, missingFiles };
  }
  return result;
}

/** Names a copy-mode source imports from `<uiImport>/<component>`. */
function importsFromUi(source, uiImport) {
  const out = [];
  const re = /import\s+(type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
  for (const m of source.matchAll(re)) {
    if (!m[3].startsWith(`${uiImport}/`)) continue;
    const component = m[3].slice(uiImport.length + 1).split('/')[0];
    for (const part of m[2].split(',')) {
      const name = part
        .replace(/^\s*type\s+/, '')
        .split(/\s+as\s+/)[0]
        .trim();
      if (name) out.push({ component, name });
    }
  }
  return out;
}

/**
 * Whether the local component folder still exports `name`: declared with `export` in one of its
 * files, or listed in an `export { … }` whose `from './x'` (followed, a few levels deep) declares it.
 * A barrel that re-exports a name its module no longer exports does not count.
 */
function exportsName(ui, component, name) {
  const dir = path.join(ui, component);
  let files;
  try {
    files = fs.readdirSync(dir).filter(f => f.endsWith('.ts'));
  } catch {
    return false;
  }
  const declared = new RegExp(
    `\\bexport\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:class|const|let|function|interface|type|enum)\\s+${name}\\b`
  );
  const lists = /\bexport\s+(?:type\s+)?\{([^}]*)\}\s*(?:from\s*['"]([^'"]+)['"])?/g;
  const declares = (file, depth) => {
    if (depth > 3) return false;
    let text;
    try {
      text = fs.readFileSync(path.join(dir, file), 'utf-8');
    } catch {
      return false;
    }
    if (declared.test(text)) return true;
    for (const m of text.matchAll(lists)) {
      const names = m[1].split(',').map(part =>
        part
          .replace(/^\s*type\s+/, '')
          .split(/\s+as\s+/)
          .pop()
          .trim()
      );
      if (!names.includes(name)) continue;
      if (!m[2]) return true; // `export { X }` of a local declaration
      if (m[2].startsWith('./') && declares(`${m[2].slice(2)}.ts`, depth + 1)) return true;
    }
    return false;
  };
  return files.some(file => declares(file, 0));
}

/** `@voltui/components` range for package mode: the newest capability any requested entry needs. */
function componentsRequirement(entries, backend = core.DEFAULT_BASE) {
  let version = '1.0.0';
  const capabilities = new Set();
  for (const entry of entries) {
    const byBackend = entry.requiresByBackend && entry.requiresByBackend[backend];
    const need = (byBackend || entry.requires || {})[COMPONENTS_PACKAGE];
    if (!need) continue;
    need.capabilities.forEach(c => capabilities.add(c));
    const a = need.version.split('.').map(Number);
    const b = version.split('.').map(Number);
    if (a[0] > b[0] || (a[0] === b[0] && (a[1] > b[1] || (a[1] === b[1] && a[2] > b[2])))) {
      version = need.version;
    }
  }
  return { version, range: `^${version}`, capabilities: [...capabilities].sort() };
}

/**
 * Builds the plan. Throws PlanError for anything that makes the operation impossible; conflicts and
 * blockers are part of the plan, so --dry-run can report them.
 */
function planComposition({
  ids,
  root,
  ui,
  mode,
  manifest,
  project,
  force = false,
  track = false,
  backend = core.DEFAULT_BASE,
  cwd = process.cwd(),
}) {
  if (!registry.MODES.includes(mode)) {
    throw new PlanError(`Unknown mode "${mode}". Use --mode=package or --mode=copy.`, 'MODE');
  }
  if (!core.BASES.includes(backend)) {
    throw new PlanError(
      `Unknown backend "${backend}". Use --base=${core.BASES.join(' or --base=')}.`,
      'BACKEND'
    );
  }
  const reg = registry.loadRegistry();
  const requested = [...new Set(ids)];
  const entries = registry.resolveIds(requested);
  const { realRoot } = checkDestinations({ root, ui, mode, project });
  for (const entry of entries) {
    if (!entry.modes.includes(mode)) {
      throw new PlanError(`${entry.id} is not available in ${mode} mode.`, 'MODE');
    }
    checkFolder(root, realRoot, entry.folder);
  }
  // Refused before anything is planned or written: every entry's complete closure must be verified
  // with the backend (the registry derives this from cli/lib/backend-support.js).
  const unsupported = entries.filter(entry => !(entry.backends || []).includes(backend));
  if (unsupported.length) {
    const lines = unsupported.map(entry => {
      const blockers = ((entry.unsupported || {})[backend] || []).map(b =>
        b.component ? `${b.component} (${b.reason})` : `${b.composition} (${b.reason})`
      );
      return `${entry.id} does not support the ${backend} backend${blockers.length ? `: ${blockers.join('; ')}` : ''}.`;
    });
    const supporting = registry
      .filterCompositions({})
      .filter(e => (e.backends || []).includes(backend));
    const starters = supporting.filter(e => e.kind === 'starters').length;
    const supported = `${supporting.length - starters} compositions${starters ? ` and ${starters} starters` : ''}`;
    throw new PlanError(
      `${lines.join('\n   ')}\n   ${supported} support ${backend}: volt composition list --base=${backend}. Nothing was written.`,
      'BACKEND_UNSUPPORTED'
    );
  }

  const blockers = [];
  const notes = [];

  // Never mix engines silently: the copied UI folder (and volt.json) must use the requested backend.
  if (mode === 'copy') {
    let recorded = null;
    try {
      recorded = core.readConfig(project.configRoot);
    } catch (err) {
      throw new PlanError(err.message, 'CONFIG');
    }
    const existing = uiBackend(ui);
    const where = toPosix(path.relative(cwd, ui)) || '.';
    if (recorded && recorded.base && recorded.base !== backend) {
      blockers.push(
        `volt.json records the ${recorded.base} base, but these compositions were requested with ${backend}. ` +
          `Use --base=${recorded.base}, or install them with another --ui folder in a project that uses ${backend}.`
      );
    } else if (existing && existing !== backend) {
      blockers.push(
        `${where} holds components copied with the ${existing} base; the ${backend} components would be mixed with them. ` +
          `Use --base=${existing}, or a separate --ui folder for ${backend}.`
      );
    }
  }

  // ---- Composition files -------------------------------------------------------------------------
  const uiRelative = mode === 'copy' ? toPosix(path.relative(root, ui)) : null;
  const compositionFiles = [];
  for (const entry of entries) {
    const folderDir = path.join(root, entry.folder);
    const uiImport = mode === 'copy' ? registry.relativeImport(folderDir, ui) : null;
    for (const file of entry.files) {
      const content = registry.sourceFor(entry, file, mode, uiImport || '../ui', backend);
      const targetPath = path.join(folderDir, file.path);
      compositionFiles.push({
        kind: 'composition',
        composition: entry.id,
        owners: [entry.id],
        file: file.path,
        targetPath,
        content,
        uiImport,
        ...inspectTarget(targetPath, content, force),
      });
    }
  }

  // ---- Components (copy mode) --------------------------------------------------------------------
  let componentPlan = null;
  let classification = {};
  const neededComponents = [...new Set(entries.flatMap(entry => entry.components))];
  if (mode === 'copy' && neededComponents.length > 0) {
    const closure = [];
    for (const name of neededComponents) {
      if (!manifest.components[name]) {
        throw new PlanError(
          `The composition registry needs the component "${name}", which this CLI's component registry does not have. Reinstall @voltui/cli.`,
          'CORRUPT_REGISTRY'
        );
      }
      if (backend !== core.DEFAULT_BASE && !(manifest.components[name].backends || {})[backend]) {
        throw new PlanError(
          `The composition registry says ${backend} supports "${name}", but this CLI's component registry has no ${backend} implementation. Reinstall @voltui/cli.`,
          'CORRUPT_REGISTRY'
        );
      }
      for (const dep of core.collectDependencies(name, manifest, new Set(), backend))
        if (!closure.includes(dep)) closure.push(dep);
    }
    classification = classifyComponents(closure, manifest, ui, backend);
    for (const [name, info] of Object.entries(classification)) {
      if (info.status === 'incomplete') {
        blockers.push(
          `ui/${name} is an incomplete copy: ${info.missingFiles.join(', ')} missing next to edited ${info.editedFiles.join(', ')}.\n` +
            `     Restore it first (review: volt add ${name} --path=${toPosix(path.relative(cwd, ui)) || '.'} --dry-run), then add the composition again.`
        );
      }
    }
    // Exports the compositions import from a customised component must still exist.
    for (const file of compositionFiles) {
      for (const { component, name } of importsFromUi(file.content, file.uiImport)) {
        const info = classification[component];
        if (info && info.status === 'customized' && !exportsName(ui, component, name)) {
          blockers.push(
            `${file.composition} imports ${name} from your customised ${component}, which no longer exports it.\n` +
              `     Export ${name} again, or compare with the reference: volt diff ${component} --path=${toPosix(path.relative(cwd, ui)) || '.'}`
          );
        }
      }
    }
    try {
      componentPlan = planAdd({
        componentNames: neededComponents,
        targetDir: ui,
        manifest,
        base: backend,
        force: false,
        track,
        project,
        onDiffering: 'preserve',
      });
    } catch (err) {
      if (err instanceof PlanError) throw err;
      throw new PlanError(err.message, err.code || 'PLAN');
    }
    const customized = Object.entries(classification).filter(([, i]) => i.status === 'customized');
    if (customized.length) {
      notes.push(
        `Kept your customised ${customized.map(([n]) => n).join(', ')} as they are. The CLI checked that the names ` +
          'the compositions import are still exported; it cannot prove the behaviour is unchanged — build and test after adding.'
      );
    }
  }

  // ---- Dependencies ------------------------------------------------------------------------------
  const requirement = componentsRequirement(entries, backend);
  const runtime = {
    angular: (manifest.runtime && manifest.runtime.angular) || {},
    packages: {
      ...((manifest.runtime && manifest.runtime.packages) || {}),
      ...Object.fromEntries(
        Object.entries(reg.packages || {}).map(([name, meta]) => [
          name,
          { range: meta.range, tested: null },
        ])
      ),
      [COMPONENTS_PACKAGE]: {
        range: requirement.range,
        tested: null,
        angular: Object.keys((manifest.runtime && manifest.runtime.angular) || {}),
      },
    },
  };
  const sources = [
    ...compositionFiles.map(f => f.content),
    ...(componentPlan ? componentPlan.files.map(f => f.content) : []),
  ];
  const required = requiredDependencies({
    sources,
    manifest: { ...manifest, runtime },
    // A Quartz install needs the Quartz packages in package mode too: they are optional peers of
    // @voltui/components that its `/quartz` entry point imports.
    base: backend,
    defaultBase: core.DEFAULT_BASE,
  });
  const assessment = assessDependencies(project, required);
  if (mode === 'package') {
    const installed = project.packageDir
      ? installedVersion(project.packageDir, COMPONENTS_PACKAGE)
      : null;
    if (requirement.capabilities.length) {
      notes.push(
        `Package mode needs @voltui/components ${requirement.range} (${requirement.capabilities.join(', ')}).` +
          (installed ? ` Installed: ${installed.version}.` : '')
      );
    }
  }
  const missingInstall = manualInstall(project, assessment);
  const allSpecs = required.packages.map(specOf);
  const everything =
    project.packageDir && project.manager.name ? installInvocation(project, allSpecs) : null;

  // ---- Composition record ------------------------------------------------------------------------
  let current;
  try {
    current = records.readCompositionRecord(root);
  } catch (err) {
    throw new PlanError(err.message, 'PROVENANCE');
  }
  const recordPath = path.join(root, records.COMPOSITION_RECORD_FILE);
  let record = { action: 'none', path: recordPath, before: null, after: null };
  if (current.exists || track) {
    const versions = core.cliVersions(manifest);
    const tracked = entries.map(entry => ({
      id: entry.id,
      folder: entry.folder,
      mode,
      ui: uiRelative,
      backend,
      source: { cli: versions.cli, transform: registry.COMPOSITION_TRANSFORM_VERSION },
      files: Object.fromEntries(
        compositionFiles
          .filter(f => f.composition === entry.id && f.action !== 'conflict')
          .map(f => [f.file, provenance.hashContent(f.content)])
      ),
    }));
    let merged;
    try {
      merged = records.mergeRecord(current.exists ? current.record : null, tracked);
    } catch (err) {
      throw new PlanError(err.message, err.code || 'PROVENANCE');
    }
    const after = records.serializeRecord(merged);
    const before = current.exists ? current.text : null;
    record = {
      action: before === null ? 'create' : before === after ? 'unchanged' : 'update',
      path: recordPath,
      before,
      after,
    };
  }

  const files = [...(componentPlan ? componentPlan.files : []), ...compositionFiles];
  return {
    label: 'composition',
    mode,
    backend,
    root,
    ui: mode === 'copy' ? ui : null,
    requested,
    entries,
    compositionFiles,
    components: componentPlan ? componentPlan.components : [],
    classification,
    files,
    barrel: componentPlan ? componentPlan.barrel : { action: 'unchanged', path: null, added: [] },
    provenance: componentPlan ? componentPlan.provenance : { action: 'none' },
    records: [record],
    record,
    conflicts: files.filter(f => f.action === 'conflict'),
    blockers,
    notes,
    project,
    projectLabel: describeProject(project),
    required,
    assessment,
    componentsRequirement: requirement,
    installInvocation: missingInstall,
    installCommand: everything
      ? displayInvocation(missingInstall || everything, project.cwd)
      : `npm install ${allSpecs.join(' ')}`,
  };
}

module.exports = {
  planComposition,
  classifyComponents,
  importsFromUi,
  exportsName,
  componentsRequirement,
  checkDestinations,
  uiBackend,
};
