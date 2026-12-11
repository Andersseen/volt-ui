import { createRequire } from 'node:module';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

/**
 * Regression guards for the assisted accessibility audit of 2026-12-11: what it found on four
 * routes, asked again of the running site in three languages. Each structural check has a negative
 * control below, so a check that stopped looking cannot keep passing.
 *
 * These are automated checks. They do not replace a screen reader or a person.
 */
const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

const ROUTES = ['/', '/docs/introduction', '/docs/components', '/create-theme'];
const LOCALES = ['', '/es', '/uk'];

const localized = (locale: string, route: string) =>
  locale && route === '/' ? locale : `${locale}${route}`;

async function open(page: Page, path: string) {
  // Nothing may still be fading in while colours are measured.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  await page.locator('main h1').waitFor();
  await page.waitForLoadState('networkidle');
}

async function axeViolations(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: typeof import('axe-core') }).axe;
    const result = await axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    });
    return result.violations.map(
      violation =>
        `${violation.id}: ${violation.nodes
          .slice(0, 3)
          .map(node => node.target.join(' '))
          .join(', ')}`
    );
  });
}

/** What axe does not report, or reports only for one browser. */
async function structureProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const describe = (element: Element) =>
      `${element.tagName.toLowerCase()}.${[...element.classList].slice(0, 2).join('.')}`;
    const roots: (Document | ShadowRoot)[] = [document];
    for (const element of document.querySelectorAll('*')) {
      if (element.shadowRoot) roots.push(element.shadowRoot);
    }
    const all = (selector: string) =>
      roots.flatMap(root => [...root.querySelectorAll<HTMLElement>(selector)]);
    const shown = (element: HTMLElement) =>
      element.checkVisibility({ visibilityProperty: true }) && !element.closest('[inert]');

    for (const element of all('a a, a button, button a, button button, a input')) {
      if (shown(element)) problems.push(`nested interactive: ${describe(element)}`);
    }

    // A tab stop that is neither a control nor a named widget: focus lands on nothing.
    const controls = 'a[href], button, input, select, textarea, summary, iframe';
    for (const element of all('[tabindex]')) {
      if (element.tabIndex < 0 || element.matches(controls) || !shown(element)) continue;
      const named = element.getAttribute('aria-label') || element.getAttribute('aria-labelledby');
      const role = element.getAttribute('role');
      // A named list or table says what has focus; a bare <div> or custom element does not.
      const meaning = role || element.matches('ul, ol, table');
      if (!meaning || (!named && !element.textContent?.trim())) {
        problems.push(`empty tab stop: ${describe(element)}`);
      }
    }

    // A box that scrolls must hold something focusable or be focusable itself (2.1.1).
    for (const element of all('*')) {
      if (element === document.documentElement || element === document.body || !shown(element)) {
        continue;
      }
      const style = getComputedStyle(element);
      const x =
        /auto|scroll/.test(style.overflowX) && element.scrollWidth > element.clientWidth + 1;
      const y =
        /auto|scroll/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
      if (!x && !y) continue;
      const reachable =
        element.tabIndex >= 0 ||
        !!element.querySelector(`${controls}, [tabindex]:not([tabindex="-1"])`) ||
        !!element.shadowRoot?.querySelector('[tabindex]:not([tabindex="-1"])');
      if (!reachable) problems.push(`unreachable scroll area: ${describe(element)}`);
    }

    const mains = all('main, [role="main"]').length;
    if (mains !== 1) problems.push(`${mains} main landmarks`);
    const titles = all('h1').filter(element => !element.closest('[inert]')).length;
    if (titles !== 1) problems.push(`${titles} level-one headings`);
    return problems;
  });
}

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
  await page.locator('app-theme-studio-output').scrollIntoViewIfNeeded();
  const code = page.getByRole('region', { name: 'CSS' });
  await code.focus();
  await expect(code).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect.poll(() => code.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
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
