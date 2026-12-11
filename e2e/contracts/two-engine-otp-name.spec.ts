import { expect, test } from '@playwright/test';

/**
 * The accessible name of `volt-input-otp`, read from the browser's accessibility tree on both
 * engines (fixture `e2e/consumer/src/two-engine/otp.ts`, built package). Each OTP exposes exactly
 * one text field, never one per slot, and the host keeps no copy of `aria-label`,
 * `aria-labelledby` or `id`. This is browser evidence, not a screen-reader pass: what a screen
 * reader announces stays in `docs/quality/manual-a11y-checklist.md`, row 28.
 */
const CASES = [
  ['otp-attr', 'Code'],
  ['otp-input', 'Verification code'],
  ['otp-both', 'First'],
  ['otp-labelledby', 'Sign-in code'],
  ['otp-for', 'Recovery code'],
  ['otp-default', 'One-time password'],
] as const;

for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`input otp name (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`/two-engine.html#${engine}/otp`);
      await expect(page.getByTestId('otp-default').locator('volt-input-otp')).toBeVisible();
      test.info().annotations.push({ type: 'errors', description: JSON.stringify(errors) });
      expect(errors).toEqual([]);
    });

    for (const [id, name] of CASES) {
      test(`${id} is one text field named "${name}"`, async ({ page }) => {
        const scope = page.getByTestId(id);
        const fields = scope.getByRole('textbox');
        await expect(fields).toHaveCount(1);
        await expect(fields).toHaveAccessibleName(name);
        const host = scope.locator('volt-input-otp');
        for (const attribute of ['aria-label', 'aria-labelledby', 'id']) {
          await expect(host).not.toHaveAttribute(attribute);
        }
      });
    }

    test('the accessibility tree lists six named fields and no slot fields', async ({ page }) => {
      const snapshot = await page.locator('main').ariaSnapshot();
      const textboxes = snapshot.split('\n').filter(line => line.includes('textbox'));
      expect(textboxes).toHaveLength(CASES.length);
      for (const [, name] of CASES) {
        expect(snapshot).toContain(`textbox "${name}"`);
      }
    });

    test('a typed code reaches the named field', async ({ page }) => {
      const field = page.getByRole('textbox', { name: 'Code', exact: true });
      await field.focus();
      await page.keyboard.type('1234');
      await expect(field).toHaveValue('1234');
    });
  });
}
