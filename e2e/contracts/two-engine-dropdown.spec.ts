import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The dropdown menu trigger's `(opened)` / `(closed)` events and where focus goes, on both engines,
 * against the built package (`/two-engine.html`, fixture `e2e/consumer/src/two-engine/dropdown.ts`).
 * Every trigger counts its events into the page, so each test asserts exact numbers. The page has
 * an application menubar (`role="menuitem"`, focusable) before every menu: before Plan 19 the
 * default trigger searched the whole document for a visible menu item and focused that one.
 */
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`dropdown menu lifecycle and focus (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await page.goto(`/two-engine.html#${engine}/dropdown`);
      await expect(page.getByTestId('trigger-a')).toBeVisible();
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });

    const state = (page: Page): Locator => page.getByTestId('menu-state');
    const menus = (page: Page): Locator => page.getByRole('menu');

    async function expectCounts(
      page: Page,
      counts: Partial<Record<'a' | 'b' | 'c' | 'd', [number, number]>>
    ): Promise<void> {
      for (const [key, [opened, closed]] of Object.entries(counts)) {
        await expect(state(page)).toHaveAttribute(`data-${key}-opened`, String(opened));
        await expect(state(page)).toHaveAttribute(`data-${key}-closed`, String(closed));
      }
    }

    test('a click opens once, a press outside closes once', async ({ page }) => {
      await page.getByTestId('trigger-a').click();
      await expect(menus(page)).toHaveCount(1);
      await expectCounts(page, { a: [1, 0], b: [0, 0] });
      await page.mouse.click(600, 500);
      await expect(menus(page)).toHaveCount(0);
      await expectCounts(page, { a: [1, 1], b: [0, 0] });
    });

    test('Escape closes once and returns focus to the trigger', async ({ page }) => {
      await page.getByTestId('trigger-b').click();
      await expect(menus(page)).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect(menus(page)).toHaveCount(0);
      await expect(page.getByTestId('trigger-b')).toBeFocused();
      await expectCounts(page, { b: [1, 1], a: [0, 0] });
    });

    test('choosing an item closes once and runs the item', async ({ page }) => {
      await page.getByTestId('trigger-b').click();
      await page.getByRole('menuitem', { name: 'Redo' }).click();
      await expect(menus(page)).toHaveCount(0);
      await expect(state(page)).toHaveAttribute('data-picked', 'Redo');
      await expectCounts(page, { b: [1, 1] });
    });

    test('a disabled trigger opens nothing and emits nothing', async ({ page }) => {
      await page.getByTestId('trigger-disabled').click({ force: true });
      await page
        .getByTestId('trigger-disabled')
        .evaluate(el => el.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await expect(menus(page)).toHaveCount(0);
      await expectCounts(page, { c: [0, 0] });
    });

    test("a submenu's opening and closing are not the trigger's events", async ({ page }) => {
      await page.getByTestId('trigger-a').click();
      await page.getByRole('menuitem', { name: 'Open recent' }).click();
      await expect(page.getByRole('menuitem', { name: 'report.pdf' })).toBeVisible();
      await expect(menus(page)).toHaveCount(2);
      await expectCounts(page, { a: [1, 0], b: [0, 0] });
      // Choosing from the submenu closes the whole menu: one `closed`, from the root trigger.
      await page.getByRole('menuitem', { name: 'notes.md' }).click();
      await expect(menus(page)).toHaveCount(0);
      await expect(state(page)).toHaveAttribute('data-picked', 'notes.md');
      await expectCounts(page, { a: [1, 1], b: [0, 0] });
    });

    test('rapid open and close leaves the counts paired and no menu behind', async ({ page }) => {
      // No wait between keys. An Escape that arrives before ng-primitives has run the opening it
      // scheduled for the Enter cancels that opening: no menu appears later to take focus back,
      // and an opening that never happened emits neither event (Chromium usually counts 0 / 0).
      await page.getByTestId('trigger-a').focus();
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Enter');
        await page.keyboard.press('Escape');
      }
      await expect(menus(page)).toHaveCount(0);
      await expect(page.getByTestId('trigger-a')).toBeFocused();
      await expect
        .poll(async () => {
          const opened = await state(page).getAttribute('data-a-opened');
          const closed = await state(page).getAttribute('data-a-closed');
          return opened !== null && opened === closed;
        })
        .toBe(true);
    });

    test('a trigger destroyed while its menu is open emits nothing more', async ({ page }) => {
      await page.getByTestId('trigger-a').click();
      await expect(menus(page)).toHaveCount(1);
      // The application removes the trigger (not a press outside, which would close first).
      await page.getByTestId('destroy-a').evaluate((el: HTMLElement) => el.click());
      await expect(page.getByTestId('trigger-a')).toHaveCount(0);
      await expect(menus(page)).toHaveCount(0);
      await expectCounts(page, { a: [1, 0] });
    });

    test('keyboard opening focuses the first item of this menu, never another menu item', async ({
      page,
    }) => {
      const appItem = page.getByTestId('app-menuitem');
      for (const key of ['Enter', 'ArrowDown', ' '] as const) {
        await page.getByTestId('trigger-b').focus();
        await page.keyboard.press(key);
        await expect(page.getByRole('menuitem', { name: 'Undo' })).toBeFocused();
        await expect(appItem).not.toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('trigger-b')).toBeFocused();
      }
      await expectCounts(page, { b: [3, 3] });
    });

    test('ArrowUp opens on the last item, also in a menu with a submenu', async ({ page }) => {
      await page.getByTestId('trigger-a').focus();
      await page.keyboard.press('ArrowUp');
      await expect(page.getByRole('menuitem', { name: 'Save' })).toBeFocused();
      await page.keyboard.press('Escape');
      await page.getByTestId('trigger-a').focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'New' })).toBeFocused();
    });

    test('closing one menu and opening another at once focuses the new one', async ({ page }) => {
      await page.getByTestId('trigger-a').focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
      await page.getByTestId('trigger-b').focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Undo' })).toBeFocused();
      await expect(menus(page)).toHaveCount(1);
    });

    test('inside a dialog: Escape closes the menu only, focus returns to its trigger', async ({
      page,
    }) => {
      await page.getByTestId('open-dialog').click();
      const dialog = page.getByRole('dialog', { name: 'Dialog with a menu' });
      await expect(dialog).toBeVisible();
      await page.getByTestId('trigger-d').focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menus(page)).toHaveCount(0);
      await expect(dialog).toBeVisible();
      await expect(page.getByTestId('trigger-d')).toBeFocused();
      await expectCounts(page, { d: [1, 1], a: [0, 0], b: [0, 0] });
      await page.getByTestId('trigger-d').click();
      await page.getByRole('menuitem', { name: 'Share' }).click();
      await expect(state(page)).toHaveAttribute('data-picked', 'Share');
      await expect(dialog).toBeVisible();
      await expectCounts(page, { d: [2, 2] });
    });
  });
}
