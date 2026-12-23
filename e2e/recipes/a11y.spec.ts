import { expect, test } from '../fixtures';
import { BLOCKS } from '../../apps/recipes/src/app/lib/blocks-metadata';
import { LAYOUTS } from '../../apps/recipes/src/app/lib/layouts-metadata';
import { RECIPES } from '../../apps/recipes/src/app/lib/recipes-metadata';
import { axeViolations } from '../utils/a11y';

/**
 * Every page a visitor can open, in light and dark: axe finds nothing at WCAG 2.2 AA.
 * Automated checks only; they do not replace a screen reader or a person.
 */
const PATHS = [
  '/',
  '/blocks',
  '/layouts',
  '/patterns',
  '/starters',
  '/starters/admin',
  '/starters/website',
  ...[...BLOCKS, ...LAYOUTS, ...RECIPES].map(entry => entry.path),
];

for (const path of PATHS) {
  test(`${path} passes the automated rules in light and dark`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    // `.first()`: a composition that is a page of its own brings its own h1.
    await page.locator('main h1').first().waitFor();
    await page.waitForLoadState('networkidle');
    // Previews below the fold mount when they are near: bring every one of them in.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.75) {
        scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 60));
      }
    });
    expect(await axeViolations(page), 'light').toEqual([]);

    // Colours change through a transition; measure where it ends, not a frame on the way.
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    expect(await axeViolations(page), 'dark').toEqual([]);
  });
}
