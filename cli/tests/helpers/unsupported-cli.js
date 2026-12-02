const { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const REPO = resolve(__dirname, '../../..');

/**
 * Since Plan 12 every Volt family has a Quartz implementation, so the CLI's "this base does not
 * support …" paths have no real family to exercise. This builds a throwaway copy of the CLI whose
 * registry (the one a packed tarball carries) marks `toast` as ng-primitives only — exactly what the
 * classification used to produce — so those safety paths stay tested end to end through the real
 * binary. Returns `{ cli, root }`; remove `root` when done.
 */
function syntheticUnsupportedCli(family = 'toast') {
  const root = mkdtempSync(join(tmpdir(), 'volt-unsupported-cli-'));
  cpSync(join(REPO, 'cli/bin'), join(root, 'cli/bin'), { recursive: true });
  cpSync(join(REPO, 'cli/lib'), join(root, 'cli/lib'), { recursive: true });
  mkdirSync(join(root, 'cli/registry'), { recursive: true });
  cpSync(join(REPO, 'packages/volt/src/lib'), join(root, 'cli/registry/src/lib'), {
    recursive: true,
    filter: src => !src.endsWith('.spec.ts'),
  });
  const manifest = JSON.parse(readFileSync(join(REPO, 'apps/web/public/manifest.json'), 'utf-8'));
  delete manifest.components[family].backends;
  manifest.components[family].backendSupport = {
    ...manifest.components[family].backendSupport,
    quartz: 'ng-primitives-only',
  };
  manifest.backends.quartz.components = manifest.backends.quartz.components.filter(
    name => name !== family
  );
  writeFileSync(join(root, 'cli/registry/manifest.json'), JSON.stringify(manifest));
  writeFileSync(join(root, 'cli/package.json'), readFileSync(join(REPO, 'cli/package.json')));
  return { cli: join(root, 'cli/bin/volt'), root };
}

module.exports = { syntheticUnsupportedCli };
