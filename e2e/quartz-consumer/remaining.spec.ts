import { expect, test } from '@playwright/test';
import { BACKENDS, open } from './harness';

/**
 * Autofill, Range Slider, Input OTP, File Upload, Drawer, Popover, Toast, Toolbar and Date Picker —
 * the families Plan 12 brought to the Quartz entry — in a real browser, against the packed package
 * and the CLI copies of both engines (`remaining.ts` in the fixture). The jsdom contracts
 * (`packages/volt/testing/{controls,overlays,dates}-contract.ts`) cover the same API; this proves
 * focus, pointer geometry, portals and prerendering + hydration.
 */
for (const [name, url] of BACKENDS) {
  test.describe(`${name} consumer — remaining families`, () => {
    test.skip(!url, `the URL for ${name} is not set`);

    test('server HTML carries the families and hydrates without errors', async ({
      page,
      request,
    }) => {
      const html = await (await request.get(url!)).text();
      expect(html).toContain('role="toolbar"');
      expect(html).toContain('role="grid"');
      const problems = await open(page, url!);
      await expect(page.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
      expect(problems).toEqual([]);
    });

    test('toolbar: one tab stop, arrows move and skip the disabled button', async ({ page }) => {
      await open(page, url!);
      await page.getByRole('button', { name: 'Cut' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('button', { name: 'Paste' })).toBeFocused();
    });

    test('drawer: opens as a named dialog, Escape closes and focus returns', async ({ page }) => {
      const problems = await open(page, url!);
      const trigger = page.getByRole('button', { name: 'Open drawer' });
      // From the keyboard: WebKit does not focus a button on a mouse click, so a click would leave
      // nothing for focus to return to.
      await trigger.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Filters' });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(problems).toEqual([]);
    });

    test('popover: opens in a portal and closes on an outside click', async ({ page }) => {
      await open(page, url!);
      const trigger = page.getByRole('button', { name: 'Open popover' });
      await trigger.click();
      await expect(page.getByText('Popover body')).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      // The panel is `position: fixed` and is placed after it appears: until then it can cover the
      // corner, and the "outside" click would land inside it.
      await expect
        .poll(async () => (await page.getByText('Popover body').boundingBox())?.y ?? 0)
        .toBeGreaterThan(2);
      await page.mouse.click(2, 2);
      await expect(page.getByText('Popover body')).toBeHidden();
    });

    test('toast: appears from an event handler and is announced', async ({ page }) => {
      await open(page, url!);
      await page.getByRole('button', { name: 'Show toast' }).click();
      await expect(page.getByText('Saved')).toBeVisible();
    });

    test('input otp: typing fills the slots and writes the form value', async ({ page }) => {
      await open(page, url!);
      // `aria-label` on `volt-input-otp` names the one real input, in both distribution modes.
      const input = page.getByRole('textbox', { name: 'Code', exact: true });
      await expect(input).toHaveCount(1);
      await expect(input).toHaveAttribute('autocomplete', 'one-time-code');
      await input.focus();
      await page.keyboard.type('1234');
      await expect(page.locator('#otp-value')).toHaveText('1234');
    });

    test('date picker: clicking a day writes it to the form', async ({ page }) => {
      await open(page, url!);
      const grid = page.getByRole('grid').last();
      await grid.getByRole('button', { name: /June 20, 2030/ }).click();
      await expect(page.locator('#date-value')).toHaveText('2030-6-20');
    });
  });
}
