import { expect, test } from './fixtures';
import { clippedContent } from './utils/clipped';

/**
 * No page scrolls sideways at the widths people have, in the language with the longest words as well.
 * Something may scroll inside itself (a table, a code block); the document may not.
 */
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440];
const PAGES = [
  '/',
  '/uk',
  '/docs/introduction',
  '/uk/docs/quickstart',
  '/docs/components',
  '/docs/components/combobox',
  '/es/docs/components/pagination',
  '/docs/components/date-picker',
  '/create-theme',
];

for (const path of PAGES) {
  test(`${path} fits every width`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    const overflowing: string[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      // Two frames: a resize observer may lay the page out once more.
      const extra = await page.evaluate(
        () =>
          new Promise<number>(done =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const root = document.documentElement;
                done(root.scrollWidth - root.clientWidth);
              })
            )
          )
      );
      if (extra > 1) overflowing.push(`${width}px: ${extra}px too wide`);
    }
    expect(overflowing).toEqual([]);
  });
}

/** A section that is cut off, or a word over its neighbour, does not widen the document. */
for (const path of ['/', '/es', '/uk']) {
  test(`${path} cuts nothing off and overlaps nothing on a small screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const problems: string[] = [];
    for (const width of [320, 360, 375, 390, 430, 768, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(
        () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      );
      problems.push(...(await clippedContent(page)).map(problem => `${width}px: ${problem}`));
    }
    expect(problems).toEqual([]);
  });
}
