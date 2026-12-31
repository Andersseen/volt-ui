import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { axeViolations } from './utils/a11y';

/** The site search: how it opens, what it finds in each language, and that a result lands on its section. */
const dialog = (page: Page) => page.getByTestId('search-dialog');
const field = (page: Page) => dialog(page).getByRole('searchbox');
const results = (page: Page) => dialog(page).getByRole('link');

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.getByTestId('search-open').click();
  await expect(field(page)).toBeFocused();
}

test.describe('site search', () => {
  test('opens with the keyboard, and Escape gives the focus back', async ({ page }) => {
    await page.goto('/docs/themes');
    const trigger = page.getByTestId('search-open');
    await trigger.focus();
    // The shortcut needs the page's code: press it until the dialog answers.
    await expect(async () => {
      await page.keyboard.press('Control+k');
      await expect(field(page)).toBeFocused({ timeout: 1000 });
    }).toPass();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('the landing page downloads the search only when it is opened', async ({ page }) => {
    const index: string[] = [];
    page.on('request', request => {
      if (/\/search(-dialog|\/)/.test(request.url())) index.push(request.url());
    });
    await page.goto('/', { waitUntil: 'load' });
    expect(index).toEqual([]);
    await page.getByTestId('search-open').click();
    await expect(field(page)).toBeFocused();
    expect(index.some(url => url.endsWith('/search/en.json'))).toBe(true);
  });

  for (const [path, query, name] of [
    ['/', 'modal', /^Dialog/],
    ['/es', 'fecha', /date picker/i],
    ['/es', 'ventana', /di[aá]logo|dialog/i],
    ['/uk', 'вкладки', /вкладки|tabs/i],
    ['/', 'buton', /^Button/],
  ] as const) {
    test(`${path}: “${query}” leads to its component`, async ({ page }) => {
      await open(page, path);
      await field(page).fill(query);
      await expect(results(page).first()).toHaveAccessibleName(name);
      await expect(page.getByTestId('search-count')).toContainText(/\d/);
    });
  }

  // The sections are a file the build writes next to the worker; `vite preview` does not have it. CI
  // runs this file again on the worker, in the SSR job.
  test.describe('sections', () => {
    test.skip(process.env['E2E_SERVER'] !== 'wrangler', 'the sections are served by the worker');

    test('a section opens at its heading, by keyboard alone', async ({ page }) => {
      await open(page, '/docs/themes');
      await field(page).fill('quickstart requirements');
      await expect(results(page)).toHaveCount(1);
      await page.keyboard.press('ArrowDown');
      await expect(results(page).first()).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/docs\/quickstart#requirements$/);
      await expect(dialog(page)).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Requirements' })).toBeInViewport();
    });

    test('a section whose id is made in the browser opens too, on a first visit', async ({
      page,
    }) => {
      const index = await (await page.request.get('/search/es.json')).json();
      const [id, text] = index['/docs/components/tabs'].at(-1) as [string, string];
      await page.goto(`/es/docs/components/tabs#${encodeURIComponent(id)}`);
      await expect(page.locator('article').getByRole('heading', { name: text })).toBeInViewport();
    });
  });

  test('says when there is nothing, and offers the list of components', async ({ page }) => {
    await open(page, '/es');
    await field(page).fill('zzzzzz');
    await expect(page.getByTestId('search-count')).toContainText('zzzzzz');
    await results(page).click();
    await expect(page).toHaveURL(/\/es\/docs\/components$/);
  });

  test('is full screen on a phone, without sideways scroll, and passes axe', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, '/');
    await field(page).fill('api');
    await expect(results(page).first()).toBeVisible();
    // The entrance animation moves the box axe and the size check measure.
    await dialog(page).evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    expect(await dialog(page).boundingBox()).toEqual({ x: 0, y: 0, width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320
    );
    expect(await axeViolations(page)).toEqual([]);
  });
});
