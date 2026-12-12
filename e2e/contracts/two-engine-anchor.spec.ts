import { expect, test } from '@playwright/test';

/**
 * Overlays anchored to a `volt-button` used inside a sentence. The host is the box the overlay
 * measures: it must be the button's box, not the line box of an inline element, so the overlay
 * sits exactly its offset away from the button (tooltip 8 px, menu and popover 4 px), on both
 * engines; and the button must not move in the sentence.
 */
for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`overlays on an inline volt-button (${engine})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/two-engine.html#${engine}/anchor`);
      await expect(page.getByTestId('sentence')).toBeVisible();
    });

    const cases = [
      { id: 'tooltip-button', role: 'tooltip', offset: 8, open: 'hover' },
      { id: 'menu-button', role: 'menu', offset: 4, open: 'click' },
      { id: 'popover-button', role: 'dialog', offset: 4, open: 'click' },
    ] as const;

    for (const { id, role, offset, open } of cases) {
      test(`${role}: ${offset}px below the button, as wide as its host`, async ({ page }) => {
        const host = page.getByTestId(id);
        const button = host.locator('button');
        const hostBox = (await host.boundingBox())!;
        const buttonBox = (await button.boundingBox())!;
        // The host is the button's box.
        expect(Math.abs(hostBox.y - buttonBox.y)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(hostBox.height - buttonBox.height)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(hostBox.width - buttonBox.width)).toBeLessThanOrEqual(0.5);

        if (open === 'hover') await button.hover();
        else await button.click();
        const overlay = page.getByRole(role).first();
        await expect(overlay).toBeVisible();
        await expect
          .poll(async () => {
            const box = await overlay.boundingBox();
            return box ? Math.round(box.y - (buttonBox.y + buttonBox.height)) : null;
          })
          .toBe(offset);
      });
    }

    // Quartz places the surface after measuring it: without `w-max` on the content it takes the
    // width left of where it was created and a short label wraps.
    test('a short tooltip label stays on one line', async ({ page }) => {
      await page.getByTestId('tooltip-button').locator('button').hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      const lines = await tooltip.evaluate(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map(rect => Math.round(rect.y))).size;
      });
      expect(lines).toBe(1);
    });

    test('the button keeps its place on the line and a utility on the host still applies', async ({
      page,
    }) => {
      const sentence = page.getByTestId('sentence');
      const lineHeight = await sentence.evaluate(el => parseFloat(getComputedStyle(el).lineHeight));
      const button = page.getByTestId('tooltip-button').locator('button');
      const text = await sentence.evaluate(el => {
        const range = document.createRange();
        range.setStart(el.firstChild!, 0);
        range.setEnd(el.firstChild!, 4);
        return range.getBoundingClientRect().toJSON();
      });
      const box = (await button.boundingBox())!;
      // Same line as the words before it (the button is taller than the text, so compare centres).
      expect(Math.abs(box.y + box.height / 2 - (text.y + text.height / 2))).toBeLessThan(
        lineHeight / 2
      );
      await expect(page.getByTestId('tooltip-button')).toHaveCSS('display', 'inline-flex');
      await page.getByTestId('tooltip-button').evaluate(el => el.classList.add('hidden'));
      await expect(page.getByTestId('tooltip-button')).toBeHidden();
    });
  });
}
