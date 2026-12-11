import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Pointer cancellation (WCAG 2.5.2) on both engines, against the built package
 * (`/two-engine.html#<engine>/pointer`, fixture `e2e/consumer/src/two-engine/pointer.ts`).
 *
 * A press that slides off before release must not change anything; the same press released on the
 * control must change it exactly once. The 2026-12-11 audit (CT-11) found Tabs switching on pointer
 * *down*: pressing a tab focused it, and ng-primitives selects a focused tab when activation on focus
 * is on. Keyboard activation must survive the fix, so it is exercised here too.
 */
const state = (page: Page): Locator => page.locator('#pointer-state');

/** Press on `target`, slide to an empty part of the page, release there. */
async function pressAndSlideOff(page: Page, target: Locator): Promise<void> {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const away = (await page.getByTestId('away').boundingBox())!;
  await page.mouse.move(away.x + away.width / 2, away.y + away.height / 2, { steps: 5 });
  await page.mouse.up();
}

/** A touch that starts on `target` and is cancelled by the browser (a scroll, a system gesture). */
async function touchCancelled(page: Page, target: Locator): Promise<void> {
  await target.dispatchEvent('pointerdown', {
    pointerType: 'touch',
    isPrimary: true,
    button: 0,
    buttons: 1,
    bubbles: true,
  });
  await target.dispatchEvent('pointercancel', {
    pointerType: 'touch',
    isPrimary: true,
    bubbles: true,
  });
}

for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`pointer cancellation (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await page.goto(`/two-engine.html#${engine}/pointer`);
      await expect(page.getByRole('tab', { name: 'One' })).toBeVisible();
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });

    test('a tab does not switch while the pointer is down, and sliding off cancels', async ({
      page,
    }) => {
      const two = page.getByRole('tab', { name: 'Two' });
      const box = (await two.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      // Still down: nothing committed yet.
      await expect(page.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText('Panel one', { exact: false })).toBeVisible();
      const away = (await page.getByTestId('away').boundingBox())!;
      await page.mouse.move(away.x + 10, away.y + 10, { steps: 5 });
      await page.mouse.up();

      await expect(two).toHaveAttribute('aria-selected', 'false');
      await expect(state(page)).toHaveAttribute('data-tabs', 'one');
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '0');
    });

    test('a click on a tab selects it once', async ({ page }) => {
      await page.getByRole('tab', { name: 'Three' }).click();
      await expect(page.getByRole('tab', { name: 'Three' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(state(page)).toHaveAttribute('data-tabs', 'three');
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '1');
    });

    test('a cancelled touch on a tab changes nothing', async ({ page }) => {
      await touchCancelled(page, page.getByRole('tab', { name: 'Two' }));
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '0');
      // The next real click still works: nothing was left switched off.
      await page.getByRole('tab', { name: 'Two' }).click();
      await expect(state(page)).toHaveAttribute('data-tabs', 'two');
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '1');
    });

    test('keyboard: arrows still activate on focus, Home and End too', async ({ page }) => {
      await page.getByRole('tab', { name: 'One' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('tab', { name: 'Two' })).toBeFocused();
      await expect(state(page)).toHaveAttribute('data-tabs', 'two');
      await page.keyboard.press('End');
      await expect(state(page)).toHaveAttribute('data-tabs', 'three');
      await page.keyboard.press('Home');
      await expect(state(page)).toHaveAttribute('data-tabs', 'one');
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '3');
    });

    test('keyboard activation still works after a cancelled press', async ({ page }) => {
      await pressAndSlideOff(page, page.getByRole('tab', { name: 'Two' }));
      await page.getByRole('tab', { name: 'One' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(state(page)).toHaveAttribute('data-tabs', 'two');
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '1');
    });

    test('manual activation: focus moves, Enter or Space selects', async ({ page }) => {
      await page.getByRole('tab', { name: 'Manual X' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('tab', { name: 'Manual Y' })).toBeFocused();
      await expect(state(page)).toHaveAttribute('data-manual', 'x');
      await page.keyboard.press('Enter');
      await expect(state(page)).toHaveAttribute('data-manual', 'y');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press(' ');
      await expect(state(page)).toHaveAttribute('data-manual', 'x');
      await expect(state(page)).toHaveAttribute('data-manual-changes', '2');
      // Pointer cancellation holds for manual activation as well.
      await pressAndSlideOff(page, page.getByRole('tab', { name: 'Manual Y' }));
      await expect(state(page)).toHaveAttribute('data-manual-changes', '2');
    });

    test('a nested tabset stays independent of its parent', async ({ page }) => {
      await pressAndSlideOff(page, page.getByRole('tab', { name: 'Inner B' }));
      await expect(state(page)).toHaveAttribute('data-inner-changes', '0');
      await page.getByRole('tab', { name: 'Inner B' }).click();
      await expect(state(page)).toHaveAttribute('data-inner', 'b');
      await expect(state(page)).toHaveAttribute('data-tabs', 'one');
      await expect(state(page)).toHaveAttribute('data-tabs-changes', '0');
      await page.getByRole('tab', { name: 'Inner B' }).focus();
      await page.keyboard.press('ArrowLeft');
      await expect(state(page)).toHaveAttribute('data-inner', 'a');
      await expect(state(page)).toHaveAttribute('data-tabs', 'one');
    });

    // Sampled controls: verified, not previously failing.
    const samples: [string, (page: Page) => Locator, string][] = [
      ['toggle group item', p => p.getByRole('radio', { name: 'Right' }), 'data-group-changes'],
      ['radio', p => p.getByRole('radio', { name: 'Pro' }), 'data-radio-changes'],
      ['checkbox', p => p.getByRole('checkbox', { name: 'Agree' }), 'data-check-changes'],
      ['switch', p => p.getByRole('switch', { name: 'Wi-Fi' }), 'data-switch-changes'],
      ['button', p => p.getByRole('button', { name: 'Count' }), 'data-button-clicks'],
    ];
    for (const [name, target, counter] of samples) {
      test(`${name}: sliding off cancels, a click changes once`, async ({ page }) => {
        await pressAndSlideOff(page, target(page));
        await expect(state(page)).toHaveAttribute(counter, '0');
        await target(page).click();
        await expect(state(page)).toHaveAttribute(counter, '1');
      });
    }
  });
}
