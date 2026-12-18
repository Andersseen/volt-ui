import { expect, test, type Page } from '@playwright/test';

/**
 * The Combobox popup belongs to the whole field (input and toggle) on both engines: same edges,
 * same width, in both directions and after the field has been resized. Quartz anchors to the field
 * with `qzComboboxAnchor`; Volt no longer measures or shifts the popup itself.
 */
async function open(page: Page, engine: string, hash = '') {
  await page.goto(`/two-engine.html#${engine}/combobox-anchor${hash}`);
  const input = page.getByRole('combobox', { name: 'Framework' });
  await expect(input).toBeVisible();
  await input.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();
  return { input, listbox, field: page.getByTestId('wrapper').locator('> volt-combobox > div') };
}

async function edges(page: Page, engine: string, hash = '') {
  const { listbox, field } = await open(page, engine, hash);
  // The popup is placed after a frame; wait until it has settled on the field's left or right edge.
  await expect
    .poll(async () => {
      const [popup, box] = [await listbox.boundingBox(), await field.boundingBox()];
      return popup && box ? Math.round(Math.abs(popup.width - box.width)) : null;
    })
    .toBeLessThanOrEqual(1);
  return { popup: (await listbox.boundingBox())!, box: (await field.boundingBox())! };
}

for (const engine of ['ng-primitives', 'quartz'] as const) {
  test.describe(`combobox popup against its field (${engine})`, () => {
    test('is as wide as the field and starts at its edge, below it', async ({ page }) => {
      const { popup, box } = await edges(page, engine);
      expect(Math.abs(popup.x - box.x)).toBeLessThanOrEqual(1);
      expect(popup.y).toBeGreaterThanOrEqual(box.y + box.height);
      expect(popup.y - (box.y + box.height)).toBeLessThanOrEqual(12);
    });

    test('keeps the field edge in a right-to-left page', async ({ page }) => {
      const { popup, box } = await edges(page, engine, '?rtl');
      expect(Math.abs(popup.x + popup.width - (box.x + box.width))).toBeLessThanOrEqual(1);
    });

    test('follows a field that is wider on the next opening', async ({ page }) => {
      const { input } = await open(page, engine);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await page.getByTestId('widen').click();
      await input.click();
      const listbox = page.getByRole('listbox');
      const field = page.getByTestId('wrapper').locator('> volt-combobox > div');
      await expect
        .poll(async () => Math.round((await listbox.boundingBox())?.width ?? 0))
        .toBe(Math.round((await field.boundingBox())!.width));
    });

    test('the toggle closes the open list', async ({ page }) => {
      const { listbox } = await open(page, engine);
      await page.getByRole('button', { name: /options|toggle|open/i }).click();
      await expect(listbox).toBeHidden();
    });
  });
}
