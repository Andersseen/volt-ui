/**
 * Server-side cache of the Glossa catalogs, so no visitor waits for Glossa.
 *
 * Glossa answers with `cache-control: no-store` and is a network round trip away; asking it during
 * every server render added its whole latency to every page, and an outage turned every page into a
 * 500. A render now reads, in this order:
 *
 *   1. memory   the copy this worker isolate holds
 *   2. edge     Cloudflare's Cache API, shared by the isolates of one data center
 *   3. snapshot the catalogs Glossa served when this deployment was built (catalog-snapshot.ts)
 *
 * and always renders with what it has. A copy older than `freshMs` is replaced in the background
 * (`waitUntil`), for the next visitor. A refresh that fails or times out changes nothing.
 *
 * The middleware of each app (`src/server/middleware/i18n.ts`) fills the store before the page
 * renders, and the loader in `i18n.ts` reads it. They are compiled into different bundles (Nitro's
 * and Vite's), so the store lives on `globalThis` instead of in a module.
 */

export type Catalog = Readonly<Record<string, unknown>>;

export interface CatalogEntry {
  readonly catalog: Catalog;
  /** When Glossa served it, in epoch milliseconds. */
  readonly fetchedAt: number;
}

export interface CatalogSnapshot {
  /**
   * Where the build read the catalogs: a URL with `{locale}`. The worker refreshes from the same
   * place. It travels here because Nitro's bundle does not see the build's `VITE_I18N_REMOTE`.
   */
  readonly remote: string;
  readonly locales: readonly string[];
  readonly sourceLocale: string;
  readonly fetchedAt: number;
  readonly catalogs: Readonly<Record<string, Catalog>>;
}

/** The part of Cloudflare's `caches.default` this uses. */
export interface EdgeCache {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}

export interface CatalogCacheOptions {
  readonly snapshot: CatalogSnapshot;
  readonly fetch?: (url: string, init: RequestInit) => Promise<Response>;
  readonly edge?: () => EdgeCache | undefined;
  readonly now?: () => number;
  /** Age after which a copy is replaced in the background. */
  readonly freshMs?: number;
  /** Longest a refresh waits for Glossa. */
  readonly timeoutMs?: number;
  /** Longest a render waits for the edge copy; past it the snapshot is used. */
  readonly edgeTimeoutMs?: number;
  /** Pause between attempts, so an outage is not hammered by every visit. */
  readonly retryMs?: number;
}

const STORE = Symbol.for('volt-ui.i18n.catalogs');
/** How long a data center keeps a copy nobody refreshed. A newer snapshot still wins over it. */
const EDGE_MAX_AGE_S = 24 * 60 * 60;

type Store = Map<string, CatalogEntry>;
const holder = globalThis as { [STORE]?: Store };

/** The catalog a server render should use. Always undefined in a browser, where nothing fills it. */
export const storedCatalog = (locale: string): Catalog | undefined =>
  holder[STORE]?.get(locale)?.catalog;

const isCatalog = (value: unknown): value is Catalog =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length > 0;

const platformEdge = (): EdgeCache | undefined =>
  (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches?.default;

export function createCatalogCache(options: CatalogCacheOptions) {
  const {
    snapshot,
    fetch: request = (input, init) => globalThis.fetch(input, init),
    edge = platformEdge,
    now = Date.now,
    freshMs = 5 * 60_000,
    timeoutMs = 3_000,
    edgeTimeoutMs = 100,
    retryMs = 30_000,
  } = options;
  const url = (locale: string) => snapshot.remote.replace('{locale}', encodeURIComponent(locale));
  const store = (holder[STORE] ??= new Map());
  const nextAttempt = new Map<string, number>();

  // Not the catalog's own URL: `caches.default` is shared with `fetch`, and a refresh must not be
  // answered with the copy it is about to replace.
  const edgeKey = (locale: string) => `${url(locale)}?volt-ui-edge-copy`;

  const adopt = (locale: string, entry: CatalogEntry) => {
    const current = store.get(locale);
    if (!current || entry.fetchedAt > current.fetchedAt) store.set(locale, entry);
  };

  async function readEdge(locale: string): Promise<CatalogEntry | undefined> {
    try {
      const response = await edge()?.match(edgeKey(locale));
      if (!response) return undefined;
      const entry = (await response.json()) as Partial<CatalogEntry>;
      return isCatalog(entry.catalog) && typeof entry.fetchedAt === 'number'
        ? { catalog: entry.catalog, fetchedAt: entry.fetchedAt }
        : undefined;
    } catch {
      return undefined;
    }
  }

  async function refresh(locale: string): Promise<void> {
    try {
      // Another isolate of this data center may have done it already.
      const shared = await readEdge(locale);
      if (shared) adopt(locale, shared);
      if (shared && now() - shared.fetchedAt < freshMs) return;

      const response = await request(url(locale), { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const catalog: unknown = await response.json();
      if (!isCatalog(catalog)) throw new Error('not a catalog');
      const entry: CatalogEntry = { catalog, fetchedAt: now() };
      adopt(locale, entry);
      await edge()?.put(
        edgeKey(locale),
        new Response(JSON.stringify(entry), {
          headers: {
            'content-type': 'application/json',
            'cache-control': `public, max-age=${EDGE_MAX_AGE_S}`,
          },
        })
      );
    } catch (error) {
      console.warn(
        `[i18n] kept the cached "${locale}" catalog: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  return {
    /**
     * Makes sure every locale has a catalog to render with, and hands `waitUntil` a refresh for each
     * one that is due. Resolves without waiting for Glossa.
     */
    async prepare(
      locales: readonly string[],
      waitUntil: (promise: Promise<unknown>) => void
    ): Promise<void> {
      await Promise.all(
        locales.map(async locale => {
          let due = false;
          if (!store.has(locale)) {
            const built = snapshot.catalogs[locale];
            if (built) adopt(locale, { catalog: built, fetchedAt: snapshot.fetchedAt });
            // The newer of the two: after a deployment the edge can hold a copy that is older than
            // the build and lacks the keys it uses.
            const shared = await Promise.race([
              readEdge(locale),
              new Promise<undefined>(done => setTimeout(done, edgeTimeoutMs)),
            ]);
            if (shared) adopt(locale, shared);
            // A build can be days old, whatever its age says about this isolate: always check once.
            due = store.get(locale)?.catalog === built;
          }
          const entry = store.get(locale);
          due ||= !entry || now() - entry.fetchedAt >= freshMs;
          if (!due || now() < (nextAttempt.get(locale) ?? 0)) return;
          nextAttempt.set(locale, now() + retryMs);
          waitUntil(refresh(locale));
        })
      );
    },
  };
}

/** The catalogs a page needs: its own language and the source one, which fills any gap. */
export function catalogsForPath(
  path: string,
  { locales, sourceLocale }: Pick<CatalogSnapshot, 'locales' | 'sourceLocale'>
): readonly string[] {
  const pathname = path.split(/[?#]/)[0];
  if (/^\/api(\/|$)/.test(pathname) || /\.\w+$/.test(pathname)) return [];
  const prefix = pathname.split('/')[1];
  return prefix !== sourceLocale && locales.includes(prefix)
    ? [sourceLocale, prefix]
    : [sourceLocale];
}
