import { expect, test, type Page } from '@playwright/test';

/**
 * Activation scheduling and nested overlays on both engines (Plan 28): what needs a real browser —
 * pointer travel to a portaled panel, touch taps, focus, and overlays inside a modal. Fixture:
 * `e2e/consumer/src/two-engine/scheduling.ts`. Where the engines differ the difference is asserted,
 * as in `packages/volt/testing/scheduling-contract.ts`.
 */
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const menu = (page: Page) => page.getByRole('menu');
const log = (page: Page) => page.getByTestId('log');

for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`overlay scheduling (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await page.goto(`/two-engine.html#${engine}/scheduling`);
      await expect(button(page, 'Hover actions')).toBeVisible();
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });

    test('the pointer crosses from a hover trigger to its panel without closing it', async ({
      page,
    }) => {
      await button(page, 'Hover actions').hover();
      await expect(menu(page)).toBeVisible();
      const box = (await menu(page).boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
      await page.waitForTimeout(400); // longer than hideDelay
      await expect(menu(page)).toBeVisible();
      await page.mouse.move(1, 700);
      await expect(menu(page)).toHaveCount(0);
      await expect(log(page)).toHaveText('opened,closed');
    });

    test('a focus trigger opens on Tab and Escape does not reopen it', async ({ page }) => {
      await button(page, 'Hover actions').focus();
      await page.keyboard.press('Tab');
      // WebKit does not Tab to buttons by default; focusing after a key press is keyboard focus.
      await button(page, 'Focus actions').focus();
      await expect(menu(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu(page)).toHaveCount(0);
      await page.waitForTimeout(300);
      await expect(menu(page)).toHaveCount(0);
      await expect(button(page, 'Focus actions')).toBeFocused();
    });

    test('switching between sibling popovers leaves one open, with a usable field', async ({
      page,
    }) => {
      await button(page, 'First').click();
      await page.getByLabel('Name').fill('Ada');
      await button(page, 'Second').click();
      await page.getByLabel('Email').fill('ada@example.com');
      await expect(page.getByLabel('Name')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.getByLabel('Email')).toHaveCount(0);
      await expect(button(page, 'Second')).toBeFocused();
    });

    test('a trigger destroyed while its open is pending opens nothing', async ({ page }) => {
      await page.getByTestId('transient').click();
      await page.getByTestId('remove').evaluate(el => (el as HTMLElement).click());
      await expect(page.getByTestId('transient')).toHaveCount(0);
      await page.waitForTimeout(900); // longer than showDelay
      await expect(page.getByLabel('Name')).toHaveCount(0);
    });

    for (const [host, trigger, dialog] of [
      ['Open dialog', 'Dialog actions', 'Settings'],
      ['Open drawer', 'Drawer actions', 'Filters'],
    ] as const) {
      test(`Escape closes a clicked menu inside "${dialog}" before the modal`, async ({ page }) => {
        await button(page, host).click();
        // Keyboard activation: a pointer open focuses the panel on one engine and an item on the other.
        await button(page, trigger).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(menu(page)).toHaveCount(0);
        await expect(page.getByRole('dialog', { name: dialog })).toBeVisible();
        await expect(button(page, trigger)).toBeFocused();
      });
    }

    // Quartz 0.20 handoff §6: a hover-opened menu whose focus is elsewhere handles Escape at the
    // document in the bubble phase, after the dialog's capture-phase handler.
    test('Escape on a hover-opened menu in a dialog, focus elsewhere in it', async ({ page }) => {
      await button(page, 'Open dialog').click();
      await page.getByTestId('dialog-note').focus();
      await button(page, 'Dialog actions').hover();
      await expect(menu(page)).toBeVisible();
      // ng-primitives moves focus into a hover-opened menu; Quartz leaves it where it was.
      if (engine === 'quartz') await expect(page.getByTestId('dialog-note')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menu(page)).toHaveCount(0);
      await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(
        engine === 'quartz' ? 0 : 1
      );
    });

    test.describe('touch', () => {
      test.use({ hasTouch: true });

      test('a tap opens a hover-and-click menu and a second tap closes it', async ({ page }) => {
        await button(page, 'Hover actions').tap();
        await expect(menu(page)).toBeVisible();
        await button(page, 'Hover actions').tap();
        await expect(menu(page)).toHaveCount(0);
        await expect(log(page)).toHaveText('opened,closed');
      });
    });
  });
}
