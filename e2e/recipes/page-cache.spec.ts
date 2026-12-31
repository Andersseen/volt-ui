import { expect, test, type APIRequestContext } from '@playwright/test';

const COOKIES = [
  '__Secure-volt-theme=1.sage.brutal.dark.spacious',
  'volt-theme=1.sage.brutal.dark.spacious',
  'locale=es',
].join('; ');

/** What a render numbers as it goes (generated ids) differs between two renders of the same page. */
const comparable = (html: string) => html.replace(/\d+/g, 'N');
const get = (request: APIRequestContext, path: string, headers: Record<string, string> = {}) =>
  request.get(path, { headers, maxRedirects: 0 });

for (const path of [
  '/',
  '/blocks',
  '/es/blocks',
  '/uk/layouts',
  '/blocks/pricing',
  '/patterns/data-table',
]) {
  test(`${path} is the same HTML whoever asks, so one copy can serve everyone`, async ({
    request,
  }) => {
    // With a query the page is always rendered, so this compares two renders and not one copy.
    const plain = await get(request, `${path}?rendered`);
    const other = await get(request, `${path}?rendered`, {
      cookie: COOKIES,
      'accept-language': 'uk,es;q=0.8',
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)',
      'sec-ch-prefers-color-scheme': 'dark',
    });
    expect(plain.headers()['x-page-cache']).toBeUndefined();
    expect(comparable(await other.text())).toBe(comparable(await plain.text()));
  });
}

test('a second visit gets the kept copy, with the same headers and no browser caching', async ({
  request,
}) => {
  test.skip(process.env['E2E_SERVER'] !== 'wrangler', 'the Cache API only exists in the worker');
  const path = '/es/layouts';
  const first = await get(request, path);
  // Kept once the first answer has left.
  await expect
    .poll(async () => (await get(request, path)).headers()['x-page-cache'], { timeout: 5_000 })
    .toBe('hit');
  const second = await get(request, path);
  expect(comparable(await second.text())).toBe(comparable(await first.text()));
  for (const name of ['x-frame-options', 'x-content-type-options', 'content-type']) {
    expect(second.headers()[name], name).toBe(first.headers()[name]);
  }
  expect(second.headers()['cache-control']).toBeUndefined();
});

test('errors and searches are never kept', async ({ request }) => {
  for (const path of ['/blocks/nope', '/blocks?q=modal']) {
    await get(request, path);
    expect((await get(request, path)).headers()['x-page-cache'], path).toBeUndefined();
  }
});
