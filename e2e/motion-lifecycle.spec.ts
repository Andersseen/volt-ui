import { expect, test } from './fixtures';

/**
 * VOLT-AUD-014: leaving a route (or switching locale) while scroll reveals are still running.
 *
 * The components index staggers an `appReveal` entrance across its cards. Angular Movement 1.2
 * committed each animation's final styles in its `finish` listener; when the route had already
 * detached the card, `Animation.commitStyles()` threw `InvalidStateError` ("Target element is not
 * rendered") into the console — 153 / 80 / 87 errors over four navigations in Chromium / Firefox /
 * WebKit against the production build. Angular Movement 1.7 guards that call, and `Reveal` now
 * cancels the animation it owns when its host is destroyed.
 *
 * The timing below is the deterministic reproduction: start the reveals, leave within a frame or
 * two, and do it again from the next locale. It asserts the page stays error-free and the
 * destination renders, with motion on and under `prefers-reduced-motion`.
 */
for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(`navigation during reveal (${reducedMotion})`, () => {
    test.use({ reducedMotion, viewport: { width: 1280, height: 800 } });

    test('leaving mid-animation reports no error and renders the destination', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
      page.on('console', message => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });

      for (const [index, locale] of (['es', 'uk'] as const).entries()) {
        await page.goto('/docs/components');
        await expect(page.getByRole('link', { name: 'Input OTP' }).first()).toBeAttached();

        // Bring the cards into view so their reveals start, then switch locale almost at once.
        await page.evaluate(() => window.scrollBy(0, 1400));
        await page.waitForTimeout(60);
        await page.getByTestId('language-trigger').click();
        await page
          .getByTestId(`language-option-${locale}`)
          .evaluate(el => (el as HTMLElement).click());
        await page.waitForURL(new RegExp(`/${locale}/docs/components`));

        // Start the next batch and leave the route before it finishes.
        await page.evaluate(() => window.scrollBy(0, 1400));
        await page.waitForTimeout(40);
        await page
          .getByRole('link', { name: 'Input OTP' })
          .first()
          .evaluate(el => (el as HTMLElement).click());
        await page.waitForURL(/input-otp/);

        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        // Let any animation that outlived its element settle before counting.
        await page.waitForTimeout(1200);
        expect(errors, `errors after navigation ${index + 1}`).toEqual([]);
      }

      // Back and forward through the same history must stay quiet as well.
      await page.goBack();
      await page.waitForTimeout(40);
      await page.goForward();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForTimeout(1200);
      expect(errors).toEqual([]);
    });
  });
}
