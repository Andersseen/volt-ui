/**
 * The catalogs a deployment carries: downloaded from the remote while it is built, and compiled into
 * the worker as `#volt/i18n-snapshot`. Never written to the repository, and unrelated to the
 * `__fixtures__` the unit tests use (a pull-request build reads those because its remote serves them).
 *
 * Runs in the Vite config only.
 */
import type { CatalogSnapshot } from './catalog-cache.ts';
import { catalogUrl, I18N_PROJECT } from './project.ts';

const TIMEOUT_MS = 30_000;

async function download(): Promise<string> {
  const entries = await Promise.all(
    I18N_PROJECT.locales.map(async locale => {
      const url = catalogUrl(locale);
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!response.ok) throw new Error(`i18n snapshot: ${url} answered HTTP ${response.status}`);
      return [locale, await response.json()] as const;
    })
  );
  const snapshot: CatalogSnapshot = {
    ...I18N_PROJECT,
    fetchedAt: Date.now(),
    catalogs: Object.fromEntries(entries),
  };
  // A string for JSON.parse: engines parse it faster than an object literal of this size.
  return `export default JSON.parse(${JSON.stringify(JSON.stringify(snapshot))});`;
}

/** Nitro's `virtual` option. The dev server gets no snapshot, so it always reads Glossa directly. */
export function catalogSnapshotModule(command: 'build' | 'serve') {
  // Nitro bundles twice (prerender and server); both must carry the same catalogs.
  let source: Promise<string> | undefined;
  return {
    '#volt/i18n-snapshot': () =>
      command === 'build' ? (source ??= download()) : 'export default null;',
  };
}
