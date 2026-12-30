import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

/*
 * Two dependencies whose published file keeps a page from downloading only what it uses. Client build only.
 * Both transforms stop doing anything, and say so, when the package stops looking as described here.
 */

const ICONS = 'lumen-icons';
/** Beside the published file, because Angular's linker only reads `fesm2022` folders. */
const SPLIT = '/fesm2022/split-';
const ICON_START = /^(?:var|let|const) (Lmn\w+Icon) = class \1\b/gm;

export interface SplitIcons {
  /** What every icon needs: imports, helpers and the base class. */
  readonly base: string;
  readonly icons: ReadonlyMap<string, string>;
}

/**
 * `lumen-icons` is one module with 363 icons. A bundler never cuts a module in two, so an icon that only a
 * deferred block draws is placed with the ones of the first screen. This cuts the file at each icon.
 */
export function splitIcons(source: string): SplitIcons | null {
  const starts = [...source.matchAll(ICON_START)];
  const end = source.lastIndexOf('\nexport {');
  const first = starts[0]?.index;
  if (first === undefined || end < first) return null;
  const base = source.slice(0, first);
  const icons = new Map(
    starts.map(({ 1: name, index }, i) => [name!, source.slice(index, starts[i + 1]?.index ?? end)])
  );
  const declared = [...base.matchAll(/^(?:const|let|var|function|class) (\w+)/gm)].map(m => m[1]!);
  const exports = source.slice(end).match(/\w+/g) ?? [];
  // Every name the package exports has to be in one of the pieces, or the package changed shape.
  const known = new Set([
    'export',
    'sourceMappingURL',
    'mjs',
    'map',
    'lumen',
    'icons',
    ...declared,
    ...icons.keys(),
  ]);
  if (!declared.includes('LmnIconBase') || exports.some(name => !known.has(name))) return null;
  return { base: `${base}\nexport { ${declared.join(', ')} };\n`, icons };
}

export function splitIconsPlugin(): Plugin {
  let split: SplitIcons | null = null;
  let folder = '';
  return {
    name: 'volt-split-icons',
    enforce: 'pre',
    apply: (_config, env) => env.command === 'build' && !env.isSsrBuild,
    async resolveId(id, importer, options) {
      if (id.includes(`${ICONS}${SPLIT}`)) return { id, moduleSideEffects: false };
      if (id !== ICONS || options.ssr) return null;
      const found = await this.resolve(id, importer, { ...options, skipSelf: true });
      if (!found) return null;
      if (!folder) {
        folder = join(dirname(found.id.split('?')[0]!), '..');
        split = splitIcons(readFileSync(found.id.split('?')[0]!, 'utf8'));
        if (!split) this.warn(`${ICONS} changed shape: it is bundled whole again.`);
      }
      return split ? { id: `${folder}${SPLIT}index.mjs`, moduleSideEffects: false } : found;
    },
    load(id) {
      if (!split || !id.startsWith(`${folder}${SPLIT}`)) return null;
      const name = id.slice(`${folder}${SPLIT}`.length, -'.mjs'.length);
      if (name === 'base') return { code: split.base, map: null };
      if (name === 'index') {
        const names = [...split.icons.keys()];
        return {
          code: [
            `export * from '${folder}${SPLIT}base.mjs';`,
            ...names.map(icon => `export { ${icon} } from '${folder}${SPLIT}${icon}.mjs';`),
          ].join('\n'),
          map: null,
        };
      }
      const icon = split.icons.get(name);
      return icon
        ? {
            code: [
              "import * as i0 from '@angular/core';",
              "import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';",
              `import { LmnIconBase } from '${folder}${SPLIT}base.mjs';`,
              icon,
              `export { ${name} };`,
            ].join('\n'),
            map: null,
          }
        : null;
    },
  };
}

const MOVEMENT_LIST =
  'const MOVEMENT_DIRECTIVES = [...MOVEMENT_STABLE_DIRECTIVES, ...MOVEMENT_EXPERIMENTAL_DIRECTIVES];';

/**
 * `angular-movement` exports a list of all its directives built with a spread. A bundler must assume that a
 * spread runs code, so it keeps the list, and through it every directive, used or not. Marked as pure, an
 * unused list goes away and takes them with it.
 */
export function pureMovementListPlugin(): Plugin {
  return {
    name: 'volt-pure-movement-list',
    enforce: 'pre',
    apply: 'build',
    transform(code, id) {
      if (!/\/angular-movement\/fesm2022\/angular-movement\.mjs$/.test(id)) return null;
      if (!code.includes(MOVEMENT_LIST)) {
        this.warn(
          'angular-movement changed its list of directives: check that unused ones are dropped.'
        );
        return null;
      }
      return {
        code: code.replace(
          MOVEMENT_LIST,
          'const MOVEMENT_DIRECTIVES = /* @__PURE__ */ (() => [...MOVEMENT_STABLE_DIRECTIVES, ...MOVEMENT_EXPERIMENTAL_DIRECTIVES])();'
        ),
        map: null,
      };
    },
  };
}
