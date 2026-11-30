import { expect, test } from '../fixtures';
import { STARTERS } from '../../apps/recipes/src/app/lib/starters-metadata';

/**
 * The starters showcase and the CLI install panel, in a real browser: the listing, the admin
 * starter's preview navigating its own routes, the website starter running, the command following
 * the distribution mode, and a translated page.
 */
test.describe('starters', () => {
  test('/starters lists both starters with working links, and the header links to it', async ({
    page,
  }) => {
    await page.goto('/starters');
    await expect(page.getByRole('heading', { level: 1, name: 'Starters' })).toBeVisible();
    for (const starter of STARTERS) {
      await expect(page.locator(`main a[href="${starter.path}"]`)).toBeVisible();
    }
    await expect(page.locator('header a[href="/starters"]').first()).toBeAttached();
  });

  test('the admin preview navigates with its own routes and stays hydrated', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/starters/admin');
    await expect(page.getByRole('heading', { level: 1, name: 'Admin application' })).toBeVisible();
    const preview = page.locator('[data-starter-preview]');
    await expect(preview.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
    await preview.getByRole('link', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/starters\/admin\/settings$/);
    await expect(preview.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await expect(preview.getByRole('textbox', { name: 'Name' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the preview routes are kept out of the index; the landing page is indexable', async ({
    page,
  }) => {
    await page.goto('/starters/admin/settings');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.goto('/starters/admin');
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    await expect(page).toHaveTitle(/Admin application/);
  });

  test('the website starter runs inside the page with its sections', async ({ page }) => {
    await page.goto('/starters/website');
    const preview = page.locator('[data-starter-preview]');
    for (const id of ['product', 'pricing', 'faq', 'start']) {
      await expect(preview.locator(`#${id}`)).toBeAttached();
    }
    await expect(
      page.getByText('npx @voltui/cli starter add website --mode=package')
    ).toBeVisible();
  });

  test('a composition page offers the CLI command in the selected mode', async ({ page }) => {
    await page.goto('/patterns/settings-form');
    const command = 'npx @voltui/cli composition add recipes/settings-form';
    await expect(page.getByText(`${command} --mode=package`)).toBeVisible();
    // The toggle works once the page has hydrated: retry the click until it takes effect.
    await expect(async () => {
      await page.getByText('CLI copy', { exact: true }).first().click();
      await expect(page.getByText(`${command} --mode=copy`)).toBeVisible({ timeout: 1000 });
    }).toPass();
  });

  test('the starters page is translated', async ({ page }) => {
    await page.goto('/es/starters');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Plantillas de inicio' })
    ).toBeVisible();
  });
});
