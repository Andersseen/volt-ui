import { expect, test } from '@playwright/test';

/** Status and head come from the worker; the Vite dev server answers 200 to everything. */
test.skip(process.env['E2E_SERVER'] !== 'wrangler', 'needs the built worker (E2E_SERVER=wrangler)');

const MISSING = [
  { path: '/this-page-does-not-exist', title: 'This page does not exist', prefix: '' },
  { path: '/docs/components/nope', title: 'This page does not exist', prefix: '' },
  { path: '/es/zzz', title: 'Esta página no existe', prefix: '/es' },
  { path: '/es/docs/nope', title: 'Esta página no existe', prefix: '/es' },
  { path: '/uk/a/b/c', title: 'Такої сторінки немає', prefix: '/uk' },
];

for (const { path, title, prefix } of MISSING) {
  test(`${path} answers 404 with a page that helps`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', error => problems.push(error.message));
    page.on('console', message => {
      // The browser itself logs the 404 of the document.
      if (message.type() === 'error' && !message.text().includes('status of 404')) {
        problems.push(message.text());
      }
    });

    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page).toHaveTitle(new RegExp(title));
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel=canonical], link[rel=alternate][hreflang]')).toHaveCount(0);

    const main = page.getByRole('main');
    for (const target of ['/docs/components', '/docs/quickstart', '/']) {
      const href = `${prefix}${target}`.replace(/(.)\/$/, '$1');
      await expect(main.locator(`a[href="${href}"]`)).toBeVisible();
    }
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
  });
}

// The catch-all must stay behind every other route: these redirects depend on it.
for (const prefix of ['', '/es', '/uk']) {
  test(`${prefix}/docs still leads to the introduction`, async ({ page }) => {
    const answer = await page.request.get(`${prefix}/docs`, { maxRedirects: 0 });
    expect(answer.status()).toBe(301);
    expect(answer.headers()['location']).toMatch(new RegExp(`${prefix}/docs/introduction$`));
    await page.goto(`${prefix}/docs`);
    await expect(page).toHaveURL(new RegExp(`${prefix}/docs/introduction$`));
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  });
}
