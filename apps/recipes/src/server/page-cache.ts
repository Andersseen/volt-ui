/**
 * The page cache of Recipes: what is kept in Cloudflare's Cache API (one copy per data center) and how.
 *
 * A page's HTML does not depend on who asks. The language is in the path, and the theme and the install
 * choices are applied in the browser from the visitor's own storage, so one copy serves everyone
 * (`e2e/recipes/page-cache.spec.ts` compares the HTML with and without cookies). If a page ever renders
 * something from a cookie or a header, it must stop being cached here first.
 */
/** Written by the build (`nitro.replace` in vite.config.ts); absent in the dev server and in tests. */
declare const __PAGE_CACHE_BUILD__: string | undefined;
export const BUILD = typeof __PAGE_CACHE_BUILD__ === 'string' ? __PAGE_CACHE_BUILD__ : 'dev';

export const PAGE_MAX_AGE_SECONDS = 300;
/** `hit` or `miss`; absent when the page is not cacheable. */
export const PAGE_CACHE_HEADER = 'x-page-cache';

/** Pages only, by their plain address: a query (a search, a campaign tag) would fill the cache with copies. */
export function isCacheableRequest(method: string, url: URL): boolean {
  return (
    method === 'GET' &&
    url.search === '' &&
    !url.pathname.startsWith('/api/') &&
    !/\.[a-z0-9]+$/i.test(url.pathname)
  );
}

/** Never an error, a 404, a redirect, or a response that carries a cookie. */
export function isCacheableResponse(status: number, headers: Headers): boolean {
  return (
    status === 200 &&
    (headers.get('content-type') ?? '').startsWith('text/html') &&
    !headers.has('set-cookie')
  );
}

/**
 * The key carries the build: a page kept from the previous deployment names files that no longer exist, so
 * every deployment starts empty.
 */
export function pageCacheKey(url: URL, build: string): string {
  return `${url.origin}${url.pathname}?build=${encodeURIComponent(build)}`;
}

interface PageStore {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}

/** Absent outside Cloudflare (the dev server, a Node build): every page is then rendered. */
export function pageStore(): PageStore | undefined {
  return (globalThis as { caches?: { default?: PageStore } }).caches?.default;
}
