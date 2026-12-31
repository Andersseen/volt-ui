import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * The live demos run on the headless backend the visitor picked.
 *
 * A changed label or code snippet is not evidence of that, so every assertion here reads what is
 * mounted: `data-demo-engine` (written from the host that is actually on screen, not from the
 * selection), the host element's own selector, the attributes each engine's directives leave in
 * the DOM, and behaviour driven with real input.
 */

const DEMOS_DIR = fileURLToPath(new URL('../apps/web/src/app/demos', import.meta.url));
/** Component pages with a demo host: every `<name>.demo.ts`. */
const PAGES = readdirSync(DEMOS_DIR)
  .filter(file => file.endsWith('.demo.ts'))
  .map(file => file.slice(0, -'.demo.ts'.length))
  .sort();
/** Demos that only use engine-free families: one source, no Quartz twin. */
const SHARED: readonly string[] = JSON.parse(
  /SHARED_DEMOS: readonly string\[\] = (\[[^\]]*\])/
    .exec(readFileSync(`${DEMOS_DIR}/quartz/index.generated.ts`, 'utf8'))![1]
    .replace(/'/g, '"')
    .replace(/,\s*\]/, ']')
);

/** Attributes only Quartz's own directives write (docs/headless-backends.md, "Known differences"). */
const QUARTZ_MARKS = '[data-qz-state], [data-qz-orientation], [qzswitch], [qztoggle], [qzcheckbox]';

/** Demos that are a second specimen on another component's page. */
const SECONDARY: Record<string, string> = { 'virtual-lists': 'combobox' };

const demo = (page: Page, name = ''): Locator =>
  page.locator(name in SECONDARY ? `app-backend-demo[name="${name}"]` : 'app-backend-demo').first();
const hostTag = (page: Page, name = '') =>
  demo(page, name).evaluate(element => element.lastElementChild?.tagName.toLowerCase() ?? '');

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => {
    // Firefox reports a third-party image's rejected cookies (the avatar specimen) as an error.
    if (message.type() === 'error' && !/Cookie .* has been rejected/.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

async function open(page: Page, name: string, query = ''): Promise<void> {
  await page.goto(`/docs/components/${SECONDARY[name] ?? name}${query}`);
  // Rendered and hydrated: a click before that would land on inert server HTML.
  await expect(demo(page, name)).toHaveAttribute('data-demo-ready', '');
}

const picker = (page: Page) => page.locator('app-implementation-picker').first();
/** The picker's options, by the stable part of their (translated) labels. */
const DEFAULT = /ng-primitives/;
const QUARTZ = /^Quartz/;
const PACKAGE = /package/i;
const COPY = /copy/i;
const pick = (page: Page, label: RegExp) =>
  label === QUARTZ || label === DEFAULT
    ? picker(page)
        .getByRole('combobox')
        .selectOption(label === QUARTZ ? 'quartz' : 'ng-primitives')
    : picker(page).getByRole('radio', { name: label }).click();

test.describe('every component page mounts the selected backend', () => {
  for (const name of PAGES) {
    const expected = SHARED.includes(name) ? 'shared' : 'quartz';

    test(`${name}: ?backend=quartz mounts ${expected}`, async ({ page }) => {
      const errors = collectErrors(page);
      await open(page, name, '?backend=quartz');
      await expect(demo(page, name)).toHaveAttribute('data-demo-engine', expected);
      const tag = await hostTag(page, name);
      if (expected === 'quartz') expect(tag).toMatch(/-quartz$/);
      else expect(tag).not.toMatch(/-quartz$/);
      expect(errors).toEqual([]);
    });
  }

  test('the default selection mounts the ng-primitives host everywhere', async ({ page }) => {
    test.setTimeout(240_000);
    for (const name of PAGES.filter(page => !SHARED.includes(page))) {
      await open(page, name);
      await expect(demo(page, name), name).toHaveAttribute('data-demo-engine', 'ng-primitives');
      expect(await hostTag(page, name), name).not.toMatch(/-quartz$/);
      await expect(demo(page, name).locator(QUARTZ_MARKS), name).toHaveCount(0);
    }
  });
});

test.describe('the engine on screen is the engine that runs', () => {
  for (const name of ['switch', 'toggle', 'tabs', 'accordion', 'radio', 'slider']) {
    test(`${name}: Quartz's own directives are in the DOM only with Quartz`, async ({ page }) => {
      await open(page, name, '?backend=quartz');
      await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
      expect(await demo(page).locator(QUARTZ_MARKS).count()).toBeGreaterThan(0);

      await pick(page, DEFAULT);
      await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
      await expect(demo(page).locator(QUARTZ_MARKS)).toHaveCount(0);
    });
  }

  test('Quartz code is only requested once Quartz is selected', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', request => {
      if (request.resourceType() === 'script') scripts.push(request.url());
    });
    // The dev server serves modules under their source paths; a build hashes them.
    const dev = (process.env['E2E_SERVER'] ?? 'dev') === 'dev';
    const quartz = () =>
      scripts.filter(url => /demos\/quartz\/[\w.-]+\.demo|quartz-headless/.test(url));

    await open(page, 'switch');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    await page.waitForLoadState('networkidle');
    const before = scripts.length;
    if (dev) expect(quartz()).toEqual([]);

    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    expect(scripts.length).toBeGreaterThan(before);
    if (dev) expect(quartz().length).toBeGreaterThan(0);
  });
});

test.describe('switching', () => {
  test('keeps what the visitor entered, the theme and the distribution', async ({ page }) => {
    await open(page, 'switch');
    const control = demo(page).getByRole('switch');
    await control.click();
    await expect(control).toHaveAttribute('aria-checked', 'true');
    const theme = await page.evaluate(() => document.documentElement.className);

    await pick(page, COPY);
    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    // A different element (the Quartz host's), the same value.
    await expect(demo(page).getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    expect(await page.evaluate(() => document.documentElement.className)).toBe(theme);
    await expect(picker(page).getByRole('radio', { name: COPY })).toBeChecked();

    // Changing the distribution leaves the engine alone.
    await pick(page, PACKAGE);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    await expect(demo(page).getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  test('survives a reload and a navigation, and a link can carry it', async ({ page }) => {
    await open(page, 'switch');
    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');

    await page.reload();
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');

    await open(page, 'tabs');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');

    // A link wins over the stored choice.
    await open(page, 'tabs', '?backend=ng-primitives');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
  });

  test('the server renders the default host, whatever the link says', async ({ request }) => {
    // `vite preview` serves the client shell for this route; the dev server and the worker render it.
    test.skip(process.env['E2E_SERVER'] === 'preview', 'the static preview does not server-render');
    const html = await (await request.get('/docs/components/switch?backend=quartz')).text();
    expect(html).toContain('data-demo-engine="ng-primitives"');
    expect(html).not.toContain('app-switch-live-demo-quartz');
  });

  test('leaves no overlay, portal or backdrop of the previous engine', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 'popover');
    const overlays = () =>
      page.evaluate(
        () =>
          document.querySelectorAll(
            'volt-popover-content, [role="dialog"], [role="tooltip"], [role="menu"]'
          ).length
      );

    await demo(page).getByRole('button', { name: 'Open Popover' }).click();
    await expect(page.getByText('Set the dimensions for the layer.')).toBeVisible();

    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    await expect(page.getByText('Set the dimensions for the layer.')).toHaveCount(0);
    expect(await overlays()).toBe(0);

    // The Quartz popover opens, and goes with its host when the engine changes back.
    await demo(page).getByRole('button', { name: 'Open Popover' }).click();
    await expect(page.getByText('Set the dimensions for the layer.')).toBeVisible();
    await pick(page, DEFAULT);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    await expect(page.getByText('Set the dimensions for the layer.')).toHaveCount(0);
    expect(await overlays()).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('overlays work on the site with Quartz', () => {
  test('dialog: opens modal, Escape closes it and focus returns to the trigger', async ({
    page,
  }) => {
    await open(page, 'dialog', '?backend=quartz');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    const trigger = demo(page).getByRole('button', { name: 'Open Dialog' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Edit Profile' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('select: the listbox opens and a choice is written back', async ({ page }) => {
    await open(page, 'select', '?backend=quartz');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    const trigger = demo(page).getByRole('combobox').first();
    await trigger.click();
    const option = page.getByRole('listbox').getByRole('option').first();
    await expect(option).toBeVisible();
    const label = (await option.innerText()).trim();
    await option.click();
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(trigger).toContainText(label);
  });

  test('toast: a toast is announced', async ({ page }) => {
    await open(page, 'toast', '?backend=quartz');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    await demo(page).getByRole('button', { name: 'Show toast' }).click();
    // In the live region, not anywhere on the page: the demo's source code carries the title too.
    await expect(page.getByRole('status').getByText('Changes saved').first()).toBeVisible();
  });
});

test.describe('API reference', () => {
  const api = (page: Page) => page.locator('app-api-reference').first();

  test('shows the Quartz entry point when Quartz is selected', async ({ page }) => {
    await open(page, 'tooltip', '?backend=quartz');
    await expect(api(page)).toHaveAttribute('data-api-backend', 'quartz');
    await expect(api(page)).toContainText('@voltui/components/quartz');
    // `showOnOverflow` is ng-primitives only: named as missing, never listed as a Quartz input.
    await expect(api(page).getByTestId('api-not-in-quartz')).toContainText(
      '[voltTooltip] [showOnOverflow]'
    );
    await expect(api(page).getByRole('cell', { name: 'showOnOverflow', exact: true })).toHaveCount(
      0
    );
    await expect(api(page).getByRole('cell', { name: /^placement/ })).toHaveCount(1);
  });

  test('marks ng-primitives only inputs in the default view', async ({ page }) => {
    await open(page, 'tooltip');
    await expect(api(page)).toHaveAttribute('data-api-backend', 'ng-primitives');
    const row = api(page).locator('tr[data-only="default"]', { hasText: 'showOnOverflow' });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('ng-primitives only');
  });

  test('says when one source serves both backends', async ({ page }) => {
    await open(page, 'badge', '?backend=quartz');
    await expect(api(page)).toHaveAttribute('data-api-backend', 'shared');
    await expect(api(page)).toContainText('One implementation for both backends');
  });
});
