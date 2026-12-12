import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The overlay options both backends share, measured in a real browser, and a 10,000-option
 * virtualized Select and Combobox. See `e2e/consumer/src/two-engine/overlay-options.ts`.
 */
const box = async (locator: Locator) => (await locator.boundingBox())!;

/** Distance from the bottom of `above` to the top of `below`, rounded. */
function gapBelow(page: Page, above: Locator, below: Locator) {
  return expect.poll(async () => {
    const [a, b] = [await above.boundingBox(), await below.boundingBox()];
    return a && b ? Math.round(b.y - (a.y + a.height)) : null;
  });
}

for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`overlay options (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/two-engine.html#${engine}/overlay-options`);
      await expect(page.getByTestId('tooltip')).toBeVisible();
    });

    const inScope = (locator: Locator) =>
      locator.evaluate(el => !!el.closest('#scope') || !!el.querySelector('#scope'));

    test('a tooltip renders in the given container at its offset', async ({ page }) => {
      await page.getByTestId('tooltip').hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      expect(await inScope(tooltip)).toBe(true);
      await gapBelow(page, page.getByTestId('tooltip'), tooltip).toBe(12);
    });

    test('a popover follows its anchor, including a replaced one', async ({ page }) => {
      const trigger = page.getByTestId('popover');
      const dialog = page.getByRole('dialog');

      await trigger.click();
      await expect(dialog).toBeVisible();
      expect(await inScope(dialog)).toBe(true);
      await gapBelow(page, page.getByTestId('anchor-first'), dialog).toBe(10);
      expect(
        Math.abs((await box(dialog)).x - (await box(page.getByTestId('anchor-first'))).x)
      ).toBeLessThanOrEqual(1);

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();

      await page.getByTestId('switch-anchor').click();
      await trigger.click();
      await gapBelow(page, page.getByTestId('anchor-second'), dialog).toBe(10);
    });

    test('a menu and its submenu take their container, side and offset', async ({ page }) => {
      await page.getByTestId('menu').click();
      const menu = page.getByRole('menu').first();
      await expect(menu).toBeVisible();
      expect(await inScope(menu)).toBe(true);
      await gapBelow(page, page.getByTestId('menu'), menu).toBe(6);

      await page.getByRole('menuitem', { name: 'Move to' }).focus();
      await page.keyboard.press('ArrowRight');
      const item = page.getByRole('menuitem', { name: 'Archive' });
      await expect(item).toBeVisible();
      const submenu = page.getByRole('menu').nth(1);
      await expect
        .poll(async () => {
          const [parent, child] = [await box(menu), await box(submenu)];
          return Math.round(parent.x - (child.x + child.width));
        })
        // Measured from the item, which sits one border and padding inside the menu.
        .toBeGreaterThanOrEqual(0);
    });

    test('a virtualized select shows bounded rows and reaches the last one', async ({ page }) => {
      const trigger = page.getByRole('combobox', { name: 'City', exact: true });
      await trigger.click();
      const listbox = page.getByRole('listbox');
      await expect(listbox).toBeVisible();
      expect(await inScope(listbox)).toBe(true);
      expect(await page.getByRole('option').count()).toBeLessThan(30);

      // Quartz moves focus into the list a frame after showing it; ng-primitives keeps the trigger.
      if (engine === 'quartz') await expect(listbox).toBeFocused();
      await page.keyboard.press('End');
      const last = page.getByRole('option', { name: 'City 9999', exact: true });
      await expect(last).toBeInViewport();
      await expect
        .poll(async () => {
          const [viewport, row] = [
            await box(page.locator('[data-virtual-viewport]')),
            await box(last),
          ];
          return row.y >= viewport.y - 1 && row.y + row.height <= viewport.y + viewport.height + 1;
        })
        .toBe(true);
      expect(await page.getByRole('option').count()).toBeLessThan(30);

      await page.keyboard.press('Enter');
      await expect(trigger).toContainText('City 9999');

      // Reopening shows the selection, not the top of the list.
      await trigger.click();
      await expect(page.getByRole('option', { name: 'City 9999', exact: true })).toBeInViewport();
    });

    test('a virtualized combobox scrolls by pointer and filters the whole list', async ({
      page,
    }) => {
      const input = page.getByRole('combobox', { name: 'Search city' });
      await input.click();
      const viewport = page.locator('[data-virtual-viewport]');
      await expect(viewport).toBeVisible();
      await viewport.evaluate(el => (el.scrollTop = 32 * 5000));
      await expect(page.getByRole('option', { name: 'City 5000', exact: true })).toBeVisible();
      expect(await page.getByRole('option').count()).toBeLessThan(30);

      await input.fill('City 4321');
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.getByRole('option', { name: 'City 4321' }).click();
      await expect(input).toHaveValue('City 4321');
    });
  });

  test.describe(`virtualized combobox semantics (${engine})`, () => {
    /** The active option, resolved the way assistive technology does: through the input. */
    const active = (input: Locator) =>
      input.evaluate(el => {
        const id = el.getAttribute('aria-activedescendant');
        const option = id ? el.ownerDocument.getElementById(id) : null;
        return option
          ? [
              option.textContent?.trim(),
              option.getAttribute('aria-posinset'),
              option.getAttribute('aria-setsize'),
            ]
          : id
            ? ['dangling reference', id]
            : null;
      });

    test('the active option states its place in the whole filtered list', async ({ page }) => {
      await page.goto(`/two-engine.html#${engine}/overlay-options`);
      const input = page.getByRole('combobox', { name: 'Search city' });
      await input.click();
      await expect.poll(() => active(input)).toEqual(['City 0', '1', '10000']);

      // 111 names contain "City 99"; 13 rows are mounted.
      await input.fill('City 99');
      await expect.poll(() => active(input)).toEqual(['City 99', '1', '111']);
      await page.keyboard.press('ArrowDown');
      await expect.poll(() => active(input)).toEqual(['City 990', '2', '111']);
      expect(await page.getByRole('option').count()).toBeLessThan(30);

      // Past the rows that were mounted to begin with.
      for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowDown');
      await expect.poll(() => active(input)).toEqual(['City 9910', '22', '111']);

      // Nothing to point at, then a smaller list, without a stale reference in between.
      await input.fill('zzz');
      await expect(page.getByRole('option')).toHaveCount(0);
      await expect.poll(() => active(input)).toBeNull();
      await input.fill('City 432');
      await expect.poll(() => active(input)).toEqual(['City 432', '1', '11']);
      await page.keyboard.press('Enter');
      await expect(input).toHaveValue('City 432');
    });
  });
}
