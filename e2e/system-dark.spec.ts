import { expect, test } from '@playwright/test';

/** Whether the page was dark when the browser first painted it. */
const paintedDark = `
  new PerformanceObserver(list => {
    if (window.__paintedDark === undefined && list.getEntries().length)
      window.__paintedDark = document.documentElement.classList.contains('dark');
  }).observe({ type: 'paint', buffered: true });
`;

test.describe('a visitor whose system is dark', () => {
  test.use({ colorScheme: 'dark' });

  test('gets the dark theme from the first paint, and the button says so', async ({ page }) => {
    await page.addInitScript(paintedDark);
    await page.goto('/');
    const html = page.locator('html');
    const toggle = page.getByRole('button', { name: 'Dark mode' }).first();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveClass(/dark/);
    await expect
      .poll(() => page.evaluate(() => (window as { __paintedDark?: boolean }).__paintedDark))
      .toBe(true);

    // Nothing was chosen, so the page keeps following the system.
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).not.toHaveClass(/dark/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveClass(/dark/);

    // A choice wins over the system from then on.
    await toggle.click();
    await expect(html).not.toHaveClass(/dark/);
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(html).not.toHaveClass(/dark/);
  });
});
