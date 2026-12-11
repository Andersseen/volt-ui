import { expect, test } from './fixtures';

/**
 * The site's normal font loading, kept apart from the visual-parity harness (which serves a pinned
 * local Inter to both engines, Plan 20). The page asks Google Fonts for Inter 400–700 with
 * `display=swap` and names a system fallback stack, so text is readable before and without the web
 * font. Whether Google Fonts answers is outside this repository: when it does not, the test records
 * that and checks the fallback instead of failing on someone else's outage.
 */
test('the docs load Inter from Google Fonts, with a readable fallback', async ({ page }) => {
  const fontRequests: { url: string; ok: boolean }[] = [];
  page.on('requestfinished', async request => {
    if (!/fonts\.(googleapis|gstatic)\.com/.test(request.url())) return;
    const response = await request.response();
    fontRequests.push({ url: request.url(), ok: !!response?.ok() });
  });
  page.on('requestfailed', request => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) {
      fontRequests.push({ url: request.url(), ok: false });
    }
  });

  await page.goto('/docs/components/button');
  const stylesheet = page.locator(
    'link[rel="stylesheet"][href^="https://fonts.googleapis.com/css2"]'
  );
  await expect(stylesheet).toHaveAttribute('href', /family=Inter:wght@400;500;600;700/);
  await expect(stylesheet).toHaveAttribute('href', /display=swap/);

  const stack = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(stack.split(',')[0].replace(/["']/g, '').trim()).toBe('Inter');
  // The fallback a visitor reads while (or if) Inter does not arrive.
  expect(stack).toMatch(/system-ui|ui-sans-serif|sans-serif/);

  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // `document.fonts.check()` is true for a family with no faces at all; count loaded faces instead.
  const loaded = await page.evaluate(
    () =>
      [...document.fonts].filter(
        face => face.family.replace(/["']/g, '') === 'Inter' && face.status === 'loaded'
      ).length > 0
  );
  const reached = fontRequests.some(
    request => request.url.includes('fonts.googleapis.com') && request.ok
  );
  test.info().annotations.push({
    type: 'Google Fonts',
    description: reached ? `reached; Inter loaded: ${loaded}` : 'not reachable from this run',
  });
  if (reached) expect(loaded, 'Inter is in use once Google Fonts answered').toBe(true);
});
