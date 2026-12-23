import { expect, test } from '../fixtures';

/**
 * VOLT-AUD-006: the backend toggle in the install panel changes the command, never the live
 * preview, so the preview says which engine it runs on in every locale, with either selection, on
 * a phone as on a desktop. Async Search is the page the audit used; it supports both backends.
 */
const COPY = {
  en: { marker: 'Live preview: ng-primitives', quartz: /^Quartz/, prefix: '' },
  es: { marker: 'Vista previa en vivo: ng-primitives', quartz: /^Quartz/, prefix: '/es' },
  uk: { marker: 'Живий перегляд: ng-primitives', quartz: /^Quartz/, prefix: '/uk' },
} as const;

for (const viewport of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 375, height: 812 },
]) {
  for (const [locale, copy] of Object.entries(COPY)) {
    test(`${locale} ${viewport.name}: the preview names its engine whatever the install target`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(`${copy.prefix}/patterns/async-search`);
      await page.waitForLoadState('networkidle');

      const marker = page.getByTestId('preview-engine');
      await expect(marker).toHaveText(copy.marker);
      await expect(marker).toHaveAttribute('data-engine', 'ng-primitives');
      // The preview really is the default engine: its combobox carries ng-primitives' attribute.
      await expect(page.locator('[ngpcombobox]').first()).toBeAttached();

      const command = page.locator('app-composition-cli-install code.font-mono').first();
      await expect(command).not.toContainText('--base=quartz');
      await expect(page.getByTestId('preview-engine-note')).toHaveCount(0);

      // The backend is one of the folded options, next to the command it changes.
      await page
        .locator('app-composition-cli-install volt-accordion-trigger button')
        .last()
        .click();
      await page.getByRole('radio', { name: copy.quartz }).click();
      await expect(command).toContainText('--base=quartz');
      await expect(page.getByTestId('preview-engine-note')).toBeVisible();
      // Choosing Quartz changes the command, not the preview or what it says about itself.
      await expect(marker).toHaveText(copy.marker);
      await expect(page.locator('[ngpcombobox]').first()).toBeAttached();

      // On a phone the marker must fit, not push the page sideways.
      const box = await marker.boundingBox();
      expect(box && box.x + box.width).toBeLessThanOrEqual(viewport.width);
    });
  }
}
