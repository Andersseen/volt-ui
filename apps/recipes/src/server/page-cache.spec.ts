import { isCacheableRequest, isCacheableResponse, pageCacheKey } from './page-cache';

const at = (path: string) => new URL(path, 'https://recipes.voltui.dev');

describe('the page cache', () => {
  it('keeps pages asked for by their plain address', () => {
    for (const path of ['/', '/blocks', '/es/blocks/pricing', '/preview/blocks/hero']) {
      expect(isCacheableRequest('GET', at(path)), path).toBe(true);
    }
    for (const path of ['/blocks?q=modal', '/?utm_source=x', '/og/blocks-hero.jpg', '/api/x']) {
      expect(isCacheableRequest('GET', at(path)), path).toBe(false);
    }
    expect(isCacheableRequest('POST', at('/'))).toBe(false);
  });

  it('never keeps an error, a redirect, another type or a response with a cookie', () => {
    const html = new Headers({ 'content-type': 'text/html; charset=utf-8' });
    expect(isCacheableResponse(200, html)).toBe(true);
    expect(isCacheableResponse(404, html)).toBe(false);
    expect(isCacheableResponse(301, html)).toBe(false);
    expect(isCacheableResponse(200, new Headers({ 'content-type': 'application/json' }))).toBe(
      false
    );
    expect(
      isCacheableResponse(200, new Headers({ 'content-type': 'text/html', 'set-cookie': 'a=1' }))
    ).toBe(false);
  });

  it('separates languages and deployments', () => {
    const keys = [
      pageCacheKey(at('/blocks'), 'a'),
      pageCacheKey(at('/es/blocks'), 'a'),
      pageCacheKey(at('/blocks'), 'b'),
    ];
    expect(new Set(keys).size).toBe(3);
  });
});
