import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Loading a demo's Quartz host when the network does not cooperate (Plan 20, workstream A).
 *
 * The chunk is found by what it is, not by its hashed name: the one script whose source declares
 * the Quartz switch host's selector. The route then fails it (a network error, or a 404 as after a
 * deployment replaced the chunks), delays it, or lets it through. Every assertion reads what is
 * mounted (`data-demo-engine`, the host element, Quartz's own attributes), what was requested
 * (`data-demo-requested`) and where the request is (`data-demo-load`).
 *
 * Whether a browser fetches a failed module again on a later `import()` is the browser's call, so
 * the recovery test does not assume it: it records which way each browser recovered.
 */

const QUARTZ_HOST = 'app-switch-live-demo-quartz';
const DEFAULT_HOST = 'app-switch-live-demo';

const demo = (page: Page): Locator => page.locator('app-backend-demo').first();
const picker = (page: Page) => page.locator('app-implementation-picker').first();
const pick = (page: Page, label: RegExp) =>
  picker(page)
    .getByRole('combobox')
    .selectOption(label === QUARTZ ? 'quartz' : 'ng-primitives');
const QUARTZ = /^Quartz/;
const DEFAULT = /ng-primitives/;

interface ChunkControl {
  /** How many times the browser asked for the Quartz switch host. */
  requests(): number;
  /** From now on the chunk is served. */
  repair(): void;
}

async function controlQuartzChunk(
  page: Page,
  { fail = 0, status, delay = 0 }: { fail?: number; status?: number; delay?: number }
): Promise<ChunkControl> {
  let requests = 0;
  let repaired = false;
  await page.route(
    // Chunks keep their source file's name (`switch.demo-<hash>.js`); both hosts' match, and the
    // body tells them apart. Only these are fetched through the route.
    url => /switch\.demo/.test(url.pathname),
    async route => {
      const response = await route.fetch();
      const body = await response.text();
      // The selector, in whatever quotes the build wrote it (the minifier uses backticks).
      if (!['"', "'", '`'].some(quote => body.includes(`${quote}${QUARTZ_HOST}${quote}`))) {
        await route.fulfill({ response, body });
        return;
      }
      requests++;
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      if (!repaired && requests <= fail) {
        if (status) await route.fulfill({ status, body: 'Not found' });
        else await route.abort('failed');
        return;
      }
      await route.fulfill({ response, body });
    }
  );
  return { requests: () => requests, repair: () => (repaired = true) };
}

async function open(page: Page, name = 'switch', query = ''): Promise<void> {
  await page.goto(`/docs/components/${name}${query}`);
  await expect(demo(page)).toHaveAttribute('data-demo-ready', '');
}

async function hosts(page: Page): Promise<{ quartz: number; primitives: number }> {
  return {
    quartz: await page.locator(QUARTZ_HOST).count(),
    primitives: await page.locator(DEFAULT_HOST).count(),
  };
}

const stored = (page: Page) => page.evaluate(() => window.localStorage.getItem('volt-backend'));

test.describe('loading the Quartz host of a demo', () => {
  test('a chunk that cannot be fetched is shown as a failure, with the fallback named', async ({
    page,
  }) => {
    const chunk = await controlQuartzChunk(page, { fail: Number.POSITIVE_INFINITY });
    await open(page);
    await pick(page, QUARTZ);

    await expect(demo(page)).toHaveAttribute('data-demo-load', 'failed', { timeout: 15_000 });
    await expect(demo(page)).toHaveAttribute('data-demo-requested', 'quartz');
    // What runs is ng-primitives, and the label says so: never presented as Quartz.
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    await expect(demo(page).getByTestId('demo-engine')).toContainText('ng-primitives');
    await expect(demo(page).getByRole('alert')).toBeVisible();
    await expect(demo(page).getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(demo(page).getByRole('button', { name: 'Reload page' })).toBeVisible();
    expect(await hosts(page)).toEqual({ quartz: 0, primitives: 1 });
    // The fallback works.
    const control = demo(page).getByRole('switch');
    await control.click();
    await expect(control).toHaveAttribute('aria-checked', 'true');
    // The visitor's choice is unchanged: Quartz, still.
    expect(await stored(page)).toBe('quartz');
    // The first request and the one automatic retry, if the browser fetched again; never more.
    expect(chunk.requests()).toBeGreaterThanOrEqual(1);
    expect(chunk.requests()).toBeLessThanOrEqual(2);
    test.info().annotations.push({
      type: 'requests before giving up',
      description: String(chunk.requests()),
    });
  });

  test('Try again, or else a reload, mounts the real Quartz host', async ({ page }) => {
    const chunk = await controlQuartzChunk(page, { fail: Number.POSITIVE_INFINITY });
    await open(page);
    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'failed', { timeout: 15_000 });

    chunk.repair();
    await demo(page).getByRole('button', { name: 'Try again' }).click();
    // Ready within a few seconds if the browser fetched the chunk again; otherwise failed again.
    const viaRetry = await expect(demo(page))
      .toHaveAttribute('data-demo-load', 'ready', { timeout: 8_000 })
      .then(
        () => true,
        () => false
      );
    if (!viaRetry) await expect(demo(page)).toHaveAttribute('data-demo-load', 'failed');
    test.info().annotations.push({
      type: 'recovered by',
      description: viaRetry ? 'Try again (the browser fetched the chunk again)' : 'Reload page',
    });
    if (!viaRetry) {
      // This browser keeps the failed import failed: the reload is the documented recovery.
      await demo(page).getByRole('button', { name: 'Reload page' }).click();
      await expect(demo(page)).toHaveAttribute('data-demo-ready', '');
    }

    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'ready');
    await expect(demo(page).getByRole('alert')).toHaveCount(0);
    expect(await hosts(page)).toEqual({ quartz: 1, primitives: 0 });
    // Quartz's own directive is what runs.
    await expect(demo(page).locator('[qzswitch]')).toHaveCount(1);
    expect(await stored(page)).toBe('quartz');
  });

  test('a chunk that no longer exists (404 after a deployment) recovers with a reload', async ({
    page,
  }) => {
    const chunk = await controlQuartzChunk(page, {
      fail: Number.POSITIVE_INFINITY,
      status: 404,
    });
    await open(page);
    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'failed', { timeout: 15_000 });
    expect(await hosts(page)).toEqual({ quartz: 0, primitives: 1 });

    chunk.repair();
    await demo(page).getByRole('button', { name: 'Reload page' }).click();
    await expect(demo(page)).toHaveAttribute('data-demo-ready', '');
    // The stored choice survives the reload and is applied.
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    expect(await hosts(page)).toEqual({ quartz: 1, primitives: 0 });
  });

  test('a slow chunk is shown as loading, then replaced by Quartz', async ({ page }) => {
    await controlQuartzChunk(page, { delay: 1500 });
    await open(page);
    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'loading');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    await expect(demo(page).getByTestId('demo-engine')).toContainText('Loading Quartz Headless');

    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz', { timeout: 10_000 });
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'ready');
    expect(await hosts(page)).toEqual({ quartz: 1, primitives: 0 });
  });

  test('rapid switching while the chunk is slow ends on the last choice, with one host', async ({
    page,
  }) => {
    const chunk = await controlQuartzChunk(page, { delay: 800 });
    await open(page);
    for (let i = 0; i < 4; i++) {
      await pick(page, QUARTZ);
      await pick(page, DEFAULT);
    }
    // The chunk arrives after the last choice, ng-primitives: it must not be mounted.
    await page.waitForTimeout(1500);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'ng-primitives');
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'idle');
    expect(await hosts(page)).toEqual({ quartz: 0, primitives: 1 });
    expect(await stored(page)).toBe('ng-primitives');
    // One request served everything (shared, then cached).
    expect(chunk.requests()).toBe(1);

    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz');
    expect(await hosts(page)).toEqual({ quartz: 1, primitives: 0 });
    expect(await stored(page)).toBe('quartz');
  });

  test('navigating away while the chunk is pending leaves no error behind', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(String(error)));
    await controlQuartzChunk(page, { delay: 2000 });
    await open(page);
    await pick(page, QUARTZ);
    await expect(demo(page)).toHaveAttribute('data-demo-load', 'loading');

    // A client-side navigation to another component page while the switch chunk is in flight.
    await page.locator('a[href$="/docs/components/tabs"]').first().click();
    await expect(page).toHaveURL(/\/docs\/components\/tabs/);
    await expect(demo(page)).toHaveAttribute('data-demo', 'tabs');
    await expect(demo(page)).toHaveAttribute('data-demo-engine', 'quartz', { timeout: 10_000 });
    await page.waitForTimeout(2500);
    expect(await hosts(page)).toEqual({ quartz: 0, primitives: 0 });
    expect(errors).toEqual([]);
  });
});
