import { expect, test, type Page } from '@playwright/test';

/**
 * The two application starters as a consumer gets them: installed by the packed CLI
 * (`volt starter add admin website`), integrated by hand (e2e/consumer-starters/app.ts), built,
 * prerendered and served by scripts/check-consumer.mjs, in package and CLI-copy mode.
 * E2E_STARTER_APPS is a JSON list of { name, url, mode }.
 */
const APPS: { name: string; url: string; mode: string }[] = JSON.parse(
  process.env['E2E_STARTER_APPS'] ?? '[]'
);

async function open(page: Page, url: string, ready: RegExp | string) {
  const problems: string[] = [];
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1, name: ready })).toBeVisible();
  return problems;
}

test.skip(APPS.length === 0, 'E2E_STARTER_APPS is not set (run scripts/check-consumer.mjs)');

for (const { name, url } of APPS) {
  const admin = new URL('admin', url).href;
  test.describe(name, () => {
    test('both starters hydrate on every route without warnings, with unique ids', async ({
      page,
    }) => {
      for (const [path, heading] of [
        [url, /alive|Interfaces/],
        [admin, 'Overview'],
        [new URL('admin/settings', url).href, 'Settings'],
        [new URL('admin/invoices', url).href, 'Invoices'],
      ] as const) {
        const problems = await open(page, path, heading);
        await page.waitForTimeout(300);
        const ids = await page.locator('[id]').evaluateAll(els => els.map(e => e.id));
        expect(new Set(ids).size, `duplicate ids on ${path}: ${ids}`).toBe(ids.length);
        expect(problems, path).toEqual([]);
      }
    });

    test('admin: the sidebar navigates with real links, the overview loads its data', async ({
      page,
    }) => {
      await open(page, admin, 'Overview');
      await expect(page.getByText('$48,210')).toBeVisible();
      await page.getByRole('link', { name: 'Settings' }).click();
      await expect(page).toHaveURL(/\/admin\/settings$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
      await page.getByRole('link', { name: 'Invoices' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Invoices' })).toBeVisible();
      await expect(page.getByRole('row').nth(1)).toBeVisible();
    });

    test('admin: the settings form validates and keeps focus on the field to fix', async ({
      page,
    }) => {
      await open(page, new URL('admin/settings', url).href, 'Settings');
      const nameField = page.getByLabel('Name');
      await nameField.fill('');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByText('Enter your name.')).toBeVisible();
      await expect(nameField).toBeFocused();
    });

    test('admin: the Theme Studio palette, then the theme menu by keyboard, then dark mode', async ({
      page,
    }) => {
      await open(page, admin, 'Overview');
      const html = page.locator('html');
      await expect(html).toHaveAttribute('data-color', 'acme');
      const primary = () =>
        page
          .getByRole('button', { name: 'Invite teammate' })
          .evaluate(el => getComputedStyle(el).backgroundColor);
      const acmePaint = await primary();

      const trigger = page.getByRole('button', { name: 'Theme' });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menu')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.click();
      await page.getByRole('menuitem', { name: /^ember/ }).click();
      await expect(html).toHaveAttribute('data-color', 'ember');
      await expect.poll(primary).not.toBe(acmePaint);

      await trigger.click();
      await page.getByRole('menuitem', { name: 'Dark mode' }).click();
      await expect(html).toHaveClass(/\bdark\b/);
    });

    test('admin: the invite dialog traps focus, closes with Escape and returns focus', async ({
      page,
    }) => {
      await open(page, admin, 'Overview');
      const invite = page.getByRole('button', { name: 'Invite teammate' });
      // By keyboard: macOS WebKit does not focus a button on click, so a click leaves no focus to return.
      await invite.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Invite a teammate' });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(invite).toBeFocused();
    });

    test('admin: on a phone the navigation is a drawer the keyboard can close', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, admin, 'Overview');
      const toggle = page.getByRole('button', { name: 'Open navigation' });
      await expect(toggle).toBeVisible();
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });

    test('website: one page under one brand; navigation reaches every section', async ({
      page,
    }) => {
      await open(page, url, /alive|Interfaces/);
      for (const id of ['product', 'pricing', 'faq', 'start']) {
        await expect(page.locator(`#${id}`)).toBeAttached();
      }
      await page.getByRole('link', { name: 'Pricing' }).first().click();
      await expect(page).toHaveURL(/#pricing$/);
      await expect(page.locator('#pricing')).toBeInViewport();
    });

    test('website: reduced motion leaves no animation running', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await open(page, url, /alive|Interfaces/);
      await page.waitForTimeout(500);
      const running = await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              a => a.playState === 'running' && (a.effect?.getTiming().iterations ?? 1) === Infinity
            ).length
      );
      expect(running).toBe(0);
    });

    test('website: narrow screens keep the layout inside the viewport', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await open(page, url, /alive|Interfaces/);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });
  });
}
