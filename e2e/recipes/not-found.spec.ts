import { expect, test } from '@playwright/test';

/** Status and head come from the worker; the Vite dev server answers 200 to everything. */
test.skip(process.env['E2E_SERVER'] !== 'wrangler', 'needs the built worker (E2E_SERVER=wrangler)');

const MISSING = [
  { path: '/no-existe', title: 'This page does not exist', prefix: '' },
  { path: '/blocks/no-existe', title: 'This page does not exist', prefix: '' },
  { path: '/layouts/no-existe', title: 'This page does not exist', prefix: '' },
  { path: '/patterns/no-existe', title: 'This page does not exist', prefix: '' },
  { path: '/recipes/no-existe', title: 'This page does not exist', prefix: '' },
  { path: '/es/zzz', title: 'Esta página no existe', prefix: '/es' },
  { path: '/uk/blocks/zzz', title: 'Такої сторінки немає', prefix: '/uk' },
];

for (const { path, title, prefix } of MISSING) {
  test(`${path} answers 404 with a way back into the catalog`, async ({ page }) => {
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
    await expect(main.locator('app-catalog-card')).toHaveCount(3);
    await expect(main.locator(`a[href="${prefix}/blocks"]`)).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);

    await main.getByRole('searchbox').fill('pricing');
    await main.getByRole('searchbox').press('Enter');
    await expect(page).toHaveURL(new RegExp(`${prefix}/blocks\\?q=pricing$`));
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(title);
  });
}
