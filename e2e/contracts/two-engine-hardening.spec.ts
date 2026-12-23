import { expect, test, type Page } from '@playwright/test';

/**
 * Plan 29 in real browsers, on both engines: native disabled state and focus after a form control is
 * replaced, a bounded list over 10,000 rows with disabled ends, and where focus goes when a
 * pagination button disables itself. Fixture: `e2e/consumer/src/two-engine/hardening.ts`.
 */
const active = (page: Page) =>
  page.getByRole('combobox').evaluate(input => {
    const row = document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
    const list = document.querySelector('[role="listbox"]')!.getBoundingClientRect();
    const box = row?.getBoundingClientRect();
    return {
      name: row?.textContent?.trim() ?? null,
      position: row?.getAttribute('aria-posinset') ?? null,
      size: row?.getAttribute('aria-setsize') ?? null,
      visible: !!box && box.top >= list.top - 1 && box.bottom <= list.bottom + 1,
    };
  });

for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`production hardening (${engine})`, () => {
    let errors: string[];
    test.beforeEach(async ({ page }) => {
      errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`/two-engine.html#${engine}/hardening`);
      await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test('a replaced form control takes over the field: enabled, typed into, validated', async ({
      page,
    }) => {
      const email = page.getByRole('textbox', { name: 'Email' });
      const alerts = page.getByRole('switch', { name: 'Alerts' });
      await expect(email).toBeDisabled();
      await expect(alerts).toBeDisabled();

      await page.getByRole('button', { name: 'Replace controls' }).click();
      await expect(email).toBeEnabled();
      await expect(email).toHaveValue('');
      await expect(alerts).toBeEnabled();
      await expect(alerts).toHaveAttribute('aria-checked', 'true');

      // Leave with Tab: the message a blur inserts moves what is below it, under a pressed pointer too.
      await email.focus();
      await page.keyboard.press('Tab');
      await expect(email).toHaveAttribute('aria-invalid', 'true');
      await expect(email).toHaveAccessibleDescription('Email is required');
      await alerts.click();
      await email.fill('ada');
      await expect(email).not.toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByTestId('values')).toHaveText('ada|false');
    });

    test('ten thousand rows with disabled ends stay a bounded, navigable list', async ({
      page,
    }) => {
      const input = page.getByRole('combobox');
      const rows = page.getByRole('option');
      await input.click();
      if (!(await page.getByRole('listbox').isVisible())) await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('listbox')).toBeVisible();
      await expect(rows.first()).toBeVisible();
      expect(await rows.count()).toBeLessThan(40);

      // Ctrl, because plain Home / End move the caret of an editable combobox with Quartz.
      await page.keyboard.press('Control+Home');
      await expect
        .poll(() => active(page))
        .toEqual({ name: 'Row 4000', position: '4001', size: '10000', visible: true });
      await page.keyboard.press('Control+End');
      await expect
        .poll(() => active(page))
        .toEqual({ name: 'Row 5999', position: '6000', size: '10000', visible: true });
      await page.keyboard.press('ArrowUp');
      await expect.poll(async () => (await active(page)).name).toBe('Row 5998');
      expect(await rows.count()).toBeLessThan(40);

      await page.keyboard.press('Enter');
      await expect(input).toHaveValue('Row 5998');
      await expect(page.getByRole('listbox')).toHaveCount(0);
    });

    test('focus moves to the current page when a pagination button disables itself', async ({
      page,
    }) => {
      const pages = page.getByRole('navigation', { name: 'Pages' });
      const next = pages.getByRole('button', { name: /next/i });
      await next.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('page')).toHaveText('3');
      await expect(next).toBeDisabled();
      await expect(pages.locator('[aria-current="page"]')).toBeFocused();
    });
  });
}
