#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const CLI_ROOT = __dirname;
const REPO_ROOT = path.resolve(CLI_ROOT, '..');
const REGISTRY_ROOT = path.join(CLI_ROOT, 'registry');
/** Copied from the repository root for the tarball only (ignored by git), removed by --clean. */
const LICENSE_COPY = path.join(CLI_ROOT, 'LICENSE');

function copyRegistry() {
  const manifestPath = path.join(REPO_ROOT, 'apps/web/public/manifest.json');
  const sourceRoot = path.join(REPO_ROOT, 'packages/volt/src/lib');
  const targetSourceRoot = path.join(REGISTRY_ROOT, 'src/lib');

  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      'Missing apps/web/public/manifest.json. Run "pnpm manifest" before packing the CLI.'
    );
  }

  if (!fs.existsSync(sourceRoot)) {
    throw new Error('Missing packages/volt/src/lib. Run this script from the volt-ui repository.');
  }

  fs.rmSync(REGISTRY_ROOT, { recursive: true, force: true });
  fs.mkdirSync(REGISTRY_ROOT, { recursive: true });
  fs.copyFileSync(path.join(REPO_ROOT, 'LICENSE'), LICENSE_COPY);
  fs.copyFileSync(manifestPath, path.join(REGISTRY_ROOT, 'manifest.json'));
  fs.cpSync(sourceRoot, targetSourceRoot, {
    recursive: true,
    filter: source => !source.endsWith('.spec.ts') && !source.endsWith('.test.ts'),
  });
  copyThemes();
}

/** The package's own theme sources; every theme must resolve and have a local form. */
function copyThemes() {
  const { validateRegistry } = require('./lib/theme');
  validateRegistry();
  fs.cpSync(path.join(REPO_ROOT, 'packages/volt/src/themes'), path.join(REGISTRY_ROOT, 'themes'), {
    recursive: true,
  });
}

/**
 * The composition registry: metadata, every composition and starter source (in package-mode consumer
 * form) and the canonical transforms, transpiled. Fails — never skips — when the metadata is stale,
 * a file is missing, a hash does not match, a source imports something a consumer does not have, or
 * the copy-mode transform cannot handle a file.
 */
async function copyCompositions() {
  const { spawnSync } = require('child_process');
  const check = spawnSync(
    'node',
    [path.join(REPO_ROOT, 'scripts/generate-compositions.mjs'), '--check'],
    {
      cwd: REPO_ROOT,
      encoding: 'utf-8',
    }
  );
  if (check.status !== 0) {
    throw new Error(
      `The composition registry is stale or inconsistent:\n${check.stderr || check.stdout}Run "pnpm generate:compositions" before packing the CLI.`
    );
  }
  const { buildCanonical, loadCanonical } = require('./lib/canonical');
  const { validateRegistry } = require('./lib/composition-registry');
  const { hashContent } = require('./lib/provenance');
  const { sourceProblems } = await import(path.join(REPO_ROOT, 'scripts/lib/compositions.mjs'));
  const data = JSON.parse(
    fs.readFileSync(path.join(CLI_ROOT, 'composition-registry.json'), 'utf-8')
  );
  validateRegistry(data);
  const canonical = loadCanonical();
  const appRoot = path.join(REPO_ROOT, 'apps/recipes/src/app');
  const target = path.join(REGISTRY_ROOT, 'compositions');
  const problems = [];
  const folders = new Set(data.compositions.map(entry => entry.folder));
  for (const entry of data.compositions) {
    const shipped = entry.files.map(f => f.path);
    for (const file of entry.files) {
      const from = path.join(appRoot, ...entry.source.split('/'), file.path);
      if (!fs.existsSync(from)) {
        problems.push(`${entry.id}: ${file.path} is missing`);
        continue;
      }
      const text = canonical.toConsumerSource(fs.readFileSync(from, 'utf-8'));
      if (hashContent(text) !== file.sha256)
        problems.push(`${entry.id}: ${file.path} does not match its hash`);
      // Starters import compositions beside them (../<folder>/…): allowed only for registry folders.
      const own = text.replace(/(['"])\.\.\/([a-z0-9-]+)\//g, (m, q, folder) =>
        folders.has(folder) ? `${q}./__composition__/` : m
      );
      for (const mode of ['package', 'copy']) {
        let source;
        try {
          source = mode === 'copy' ? canonical.distribution.toCopyMode(own, '../ui') : own;
        } catch (err) {
          problems.push(`${entry.id}: ${file.path} has no copy-mode form: ${err.message}`);
          continue;
        }
        problems.push(
          ...sourceProblems({
            file: `${mode}: ${entry.id} ${file.path}`,
            source: source.replace(/\.\/__composition__\//g, './'),
            mode,
            copied: entry.components.concat(
              entry.compositions.flatMap(id => data.compositions.find(c => c.id === id).components)
            ),
            siblings: shipped.concat(
              entry.compositions.flatMap(id =>
                data.compositions.find(c => c.id === id).files.map(f => f.path)
              )
            ),
          })
        );
      }
      const to = path.join(target, ...entry.source.split('/'), file.path);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, text);
    }
  }
  if (problems.length) {
    throw new Error(`The composition registry cannot be packed:\n  - ${problems.join('\n  - ')}`);
  }
  fs.copyFileSync(
    path.join(CLI_ROOT, 'composition-registry.json'),
    path.join(target, 'registry.json')
  );
  const canonicalDir = path.join(REGISTRY_ROOT, 'canonical');
  fs.mkdirSync(canonicalDir, { recursive: true });
  for (const [name, code] of Object.entries(buildCanonical())) {
    fs.writeFileSync(path.join(canonicalDir, `${name}.js`), code);
  }
}

function cleanRegistry() {
  fs.rmSync(LICENSE_COPY, { force: true });
  fs.rmSync(REGISTRY_ROOT, { recursive: true, force: true });
}

/** The registry must ship the manifest of this source tree: refuse a stale one (pnpm manifest). */
async function assertManifestCurrent() {
  const { buildManifest, serialize } = require('./generate-manifest.js');
  const expected = serialize(await buildManifest());
  const manifestPath = path.join(REPO_ROOT, 'apps/web/public/manifest.json');
  if (fs.existsSync(manifestPath) && fs.readFileSync(manifestPath, 'utf-8') !== expected) {
    throw new Error(
      'apps/web/public/manifest.json is stale for this source tree. Run "pnpm manifest" before packing the CLI.'
    );
  }
}

if (process.argv.includes('--clean')) {
  cleanRegistry();
} else {
  assertManifestCurrent()
    .then(copyRegistry)
    .then(copyCompositions)
    .catch(error => {
      cleanRegistry();
      console.error(error.message);
      process.exit(1);
    });
}
