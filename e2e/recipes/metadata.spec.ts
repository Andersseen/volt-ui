import { expect, test } from '@playwright/test';
import { APP_ENTRIES } from '../../apps/recipes/src/app/lib/seo/seo-catalog';

/** What a search result and a shared link show, read from the worker's HTML. */
test.skip(process.env['E2E_SERVER'] !== 'wrangler', 'needs the built worker (E2E_SERVER=wrangler)');

const content = (html: string, property: string) =>
  html.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1] ?? '';

test('every page has its own title, and every entry its own picture', async ({ request }) => {
  test.setTimeout(120_000);
  const titles = new Map<string, string>();
  const images = new Map<string, string>();
  for (const { kind, path } of APP_ENTRIES) {
    const html = await (await request.get(path)).text();
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    expect(title).not.toBe('');
    // The starters are named after what they are; everything else says "Angular".
    if (kind !== 'starters') expect(title).toContain('Angular');
    expect(titles.get(title), `${path} repeats the title "${title}"`).toBeUndefined();
    titles.set(title, path);

    if (kind !== 'entry') continue;
    const image = new URL(content(html, 'og:image'));
    expect(image.origin).toBe('https://recipes.voltui.dev');
    expect(images.get(image.pathname), `${path} repeats ${image.pathname}`).toBeUndefined();
    images.set(image.pathname, path);
    const picture = await request.get(image.pathname, { maxRedirects: 0 });
    expect(picture.status(), `${image.pathname}: run pnpm generate:entry-images`).toBe(200);
    expect(picture.headers()['content-type']).toContain('image/jpeg');
  }
  expect(images.size).toBeGreaterThan(50);
});
