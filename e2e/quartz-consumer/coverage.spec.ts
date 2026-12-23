import { expect, test } from '@playwright/test';
import { BACKENDS, open } from './harness';

/**
 * Progress, Slider, Textarea (in a Form Field), Navigation Menu and Combobox — the families the
 * last Recipes compositions needed — in a real browser, against the packed package and the CLI
 * copies of both engines (`coverage.ts` in the fixture). The jsdom contract
 * (`packages/volt/testing/coverage-contract.ts`) covers the same API; this proves layout-dependent
 * behaviour (pointer geometry, overlays, focus) and prerendering + hydration.
 */
for (const [name, url] of BACKENDS) {
  test.describe(`${name} consumer — coverage families`, () => {
    test.skip(!url, `the URL for ${name} is not set`);

    test('server HTML carries the five families and hydrates without errors', async ({
      page,
      request,
    }) => {
      const html = await (await request.get(url!)).text();
      expect(html).toContain('role="progressbar"');
      expect(html).toContain('role="slider"');
      expect(html).toContain('role="combobox"');
      expect(html).toContain('<textarea');
      expect(html).toContain('role="navigation"');
      const problems = await open(page, url!);
      await expect(page.getByRole('progressbar', { name: 'Upload' })).toHaveAttribute(
        'aria-valuenow',
        '40'
      );
      expect(problems).toEqual([]);
    });

    test('progress: named, determinate and indeterminate, follows updates', async ({ page }) => {
      const problems = await open(page, url!);
      const upload = page.getByRole('progressbar', { name: 'Upload' });
      await expect(upload).toHaveAttribute('aria-valuetext', '40%');
      await page.getByRole('button', { name: 'Advance upload' }).click();
      await expect(upload).toHaveAttribute('aria-valuenow', '90');
      // The indicator animates its width (300 ms): wait for it to settle.
      await expect
        .poll(() =>
          upload.evaluate(el => {
            const indicator = el.querySelector('div > div') as HTMLElement;
            return indicator.getBoundingClientRect().width / el.querySelector('div')!.clientWidth;
          })
        )
        .toBeGreaterThan(0.85);
      const syncing = page.getByRole('progressbar', { name: 'Syncing' });
      await expect(syncing).not.toHaveAttribute('aria-valuenow');
      await expect(syncing).toHaveAttribute('data-indeterminate', '');
      expect(problems).toEqual([]);
    });

    test('slider: keyboard and pointer drive the Forms value', async ({ page }) => {
      const problems = await open(page, url!);
      const thumb = page.getByRole('slider', { name: 'Volume' });
      const value = page.locator('#volume-value');
      await expect(thumb).toHaveAttribute('aria-valuenow', '30');
      await thumb.focus();
      await page.keyboard.press('ArrowRight');
      await expect(value).toHaveText('31');
      await page.keyboard.press('End');
      await expect(value).toHaveText('100');
      await page.keyboard.press('Home');
      await expect(value).toHaveText('0');
      const track = thumb.locator('..'); // the slider host (volt-slider / ui-slider)
      const box = (await track.boundingBox())!;
      await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
      await expect.poll(async () => Number(await value.textContent())).toBeGreaterThanOrEqual(70);
      expect(Number(await value.textContent())).toBeLessThanOrEqual(80);
      expect(problems).toEqual([]);
    });

    test('textarea: labelled and described by its form field, typed into the control', async ({
      page,
    }) => {
      const problems = await open(page, url!);
      const textarea = page.getByRole('textbox', { name: 'Message' });
      await expect(textarea).toHaveAttribute('placeholder', 'Write here');
      const described = await textarea.evaluate(el =>
        (el.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .map(id => document.getElementById(id)?.textContent?.trim())
      );
      expect(described).toContain('Plain text only.');
      await textarea.fill('Hello Volt');
      await expect(page.locator('#message-value')).toHaveText('Hello Volt');
      expect(problems).toEqual([]);
    });

    test('navigation menu: disclosure opens, closes on Escape and returns focus', async ({
      page,
    }) => {
      const problems = await open(page, url!);
      const nav = page.getByRole('navigation', { name: 'Site' });
      await expect(nav.getByRole('link', { name: 'Docs' })).toHaveAttribute('aria-current', 'page');
      const product = nav.getByRole('button', { name: 'Product' });
      await expect(product).toHaveAttribute('aria-expanded', 'false');
      // Keyboard only: a pointer that has to be moved off the trigger starts the Quartz hover-out
      // timer (hideDelay), which closes the panel without restoring focus if it beats Escape.
      await product.focus();
      await page.keyboard.press('Enter');
      await expect(product).toHaveAttribute('aria-expanded', 'true');
      const analytics = page.getByRole('link', { name: 'Analytics' });
      await expect(analytics).toBeVisible();
      const controls = await product.getAttribute('aria-controls');
      expect(controls).toBeTruthy();
      await expect(page.locator(`[id="${controls}"]`)).toContainText('Analytics');
      await analytics.focus();
      await page.keyboard.press('Escape');
      await expect(analytics).toBeHidden();
      await expect(product).toHaveAttribute('aria-expanded', 'false');
      await expect(product).toBeFocused();
      expect(problems).toEqual([]);
    });

    test('combobox: filters as the user types, selects with the keyboard, keeps queryChange to typing', async ({
      page,
    }) => {
      const problems = await open(page, url!);
      const input = page.getByRole('combobox', { name: 'Owner' });
      await expect(input).toHaveValue('Bob');
      await input.click();
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      const popup = page.locator(`[id="${await input.getAttribute('aria-controls')}"]`);
      await expect(popup).toBeVisible();
      await input.fill('car');
      await expect(popup.getByRole('option')).toHaveCount(1);
      await expect(page.locator('#owner-query')).toHaveText('car');
      await expect(
        input.locator('xpath=ancestor::volt-combobox | ancestor::ui-combobox').getByRole('status')
      ).toHaveText('1 result available.');
      await page.keyboard.press('Enter');
      await expect(page.locator('#owner-value')).toHaveText('Carol');
      await expect(input).toHaveValue('Carol');
      await expect(popup).toBeHidden();
      // The label written back after the selection is not a query.
      await expect(page.locator('#owner-query')).toHaveText('car');
      expect(problems).toEqual([]);
    });

    test('combobox: an arrow pressed before the next frame is not undone', async ({ page }) => {
      // Only Quartz defers its highlight to a frame; ng-primitives does not move on events that arrive
      // before it has rendered, so this burst says nothing about it (the unit contract covers both).
      test.skip(!name.toLowerCase().startsWith('quartz'), 'Quartz-specific timing');
      await open(page, url!);
      const input = page.getByRole('combobox', { name: 'Owner' });
      await input.click();
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      const options = page
        .locator(`[id="${await input.getAttribute('aria-controls')}"]`)
        .getByRole('option');
      // The list opens at the second option, the current value. One arrow reaches the third; an arrow
      // undone by the deferred highlight would leave the first.
      await expect(options.nth(2)).toBeVisible();
      const third = (await options.nth(2).innerText()).trim();
      // One task: the keystroke and the arrow happen before any animation frame can run.
      await input.evaluate((element: HTMLInputElement) => {
        element.value = '';
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      });
      await page.evaluate(
        () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      );
      const active = await input.getAttribute('aria-activedescendant');
      await expect(page.locator(`[id="${active}"]`)).toHaveText(third);
      await input.press('Enter');
      await expect(page.locator('#owner-value')).toHaveText(third);
    });
  });
}
