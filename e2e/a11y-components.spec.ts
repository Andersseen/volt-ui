import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures';
import { axeViolations, open, structureProblems } from './utils/a11y';

/**
 * Every component family's documentation page, with each headless engine, light and dark: the
 * library rendered the way a consumer meets it. The families come from the source tree, so a new
 * component is swept without being listed here.
 */
const LIB = fileURLToPath(new URL('../packages/volt/src/lib/components', import.meta.url));
// `theme` is a directive with no page of its own; the sidebar lives in lib/layouts.
const FAMILIES = [...readdirSync(LIB).filter(name => name !== 'theme'), 'sidebar'];

for (const family of FAMILIES) {
  for (const backend of ['ng-primitives', 'quartz']) {
    test(`${family} (${backend}) passes the automated rules, light and dark`, async ({ page }) => {
      await open(page, `/docs/components/${family}?backend=${backend}`);
      const demo = page.locator('app-backend-demo').first();
      if (await demo.count()) await expect(demo).toHaveAttribute('data-demo-ready', '');

      expect(await axeViolations(page)).toEqual([]);
      expect(await structureProblems(page)).toEqual([]);

      await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important }' });
      await page.evaluate(() => document.documentElement.classList.add('dark'));
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}
