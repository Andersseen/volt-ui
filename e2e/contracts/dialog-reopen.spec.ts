import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * A controlled dialog that the application reopens, in a real browser and on both headless
 * engines. The jsdom contract (`lib/quartz/ngp-and-quartz-dialog-reopen.spec.ts`) cannot see what
 * matters here: exit animations, focus, and whether a portal or a backdrop is left in the page.
 */
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`controlled dialog reopening (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      (page as Page & { __errors?: string[] }).__errors = errors;
      await page.goto(`/dialog-reopen.html#${engine}`);
      await expect(page.getByTestId('open')).toBeVisible();
    });

    const state = (page: Page): Locator => page.getByTestId('state');
    const dialog = (page: Page): Locator => page.getByRole('dialog', { name: 'Edit' });
    const backdrops = (page: Page): Locator => page.getByTestId('backdrop');

    /** A control behind the modal backdrop: a person cannot click it, the application can. */
    const fromTheApplication = (page: Page, id: string): Promise<void> =>
      page.getByTestId(id).evaluate((el: HTMLElement) => el.click());

    async function open(page: Page): Promise<void> {
      await page.getByTestId('open').click();
      await expect(dialog(page)).toBeVisible();
    }

    /** Exactly one dialog, one backdrop, focus inside, and the application agrees it is open. */
    async function expectOneOpenDialog(page: Page): Promise<void> {
      await expect(dialog(page)).toHaveCount(1);
      await expect(dialog(page)).toBeVisible();
      await expect(backdrops(page)).toHaveCount(1);
      await expect(state(page)).toHaveAttribute('data-open', 'true');
      await expect
        .poll(() => dialog(page).evaluate(el => el.contains(document.activeElement)))
        .toBe(true);
    }

    async function expectNothingLeft(page: Page): Promise<void> {
      await expect(dialog(page)).toHaveCount(0);
      await expect(backdrops(page)).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Edit' })).toHaveCount(0);
      await expect(state(page)).toHaveAttribute('data-open', 'false');
    }

    test('one close, one (closed) event with its result, nothing left in the page', async ({
      page,
    }) => {
      await open(page);
      await page.getByRole('button', { name: 'Save' }).click();
      await expectNothingLeft(page);
      await expect(state(page)).toHaveAttribute('data-closes', '1');
      await expect(state(page)).toHaveAttribute('data-results', 'saved');

      await open(page);
      await page.keyboard.press('Escape');
      await expectNothingLeft(page);
      await expect(state(page)).toHaveAttribute('data-closes', '2');
    });

    test('reopens when the (closed) handler sets open back to true', async ({ page }) => {
      await page.getByTestId('arm-closed').click();
      await open(page);
      await expect(page.getByText('Generation 1')).toBeVisible();

      await page.getByRole('button', { name: 'Save' }).click();
      await expect(state(page)).toHaveAttribute('data-closes', '1');
      await expect(page.getByText('Generation 2')).toBeVisible();
      await expectOneOpenDialog(page);
      await expect(state(page)).toHaveAttribute('data-results', 'saved');

      // The reopened dialog is a working one: it closes, once, and stays closed.
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expectNothingLeft(page);
      await expect(state(page)).toHaveAttribute('data-closes', '2');
    });

    test('reopens after Escape, repeatedly, with one (closed) event per close', async ({
      page,
    }) => {
      await page.getByTestId('arm-closed').click();
      await page.getByTestId('arm-closed').click();
      await open(page);

      await page.keyboard.press('Escape');
      await expect(state(page)).toHaveAttribute('data-closes', '1');
      await expect(page.getByText('Generation 2')).toBeVisible();
      await expectOneOpenDialog(page);

      await page.keyboard.press('Escape');
      await expect(state(page)).toHaveAttribute('data-closes', '2');
      await expect(page.getByText('Generation 3')).toBeVisible();
      await expectOneOpenDialog(page);

      await page.keyboard.press('Escape');
      await expectNothingLeft(page);
      await expect(state(page)).toHaveAttribute('data-closes', '3');
    });

    test('reopens through reopen() called from (openChange)', async ({ page }) => {
      await page.getByTestId('arm-change').click();
      await open(page);

      await page.getByRole('button', { name: 'Save' }).click();
      await expect(state(page)).toHaveAttribute('data-closes', '1');
      await expectOneOpenDialog(page);

      await page.getByRole('button', { name: 'Cancel' }).click();
      await expectNothingLeft(page);
      await expect(state(page)).toHaveAttribute('data-closes', '2');
    });

    test('two writes in one turn settle on the last value with a single dialog', async ({
      page,
    }) => {
      await open(page);
      await fromTheApplication(page, 'rapid');
      await expectOneOpenDialog(page);

      await page.keyboard.press('Escape');
      await expectNothingLeft(page);
    });

    test('closing and reopening across frames settles open, with as many (closed) events as closes', async ({
      page,
    }) => {
      await open(page);
      await fromTheApplication(page, 'rapid-frames');
      // false, true, false, true across four frames: whatever each engine coalesces, the last
      // write wins and no instance outlives its replacement. The dialog is already open before the
      // sequence, so `data-open="true"` says nothing until the last write has been made: wait for
      // that, then for the replacement to settle.
      await expect(state(page)).toHaveAttribute('data-sequence', 'done');
      await expect(state(page)).toHaveAttribute('data-open', 'true');
      await expectOneOpenDialog(page);
      const closes = Number(await state(page).getAttribute('data-closes'));
      expect(closes).toBeLessThanOrEqual(2);

      await page.keyboard.press('Escape');
      await expectNothingLeft(page);
      await expect(state(page)).toHaveAttribute('data-closes', String(closes + 1));
    });

    test('a close callback kept from a replaced instance does not close its successor', async ({
      page,
    }) => {
      await page.getByTestId('arm-closed').click();
      await open(page);
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Generation 2')).toBeVisible();
      await expectOneOpenDialog(page);

      await fromTheApplication(page, 'stale');
      await expect(state(page)).toHaveAttribute('data-stale', '1');
      // Give a wrongly honoured close the time an exit animation takes before looking.
      await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 400)));
      await expectOneOpenDialog(page);
      await expect(state(page)).toHaveAttribute('data-closes', '1');
      await expect(state(page)).toHaveAttribute('data-results', 'saved');
    });

    test.afterEach(async ({ page }) => {
      expect((page as Page & { __errors?: string[] }).__errors ?? []).toEqual([]);
    });
  });
}
