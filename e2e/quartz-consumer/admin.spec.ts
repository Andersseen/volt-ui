import { expect, type Page, test } from '@playwright/test';
import { axeViolations } from '../utils/a11y';
import { lostClasses, watchClasses } from '../utils/hydration-classes';

/**
 * The integrated application (`admin.ts`), built from the packed artifacts four ways by
 * `scripts/check-quartz-consumer.mjs`: the workflows of Plan 24 §8 cross Table, Menu, Drawer,
 * Form Field, virtualized Select, asynchronous Combobox, Dialog and Toast in one page.
 */
const APPS = [
  ['ng-primitives', process.env['E2E_ADMIN_PRIMITIVES_URL']],
  ['quartz', process.env['E2E_ADMIN_QUARTZ_URL']],
  ['ng-primitives (CLI copy)', process.env['E2E_ADMIN_PRIMITIVES_COPY_URL']],
  ['quartz (CLI copy)', process.env['E2E_ADMIN_QUARTZ_COPY_URL']],
] as const;

async function open(page: Page, url: string): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Customers' })).toBeVisible();
  // This application has no event replay, so what is typed before it hydrates reaches nobody. The
  // components drop this attribute when they hydrate.
  await expect(page.locator('[data-volt-class], [data-ui-class]')).toHaveCount(0);
  return problems;
}

/** Axe with WCAG 2.0–2.2 A and AA rules, target size included. */
async function axe(page: Page, state: string): Promise<void> {
  // Entrance transitions leave half-transparent text that axe would measure as low contrast.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map(a => a.finished.catch(() => undefined)))
  );
  expect(await axeViolations(page), `axe violations: ${state}`).toEqual([]);
}

const drawer = (page: Page) => page.getByRole('dialog', { name: 'Edit customer' });

for (const [name, url] of APPS) {
  test.describe(`${name} admin application`, () => {
    test.skip(!url, `the URL for ${name} is not set`);

    test('a Button and a Card with a static class keep their styles while hydrating', async ({
      page,
      request,
    }) => {
      const server = await (await request.get(url!)).text();
      expect(server).toMatch(/class="[^"]*\bbg-card\b/);
      await watchClasses(page);
      const problems = await open(page, url!);
      await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveClass(
        /\binline-flex\b.*\bshrink-0\b|\bshrink-0\b.*\binline-flex\b/
      );
      expect(await lostClasses(page)).toEqual([]);
      // The attribute that carried them is gone once the page has hydrated.
      await expect(page.locator('[data-volt-class], [data-ui-class]')).toHaveCount(0);
      expect(problems).toEqual([]);
    });

    test('search, edit, validate, fail, retry, persist, cancel and delete', async ({
      page,
      browserName,
    }) => {
      // In Firefox, an axe run over this form leaves the tab to crash on the next keystroke (the
      // markup `a11y-paint.spec.ts` skips for the same reason). The layout tests below still scan it.
      const scan = (state: string) =>
        browserName === 'firefox' ? Promise.resolve() : axe(page, state);
      const problems = await open(page, url!);
      const search = page.getByRole('searchbox', { name: 'Search customers' });

      // Search, including a query that matches nothing.
      await search.fill('nothing like this');
      await expect(page.getByTestId('empty')).toBeVisible();
      await search.fill('cobalt');
      await expect(page.getByRole('row')).toHaveCount(2);
      await expect(page.getByRole('status').filter({ hasText: 'shown' })).toHaveText('1 shown');

      // Open the edit drawer and change fields.
      const edit = page.getByRole('button', { name: 'Edit Cobalt Studio' });
      await edit.click();
      await expect(drawer(page)).toBeVisible();
      // Nothing is wrong yet, so nothing is announced as an error.
      await expect(drawer(page).getByRole('alert')).toHaveCount(0);
      await scan('edit drawer');
      const company = drawer(page)
        .getByRole('textbox', { name: 'Registered' })
        .or(drawer(page).getByRole('textbox', { name: 'Name' }));
      await company.fill('Cobalt Studio GmbH');

      // Choose a value next to the end of 10,000 virtualized options.
      const owner = drawer(page).getByRole('combobox', { name: 'Account owner' });
      await owner.click();
      await expect(page.getByRole('option').first()).toBeVisible();
      // Focus reaches its place a frame after the list: the trigger (ng-primitives) or the list
      // itself (Quartz). A key pressed before that goes nowhere.
      const holder = name.startsWith('quartz') ? page.getByRole('listbox') : owner;
      await expect(holder).toBeFocused();
      await page.keyboard.press('End');
      await page.keyboard.press('ArrowUp');
      await expect(page.getByRole('option', { name: 'Owner 09999' })).toBeVisible();
      expect(await page.getByRole('option').count()).toBeLessThan(40);
      await page.keyboard.press('Enter');
      await expect(owner).toContainText('Owner 09999');

      // Asynchronous search.
      const city = drawer(page).getByRole('combobox', { name: 'City' });
      await city.fill('vie');
      // The list still shows every city until the search answers. Press only once it has settled:
      // a list that is replaced under the pointer moves the option away between press and release
      // (see "a press interrupted by search results" below).
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.getByRole('option', { name: 'Vienna' }).click();
      await expect(city).toHaveValue('Vienna');

      // A virtualized Combobox filters the whole collection, not the mounted rows.
      const backup = drawer(page).getByRole('combobox', { name: 'Backup owner' });
      await backup.fill('09876');
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.getByRole('option', { name: 'Owner 09876' }).click();
      await expect(backup).toHaveValue('Owner 09876');

      // Trigger validation, then correct it.
      const email = drawer(page).getByRole('textbox', { name: 'Billing email' });
      await email.fill('not an address');
      await drawer(page).getByRole('button', { name: 'Save changes' }).click();
      await expect(drawer(page).getByText('Enter a valid email address.')).toBeVisible();
      await expect(email).toHaveAttribute('aria-invalid', 'true');
      await scan('validation errors');
      await email.fill('accounts@cobalt.example');
      await expect(email).not.toHaveAttribute('aria-invalid', 'true');

      // The first save fails and keeps the edit; the retry succeeds.
      await drawer(page).getByRole('button', { name: 'Save changes' }).click();
      await expect(
        drawer(page).getByRole('alert').filter({ hasText: 'did not answer' })
      ).toBeVisible();
      await expect(company).toHaveValue('Cobalt Studio GmbH');
      await drawer(page).getByRole('button', { name: 'Retry' }).click();
      await expect(drawer(page)).toHaveCount(0);
      await expect(page.getByText('Customer saved').first()).toBeVisible();
      const saved = page.getByRole('button', { name: 'Edit Cobalt Studio GmbH' });
      await expect(saved).toBeFocused();
      await expect(page.getByTestId('row-3')).toContainText('Owner 09999');

      // Reopen: the values were persisted.
      await saved.click();
      await expect(company).toHaveValue('Cobalt Studio GmbH');
      await expect(email).toHaveValue('accounts@cobalt.example');
      await expect(city).toHaveValue('Vienna');
      await expect(owner).toContainText('Owner 09999');
      await expect(backup).toHaveValue('Owner 09876');
      await page.keyboard.press('Escape');
      await expect(drawer(page)).toHaveCount(0);
      await expect(saved).toBeFocused();

      // A cancelled edit changes nothing.
      await search.fill('');
      const other = page.getByRole('button', { name: 'Edit Ember Health' });
      await other.click();
      await company.fill('Discarded');
      await drawer(page).getByRole('button', { name: 'Cancel' }).click();
      await expect(drawer(page)).toHaveCount(0);
      await expect(other).toBeFocused();
      await expect(page.getByTestId('row-5')).toContainText('Ember Health');

      // Delete through the row menu and its confirmation; keeping it first.
      const actions = page.getByRole('button', { name: 'Actions for Ember Health' });
      await actions.click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      const confirm = page.getByRole('alertdialog', { name: 'Delete Ember Health?' });
      await expect(confirm.getByRole('button', { name: 'Keep' })).toBeFocused();
      await scan('delete confirmation');
      await page.keyboard.press('Escape');
      await expect(confirm).toHaveCount(0);
      await expect(actions).toBeFocused();
      // The pointer is still over Delete from the first opening. Quartz can make a
      // hovered item active without moving DOM focus, so move it away for the keyboard flow.
      await page.mouse.move(0, 0);
      await page.keyboard.press('Enter');
      // Quartz repeats initial focus on the next animation frame after mounting.
      await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused();
      await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => done())));
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(confirm.getByRole('button', { name: 'Keep' })).toBeFocused();
      await confirm.getByRole('button', { name: 'Confirm deletion' }).click();
      await expect(confirm).toHaveCount(0);
      await expect(page.getByTestId('row-5')).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Customers' })).toBeFocused();
      expect(problems).toEqual([]);
    });

    // Root cause of the Firefox failure of Actions run 50317633053. The fixture answers a search
    // 150 ms after the keystroke and meanwhile shows the previous (longer) list. A press that
    // starts on an option of that list and ends after the answer lands on whatever is now under
    // the pointer: the browser dispatches `click` only when press and release hit the same
    // element, so nothing is chosen. Both headless engines, in Chromium, Firefox and WebKit alike
    // (it is DOM behaviour, not a defect of either headless engine). The answer is held until the
    // button is down, and the button until the answer is in the DOM. With the fixture's timer
    // alone, a slow browser got the answer before the press: Firefox then had the pointer outside
    // the shorter list, where pressing closes it (Actions run 51593566460), and WebKit pressed the
    // settled list, which looked like an interrupted press that chose (Actions run 50350782138).
    test('a press interrupted by search results chooses nothing; the settled list chooses', async ({
      page,
    }) => {
      const problems = await open(page, url!);
      await page.getByRole('button', { name: 'Edit Cobalt Studio' }).click();
      const city = drawer(page).getByRole('combobox', { name: 'City' });
      await page.evaluate(() => {
        const page = window as Window & { heldSearch?: Promise<void>; answerSearch?: () => void };
        page.heldSearch = new Promise(answer => (page.answerSearch = answer));
      });
      await city.fill('vie');
      const vienna = page.getByRole('option', { name: 'Vienna' });
      await vienna.hover();
      await page.mouse.down();
      await page.evaluate(() =>
        (window as Window & { answerSearch?: () => void }).answerSearch?.()
      );
      // The answer arrives while the button is down: the list shrinks and the option moves.
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.mouse.up();
      // Nothing was chosen, nothing was lost: the typed text stays and the list stays open.
      await expect(city).toHaveValue('vie');
      await expect(city).toHaveAttribute('aria-expanded', 'true');
      // The same option, pressed on the settled list, is chosen.
      await vienna.click();
      await expect(city).toHaveValue('Vienna');
      await expect(city).toHaveAttribute('aria-expanded', 'false');
      expect(problems).toEqual([]);
    });

    test('keyboard only: find a row, edit it and leave with focus restored', async ({
      page,
      browserName,
    }) => {
      // WebKit reaches buttons with Option+Tab; plain Tab visits text fields only and, from the
      // last one, leaves for the browser's own controls (as with a native modal dialog).
      const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      const problems = await open(page, url!);
      const edit = page.getByRole('button', { name: 'Edit Acme Analytics' });
      await edit.focus();
      await page.keyboard.press('Enter');
      await expect(drawer(page)).toBeVisible();
      // Focus stays inside the drawer for a full cycle of Tab.
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(tab);
        expect(
          await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
        ).toBe(true);
      }
      // Escape closes what is on top first: the open city list, then the drawer.
      // Tabbing through the combobox fields opened and closed their lists; let those finish, or
      // refocusing one during its exit is dismissed with it.
      await drawer(page).getByRole('textbox').first().focus();
      await expect(page.getByRole('listbox')).toHaveCount(0);
      const city = drawer(page).getByRole('combobox', { name: 'City' });
      await city.focus();
      await expect(page.getByRole('listbox')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await expect(drawer(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawer(page)).toHaveCount(0);
      await expect(edit).toBeFocused();
      expect(problems).toEqual([]);
    });

    for (const width of [320, 390, 1280]) {
      test(`${width}px, long labels, right to left and dark: usable and no axe violations`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 720 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const problems = await open(page, url!);
        await axe(page, `light ${width}px`);
        await page.getByRole('button', { name: 'Long labels' }).click();
        await page.getByRole('button', { name: 'Text direction' }).click();
        await page.getByRole('button', { name: 'Dark mode' }).click();
        await page.getByRole('button', { name: 'Next palette' }).click();
        await axe(page, `dark rtl long ${width}px`);
        const overflow = () =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth
          );
        expect(await overflow()).toBeLessThanOrEqual(1);
        await page.getByRole('button', { name: 'Edit details Acme Analytics' }).click();
        const panel = drawer(page);
        await expect(panel).toBeVisible();
        const box = (await panel.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(-1);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
        await axe(page, `drawer dark rtl ${width}px`);
        expect(problems).toEqual([]);
      });
    }
  });
}
