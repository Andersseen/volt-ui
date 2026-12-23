import { gzipSync } from 'node:zlib';
import { expect, test } from '../fixtures';

/**
 * What a visitor downloads before touching anything. The site once sent every page the Markdown
 * reader of the guides, the source of all 47 blocks and a code editor below the fold; each of those
 * came back unnoticed through one import, which is what these limits are for.
 */
const KB = 1024;

test.describe('Page weight', () => {
  test.skip(
    (process.env['E2E_SERVER'] ?? 'dev') === 'dev',
    'the dev server sends unbundled modules'
  );

  for (const [path, limit] of [
    ['/', 350],
    ['/blocks', 450],
    ['/blocks/hero', 450],
    ['/layouts/kanban', 450],
  ] as const) {
    test(`${path} loads under ${limit} KB of compressed JavaScript`, async ({ page }) => {
      const sizes = new Map<string, Promise<number>>();
      page.on('response', response => {
        if (/\.m?js$/.test(new URL(response.url()).pathname)) {
          sizes.set(
            response.url(),
            response.body().then(body => gzipSync(body).length)
          );
        }
      });

      await page.goto(path);
      await page.waitForLoadState('networkidle');

      const total = (await Promise.all(sizes.values())).reduce((sum, size) => sum + size, 0);
      expect(total).toBeGreaterThan(0);
      expect(total / KB).toBeLessThan(limit);
    });
  }

  test('the code editor arrives when the source nears the screen', async ({ page }) => {
    const editor = /web-editor-lite\.min\.js/;
    const requests: string[] = [];
    page.on('request', request => requests.push(request.url()));

    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/blocks/dashboard');
    await page.waitForLoadState('networkidle');
    expect(requests.filter(url => editor.test(url))).toEqual([]);

    await page.locator('app-code-editor').first().scrollIntoViewIfNeeded();
    await expect(page.locator('vertex-editor-lite').first()).toBeVisible();
    expect(requests.some(url => editor.test(url))).toBe(true);
  });

  test('serves its own fonts, in Latin and in Cyrillic', async ({ page }) => {
    const external: string[] = [];
    page.on('request', request => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) external.push(request.url());
    });

    await page.goto('/uk');
    await page.waitForLoadState('networkidle');
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter(face => face.family.replace(/["']/g, '') === 'Inter' && face.status === 'loaded')
        .map(face => face.unicodeRange);
    });

    expect(external).toEqual([]);
    expect(loaded.some(range => /U\+0*0-0*FF/i.test(range))).toBe(true);
    expect(loaded.some(range => /U\+0*400-0*45F/i.test(range))).toBe(true);
  });
});
