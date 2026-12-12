import { expect, test } from '../fixtures';

/**
 * The workflow patterns in a real browser, where jsdom's timing hides what users meet: when a
 * microtask runs relative to zoneless change detection, and what moves under the pointer between
 * press and release.
 */
test.describe('Settings form pattern', () => {
  test('an invalid Save with the mouse submits and focuses the first invalid field', async ({
    page,
  }) => {
    await page.goto('/patterns/settings-form');
    await page.waitForLoadState('networkidle');
    const form = page.locator('app-settings-form-recipe');
    const name = form.getByLabel('Name');

    await name.fill('');
    // Pressing Save takes the focus off the field; nothing may move under the pointer meanwhile.
    await form.getByRole('button', { name: 'Save changes' }).click();

    await expect(form.getByText('Enter your name.')).toBeVisible();
    await expect(name).toBeFocused();
  });

  test('a failed save keeps the input and a second Save retries', async ({ page }) => {
    await page.goto('/patterns/settings-form');
    await page.waitForLoadState('networkidle');
    const form = page.locator('app-settings-form-recipe');

    await form.getByLabel('Email').fill('ada@fail.test');
    await form.getByRole('button', { name: 'Save changes' }).click();
    await expect(form.getByText('Could not save your settings')).toBeVisible();
    await expect(form.getByLabel('Email')).toHaveValue('ada@fail.test');

    await form.getByLabel('Email').fill('ada@example.com');
    await form.getByRole('button', { name: 'Save changes' }).click();
    await expect(form.getByText('Settings saved')).toBeVisible();
  });
});

test.describe('Settings form pattern: virtualized time zone', () => {
  test('mounts a window of the list, reaches both ends and keeps the choice', async ({ page }) => {
    await page.goto('/patterns/settings-form');
    // Server-rendered HTML shows before hydration; interact only once the page is live.
    await page.waitForLoadState('networkidle');
    const form = page.locator('app-settings-form-recipe');
    const zone = form.getByRole('combobox', { name: 'Time zone' });
    await zone.click();
    const options = page.getByRole('option');
    // The list opens at the current value.
    await expect(page.getByRole('option', { name: 'Europe/Madrid' })).toBeInViewport();
    // The trigger keeps focus a frame after the list appears.
    await expect(zone).toBeFocused();
    expect(await options.count()).toBeLessThan(60);
    await page.keyboard.press('End');
    const last = options.last();
    await expect(last).toBeInViewport();
    const [position, size] = await last.evaluate(el => [
      el.getAttribute('aria-posinset'),
      el.getAttribute('aria-setsize'),
    ]);
    expect(position).toBe(size);
    expect(Number(size)).toBeGreaterThan(300);
    const chosen = (await last.textContent())!.trim();
    await page.keyboard.press('Enter');
    await expect(zone).toContainText(chosen);
    await expect(zone).toBeFocused();
    await expect(form).toHaveAttribute('data-state', 'dirty');
  });
});
