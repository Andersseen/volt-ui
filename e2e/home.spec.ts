import { test, expect } from './fixtures';

test.describe('Official landing page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('communicates the product and exposes the primary journeys', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'Angular UI components you can install or own.' })
    ).toBeVisible();
    // The npm package first, the CLI copy second.
    await expect(page.getByTestId('hero-package').first()).toContainText(
      'npm install @voltui/components @angular/cdk@22'
    );
    await expect(page.getByTestId('hero-copy').first()).toContainText(
      'npx @voltui/cli add button dialog form-field'
    );
    await expect(page.getByRole('link', { name: 'Quickstart' }).first()).toHaveAttribute(
      'href',
      '/docs/quickstart'
    );
    await expect(page.getByRole('link', { name: 'Browse components' }).first()).toBeVisible();
    await expect(page.getByRole('list', { name: 'Project facts' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Use it before you install it.' })
    ).toBeVisible();
  });

  test('shows the source next to the real component it renders', async ({ page }) => {
    const card = page.locator('.hero-source');

    // The card's point is that the code and the rendered component are the same thing, so
    // change the attribute and assert on both, not on decorative copy.
    await expect(card.locator('pre')).toContainText('<volt-button variant="solid">');
    await expect(card.locator('.stage volt-button')).toBeVisible();

    await card.getByRole('radio', { name: 'outline' }).click();
    await expect(card.locator('pre')).toContainText('variant="outline"');

    await card.getByRole('radio', { name: 'switch' }).click();
    await expect(card.locator('.stage volt-switch')).toBeVisible();
    await expect(card).toContainText("import { VoltSwitch } from '@voltui/components'");
  });

  test('has a settings screen that works with the keyboard alone', async ({ page }) => {
    const screen = page.locator('app-settings-screen');
    await screen.scrollIntoViewIfNeeded();
    const email = screen.getByRole('textbox', { name: 'Contact email' });
    await expect(screen.getByText(/Finish the address/)).toBeVisible();
    // Hydrated when it comes near: what is typed before that would reach nobody.
    await expect(screen.locator('[jsaction]')).toHaveCount(0);
    await email.focus();
    await page.keyboard.press('End');
    await page.keyboard.type('.com');
    await expect(screen.getByText(/Finish the address/)).toHaveCount(0);

    await page.keyboard.press('Tab');
    await expect(screen.getByRole('combobox', { name: 'Region' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('option', { name: 'Asia' }).click();
    await screen.getByRole('button', { name: 'Save changes' }).press('Enter');
    await expect(page.getByText('ana@example.com · Asia')).toBeVisible();
    // The page's own text must not show through a toast that floats over it.
    const saved = page.locator('volt-toast', { hasText: 'Asia' });
    const solid = await saved.evaluate(toast => {
      const context = document.createElement('canvas').getContext('2d')!;
      context.fillStyle = getComputedStyle(toast).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[3];
    });
    expect(solid).toBe(255);

    const remove = screen.getByRole('button', { name: 'Delete project' });
    await remove.press('Enter');
    const dialog = page.getByRole('alertdialog', { name: 'Delete this project?' });
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(remove).toBeFocused();
  });

  test('keeps decorative catalog previews out of keyboard focus', async ({ page }) => {
    await page.goto('/docs/components');
    const preview = page.locator('app-component-preview').first();
    const focusable = preview.locator('button, a, input, [tabindex]:not([tabindex="-1"])').first();

    await expect(preview).toHaveAttribute('aria-hidden', 'true');
    await expect(preview).toHaveAttribute('inert', '');
    await expect(focusable).toBeAttached();

    const receivedFocus = await focusable.evaluate(element => {
      (element as HTMLElement).focus();
      return document.activeElement === element;
    });
    expect(receivedFocus).toBe(false);
  });

  test('keeps the complete landing page inside a mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();

    await expect(
      page.getByRole('heading', { name: 'Angular UI components you can install or own.' })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Quickstart' }).first()).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // The scrollWidth check above cannot see content that overflows and is then
    // silently clipped by `overflow-hidden` on <main> — which is exactly how the
    // hero column used to run past the right edge on a phone. Assert the far edge
    // of the install command bar stays inside the viewport instead.
    // The hero's bar: the install section further down has the same one.
    const copyCommand = page.getByRole('button', { name: 'Copy the install command' }).first();
    const box = await copyCommand.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  });

  test('centers a width-constrained component demo in its preview frame', async ({ page }) => {
    await page.goto('/docs/components/search');

    const frame = page.locator('.min-h-\\[400px\\]').first();
    const demo = frame.locator('volt-search');
    const frameBox = await frame.boundingBox();
    const demoBox = await demo.boundingBox();
    expect(frameBox).not.toBeNull();
    expect(demoBox).not.toBeNull();

    // Equal gutters either side: the demo constrains its own width (max-w-md), so
    // it must be centered by the preview container rather than pinned left.
    const leftGap = demoBox!.x - frameBox!.x;
    const rightGap = frameBox!.x + frameBox!.width - (demoBox!.x + demoBox!.width);
    expect(Math.abs(leftGap - rightGap)).toBeLessThanOrEqual(2);
  });
});
