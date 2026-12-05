// `volt theme`: the theme CSS as consumer-owned files, so a copy-only application needs no
// `@voltui/components`.
//
// The registry is the package's own `src/themes` directory (copied into the tarball by
// prepare-package.js); there is no second, hand-written theme. A theme's files are whatever its
// entry file reaches through `@import`. The only transform removes the package's
// `@source '../fesm2022'`, which points at the compiled bundle a copy does not have.
//
// Writing, conflicts, rollback and provenance are the component ones (apply-plan.js,
// provenance.js). Nothing here edits a stylesheet or a configuration the consumer owns.

const fs = require('fs');
const path = require('path');
const core = require('./core');
const provenance = require('./provenance');
const { inspectTarget, PlanError } = require('./add-plan');
const { classify, readContained, DiffError, STATUS_HELP } = require('./diff');
const { unifiedDiff, diffStats } = require('./unified-diff');

const REPO_ROOT = path.resolve(__dirname, '../..');
const PACKAGE_ROOT = path.resolve(__dirname, '..');

const THEME_TRANSFORM_VERSION = 1;
const THEME_BASE = 'theme';
const DEFAULT_THEME_DIR = 'src/styles/volt';
const LICENSE_FILE = 'LICENSE';
const PACKAGE_SOURCE = /\/\*(?:(?!\*\/)[\s\S])*\*\/\s*@source '\.\.\/fesm2022';\n/;
const LOCAL_NOTE = `/*
 * Volt's token contract, as a file you own. Tailwind finds the classes your copied components use
 * through its own source detection. If you also use @voltui/components, add this to your global
 * stylesheet, with the path from that file to node_modules:
 *   @source '<path>/node_modules/@voltui/components/fesm2022';
 */
`;

class ThemeError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ThemeError';
    this.code = code;
  }
}

function registryRoot() {
  const local = path.join(REPO_ROOT, 'packages/volt/src/themes');
  if (fs.existsSync(local)) {
    return { themes: local, license: path.join(REPO_ROOT, LICENSE_FILE) };
  }
  return {
    themes: path.join(PACKAGE_ROOT, 'registry/themes'),
    license: path.join(PACKAGE_ROOT, LICENSE_FILE),
  };
}

/** Every theme id: each preset, the complete runtime-switching set, and the bare token contract. */
function listThemes(root = registryRoot().themes) {
  const presetDir = path.join(root, 'presets');
  if (!fs.existsSync(presetDir)) {
    throw new ThemeError('The theme registry is missing. Reinstall @voltui/cli.', 'MISSING_SOURCE');
  }
  const presets = fs
    .readdirSync(presetDir)
    .filter(file => file.endsWith('.css'))
    .map(file => file.slice(0, -4))
    .sort()
    .map(id => {
      const [color, style] = id.split('-');
      return { id, kind: 'preset', color, style, entry: `presets/${id}.css` };
    });
  return [
    ...presets,
    { id: 'all', kind: 'all', entry: 'all.css' },
    { id: 'tokens', kind: 'tokens', entry: 'tokens.css' },
  ];
}

function findTheme(id, root) {
  const themes = listThemes(root);
  const theme = themes.find(candidate => candidate.id === id);
  if (!theme) {
    throw new ThemeError(
      `Theme "${id}" not found. Run "volt theme list" (presets are <color>-<style>, e.g. volt-sharp; "all" holds every one).`,
      'UNKNOWN_THEME'
    );
  }
  return theme;
}

/** `@import` targets of a stylesheet, relative paths only. */
function importsOf(css) {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...withoutComments.matchAll(/@import\s+(?:url\()?\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
}

/** The entry file and everything it imports, as registry-relative posix paths, entry first. */
function themeClosure(entry, root) {
  const seen = [];
  const visit = (relPath, from) => {
    if (seen.includes(relPath)) return;
    if (!provenance.isSafeRelativePath(relPath)) {
      throw new ThemeError(`${from} imports a file outside the theme registry.`, 'UNSAFE_PATH');
    }
    const file = path.join(root, relPath);
    if (!fs.existsSync(file)) {
      throw new ThemeError(
        `The theme registry is incomplete: ${relPath}${from ? ` (imported by ${from})` : ''} is missing.`,
        'MISSING_SOURCE'
      );
    }
    seen.push(relPath);
    for (const target of importsOf(fs.readFileSync(file, 'utf-8'))) {
      if (!target.startsWith('.')) {
        throw new ThemeError(
          `${relPath} imports "${target}"; a local theme may only import its own files.`,
          'EXTERNAL_IMPORT'
        );
      }
      visit(path.posix.normalize(path.posix.join(path.posix.dirname(relPath), target)), relPath);
    }
  };
  visit(entry, null);
  return seen;
}

/** The bytes a consumer receives for one registry stylesheet. */
function localContent(relPath, source) {
  const css = source.replace(/\r\n/g, '\n');
  if (relPath !== 'tokens.css') {
    if (/@source\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))) {
      throw new ThemeError(`${relPath} declares an @source with no local form.`, 'UNSUPPORTED');
    }
    return css;
  }
  if (!PACKAGE_SOURCE.test(css)) {
    throw new ThemeError('tokens.css no longer has the expected package @source.', 'UNSUPPORTED');
  }
  return css.replace(PACKAGE_SOURCE, LOCAL_NOTE);
}

function referenceFiles(themes, roots = registryRoot()) {
  const files = new Map();
  for (const theme of themes) {
    for (const relPath of themeClosure(theme.entry, roots.themes)) {
      if (!files.has(relPath)) {
        const source = fs.readFileSync(path.join(roots.themes, relPath), 'utf-8');
        files.set(relPath, { content: localContent(relPath, source), owners: [] });
      }
      files.get(relPath).owners.push(theme.id);
    }
  }
  if (!fs.existsSync(roots.license)) {
    throw new ThemeError('The theme registry has no LICENSE.', 'MISSING_SOURCE');
  }
  files.set(LICENSE_FILE, {
    content: fs.readFileSync(roots.license, 'utf-8').replace(/\r\n/g, '\n'),
    owners: themes.map(theme => theme.id),
  });
  return files;
}

/** Every theme must resolve and transform. Used when packing. */
function validateRegistry(roots = registryRoot()) {
  const themes = listThemes(roots.themes);
  if (!themes.some(theme => theme.kind === 'preset')) {
    throw new ThemeError('The theme registry has no presets.', 'MISSING_SOURCE');
  }
  return [...referenceFiles(themes, roots).keys()].sort();
}

function resolveRequested(ids, root) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) {
    throw new ThemeError('Name at least one theme. Run "volt theme list".', 'NO_THEMES');
  }
  return unique.map(id => findTheme(id, root));
}

/** The whole `volt theme add`, computed before anything is written. */
function planThemeAdd({ themeIds, targetDir, manifest, force = false, track = false }) {
  const roots = registryRoot();
  const themes = resolveRequested(themeIds, roots.themes);
  if (fs.existsSync(targetDir) && !fs.statSync(targetDir).isDirectory()) {
    throw new PlanError(`${targetDir} exists and is not a directory.`, 'NOT_A_DIRECTORY');
  }
  const reference = referenceFiles(themes, roots);
  const files = [...reference.entries()].map(([relPath, file]) => {
    const targetPath = path.join(targetDir, ...relPath.split('/'));
    return {
      relPath,
      targetPath,
      content: file.content,
      owners: file.owners,
      ...inspectTarget(targetPath, file.content, force),
    };
  });

  const current = provenance.readProvenance(targetDir);
  let record = { action: 'none', path: path.join(targetDir, provenance.PROVENANCE_FILE) };
  const conflicts = files.filter(file => file.action === 'conflict');
  if (current.exists || track) {
    const versions = core.cliVersions(manifest);
    const merged = provenance.mergeRecord(
      current.exists ? current.record : null,
      files
        .filter(file => file.action !== 'conflict')
        .map(file => ({
          relPath: file.relPath,
          owners: file.owners,
          sha256: provenance.hashContent(file.content),
        })),
      {
        base: THEME_BASE,
        source: {
          cli: versions.cli,
          registry: versions.registry,
          transform: THEME_TRANSFORM_VERSION,
        },
      }
    );
    const after = provenance.serializeRecord(merged);
    const before = current.exists ? current.text : null;
    record = {
      action: before === null ? 'create' : before === after ? 'unchanged' : 'update',
      path: record.path,
      before,
      after,
    };
  }

  return {
    label: 'theme',
    themes,
    targetDir,
    files,
    conflicts,
    barrel: { action: 'unchanged' },
    provenance: record,
  };
}

/** Read-only comparison of local theme files with this CLI's registry. */
function diffThemes({ themeIds, targetDir, displayDir, manifest }) {
  const roots = registryRoot();
  const themes = resolveRequested(themeIds, roots.themes);
  let realTarget;
  try {
    realTarget = fs.realpathSync(targetDir);
  } catch {
    throw new DiffError(
      `${targetDir} does not exist. Point --path at your theme folder.`,
      'TARGET_MISSING'
    );
  }
  const record = provenance.readProvenance(realTarget);
  if (record.exists && record.record.base !== THEME_BASE) {
    throw new DiffError(
      `${displayDir} tracks copied components, not a theme. Point --path at your theme folder.`,
      'BASE_MISMATCH'
    );
  }
  const tracked = record.exists ? record.record.files : {};
  const reference = referenceFiles(themes, roots);
  const versions = core.cliVersions(manifest);

  const files = [...reference.keys()].sort().map(relPath => {
    const ref = reference.get(relPath);
    const local = readContained(realTarget, relPath);
    const entry = tracked[relPath] || null;
    const localHash = local === null ? null : provenance.hashContent(local);
    const referenceHash = provenance.hashContent(ref.content);
    const status = classify({
      local: localHash,
      reference: referenceHash,
      baseline: entry ? entry.sha256 : null,
    });
    const different = status !== 'unchanged' && status !== 'matches-reference';
    return {
      path: relPath,
      owners: [...ref.owners].sort(),
      status,
      different,
      local: { sha256: localHash },
      reference: { sha256: referenceHash },
      stats: different ? diffStats(local, ref.content) : { added: 0, removed: 0 },
      diff: different
        ? unifiedDiff(local, ref.content, {
            fromLabel: local === null ? '/dev/null' : `a/${relPath}\t(local)`,
            toLabel: `b/${relPath}\t(reference @voltui/cli ${versions.cli || 'unknown'})`,
          })
        : null,
    };
  });

  return {
    schemaVersion: 1,
    reference: {
      cli: versions.cli,
      registry: versions.registry,
      transform: THEME_TRANSFORM_VERSION,
    },
    themes: themes.map(theme => theme.id),
    target: displayDir,
    tracked: record.exists,
    differences: files.some(file => file.different),
    files,
  };
}

function formatThemeDiff(report) {
  const lines = [
    `Reference: @voltui/cli ${report.reference.cli || 'unknown'} — the CLI you are running, not the latest on npm.`,
    report.tracked
      ? 'Provenance: tracked; statuses use the recorded baseline.'
      : 'Provenance: none — differences do not say which side changed (add with --track to record one).',
    `Compared: ${report.themes.join(', ')} in ${report.target}`,
    '',
  ];
  for (const file of report.files) {
    lines.push(`  ${file.status.padEnd(18)} ${file.path} — ${STATUS_HELP[file.status]}`);
  }
  lines.push('');
  if (!report.differences) lines.push('No differences: your theme matches the reference.');
  else {
    lines.push('Nothing was changed. Move the parts you want into your theme by hand.', '');
    for (const file of report.files) if (file.diff) lines.push(file.diff);
  }
  return lines.join('\n');
}

module.exports = {
  THEME_BASE,
  THEME_TRANSFORM_VERSION,
  DEFAULT_THEME_DIR,
  ThemeError,
  registryRoot,
  listThemes,
  findTheme,
  themeClosure,
  localContent,
  referenceFiles,
  validateRegistry,
  planThemeAdd,
  diffThemes,
  formatThemeDiff,
};
