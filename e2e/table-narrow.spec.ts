import { expect, test } from './fixtures';

test('the Table example scrolls inside its own region at 320px, also from the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/docs/components/table');

  const region = page.getByRole('region', { name: 'Recent invoices' });
  await expect(region).toHaveAttribute('tabindex', '0');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
  ).toBe(false);

  await region.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => region.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
});
