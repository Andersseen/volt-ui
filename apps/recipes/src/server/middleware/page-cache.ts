import { defineEventHandler, getRequestURL, setHeader } from 'h3';
import {
  BUILD,
  isCacheableRequest,
  PAGE_CACHE_HEADER,
  pageCacheKey,
  pageStore,
} from '../page-cache';

/** Answers with the copy a previous visit left. `plugins/page-cache.ts` is what leaves it. */
export default defineEventHandler(async event => {
  const store = pageStore();
  const url = getRequestURL(event);
  if (!store || !isCacheableRequest(event.method, url)) return undefined;

  // The cache is a shortcut: if it fails, the page is rendered.
  const kept = await store.match(pageCacheKey(url, BUILD)).catch(() => undefined);
  if (!kept) return undefined;

  const page = await kept.text();
  kept.headers.forEach((value, name) => {
    // Written for the Cache API, not for the browser, which asks again on every visit as before.
    if (name !== 'cache-control' && name !== 'content-length') setHeader(event, name, value);
  });
  setHeader(event, PAGE_CACHE_HEADER, 'hit');
  return page;
});
