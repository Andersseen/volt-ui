import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Plan 24: the first open of a Select keeps its list on screen where there is little room, without
 * any scrolling. See `e2e/consumer/src/two-engine/select-edges.ts`.
 */
const box = async (locator: Locator) => (await locator.boundingBox())!;

/** The list lies inside the viewport, beside (not over) its trigger. */
async function expectPlaced(page: Page, trigger: Locator, side: 'above' | 'below') {
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();
  await expect
    .poll(async () => {
      const [list, button] = [await box(listbox), await box(trigger)];
      const view = page.viewportSize()!;
      return {
        inside:
          list.x >= -0.5 &&
          list.y >= -0.5 &&
          list.x + list.width <= view.width + 0.5 &&
          list.y + list.height <= view.height + 0.5,
        side: list.y + list.height <= button.y + 1 ? 'above' : 'below',
      };
    })
    .toEqual({ inside: true, side });
}

for (const engine of ['ng-primitives', 'quartz'] as const) {
  for (const direction of ['ltr', 'rtl'] as const) {
    test.describe(`select first open (${engine}, ${direction})`, () => {
      const open = async (page: Page, only: string) => {
        await page.setViewportSize({ width: 320, height: 568 });
        const rtl = direction === 'rtl' ? '&rtl' : '';
        await page.goto(`/two-engine.html#${engine}/select-edges?case=${only}${rtl}`);
      };

      for (const [name, only, side] of [
        ['Near the top', 'top', 'below'],
        ['Near the bottom', 'bottom', 'above'],
        ['Virtual', 'virtual', 'above'],
      ] as const) {
        test(`${name}: opens ${side} the trigger, and again after closing`, async ({ page }) => {
          await open(page, only);
          const trigger = page.getByRole('combobox', { name, exact: true });
          await trigger.click();
          await expectPlaced(page, trigger, side);
          await page.keyboard.press('Escape');
          await expect(page.getByRole('listbox')).toBeHidden();
          await trigger.click();
          await expectPlaced(page, trigger, side);
        });
      }

      test('options that arrive after the popup opens still flip it', async ({ page }) => {
        await open(page, 'later');
        const trigger = page.getByRole('combobox', { name: 'Loaded later' });
        await trigger.click();
        await expect(page.getByRole('option').first()).toBeVisible();
        await expectPlaced(page, trigger, 'above');
      });

      test('a select inside a dialog, and after the viewport shrinks', async ({ page }) => {
        await open(page, 'none');
        await page.setViewportSize({ width: 360, height: 800 });
        await page.getByRole('button', { name: 'Open dialog' }).click();
        const trigger = page.getByRole('combobox', { name: 'In a dialog' });
        await trigger.click();
        await expectPlaced(page, trigger, 'below');
        // The dialog is centred, so a shorter viewport leaves too little room below the trigger.
        await page.setViewportSize({ width: 360, height: 420 });
        await expectPlaced(page, trigger, 'above');
      });
    });
  }
}

// A virtualized list moves focus or the active option itself, so a list that opens once and then
// stops answering the keyboard still looks right on screen.
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test(`virtualized select (${engine}): the keyboard works on the second open too`, async ({
    page,
  }) => {
    await page.goto(`/two-engine.html#${engine}/select-edges?case=virtual`);
    const trigger = page.getByRole('combobox', { name: 'Virtual', exact: true });
    const lastOption = () =>
      page.evaluate(() => {
        const options = [...document.querySelectorAll('[role="option"]')];
        return options.some(
          o => o.getAttribute('aria-posinset') === o.getAttribute('aria-setsize')
        );
      });
    for (const round of ['first', 'second', 'third']) {
      await trigger.focus();
      await page.keyboard.press('Enter');
      const listbox = page.getByRole('listbox');
      await expect(listbox, round).toBeVisible();
      // ng-primitives keeps focus on the trigger; Quartz moves it into the list.
      if (engine === 'quartz') await expect(listbox, round).toBeFocused();
      await page.keyboard.press('End');
      await expect.poll(lastOption, { message: round }).toBe(true);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox'), round).toHaveCount(0);
      await expect(trigger, round).toBeFocused();
    }
  });
}

// The same page carries a hover menu with a long delay, so both engines answer the Plan 24
// reopening question (`catalog.spec.ts` covers the default entry's other ways of dismissing).
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test(`navigation menu (${engine}): a hover dismissed with Escape stays dismissed`, async ({
    page,
  }) => {
    await page.goto(`/two-engine.html#${engine}/select-edges?case=menu`);
    const trigger = page.getByRole('button', { name: 'Hover menu' });
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.waitForTimeout(1500);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('link', { name: 'Panel link' })).toHaveCount(0);
  });
}
