import { test, expect } from './fixtures';
import { axeViolations, open, structureProblems } from './utils/a11y';

/**
 * Regression guards for the assisted accessibility audit of 2026-12-11: what it found on four
 * routes, asked again of the running site in three languages. Each structural check has a negative
 * control below, so a check that stopped looking cannot keep passing.
 *
 * These are automated checks. They do not replace a screen reader or a person.
 */
const ROUTES = ['/', '/docs/introduction', '/docs/components', '/create-theme'];
const LOCALES = ['', '/es', '/uk'];

const localized = (locale: string, route: string) =>
  locale && route === '/' ? locale : `${locale}${route}`;

for (const locale of LOCALES) {
  for (const route of ROUTES) {
    const path = localized(locale, route);

    test(`${path} passes the automated rules and the structural checks`, async ({ page }) => {
      await open(page, path);
      expect(await axeViolations(page)).toEqual([]);
      expect(await structureProblems(page)).toEqual([]);
    });

    test(`${path} fits a 320px viewport with every header control reachable`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await open(page, path);

      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        clipped: [...document.querySelectorAll<HTMLElement>('header a, header button')]
          .filter(element => element.checkVisibility() && !element.matches('.sr-only'))
          .filter(element => {
            const box = element.getBoundingClientRect();
            return box.left < 0 || box.right > document.documentElement.clientWidth + 0.5;
          })
          .map(element => element.getAttribute('aria-label') ?? element.textContent?.trim()),
      }));
      expect(layout).toEqual({ overflow: 0, clipped: [] });
    });
  }
}

// The states the audit reached by hand: dark mode, the open header overlays, a rejected value.
for (const route of ROUTES) {
  test(`${route} passes the automated rules in dark mode`, async ({ page }) => {
    await open(page, route);
    const toggle = page.getByRole('button', { name: 'Dark mode' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    // The choice is persisted; measure a page painted dark, not one still transitioning.
    await open(page, route);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('the language list passes the rules and marks each language', async ({ page }) => {
  await open(page, '/docs/introduction');
  await page.getByRole('button', { name: /^EN\b/ }).click();
  await expect(
    page.locator('[lang="uk"]', { hasText: 'Українська' }).filter({ visible: true })
  ).toBeVisible();
  await expect(
    page.locator('[lang="es"]', { hasText: 'Español' }).filter({ visible: true })
  ).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});

test('the 320px menu passes the rules and keeps the repository link', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, '/docs/introduction');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog');
  await expect(menu.getByRole('link', { name: 'GitHub' })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});

test('a rejected HEX value is reported to the field and to the page', async ({ page }) => {
  await open(page, '/create-theme');
  const field = page.getByRole('textbox', { name: /hex/i }).first();
  await field.fill('#12zz');
  await field.press('Tab');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription(/#12zz/);
  expect(await axeViolations(page)).toEqual([]);

  await field.press('Escape');
  await field.focus();
  await field.press('Escape');
  await expect(field).not.toHaveAttribute('aria-invalid', 'true');
});

test('the exported stylesheet scrolls from the keyboard', async ({ page }) => {
  await open(page, '/create-theme');
  const output = page.locator('app-theme-studio-output');
  await output.scrollIntoViewIfNeeded();
  // The plain code scrolls too, but the editor replaces it a moment after it comes near.
  await expect(output.locator('.cm-scroller')).toHaveAttribute('role', 'region');
  const code = page.getByRole('region', { name: 'CSS' });
  await code.focus();
  await expect(code).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect.poll(() => code.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
});

test('the editor keeps the focus the plain code had', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>(resolve => (release = resolve));
  await page.route(/web-editor-lite/, async route => {
    await held;
    await route.continue();
  });
  await page.goto('/create-theme');
  const output = page.locator('app-theme-studio-output');
  await output.scrollIntoViewIfNeeded();

  const plain = output.locator('pre[role="region"]').first();
  await plain.focus();
  await expect(plain).toBeFocused();
  release();
  await expect(output.locator('.cm-scroller')).toBeFocused();
});

test('the skip link is the first stop and moves focus into the content', async ({
  page,
  browserName,
}) => {
  await open(page, '/docs/introduction');
  // Safari's Tab skips links unless Option is held; that is the browser's setting, not the page's.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();

  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('the checks report the defects they exist for', async ({ page }) => {
  await open(page, '/docs/introduction');
  await page.evaluate(() => {
    const main = document.querySelector('main')!;
    const link = document.createElement('a');
    link.href = '#x';
    link.append(Object.assign(document.createElement('button'), { textContent: 'Inner' }));
    const stop = document.createElement('div');
    stop.tabIndex = 0;
    stop.style.cssText = 'width:10px;height:10px';
    const box = document.createElement('div');
    box.style.cssText = 'width:100px;overflow:auto';
    box.innerHTML = '<div style="width:400px">wide</div>';
    const unnamed = document.createElement('button');
    unnamed.style.cssText = 'width:30px;height:30px';
    main.append(link, stop, box, unnamed, document.createElement('main'));
  });

  const structure = (await structureProblems(page)).join('\n');
  for (const expected of [
    'nested interactive',
    'empty tab stop',
    'unreachable scroll area',
    '2 main landmarks',
  ]) {
    expect(structure).toContain(expected);
  }
  expect((await axeViolations(page)).join('\n')).toContain('button-name');
});
