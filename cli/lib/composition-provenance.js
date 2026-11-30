// Optional composition provenance: `.volt-compositions.json` in the composition root (the folder that
// holds one sub-folder per composition, `src/app` by default).
//
// A separate, bounded record rather than new fields in `.volt-ui.json`: that schema rejects unknown
// fields, so extending it would make every earlier @voltui/cli refuse a project that used
// compositions. Component files stay recorded in `<ui>/.volt-ui.json` (owned by components); this
// record owns only the composition files, and names the UI directory a copy-mode file imports.
//
// Schema version 1:
//   {
//     "schemaVersion": 1,
//     "compositions": {
//       "<id>": {                                      // e.g. "recipes/settings-form"
//         "folder": "<folder>",                        // its sub-folder of the composition root
//         "mode": "package" | "copy",
//         "ui": "<relative posix path>" | null,        // copy mode: root → UI directory, e.g. "ui"
//         "backend": "quartz",                         // optional; absent = "ng-primitives"
//         "source": { "cli": "<version>"|null, "transform": <int> },
//         "files": { "<file>": { "sha256": "<64 hex>" } }   // bytes the CLI wrote, CRLF → LF
//       }
//     }
//   }
//
// No source text, no absolute path, nothing from the project besides relative names.

const fs = require('fs');
const path = require('path');
const { isSafeRelativePath } = require('./provenance');

const COMPOSITION_RECORD_FILE = '.volt-compositions.json';
const BACKENDS = ['ng-primitives', 'quartz'];
const DEFAULT_BACKEND = 'ng-primitives';
/** The backend a record entry was installed with; absent means the default. */
const backendOf = entry => (entry && entry.backend) || DEFAULT_BACKEND;
const COMPOSITION_RECORD_SCHEMA = 1;
const MAX_BYTES = 1024 * 1024;

class CompositionRecordError extends Error {
  constructor(message, code = 'CORRUPT') {
    super(message);
    this.name = 'CompositionRecordError';
    this.code = code;
  }
}

function fail(file, detail, code = 'CORRUPT') {
  const fix =
    code === 'UNSUPPORTED'
      ? 'Use the @voltui/cli version that wrote it, or move the file away to stop tracking.'
      : 'Fix it, or move it away (the compositions do not need it) and add again with --track.';
  return new CompositionRecordError(`${file} ${detail}\n   ${fix} Nothing was changed.`, code);
}

function validateRecord(record, file = COMPOSITION_RECORD_FILE) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw fail(file, 'is not a JSON object.');
  }
  if (!Number.isInteger(record.schemaVersion)) throw fail(file, 'has no integer "schemaVersion".');
  if (record.schemaVersion !== COMPOSITION_RECORD_SCHEMA) {
    throw fail(
      file,
      `uses schemaVersion ${record.schemaVersion}; this @voltui/cli reads version ${COMPOSITION_RECORD_SCHEMA}.`,
      'UNSUPPORTED'
    );
  }
  const extra = Object.keys(record).filter(k => !['schemaVersion', 'compositions'].includes(k));
  if (extra.length) throw fail(file, `has unknown fields: ${extra.join(', ')}.`);
  const { compositions } = record;
  if (!compositions || typeof compositions !== 'object' || Array.isArray(compositions)) {
    throw fail(file, 'has no "compositions" object.');
  }
  for (const [id, entry] of Object.entries(compositions)) {
    const label = JSON.stringify(id);
    if (!/^(blocks|layouts|recipes|starters)\/[a-z0-9][a-z0-9-]*$/.test(id)) {
      throw fail(file, `lists an invalid composition id ${label}.`);
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw fail(file, `has an invalid entry for ${label}.`);
    }
    const keys = Object.keys(entry).filter(
      k => !['folder', 'mode', 'ui', 'backend', 'source', 'files'].includes(k)
    );
    if (keys.length) throw fail(file, `has unknown fields for ${label}: ${keys.join(', ')}.`);
    if (typeof entry.folder !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(entry.folder)) {
      throw fail(file, `has an invalid folder for ${label}.`);
    }
    if (entry.mode !== 'package' && entry.mode !== 'copy') {
      throw fail(file, `has an invalid mode for ${label}.`);
    }
    if (entry.backend !== undefined && !BACKENDS.includes(entry.backend)) {
      throw fail(file, `has an invalid backend for ${label}.`);
    }
    if (entry.mode === 'copy') {
      // `..` is allowed here: the UI directory may sit beside the composition root. It is only ever
      // turned into an import specifier, never read or written through.
      const ui = entry.ui;
      if (
        typeof ui !== 'string' ||
        ui.length === 0 ||
        ui.length > 512 ||
        ui.startsWith('/') ||
        ui.includes('\\') ||
        ui.includes('\0') ||
        /^[a-zA-Z]:/.test(ui) ||
        ui.split('/').some(s => s === '' || s === '.')
      ) {
        throw fail(file, `has an invalid "ui" path for ${label}.`);
      }
    } else if (entry.ui !== null) {
      throw fail(file, `records a "ui" path for the package-mode ${label}.`);
    }
    const { source } = entry;
    if (
      !source ||
      typeof source !== 'object' ||
      !(source.cli === null || (typeof source.cli === 'string' && source.cli.length <= 64)) ||
      !Number.isInteger(source.transform) ||
      source.transform < 1
    ) {
      throw fail(file, `has an invalid source for ${label}.`);
    }
    if (!entry.files || typeof entry.files !== 'object' || Array.isArray(entry.files)) {
      throw fail(file, `has no files for ${label}.`);
    }
    for (const [name, meta] of Object.entries(entry.files)) {
      if (!isSafeRelativePath(name) || name.includes('/')) {
        throw fail(file, `lists ${JSON.stringify(name)} for ${label}, which is not a file name.`);
      }
      if (!meta || typeof meta.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(meta.sha256)) {
        throw fail(file, `has an invalid sha256 for ${label} ${name}.`);
      }
      if (Object.keys(meta).length !== 1)
        throw fail(file, `has unknown fields for ${label} ${name}.`);
    }
  }
  return record;
}

/** Reads the record without following a symlink and without writing anything. */
function readCompositionRecord(root) {
  const file = path.join(root, COMPOSITION_RECORD_FILE);
  let stat;
  try {
    stat = fs.lstatSync(file);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return { exists: false, path: file };
    throw new CompositionRecordError(`Cannot read ${file}: ${err.message}`, 'UNREADABLE');
  }
  if (stat.isSymbolicLink())
    throw fail(file, 'is a symbolic link; Volt only reads a regular file there.', 'UNSAFE');
  if (!stat.isFile()) throw fail(file, 'is not a regular file.', 'UNSAFE');
  if (stat.size > MAX_BYTES) throw fail(file, 'is larger than 1 MiB.');
  const text = fs.readFileSync(file, 'utf-8');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw fail(file, 'is not valid JSON.');
  }
  return { exists: true, path: file, text, record: validateRecord(parsed, file) };
}

function serializeRecord(record) {
  const compositions = {};
  for (const id of Object.keys(record.compositions).sort()) {
    const entry = record.compositions[id];
    const files = {};
    for (const name of Object.keys(entry.files).sort())
      files[name] = { sha256: entry.files[name].sha256 };
    compositions[id] = {
      folder: entry.folder,
      mode: entry.mode,
      ui: entry.ui,
      ...(backendOf(entry) !== DEFAULT_BACKEND ? { backend: entry.backend } : {}),
      source: { cli: entry.source.cli, transform: entry.source.transform },
      files,
    };
  }
  return `${JSON.stringify({ schemaVersion: COMPOSITION_RECORD_SCHEMA, compositions }, null, 2)}\n`;
}

/**
 * The record after an add. `entries` are the compositions this add installed or found identical,
 * each with only the files it wrote or verified (a preserved local edit is never recorded as the
 * reference). A re-installed file keeps its original source when its hash did not change.
 */
function mergeRecord(existing, entries) {
  const compositions = existing ? { ...existing.compositions } : {};
  for (const entry of entries) {
    const previous = compositions[entry.id];
    if (previous && (previous.mode !== entry.mode || previous.ui !== entry.ui)) {
      throw new CompositionRecordError(
        `${COMPOSITION_RECORD_FILE} records ${entry.id} in ${previous.mode} mode${previous.ui ? ` (ui "${previous.ui}")` : ''}, ` +
          `but this add uses ${entry.mode} mode${entry.ui ? ` (ui "${entry.ui}")` : ''}.\n` +
          '   Use the recorded mode and --ui, or move the record away deliberately. Nothing was changed.',
        'MODE_MISMATCH'
      );
    }
    if (previous && backendOf(previous) !== backendOf(entry)) {
      throw new CompositionRecordError(
        `${COMPOSITION_RECORD_FILE} records ${entry.id} with the ${backendOf(previous)} backend, but this add uses ${backendOf(entry)}.\n` +
          '   Volt never rewrites installed sources to switch engines. Add it to another --path, or remove it deliberately first. Nothing was changed.',
        'BACKEND_MISMATCH'
      );
    }
    const files = { ...(previous ? previous.files : {}) };
    for (const [name, sha256] of Object.entries(entry.files)) files[name] = { sha256 };
    const unchanged =
      previous &&
      Object.entries(entry.files).every(([name, sha]) => previous.files[name]?.sha256 === sha);
    compositions[entry.id] = {
      folder: entry.folder,
      mode: entry.mode,
      ui: entry.ui,
      ...(backendOf(entry) !== DEFAULT_BACKEND ? { backend: entry.backend } : {}),
      source: unchanged ? previous.source : { ...entry.source },
      files,
    };
  }
  return { schemaVersion: COMPOSITION_RECORD_SCHEMA, compositions };
}

module.exports = {
  COMPOSITION_RECORD_FILE,
  COMPOSITION_RECORD_SCHEMA,
  CompositionRecordError,
  validateRecord,
  readCompositionRecord,
  serializeRecord,
  mergeRecord,
  backendOf,
};
