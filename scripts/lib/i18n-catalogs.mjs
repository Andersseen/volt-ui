/**
 * The contract of the committed catalog snapshots (packages/shared/i18n/__fixtures__), and the
 * comparison with what Glossa delivers. Pure apart from `fetchCatalogs`: scripts/i18n-snapshots.mjs
 * does the file work. Glossa stays the only place translations are authored.
 */
import { extractContractKeys, validateCatalogs } from '@etyma/tooling';

export const LOCALES = ['en', 'es', 'uk'];
export const SOURCE_LOCALE = 'en';
export const LIVE_REMOTE = 'https://glossa.andersseen.dev/i18n/volt-ui/{locale}.json';

const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Problems with the shape of one catalog: only nested objects and non-empty strings. */
function shapeProblems(locale, node, prefix = '') {
  if (!isPlainObject(node)) return [`${locale}: ${prefix || '(root)'} is not an object`];
  return Object.entries(node).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) return shapeProblems(locale, value, path);
    if (typeof value !== 'string') return [`${locale}: ${path} is not a string`];
    return value.trim() ? [] : [`${locale}: ${path} is empty`];
  });
}

/**
 * Every problem with a complete set of catalogs: missing locale, structure, value types, required
 * keys, and (through Etyma's own validator) key parity, MessageFormat 2 and variable parity.
 *
 * @param {Record<string, unknown>} catalogs by locale
 * @param {string[]} requiredKeys keys the committed contract (etyma.generated.ts) declares
 * @returns {string[]} empty when the set is valid
 */
export function catalogProblems(catalogs, requiredKeys = []) {
  const missing = LOCALES.filter(locale => !catalogs[locale]);
  if (missing.length) return missing.map(locale => `${locale}: catalog is missing`);

  const shape = LOCALES.flatMap(locale => shapeProblems(locale, catalogs[locale]));
  if (shape.length) return shape;

  const absent = LOCALES.flatMap(locale => {
    const present = new Set(extractContractKeys(catalogs[locale]));
    return requiredKeys
      .filter(key => !present.has(key))
      .map(key => `${locale}: required key ${key} is missing`);
  });
  const { diagnostics } = validateCatalogs({ sourceLocale: SOURCE_LOCALE, catalogs });
  return [
    ...absent,
    ...diagnostics
      .filter(d => d.severity === 'error')
      .map(d => `${d.locale ?? 'all'}: ${d.code}${d.key ? ` ${d.key}` : ''}: ${d.message}`),
  ];
}

/** The keys listed by the generated contract module. */
export function contractKeys(source) {
  const block = /keys:\s*\[([\s\S]*?)\]/.exec(source)?.[1];
  if (!block) throw new Error('could not read the keys of the generated contract');
  return [...block.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(match => match[1]);
}

const sorted = value =>
  isPlainObject(value)
    ? Object.fromEntries(
        Object.keys(value)
          .sort()
          .map(key => [key, sorted(value[key])])
      )
    : value;

/** One catalog, byte for byte the same for the same content whatever order it was delivered in. */
export const serialize = catalog => `${JSON.stringify(sorted(catalog), null, 2)}\n`;

/** All locales from a `{locale}` URL template. Throws on the first catalog it cannot obtain. */
export async function fetchCatalogs(remote = LIVE_REMOTE, { fetchImpl = fetch } = {}) {
  const entries = await Promise.all(
    LOCALES.map(async locale => {
      const url = remote.replace('{locale}', locale);
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`${url} answered HTTP ${response.status}`);
      return [locale, await response.json()];
    })
  );
  return Object.fromEntries(entries);
}

/**
 * What the live catalogs say about the committed snapshots.
 * `unavailable` | `invalid` | `missing-keys` | `stale` | `current`
 */
export async function freshness({ committed, requiredKeys, load = () => fetchCatalogs() }) {
  let live;
  try {
    live = await load();
  } catch (error) {
    return { state: 'unavailable', details: [error.message] };
  }
  const missing = LOCALES.flatMap(locale => {
    if (!isPlainObject(live[locale])) return [];
    const present = new Set(extractContractKeys(live[locale]));
    return requiredKeys.filter(key => !present.has(key)).map(key => `${locale}: ${key}`);
  });
  const problems = catalogProblems(live);
  if (problems.length) return { state: 'invalid', details: problems };
  if (missing.length) return { state: 'missing-keys', details: missing };
  const stale = LOCALES.filter(
    locale => !committed[locale] || serialize(committed[locale]) !== serialize(live[locale])
  );
  if (stale.length) return { state: 'stale', details: stale.map(l => `${l}.json differs`) };
  return { state: 'current', details: [] };
}
