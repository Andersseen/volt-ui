import { test, expect } from './fixtures';

test.describe('Button Demo Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/docs/components/button');
  });

  test('should load page and display title', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
  });

  test('should have working navigation', async ({ page }) => {
    await page.locator('header').getByRole('link', { name: 'Components', exact: true }).click();
    await expect(page).toHaveURL('/docs/components');
  });

  test('should render all variant buttons', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Solid' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Outline' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ghost' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Link' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Destructive' })).toBeVisible();
  });

  test('should render size variants', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Small (sm)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Default (md)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Large (lg)' })).toBeVisible();
  });

  test('should render disabled button', async ({ page }) => {
    const disabledButton = page.getByRole('button', { name: 'Disabled' });
    await expect(disabledButton).toBeVisible();
    await expect(disabledButton).toBeDisabled();
  });

  test('should render the install command of the selected distribution and backend', async ({
    page,
  }) => {
    const command = page.getByTestId('install-command');
    // One per Angular major: without the CDK's, npm cannot resolve the install on Angular 21.
    await expect(command).toHaveText([
      'pnpm add @voltui/components @angular/cdk@22',
      'pnpm add @voltui/components @angular/cdk@21',
    ]);
    await page.getByRole('radio', { name: 'CLI copy' }).first().click();
    await expect(command).toHaveText(['npx @voltui/cli add button']);
    await page.getByRole('radio', { name: 'Quartz (experimental)' }).click();
    await expect(command).toHaveText('npx @voltui/cli add button --base=quartz');
    await page.reload();
    await expect(command).toHaveText('npx @voltui/cli add button --base=quartz');
  });
});

test.describe('Card Demo Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/docs/components/card');
  });

  test('should load page and display title', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Card' })).toBeVisible();
  });

  test('should render card with form', async ({ page }) => {
    await expect(page.locator('input[placeholder="Name of your project"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Deploy', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  });
});

test.describe('Input Demo Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/docs/components/input');
  });

  test('should load page and display title', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /input/i })).toBeVisible();
  });

  test('should render email input', async ({ page }) => {
    // The example's field; the playground below it has an "Email" field of its own.
    await expect(page.getByRole('textbox', { name: 'Email' }).first()).toBeVisible();
  });

  test('should render textarea', async ({ page }) => {
    // Named by its <volt-label htmlFor>, which only started working in 1.1 (it used to fall
    // back to the placeholder). The page is a Doqs Markdown page since 1.x; the example is
    // apps/web/src/app/doqs/examples/input-example.ts.
    await expect(page.getByRole('textbox', { name: 'Message' })).toBeVisible();
  });
});
