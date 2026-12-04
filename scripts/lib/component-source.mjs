/**
 * The source a component page shows, per backend: the library files and what `volt add` writes from
 * them. The closure and the transform are the CLI's own functions, so the site cannot show a file
 * the CLI would not copy, or copy it differently.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const core = require('../../cli/lib/core.js');

export const BACKENDS = ['ng-primitives', 'quartz'];

export async function componentNames() {
  return Object.keys((await core.loadManifest()).components).sort();
}

function forBackend(name, manifest, base) {
  const { componentsRoot } = core.resolveRegistryPaths();
  const components = [...core.collectDependencies(name, manifest, new Set(), base)];
  const paths = [];
  for (const component of components) {
    for (const file of core.filesFor(manifest.components[component], base)) {
      paths.push({ source: file, target: `${component}/${file.split('/').pop()}` });
    }
  }
  for (const shared of core.detectSharedFileDependencies(components, manifest, base)) {
    paths.push({ source: shared, target: shared });
  }
  const files = new Map();
  for (const { source, target } of paths) {
    if (files.has(target)) continue;
    const original = readFileSync(join(componentsRoot, source), 'utf8');
    files.set(target, {
      path: target,
      libraryPath: `packages/volt/src/lib/${source}`,
      original,
      copy: core.transformContent(original),
    });
  }
  const packages = components.flatMap(component => {
    const meta = manifest.components[component];
    return (base === 'ng-primitives' ? meta.packages : meta.backends[base].packages) ?? [];
  });
  return { components, packages: [...new Set(packages)].sort(), files: [...files.values()] };
}

export async function componentSource(name) {
  const manifest = await core.loadManifest();
  const meta = manifest.components[name];
  if (!meta) throw new Error(`Unknown component "${name}".`);
  return {
    name,
    shared: meta.backendSupport?.quartz === 'shared',
    backends: Object.fromEntries(
      BACKENDS.filter(base => base === 'ng-primitives' || meta.backends?.[base]).map(base => [
        base,
        forBackend(name, manifest, base),
      ])
    ),
  };
}
