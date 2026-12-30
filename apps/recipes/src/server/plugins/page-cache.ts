import { getRequestURL, getResponseHeaders, getResponseStatus, setHeader, type H3Event } from 'h3';
import {
  BUILD,
  isCacheableRequest,
  isCacheableResponse,
  PAGE_CACHE_HEADER,
  PAGE_MAX_AGE_SECONDS,
  pageCacheKey,
  pageStore,
} from '../page-cache';

/** The part of Nitro's plugin argument used here: `nitropack` is Analog's dependency, not ours. */
interface NitroHooks {
  readonly hooks: {
    hook(
      name: 'beforeResponse',
      run: (event: H3Event, response: { readonly body?: unknown }) => void
    ): void;
  };
}

/** Keeps a rendered page for the next visits, after this one has its answer. */
export default function pageCachePlugin(nitro: NitroHooks): void {
  nitro.hooks.hook('beforeResponse', (event, response) => {
    const store = pageStore();
    const url = getRequestURL(event);
    if (!store || !isCacheableRequest(event.method, url)) return;

    const headers = new Headers();
    for (const [name, value] of Object.entries(getResponseHeaders(event))) {
      if (value !== undefined) headers.set(name, String(value));
    }
    if (headers.has(PAGE_CACHE_HEADER) || typeof response.body !== 'string') return;
    // h3 names the type of a page after this hook; the page itself says it is one.
    if (!headers.has('content-type') && /^\s*<!doctype html/i.test(response.body)) {
      headers.set('content-type', 'text/html');
    }
    if (!isCacheableResponse(getResponseStatus(event), headers)) return;

    headers.set('cache-control', `public, max-age=${PAGE_MAX_AGE_SECONDS}`);
    const key = pageCacheKey(url, BUILD);
    event.waitUntil(
      store.put(key, new Response(response.body, { headers })).catch(() => undefined)
    );
    setHeader(event, PAGE_CACHE_HEADER, 'miss');
  });
}
