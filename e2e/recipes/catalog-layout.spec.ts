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
