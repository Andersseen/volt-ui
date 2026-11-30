/**
 * Blocks and layouts are authored against the docs app's `volt` alias, because that is what
 * resolves inside this repository. A visitor copying one has no such alias, so the source we
 * *show* is rewritten to the package a consumer actually installs. One file feeds both the live
 * preview and the copy button; only the import specifier differs.
 *
 * Plain functions with no Angular or Vite imports, so `scripts/check-copied-source.mjs` can run
 * the exact same transformation under Node.
 */

const PACKAGE = '@voltui/components';

/** The headless engines a composition can be installed with. */
export type CompositionBackend = 'ng-primitives' | 'quartz';

/** The package entry point each backend's components are imported from. */
export const BACKEND_ENTRY_POINTS: Readonly<Record<CompositionBackend, string>> = {
  'ng-primitives': PACKAGE,
  quartz: `${PACKAGE}/quartz`,
};

/**
 * `from 'volt'` → `from '@voltui/components'`, for static and dynamic imports alike.
 *
 * A starter (`src/app/starters/<folder>/`) imports the compositions it assembles from
 * `../../<kind>/<folder>/…`, where they live in Volt UI Recipes. A consumer keeps every composition
 * and starter side by side in one folder (`src/app/<folder>/`, `volt composition add`), so that
 * prefix becomes `../<folder>/…`. Compositions themselves never import outside their folder.
 */
export function toConsumerSource(
  raw: string,
  backend: CompositionBackend = 'ng-primitives'
): string {
  return forBackend(
    raw
      .replace(/(from\s+|import\(\s*)(['"])volt\2/g, `$1$2${PACKAGE}$2`)
      .replace(/(from\s+|import\(\s*)(['"])\.\.\/\.\.\/(?:blocks|layouts|patterns)\//g, '$1$2../'),
    backend
  );
}

/**
 * A package-mode source for `backend`: with Quartz every Volt import comes from
 * `@voltui/components/quartz`, which exports the Quartz implementations and re-exports the
 * engine-free families, so one import line serves the whole composition. The default backend is
 * returned unchanged. (CLI-copy sources need no change: the copied UI folder holds the backend.)
 */
export function forBackend(packageSource: string, backend: CompositionBackend): string {
  if (backend === 'ng-primitives') return packageSource;
  return packageSource.replace(
    /(from\s+|import\(\s*)(['"])@voltui\/components\2/g,
    `$1$2${BACKEND_ENTRY_POINTS[backend]}$2`
  );
}

/**
 * Module specifiers a source imports, in order of appearance. Anchored to statement starts so
 * the word "from" in a comment or a string is not mistaken for an import.
 */
export function importSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const statement =
    /(?:^|\n)[ \t]*(?:import|export)\b(?:[^;'"]*?\bfrom\b)?\s*(['"])([^'"]+)\1|\bimport\(\s*(['"])([^'"]+)\3/g;
  for (const m of source.matchAll(statement)) specifiers.push(m[2] ?? m[4]);
  return specifiers;
}

/** `@scope/pkg/deep` → `@scope/pkg`, `pkg/deep` → `pkg`. */
export function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

/**
 * npm packages a source needs, beyond Angular itself. Derived from the source so a block that
 * starts importing a new library cannot forget to say so.
 */
export function externalPackages(source: string): string[] {
  const packages = new Set<string>();
  for (const specifier of importSpecifiers(source)) {
    if (specifier.startsWith('.') || specifier.startsWith('@angular/')) continue;
    packages.add(packageName(specifier));
  }
  return [...packages];
}
