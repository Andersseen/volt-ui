import { expect, test } from '../fixtures';

test.describe('Entry page', () => {
  test('the phone width is a real phone viewport, in the theme on screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/layouts/sidebar');
    await page.waitForLoadState('networkidle');

    await page.getByRole('radio', { name: 'Mobile' }).click();
    const frame = page.frameLocator('app-showcase-preview iframe');
    await expect(frame.locator('app-sidebar-layout')).toBeVisible();

    // Breakpoints inside it answer to 390 px, whatever the window is.
    expect(await frame.locator('html').evaluate(() => innerWidth)).toBe(390);
    // The entry alone: none of the site around it.
    await expect(frame.locator('app-header, app-footer')).toHaveCount(0);

    // The header's switch reaches it without a reload.
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await expect(frame.locator('html')).toHaveClass(/dark/);
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
    await expect(frame.locator('html')).not.toHaveClass(/dark/);
  });

  test('only the isolated entry may be framed, and only by this site', async ({ request }) => {
    test.skip((process.env['E2E_SERVER'] ?? 'dev') === 'dev', 'headers come from the worker');
    const frameOptions = async (path: string) =>
      (await request.get(path)).headers()['x-frame-options'];

    expect(await frameOptions('/preview/blocks/hero')).toBe('SAMEORIGIN');
    expect(await frameOptions('/es/preview/layouts/kanban')).toBe('SAMEORIGIN');
    expect(await frameOptions('/')).toBe('DENY');
    expect(await frameOptions('/blocks/hero')).toBe('DENY');
  });

  test('the isolated page is interactive and stays out of search', async ({ page }) => {
    await page.goto('/preview/blocks/pricing');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.getByRole('switch').click();
    await expect(page.getByText('$24', { exact: true })).toBeVisible();
  });

  test('moves to the next block of the category', async ({ page }) => {
    await page.goto('/blocks/pricing');
    await page.waitForLoadState('networkidle');

    await page
      .getByRole('navigation', { name: 'Previous and next pages' })
      .getByRole('link', { name: /Plan Comparison/ })
      .click();
    await expect(page).toHaveURL(/\/blocks\/pricing-compare$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Plan Comparison' })).toBeVisible();
  });
});
