// `volt composition diff`: a read-only comparison between the composition files a consumer has and
// the source shipped inside the running @voltui/cli, in the mode they were installed in.
//
// The same statuses, classification and unified diff as `volt diff` (diff.js). The reference is
// transformed with the recorded mode and UI directory (`.volt-compositions.json`); an untracked
// composition needs --mode (and --ui for copy mode), never a guess. Never writes, needs no network
// and no Git. Components are compared separately with `volt diff <component>`.

const fs = require('fs');
const path = require('path');
const core = require('./core');
const { DiffError, classify, STATUS_HELP } = require('./diff');
const { unifiedDiff, diffStats } = require('./unified-diff');
const provenance = require('./provenance');
const registry = require('./composition-registry');
const records = require('./composition-provenance');

const COMPOSITION_DIFF_SCHEMA_VERSION = 1;
const SAME = new Set(['unchanged', 'matches-reference']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function toPosix(value) {
  return value.split(path.sep).join('/');
}

/** Reads `<realRoot>/<folder>/<file>` only when it resolves to a regular file inside the root. */
function readContained(realRoot, folder, file) {
  const candidate = path.join(realRoot, folder, file);
  try {
    fs.lstatSync(candidate);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return null;
    throw new DiffError(`Cannot read ${folder}/${file}: ${err.message}`, 'UNREADABLE');
  }
  let real;
  try {
    real = fs.realpathSync(candidate);
  } catch {
    throw new DiffError(
      `Refusing to read ${folder}/${file}: a symbolic link to a missing file.`,
      'UNSAFE_PATH'
    );
  }
  if (!real.startsWith(realRoot + path.sep)) {
    throw new DiffError(
      `Refusing to read ${folder}/${file}: it resolves outside the composition folder (symbolic link).`,
      'UNSAFE_PATH'
    );
  }
  const stat = fs.statSync(real);
  if (!stat.isFile())
    throw new DiffError(`${folder}/${file} exists but is not a regular file.`, 'NOT_A_FILE');
  if (stat.size > MAX_FILE_BYTES)
    throw new DiffError(`${folder}/${file} is larger than 5 MiB.`, 'TOO_LARGE');
  return fs.readFileSync(real, 'utf-8');
}

/**
 * Compares the requested compositions (not the compositions a starter includes: name them too).
 * `mode`/`ui` are what the user passed (may be null); the record decides when it has the entry.
 */
function diffCompositions({
  ids,
  root,
  displayRoot,
  mode: flagMode = null,
  ui: flagUi = null,
  backend: flagBackend = null,
  manifest,
}) {
  const requested = [...new Set(ids)];
  if (requested.length === 0)
    throw new DiffError('Name at least one composition to compare.', 'NO_COMPOSITIONS');
  let realRoot;
  try {
    realRoot = fs.realpathSync(root);
  } catch {
    throw new DiffError(
      `${root} does not exist. Point --path at the folder that holds your composition folders.`,
      'TARGET_MISSING'
    );
  }
  if (!fs.statSync(realRoot).isDirectory())
    throw new DiffError(`${root} is not a directory.`, 'TARGET_NOT_DIRECTORY');

  let record;
  try {
    record = records.readCompositionRecord(realRoot);
  } catch (err) {
    throw new DiffError(err.message, err.code || 'PROVENANCE');
  }
  const { byId } = registry.loadRegistry();
  const versions = core.cliVersions(manifest);
  const compositions = [];
  for (const id of requested) {
    const entry = byId.get(id);
    const tracked = record.exists ? record.record.compositions[id] || null : null;
    let mode = flagMode;
    let uiRelative = null;
    // The reference is the backend the composition was installed with: a Quartz copy is never
    // compared with the ng-primitives source.
    let backend = flagBackend || core.DEFAULT_BASE;
    if (tracked) {
      const recordedBackend = records.backendOf(tracked);
      if (flagBackend && flagBackend !== recordedBackend) {
        throw new DiffError(
          `${records.COMPOSITION_RECORD_FILE} records ${id} with the ${recordedBackend} backend, but --base=${flagBackend} was given. ` +
            'Remove --base to compare with the recorded backend.',
          'BACKEND_MISMATCH'
        );
      }
      backend = recordedBackend;
      if (flagMode && flagMode !== tracked.mode) {
        throw new DiffError(
          `${records.COMPOSITION_RECORD_FILE} records ${id} in ${tracked.mode} mode, but --mode=${flagMode} was given. ` +
            'Remove --mode to compare with the recorded mode.',
          'MODE_MISMATCH'
        );
      }
      mode = tracked.mode;
      uiRelative = tracked.ui;
      if (flagUi && mode === 'copy') {
        const given = toPosix(path.relative(root, flagUi));
        if (given !== tracked.ui) {
          throw new DiffError(
            `${records.COMPOSITION_RECORD_FILE} records ${id} against the UI folder "${tracked.ui}", but --ui points at "${given}". ` +
              'Remove --ui to use the recorded one.',
            'UI_MISMATCH'
          );
        }
      }
      if (tracked.folder !== entry.folder) {
        throw new DiffError(
          `${records.COMPOSITION_RECORD_FILE} records ${id} in "${tracked.folder}", but this CLI installs it in "${entry.folder}". ` +
            'The reference cannot be placed unambiguously; compare by hand.',
          'FOLDER_MISMATCH'
        );
      }
    } else {
      if (!mode) {
        throw new DiffError(
          `${id} is not tracked in ${records.COMPOSITION_RECORD_FILE}, so its mode is unknown. ` +
            'Pass --mode=package or --mode=copy (and --ui for copy mode). Nothing is guessed.',
          'MODE_REQUIRED'
        );
      }
      if (mode === 'copy') {
        if (!flagUi) {
          throw new DiffError(
            `${id} is untracked: pass --ui=<dir> so the copy-mode reference imports the right folder.`,
            'UI_REQUIRED'
          );
        }
        uiRelative = toPosix(path.relative(root, flagUi));
      }
    }
    const uiImport =
      mode === 'copy'
        ? registry.relativeImport(
            path.join(root, entry.folder),
            path.join(root, ...uiRelative.split('/'))
          )
        : null;

    const files = [];
    const referenceNames = new Set(entry.files.map(f => f.path));
    const names = [
      ...entry.files.map(f => f.path),
      ...(tracked ? Object.keys(tracked.files).filter(name => !referenceNames.has(name)) : []),
    ].sort();
    for (const name of names) {
      const file = entry.files.find(f => f.path === name);
      const reference = file
        ? registry.sourceFor(entry, file, mode, uiImport || '../ui', backend)
        : null;
      const local = readContained(realRoot, entry.folder, name);
      if (local === null && reference === null) continue;
      const baseline = tracked && tracked.files[name] ? tracked.files[name].sha256 : null;
      const status = classify({
        local: local === null ? null : provenance.hashContent(local),
        reference: reference === null ? null : provenance.hashContent(reference),
        baseline,
      });
      const notes = [];
      if (tracked && tracked.source.transform !== registry.COMPOSITION_TRANSFORM_VERSION) {
        notes.push(
          `installed with composition transform v${tracked.source.transform}; this CLI uses v${registry.COMPOSITION_TRANSFORM_VERSION}, so part of the difference may come from the transform`
        );
      }
      const different = !SAME.has(status);
      const rel = `${entry.folder}/${name}`;
      files.push({
        path: rel,
        status,
        different,
        baseline: baseline
          ? { sha256: baseline, cli: tracked.source.cli, transform: tracked.source.transform }
          : null,
        local: { sha256: local === null ? null : provenance.hashContent(local) },
        reference: { sha256: reference === null ? null : provenance.hashContent(reference) },
        stats: different ? diffStats(local, reference) : { added: 0, removed: 0 },
        notes,
        diff: different
          ? unifiedDiff(local, reference, {
              fromLabel:
                local === null ? '/dev/null' : `a/${rel}\t(local ${toPosix(displayRoot)}/${rel})`,
              toLabel:
                reference === null
                  ? '/dev/null'
                  : `b/${rel}\t(reference @voltui/cli ${versions.cli || 'unknown'})`,
            })
          : null,
      });
    }
    compositions.push({
      id,
      folder: entry.folder,
      mode,
      backend,
      ui: uiRelative,
      provenance: tracked ? 'tracked' : 'untracked',
      differences: files.some(f => f.different),
      files,
      ...(entry.compositions.length ? { includes: entry.compositions } : {}),
    });
  }

  const all = compositions.flatMap(c => c.files);
  const byStatus = {};
  for (const file of all) byStatus[file.status] = (byStatus[file.status] || 0) + 1;
  return {
    schemaVersion: COMPOSITION_DIFF_SCHEMA_VERSION,
    reference: { cli: versions.cli, transform: registry.COMPOSITION_TRANSFORM_VERSION },
    target: toPosix(displayRoot),
    compositions,
    differences: compositions.some(c => c.differences),
    summary: { files: all.length, different: all.filter(f => f.different).length, byStatus },
  };
}

function formatCompositionReport(report) {
  const lines = [
    `Reference: @voltui/cli ${report.reference.cli || 'unknown'} (composition transform v${report.reference.transform}) — the CLI you are running, not the latest on npm.`,
    `Compared in ${report.target}:`,
    '',
  ];
  for (const c of report.compositions) {
    lines.push(
      `${c.id} (${c.mode} mode${c.ui ? `, ui ${c.ui}` : ''}, ${c.provenance === 'tracked' ? 'tracked' : 'untracked: differences are two-way'})`
    );
    const width = Math.max(...c.files.map(f => f.status.length), 8);
    for (const file of c.files) {
      const stats = file.different ? ` (+${file.stats.added} −${file.stats.removed})` : '';
      lines.push(`  ${file.status.padEnd(width)}  ${file.path}${stats}`);
      lines.push(`  ${' '.repeat(width)}  ${STATUS_HELP[file.status]}`);
      file.notes.forEach(note => lines.push(`  ${' '.repeat(width)}  note: ${note}`));
    }
    if (c.includes) {
      lines.push(`  Includes ${c.includes.join(', ')}: compare them by naming them too.`);
    }
    lines.push('');
  }
  if (!report.differences) {
    lines.push('No differences: your compositions match the reference.');
    return lines.join('\n');
  }
  lines.push(
    `${report.summary.different} of ${report.summary.files} file(s) differ. The diff reads local → reference.`,
    'Nothing was changed. Move the parts you want into your copy by hand; components are compared with "volt diff <component>".',
    ''
  );
  for (const c of report.compositions) for (const f of c.files) if (f.diff) lines.push(f.diff);
  return lines.join('\n');
}

module.exports = { COMPOSITION_DIFF_SCHEMA_VERSION, diffCompositions, formatCompositionReport };
