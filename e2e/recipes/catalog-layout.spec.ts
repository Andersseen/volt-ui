import { expect, test } from '../fixtures';

test('hero previews stay in place and fully visible on hover and focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const shelf = page.locator('app-hero-shelf');
  const cards = shelf.locator(':scope > ul > li > volt-card');
  await expect(cards).toHaveCount(3);

  for (const card of await cards.all()) {
    const link = card.getByRole('link');
    await expect(link).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    const before = await card.boundingBox();
    expect(before).not.toBeNull();

    // The full preview remains clickable without moving under the pointer.
    await card.hover({ position: { x: 24, y: 24 } });
    expect(await card.boundingBox()).toEqual(before);
    await link.focus();
    await expect(link).toBeFocused();
    expect(await card.boundingBox()).toEqual(before);
  }

  const visibleFooters = await shelf.getByRole('link').evaluateAll(links =>
    links.every(link => {
      const { x, y, width, height } = link.getBoundingClientRect();
      return link.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    })
  );
  expect(visibleFooters).toBe(true);

  await cards.first().click({ position: { x: 24, y: 24 } });
  await expect(page).toHaveURL(/\/blocks\/hero$/);
});

test('the mobile hero keeps the featured preview on screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');

  const shelf = page.locator('app-hero-shelf');
  const pricing = shelf.getByRole('link', { name: /pricing-tiers/ });
  await expect(shelf.getByRole('link')).toHaveCount(1);
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing).toBeInViewport();
  await pricing.click();
  await expect(page).toHaveURL(/\/blocks\/pricing$/);
});

for (const path of ['/patterns', '/layouts?sort=name']) {
  test(`${path} cards are the same height across rows`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);

    const cards = page.locator('app-catalog-browser app-catalog-card > volt-card');
    await expect(cards.nth(3)).toBeVisible();
    const heights = await cards.evaluateAll(elements =>
      elements.map(element => element.getBoundingClientRect().height)
    );
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1);
  });
}

for (const width of [820, 1440]) {
  test(`no listing row ends in a hole at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/blocks', '/blocks?category=hero', '/layouts', '/patterns']) {
      await page.goto(path);
      const cards = page.locator('app-catalog-browser app-catalog-card');
      await expect(cards.nth(3)).toBeVisible();
      const holes = await cards.evaluateAll(elements => {
        const last = new Map<string, { right: number; edge: number; name: string }>();
        for (const element of elements) {
          const box = element.getBoundingClientRect();
          const grid = element.parentElement!;
          const row = `${[...document.querySelectorAll('app-catalog-browser .grid')].indexOf(grid)}-${Math.round(box.top)}`;
          last.set(row, {
            right: box.right,
            edge: grid.getBoundingClientRect().right,
            name: element.querySelector('a')!.textContent!,
          });
        }
        return [...last.values()].filter(row => row.edge - row.right > 2).map(row => row.name);
      });
      expect(holes, path).toEqual([]);
    }
  });
}

test('the search forgives a typo and knows what people call a dialog', async ({ page }) => {
  await page.goto('/blocks?q=pircing');
  await expect(page.locator('app-catalog-card a[href="/blocks/pricing"]')).toBeVisible();
  await page.goto('/es/blocks?q=ventana');
  await expect(page.locator('app-catalog-card a[href="/es/blocks/gallery-tabs"]')).toBeVisible();
});

test.describe('the section that says it moves', () => {
  const states = (page: import('@playwright/test').Page) =>
    page
      .getByTestId('home-featured')
      .locator('app-entry-preview')
      .first()
      .evaluate(host => [
        ...new Set(
          host
            .getAnimations({ subtree: true })
            .filter(animation => animation.playState !== 'finished')
            .map(animation => animation.playState)
        ),
      ]);

  test('plays its large block on screen and holds it still off screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const block = page.getByTestId('home-featured').locator('app-entry-preview').first();

    // Loaded, but still below the screen.
    await block.evaluate(host =>
      window.scrollTo(0, host.getBoundingClientRect().top + window.scrollY - innerHeight - 200)
    );
    await expect(block.locator('.progress')).toBeAttached();
    await expect.poll(() => states(page)).toEqual(['paused']);

    await block.scrollIntoViewIfNeeded();
    await expect.poll(() => states(page)).toContain('running');
    // It moves by itself: another picture arrives without a touch.
    await expect(block.locator('[data-selected] .progress')).toBeAttached();
    const first = await block.locator('img').first().getAttribute('src');
    await expect
      .poll(() => block.locator('.slide img').last().getAttribute('src'), { timeout: 12_000 })
      .not.toBe(first);

    await page.evaluate(() => window.scrollBy(0, innerHeight + 100));
    await expect.poll(() => states(page)).toEqual(['paused']);
  });

  test('does not move for somebody who asked for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const block = page.getByTestId('home-featured').locator('app-entry-preview').first();
    await block.scrollIntoViewIfNeeded();
    await expect(block.getByText('We read the land', { exact: false })).toBeAttached();
    expect(await states(page)).toEqual([]);
  });
});
