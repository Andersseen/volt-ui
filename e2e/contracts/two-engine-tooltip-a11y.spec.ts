import { expect, test, type Page } from '@playwright/test';

/**
 * Tooltip accessibility contract on both engines (Plan 26, Quartz 0.19.0): hoverable content
 * (WCAG 1.4.13), dismissal with Escape without moving focus, the trigger described by the
 * tooltip, reopening after dismissal and no orphan once the trigger is destroyed. Fixture:
 * `e2e/consumer/src/two-engine/tooltip-a11y.ts`. Browser accessibility-tree facts only; no
 * assistive technology is driven here.
 */
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`tooltip accessibility (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await page.goto(`/two-engine.html#${engine}/tooltip-a11y`);
      await expect(page.getByTestId('tt-trigger')).toBeVisible();
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });

    test('focus alone opens it and the trigger is described by it', async ({ page }) => {
      await page.getByTestId('tt-trigger').focus();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      const id = await tooltip.getAttribute('id');
      expect(id).toBeTruthy();
      await expect(page.getByTestId('tt-trigger')).toHaveAttribute(
        'aria-describedby',
        new RegExp(`(^|\\s)${id}(\\s|$)`)
      );
    });

    test('the content stays open while the pointer moves from trigger onto it', async ({
      page,
    }) => {
      const trigger = page.getByTestId('tt-trigger');
      await trigger.hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      const box = (await tooltip.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
      await page.waitForTimeout(400); // longer than closeDelay
      await expect(tooltip).toBeVisible();
      await page.mouse.move(1, 1);
      await expect(tooltip).toHaveCount(0);
    });

    test('Escape dismisses it, keeps focus on the trigger and it opens again', async ({ page }) => {
      const trigger = page.getByTestId('tt-trigger');
      await trigger.focus();
      await expect(page.getByRole('tooltip')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await page.getByTestId('tt-other').focus();
      await trigger.focus();
      await expect(page.getByRole('tooltip')).toBeVisible();
    });

    // ng-primitives closes on blur whatever the pointer does ("Blur should close regardless of hover
    // bridge", its own source); Quartz 0.19 keeps focus and pointer independent. Recorded as an
    // upstream difference in docs/headless-backends.md, not worked around in Volt.
    test('focus and pointer are independent: blur does not close a hovered tooltip', async ({
      page,
    }) => {
      test.skip(engine === 'ng-primitives', 'ng-primitives closes on blur by design');
      const trigger = page.getByTestId('tt-trigger');
      await trigger.hover();
      await trigger.focus();
      await expect(page.getByRole('tooltip')).toBeVisible();
      await page.getByTestId('tt-other').focus();
      await page.waitForTimeout(400);
      await expect(page.getByRole('tooltip')).toBeVisible();
    });

    test('destroying the trigger leaves no tooltip behind', async ({ page }) => {
      await page.getByTestId('tt-transient').hover();
      await expect(page.getByRole('tooltip')).toBeVisible();
      await page.getByTestId('tt-toggle').evaluate(el => (el as HTMLElement).click());
      await expect(page.getByTestId('tt-transient')).toHaveCount(0);
      await expect(page.getByRole('tooltip')).toHaveCount(0);
    });
  });
}
